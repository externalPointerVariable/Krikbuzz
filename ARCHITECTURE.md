# Architecture — Krikbuzz Live

```
Browser (Next.js App Router + Zustand + PWA SW)
   │  HTTPS /api/*                 WSS /ws?matchId=demo&since=N
   ▼                                  ▼
Single Node Process (server.ts)
   ├── Next.js Request Handler (/api/*, pages)
   ├── WebSocket Hub (server/ws-hub.ts, server/ws-client.ts)
   ├── Match Event Bus (server/bus.ts ──► optional Upstash/Redis TLS Pub/Sub)
   └── Simulator (server/simulator.ts, pg_try_advisory_lock leader)
          │
          ├──► Supabase PostgreSQL (users, matches, balls, predictions, chat_messages, innings_summaries)
          └──► Upstash Redis REST (lib/upstash.ts: /ask cache, in-memory fallback)
```

## Key Design Guarantees
- **Monotonic `seq` & No-Gap Replay**: Each ball increments `matches.last_seq` and inserts into `balls` inside one `BEGIN ... COMMIT` transaction. Events publish to `getMatchBus()` only after `COMMIT`. On `/ws` connect, the socket subscribes to the bus synchronously before awaiting the replay query, then flushes buffered events skipping `seq <= maxSent` before switching to `live` with no `await` in between.
- **Race-Free Predictions**: `POST /api/matches/:id/predictions` locks the match row `FOR SHARE` and checks `balls` for the target `(cycle, innings, over_no)` before inserting.
- **Zero-Hallucination AI**: Commentary lines containing numbers absent from the ball's facts are rejected in favor of deterministic templates. `/ask` only classifies intent; all numbers are computed by fixed SQL queries.
- **Cycle Retention Tradeoff**: To bound free-tier Postgres storage, `stepMatch` prunes `balls` older than the last 4 cycles (`cycle <= current - 4`).
- **Scaling to 100k Concurrent Viewers**: Database writes do not scale with viewers (only 1 ball write every 2.5s). The bottlenecks are WebSocket fan-out CPU, outbound bandwidth, and reconnect storms—mitigated via `since=N` delta replay, jittered exponential backoff, 1 MB `bufferedAmount` drops, and horizontal fan-out across replicas via `REDIS_URL` + `pg_try_advisory_lock`.
