import { Socket } from "node:net";
import { connect as tlsConnect } from "node:tls";

const CRLF = Buffer.from("\r\n");

export function encodeRespCommand(parts: string[]): string {
  return [`*${parts.length}\r\n`, ...parts.map((p) => `$${Buffer.byteLength(p)}\r\n${p}\r\n`)].join("");
}

function readBulk(buf: Buffer, offset: number): { value: string; next: number } | "incomplete" | "invalid" {
  if (offset >= buf.length) return "incomplete";
  if (buf[offset] !== 0x24) return "invalid";
  const nl = buf.indexOf(CRLF, offset);
  if (nl === -1) return "incomplete";
  const len = Number.parseInt(buf.toString("utf8", offset + 1, nl), 10);
  if (Number.isNaN(len) || len < 0) return "invalid";
  const start = nl + 2;
  const end = start + len;
  if (buf.length < end + 2) return "incomplete";
  return { value: buf.toString("utf8", start, end), next: end + 2 };
}

export function extractRespBuffer(buf: Buffer): { messages: string[]; rest: Buffer } {
  const messages: string[] = [];
  let idx = 0;
  while (idx < buf.length) {
    const nl = buf.indexOf(CRLF, idx);
    if (nl === -1) break;
    const header = buf.toString("utf8", idx, nl);
    const count = header === "*4" ? 4 : header === "*3" ? 3 : 0;
    if (!count) { idx = nl + 2; continue; }

    let cursor = nl + 2;
    const items: string[] = [];
    let state: "ok" | "incomplete" | "invalid" = "ok";
    for (let i = 0; i < count; i++) {
      const part = readBulk(buf, cursor);
      if (part === "incomplete" || part === "invalid") { state = part; break; }
      items.push(part.value);
      cursor = part.next;
    }
    if (state === "incomplete") break;
    if (state === "invalid") { idx = nl + 2; continue; }
    if (count === 4 && items[0] === "pmessage") messages.push(items[3]);
    if (count === 3 && items[0] === "message") messages.push(items[2]);
    idx = cursor;
  }
  return { messages, rest: buf.subarray(idx) };
}

export function extractRespMessages(buffer: string): { messages: string[]; rest: string } {
  const parsed = extractRespBuffer(Buffer.from(buffer, "utf8"));
  return { messages: parsed.messages, rest: parsed.rest.toString("utf8") };
}

export function openRedisSocket(u: URL, onReady: (sock: Socket) => void): Socket {
  const port = Number.parseInt(u.port || "6379", 10);
  const host = u.hostname || "127.0.0.1";
  const pass = u.password ? decodeURIComponent(u.password) : "";
  const afterConnect = (sock: Socket) => {
    if (pass) sock.write(encodeRespCommand(["AUTH", pass]));
    onReady(sock);
  };
  if (u.protocol === "rediss:") {
    return tlsConnect({ host, port, servername: host }, function (this: Socket) { afterConnect(this); });
  }
  const s = new Socket();
  s.connect(port, host, () => afterConnect(s));
  return s;
}
