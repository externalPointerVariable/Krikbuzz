import { WebSocketServer, type WebSocket } from "ws";

const HEARTBEAT_MS = 25_000;

interface HeartbeatSocket extends WebSocket {
  isAlive?: boolean;
}

export function attachWsServer(): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true });

  wss.on("connection", (ws: HeartbeatSocket) => {
    ws.isAlive = true;
    ws.on("pong", () => {
      ws.isAlive = true;
    });
    ws.send(JSON.stringify({ type: "hb", seq: 0 }));
  });

  const timer = setInterval(() => {
    for (const client of wss.clients) {
      const ws = client as HeartbeatSocket;
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, HEARTBEAT_MS);

  wss.on("close", () => clearInterval(timer));
  return wss;
}
