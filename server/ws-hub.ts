import type { IncomingMessage } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import { handleWsConnection, safeSend } from "./ws-client";

const HEARTBEAT_MS = 25_000;

interface HubSocket extends WebSocket {
  isAlive?: boolean;
  matchId?: string;
}

export function attachWsServer(): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true });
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
    ws.on("pong", () => {
      ws.isAlive = true;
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
