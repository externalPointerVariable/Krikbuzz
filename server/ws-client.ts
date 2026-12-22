import type { WebSocket } from "ws";
import { getMatchBus, type MatchEvent } from "./bus";
import { fetchLatestSeq, fetchReplayBalls } from "./ws-replay";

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

function formatEvent(ev: MatchEvent) {
  if (ev.type === "ball") {
    return { type: "ball", seq: ev.seq, ball: ev.payload };
  }
  return { type: ev.type, ...(ev.seq !== undefined ? { seq: ev.seq } : {}), ...(ev.payload as object) };
}

export async function handleWsConnection(
  ws: WebSocket,
  matchId: string,
  since: number,
  onSeq: (seq: number) => void,
): Promise<void> {
  let live = false;
  let closed = false;
  const buffer: MatchEvent[] = [];

  const onEvent = (ev: MatchEvent) => {
    if (closed) return;
    if (ev.seq !== undefined) onSeq(ev.seq);
    if (!live) {
      buffer.push(ev);
      return;
    }
    safeSend(ws, formatEvent(ev));
  };

  const bus = getMatchBus();
  bus.on(`match:${matchId}`, onEvent);
  ws.on("close", () => {
    closed = true;
    bus.off(`match:${matchId}`, onEvent);
  });

  try {
    const [balls, dbSeq] = await Promise.all([
      fetchReplayBalls(matchId, since),
      fetchLatestSeq(matchId),
    ]);
    if (closed) return;

    let maxSent = since;
    for (const row of balls) {
      const seq = Number(row.seq);
      if (!safeSend(ws, { type: "ball", seq, ball: row })) return;
      if (seq > maxSent) maxSent = seq;
    }

    for (const ev of buffer) {
      if (ev.type === "ball" && ev.seq !== undefined && ev.seq <= maxSent) continue;
      if (!safeSend(ws, formatEvent(ev))) return;
      if (ev.type === "ball" && ev.seq !== undefined && ev.seq > maxSent) maxSent = ev.seq;
    }

    const latest = Math.max(maxSent, dbSeq);
    onSeq(latest);
    safeSend(ws, { type: "hb", seq: latest });
    live = true;
  } catch (err) {
    console.error("WS replay error:", err);
    ws.terminate();
  }
}
