import { Socket } from "node:net";
import { connect as tlsConnect } from "node:tls";

const MAX_RETRIES = 8;

export function encodeRespCommand(parts: string[]): string {
  const chunks = [`*${parts.length}\r\n`];
  for (const p of parts) {
    chunks.push(`$${Buffer.byteLength(p)}\r\n${p}\r\n`);
  }
  return chunks.join("");
}

export function extractRespMessages(buffer: string): { messages: string[]; rest: string } {
  const messages: string[] = [];
  let idx = 0;
  while (idx < buffer.length) {
    if (!buffer.startsWith("*3\r\n", idx)) {
      const nl = buffer.indexOf("\r\n", idx);
      if (nl === -1) break;
      idx = nl + 2;
      continue;
    }
    const lines = buffer.slice(idx).split("\r\n");
    if (lines.length < 7) break;
    const msgLen = Number.parseInt(lines[5].slice(1), 10);
    if (lines[1] === "$7" && lines[2] === "message" && !Number.isNaN(msgLen)) {
      messages.push(lines[6]);
      idx += lines.slice(0, 7).join("\r\n").length + 2;
    } else {
      idx += 4;
    }
  }
  return { messages, rest: buffer.slice(idx) };
}

function openRedisSocket(u: URL, onReady: (sock: Socket) => void): Socket {
  const port = Number.parseInt(u.port || "6379", 10);
  const host = u.hostname || "127.0.0.1";
  const pass = u.password ? decodeURIComponent(u.password) : "";
  const afterConnect = (sock: Socket) => {
    if (pass) sock.write(encodeRespCommand(["AUTH", pass]));
    onReady(sock);
  };
  if (u.protocol === "rediss:") {
    return tlsConnect({ host, port, servername: host }, function (this: Socket) {
      afterConnect(this);
    });
  }
  const s = new Socket();
  s.connect(port, host, () => afterConnect(s));
  return s;
}

export function createRedisBridge(redisUrl: string, onEvent: (rawJson: string) => void) {
  const u = new URL(redisUrl);
  let pub: Socket | null = null;
  let sub: Socket | null = null;
  let closed = false;
  let retries = 0;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;

  const connect = () => {
    if (closed) return;
    let buf = "";
    const p = openRedisSocket(u, () => { retries = 0; });
    p.setTimeout(10_000);
    const s = openRedisSocket(u, (sock) => sock.write(encodeRespCommand(["PSUBSCRIBE", "krikbuzz:*"])));
    s.on("data", (chunk) => {
      buf += chunk.toString("utf8");
      const parsed = extractRespMessages(buf);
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
