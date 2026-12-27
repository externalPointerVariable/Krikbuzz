"use client";

import { useEffect } from "react";
import { useMatchStore } from "@/lib/stores/match-store";
import { fetchMatchDetails, fetchMatchInfo, fetchMatchSnapshot, handleMatchWsMessage } from "./match-ws-helpers";

export function useMatchWs(matchId: string) {
  useEffect(() => {
    const store = useMatchStore.getState;
    let closed = false;
    let ws: WebSocket | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;

    const refresh = async (load: typeof fetchMatchDetails) => {
      const details = await load(matchId).catch(() => null);
      if (!closed && details) store().setDetails(details);
    };

    // The server only pays for AI commentary while a page is on screen.
    const reportVisibility = () => {
      if (ws?.readyState === WebSocket.OPEN) ws.send(document.visibilityState);
    };

    const scheduleConnect = () => {
      store().setStatus("reconnecting");
      const delay = Math.min(1000 * 2 ** attempt, 15_000) + Math.random() * 500;
      attempt += 1;
      retryTimer = setTimeout(connect, delay);
    };

    const connect = () => {
      if (closed) return;
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = null;
      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      const since = store().lastSeq;
      const socket = new WebSocket(`${proto}//${window.location.host}/ws?matchId=${matchId}&since=${since}`);
      ws = socket;
      socket.onopen = () => {
        // A retry got us here, so chat, summary and title may have moved on.
        if (attempt > 0) void refresh(fetchMatchDetails);
        attempt = 0;
        store().setStatus("live");
        reportVisibility();
      };
      socket.onmessage = (ev) => {
        if (ws !== socket) return;
        const prevCycle = store().balls.at(-1)?.cycle;
        handleMatchWsMessage(String(ev.data), socket, {
          ...store(),
          getLastSeq: () => store().lastSeq,
          onGap: () => {
            // Reconnecting replays missed balls, unless this replay itself began with the gap.
            if (store().lastSeq > since) socket.close();
            else void syncAndConnect();
          },
        });
        // A new cycle is a new match: different teams, venue and conditions.
        if (prevCycle !== undefined && store().balls.at(-1)?.cycle !== prevCycle) void refresh(fetchMatchInfo);
      };
      socket.onclose = () => {
        if (closed || ws !== socket) return;
        scheduleConnect();
      };
    };

    /** Replay cannot fill a gap once old balls are pruned, so reload the snapshot and resume from it. */
    const syncAndConnect = async () => {
      const previous = ws;
      ws = null;
      previous?.close();
      try {
        const { balls, details } = await fetchMatchSnapshot(matchId);
        if (closed) return;
        store().setDetails(details);
        store().setSnapshot(balls);
        connect();
      } catch (err) {
        if (closed) return;
        store().setError((err as Error).message || "Unable to connect to match feed");
        scheduleConnect();
      }
    };

    const reconnectNow = () => {
      if (document.visibilityState !== "hidden" && retryTimer) connect();
    };

    store().setStatus("connecting");
    void syncAndConnect();
    window.addEventListener("online", reconnectNow);
    document.addEventListener("visibilitychange", reconnectNow);
    document.addEventListener("visibilitychange", reportVisibility);
    return () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      window.removeEventListener("online", reconnectNow);
      document.removeEventListener("visibilitychange", reconnectNow);
      document.removeEventListener("visibilitychange", reportVisibility);
      ws?.close();
    };
  }, [matchId]);
}
