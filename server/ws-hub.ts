import type { IncomingMessage } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import { announceViewer } from "./bus";
import { handleWsConnection, safeSend } from "./ws-client";

const HEARTBEAT_MS = 25_000;

interface HubSocket extends WebSocket {
  isAlive?: boolean;
  matchId?: string;
  isVisible?: boolean;
}

export function attachWsServer(): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
  const latestSeqByMatch = new Map<string, number>();

  const updateSeq = (matchId: string, seq: number) => {
    const prev = latestSeqByMatch.get(matchId) ?? 0;
    if (seq > prev) latestSeqByMatch.set(matchId, seq);
  };

  wss.on("connection", (ws: HubSocket, req: IncomingMessage) => {
    const url = new URL(req.url || "/ws", "http://localhost");
    const matchId = url.searchParams.get("matchId") || "demo";
    const rawSince = Number.parseInt(url.searchParams.get("since") || "0", 10);
    const since = Number.isNaN(rawSince) || rawSince < 0 ? 0 : rawSince;

    ws.isAlive = true;
    ws.matchId = matchId;
    // ws closes the socket itself on a protocol error; unhandled, the event would crash the process.
    ws.on("error", (err) => console.warn("[ws] Client error:", err.message));
    ws.on("pong", () => {
      ws.isAlive = true;
      if (ws.isVisible) announceViewer(matchId);
    });

    // The page reports whether it is on screen; a tab left open in the background is not a viewer.
    ws.on("message", (raw) => {
      ws.isVisible = String(raw) === "visible";
      if (ws.isVisible) announceViewer(matchId);
    });

    void handleWsConnection(ws, matchId, since, (seq) => updateSeq(matchId, seq));
  });

  const timer = setInterval(() => {
    for (const client of wss.clients) {
      const ws = client as HubSocket;
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
      const seq = latestSeqByMatch.get(ws.matchId || "demo") ?? 0;
      safeSend(ws, { type: "hb", seq });
    }
  }, HEARTBEAT_MS);

  wss.on("close", () => clearInterval(timer));
  return wss;
}
