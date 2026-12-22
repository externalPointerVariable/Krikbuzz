"use client";

import { useEffect } from "react";
import { useMatchStore } from "@/lib/stores/match-store";

export function useMatchWs(matchId: string) {
  const { setSnapshot, applyBall, addChatMessage, setStatus } = useMatchStore();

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
      const [mRes, bRes, cRes] = await Promise.all([
        fetch(`/api/matches/${matchId}`),
        fetch(`/api/matches/${matchId}/balls?since=0`),
        fetch(`/api/matches/${matchId}/chat`),
      ]);
      if (closed) return;
      const title = mRes.ok ? (await mRes.json()).match?.title || "Demo Match" : "Demo Match";
      const balls = bRes.ok ? (await bRes.json()).balls || [] : [];
      const chat = cRes.ok ? (await cRes.json()).messages || [] : [];
      setSnapshot(title, balls, chat);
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
  }, [matchId, setSnapshot, applyBall, addChatMessage, setStatus]);
}
