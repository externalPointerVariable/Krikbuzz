"use client";

import { useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import { useMatchStore } from "@/lib/stores/match-store";
import { fetchMatchSnapshot, handleMatchWsMessage } from "./match-ws-helpers";

export function useMatchWs(matchId: string) {
  const { setSnapshot, applyBall, setBallCommentary, addChatMessage, setSummary, setStatus, setError } =
    useMatchStore(
      useShallow((s) => ({
        setSnapshot: s.setSnapshot,
        applyBall: s.applyBall,
        setBallCommentary: s.setBallCommentary,
        addChatMessage: s.addChatMessage,
        setSummary: s.setSummary,
        setStatus: s.setStatus,
        setError: s.setError,
      })),
    );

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
      ws.onmessage = (ev) =>
        handleMatchWsMessage(String(ev.data), ws, {
          applyBall,
          setBallCommentary,
          addChatMessage,
          setSummary,
          getLastSeq: () => useMatchStore.getState().lastSeq,
        });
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
      try {
        const snap = await fetchMatchSnapshot(matchId);
        if (closed) return;
        setSnapshot(snap.title, snap.balls, snap.chat, snap.summary, snap.conditions);
      } catch (err) {
        if (closed) return;
        setError((err as Error).message || "Unable to connect to match feed");
      }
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
  }, [matchId, setSnapshot, applyBall, setBallCommentary, addChatMessage, setSummary, setStatus, setError]);
}
