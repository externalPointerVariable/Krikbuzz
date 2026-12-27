import { createServer } from "node:http";
import next from "next";
import { getPool } from "./lib/db";
import { getServerEnv } from "./lib/env";
import { ensureDbReady, validateRuntimeEnv } from "./server/bootstrap";
import { closeMatchBus, getMatchBus } from "./server/bus";
import { startSimulator, stopSimulator } from "./server/simulator";
import { attachWsServer } from "./server/ws-hub";

try {
  process.loadEnvFile?.(".env");
} catch {
  // optional in environments where vars are injected directly
}

const e = getServerEnv();
const port = Number(e.PORT) || 3000;
const hostname = e.HOSTNAME || "0.0.0.0";
const dev = e.NODE_ENV !== "production";
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

validateRuntimeEnv();

app.prepare().then(async () => {
  await ensureDbReady();
  const server = createServer((req, res) => handle(req, res));
  const wss = attachWsServer();
  const nextUpgrade = app.getUpgradeHandler();

  server.on("upgrade", (req, socket, head) => {
    const pathname = (req.url || "/").split("?")[0];
    if (pathname === "/ws") {
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
      return;
    }
    nextUpgrade(req, socket, head);
  });

  server.listen(port, hostname, () => {
    console.log(`> Ready on http://${hostname}:${port} (${dev ? "dev" : "prod"})`);
    // Subscribe now, so an instance that takes over the match already knows who is watching.
    getMatchBus();
    startSimulator();
  });

  const shutdown = async () => {
    await stopSimulator();
    closeMatchBus();
    wss.close();
    server.close();
    await getPool().end().catch(() => {});
    process.exit(0);
  };
  process.once("SIGTERM", () => void shutdown());
  process.once("SIGINT", () => void shutdown());
});
