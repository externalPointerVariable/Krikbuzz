import { Socket } from "node:net";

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
      const consumed = lines.slice(0, 7).join("\r\n").length + 2;
      idx += consumed;
    } else {
      idx += 4;
    }
  }
  return { messages, rest: buffer.slice(idx) };
}

export function createRedisBridge(
  redisUrl: string,
  onEvent: (rawJson: string) => void,
) {
  const u = new URL(redisUrl);
  const port = Number.parseInt(u.port || "6379", 10);
  const host = u.hostname || "127.0.0.1";
  const pub = new Socket();
  const sub = new Socket();
  let buf = "";

  pub.connect(port, host);
  sub.connect(port, host, () => {
    sub.write(encodeRespCommand(["PSUBSCRIBE", "krikbuzz:*"]));
  });
  sub.on("data", (chunk) => {
    buf += chunk.toString("utf8");
    const parsed = extractRespMessages(buf);
    buf = parsed.rest;
    for (const m of parsed.messages) onEvent(m);
  });
  pub.on("error", () => {});
  sub.on("error", () => {});

  return {
    publish: (matchId: string, payload: string) => {
      if (!pub.destroyed) pub.write(encodeRespCommand(["PUBLISH", `krikbuzz:${matchId}`, payload]));
    },
  };
}
