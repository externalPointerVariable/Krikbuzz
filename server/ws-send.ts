import type { WebSocket } from "ws";
import type { MatchEvent } from "./bus";

const MAX_BUFFERED_BYTES = 1_048_576;

export function safeSend(ws: WebSocket, data: unknown): boolean {
  if (ws.readyState !== 1) return false;
  if (ws.bufferedAmount > MAX_BUFFERED_BYTES) {
    ws.terminate();
    return false;
  }
  ws.send(JSON.stringify(data));
  return true;
}

export function formatEvent(ev: MatchEvent) {
  if (ev.type === "ball") {
    return { type: "ball", seq: ev.seq, ball: ev.payload };
  }
  return { type: ev.type, ...(ev.seq !== undefined ? { seq: ev.seq } : {}), ...(ev.payload as object) };
}
