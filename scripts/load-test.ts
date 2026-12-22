import WebSocket from "ws";

const WS_BASE = process.env.WS_URL || "ws://localhost:3000";
const MATCH_ID = process.env.MATCH_ID || "demo";
const CLIENT_COUNT = Number.parseInt(process.env.CLIENTS || "50", 10);
const DURATION_MS = Number.parseInt(process.env.DURATION_MS || "15000", 10);

interface ClientStats {
  lastSeq: number;
  seen: Set<number>;
  gaps: number;
  dups: number;
  socket: WebSocket | null;
}

const firstSeenAt = new Map<number, number>();
let maxDeliveryLagMs = 0;

function connectClient(state: ClientStats, since: number) {
  const ws = new WebSocket(`${WS_BASE}/ws?matchId=${MATCH_ID}&since=${since}`);
  state.socket = ws;
  ws.on("message", (raw) => {
    const msg = JSON.parse(raw.toString());
    if (msg.type !== "ball" || typeof msg.seq !== "number") return;
    const now = Date.now();
    if (!firstSeenAt.has(msg.seq)) firstSeenAt.set(msg.seq, now);
    maxDeliveryLagMs = Math.max(maxDeliveryLagMs, now - firstSeenAt.get(msg.seq)!);

    if (state.seen.has(msg.seq)) state.dups += 1;
    else state.seen.add(msg.seq);

    if (state.lastSeq > 0 && msg.seq > state.lastSeq + 1) state.gaps += 1;
    if (msg.seq > state.lastSeq) state.lastSeq = msg.seq;
  });
}

async function main() {
  const clients: ClientStats[] = Array.from({ length: CLIENT_COUNT }, () => ({
    lastSeq: 0,
    seen: new Set(),
    gaps: 0,
    dups: 0,
    socket: null,
  }));

  clients.forEach((c) => connectClient(c, 0));

  await new Promise((r) => setTimeout(r, Math.floor(DURATION_MS / 2)));
  for (let i = 0; i < Math.min(10, clients.length); i++) {
    clients[i].socket?.close();
    connectClient(clients[i], clients[i].lastSeq);
  }

  await new Promise((r) => setTimeout(r, Math.ceil(DURATION_MS / 2)));
  clients.forEach((c) => c.socket?.close());

  const totalGaps = clients.reduce((acc, c) => acc + c.gaps, 0);
  const totalDups = clients.reduce((acc, c) => acc + c.dups, 0);
  console.log({
    clients: CLIENT_COUNT,
    uniqueSeqs: firstSeenAt.size,
    slowestDeliveryMs: maxDeliveryLagMs,
    totalGaps,
    totalDups,
  });
  if (totalGaps > 0 || totalDups > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
