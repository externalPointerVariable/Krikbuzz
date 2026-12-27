import { createServer } from "node:http";
import next from "next";
import { getPool } from "./lib/db";
import { ensureDbReady, validateRuntimeEnv } from "./server/bootstrap";
import { closeMatchBus } from "./server/bus";
import { startSimulator, stopSimulator } from "./server/simulator";
import { attachWsServer } from "./server/ws-hub";

try {
  process.loadEnvFile?.(".env");
} catch {
  // .env optional in production/Docker
}

const port = Number.parseInt(process.env.PORT || "3000", 10);
const hostname = process.env.HOSTNAME || "0.0.0.0";
const dev = process.env.NODE_ENV !== "production";
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

validateRuntimeEnv();

app.prepare().then(async () => {
  await ensureDbReady();
  const server = createServer((req, res) => handle(req, res));
  const wss = attachWsServer();
  const nextUpgrade = app.getUpgradeHandler();

  server.on("upgrade", (req, socket, head) => {
    const pathname = new URL(req.url || "/", "http://localhost").pathname;
    if (pathname === "/ws") {
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
      return;
    }
    nextUpgrade(req, socket, head);
  });

  server.listen(port, hostname, () => {
    console.log(`> Ready on http://${hostname}:${port} (${dev ? "dev" : "prod"})`);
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
