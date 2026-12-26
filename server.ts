import { createServer } from "node:http";
import next from "next";
import { attachWsServer } from "./server/ws-hub";
import { startSimulator } from "./server/simulator";

try {
  process.loadEnvFile?.(".env");
} catch {
  // .env optional in production
}

const port = Number.parseInt(process.env.PORT || "3000", 10);
const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer((req, res) => handle(req, res));
  const wss = attachWsServer();
  const nextUpgrade = app.getUpgradeHandler();

  server.on("upgrade", (req, socket, head) => {
    const pathname = new URL(req.url || "/", "http://localhost").pathname;
    if (pathname === "/ws") {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
      return;
    }
    nextUpgrade(req, socket, head);
  });

  server.listen(port, () => {
    console.log(`> Ready on http://localhost:${port} (${dev ? "dev" : "prod"})`);
    startSimulator();
  });
});
