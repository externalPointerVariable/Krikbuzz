"use client";

import { useEffect } from "react";
import { useMatchStore } from "@/lib/stores/match-store";

export function useMatchWs(matchId: string) {
  const { setSnapshot, applyBall, setBallCommentary, addChatMessage, setSummary, setStatus } = useMatchStore();

  useEffect(() => {
    let closed = false;
    let ws: WebSocket | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;

    const connect = () => {
      if (closed) return;
      if (retryTimer) clearTimeout(retryTimer);
      const since = useMatchStore.getState().lastSeq;
      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      ws = new WebSocket(`${proto}//${window.location.host}/ws?matchId=${matchId}&since=${since}`);

      ws.onopen = () => {
        attempt = 0;
        setStatus("live");
      };
      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.type === "ball" && msg.ball) {
          if (applyBall(msg.ball) === "gap") ws?.close();
        } else if (msg.type === "commentary" && typeof msg.seq === "number" && msg.commentary) {
          setBallCommentary(msg.seq, msg.commentary);
        } else if (msg.type === "summary" && typeof msg.summary === "string") {
          setSummary({
            cycle: msg.cycle ?? 1,
            innings: msg.innings ?? 1,
            summary: msg.summary,
            highlights: Array.isArray(msg.highlights) ? msg.highlights : [],
          });
        } else if (msg.type === "chat" && msg.message) {
          addChatMessage(msg.message);
        } else if (msg.type === "hb" && typeof msg.seq === "number") {
          if (msg.seq > useMatchStore.getState().lastSeq) ws?.close();
        }
      };
      ws.onclose = () => {
        if (closed) return;
        setStatus("reconnecting");
        const delay = Math.min(1000 * 2 ** attempt, 15_000) + Math.random() * 500;
        attempt += 1;
        retryTimer = setTimeout(connect, delay);
      };
    };

    const init = async () => {
      setStatus("connecting");
      const [mRes, bRes, cRes, sRes] = await Promise.all([
        fetch(`/api/matches/${matchId}`),
        fetch(`/api/matches/${matchId}/balls?since=0`),
        fetch(`/api/matches/${matchId}/chat`),
        fetch(`/api/matches/${matchId}/summary`),
      ]);
      if (closed) return;
      const mJson = mRes.ok ? await mRes.json() : null;
      const title = mJson?.match?.title || "Demo Match";
      const conditions = mJson?.conditions ?? null;
      const balls = bRes.ok ? (await bRes.json()).balls || [] : [];
      const chat = cRes.ok ? (await cRes.json()).messages || [] : [];
      const summary = sRes.ok ? (await sRes.json()).summary ?? null : null;
      setSnapshot(title, balls, chat, summary, conditions);
      connect();
    };

    const reconnectNow = () => {
      if (document.visibilityState === "hidden") return;
      if (!ws || ws.readyState !== WebSocket.OPEN) connect();
    };

    void init();
    window.addEventListener("online", reconnectNow);
    document.addEventListener("visibilitychange", reconnectNow);
    return () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      window.removeEventListener("online", reconnectNow);
      document.removeEventListener("visibilitychange", reconnectNow);
      ws?.close();
    };
  }, [matchId, setSnapshot, applyBall, setBallCommentary, addChatMessage, setSummary, setStatus]);
}
