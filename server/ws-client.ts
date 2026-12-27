import type { WebSocket } from "ws";
import { getMatchBus, type MatchEvent } from "./bus";
import { fetchLatestSeq, fetchReplayBalls } from "./ws-replay";
import { formatEvent, safeSend } from "./ws-send";

export { safeSend };

export async function handleWsConnection(
  ws: WebSocket,
  matchId: string,
  since: number,
  onSeq: (seq: number) => void,
): Promise<void> {
  let live = false;
  let closed = false;
  let maxSent = since;
  const buffer: MatchEvent[] = [];

  const sendEvent = (ev: MatchEvent) => {
    if (ev.type === "ball" && ev.seq !== undefined) {
      if (ev.seq <= maxSent) return true;
      maxSent = ev.seq;
    }
    return safeSend(ws, formatEvent(ev));
  };

  const onEvent = (ev: MatchEvent) => {
    if (closed) return;
    if (ev.seq !== undefined) onSeq(ev.seq);
    if (!live) {
      buffer.push(ev);
      return;
    }
    sendEvent(ev);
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
    maxSent = Math.min(since, dbSeq);

    for (const row of balls) {
      const seq = Number(row.seq);
      if (!safeSend(ws, { type: "ball", seq, ball: row })) return;
      if (seq > maxSent) maxSent = seq;
    }

    for (const ev of buffer) {
      if (!sendEvent(ev)) return;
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
