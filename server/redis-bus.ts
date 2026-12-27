import type { Socket } from "node:net";
import { encodeRespCommand, extractRespBuffer, extractRespMessages, openRedisSocket } from "./redis-resp";

export { encodeRespCommand, extractRespMessages };

const MAX_RETRIES = 8;

export function createRedisBridge(redisUrl: string, onEvent: (rawJson: string) => void) {
  const u = new URL(redisUrl);
  let pub: Socket | null = null;
  let sub: Socket | null = null;
  let closed = false;
  let retries = 0;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;

  const connect = () => {
    if (closed) return;
    let buf: Buffer = Buffer.alloc(0);
    const p = openRedisSocket(u, () => { retries = 0; });
    p.setTimeout(10_000);
    const s = openRedisSocket(u, (sock) => sock.write(encodeRespCommand(["PSUBSCRIBE", "krikbuzz:*"])));
    s.on("data", (chunk: Buffer) => {
      buf = Buffer.concat([buf, chunk]);
      const parsed = extractRespBuffer(buf);
      buf = parsed.rest;
      for (const m of parsed.messages) onEvent(m);
    });
    const schedule = (err?: Error) => {
      if (err) console.warn("[redis] Socket error:", err.message);
      if (closed || retryTimer || retries >= MAX_RETRIES) return;
      const delay = Math.min(1000 * 2 ** retries, 15_000);
      retries += 1;
      retryTimer = setTimeout(() => { retryTimer = null; connect(); }, delay);
    };
    p.on("error", schedule);
    s.on("error", schedule);
    s.on("close", () => schedule());
    pub = p;
    sub = s;
  };

  connect();
  return {
    publish: (matchId: string, payload: string) => {
      if (pub && !pub.destroyed && pub.writable) {
        pub.write(encodeRespCommand(["PUBLISH", `krikbuzz:${matchId}`, payload]));
      }
    },
    close: () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      pub?.destroy();
      sub?.destroy();
    },
  };
}
