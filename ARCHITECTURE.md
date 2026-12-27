# Architecture — Krikbuzz Live

Setup, configuration and the API reference are in [README.md](README.md).

## Overview

```mermaid
flowchart TB
    B["Browser<br/>Next.js pages, Zustand, service worker"]
    subgraph P["Node process (server.ts)"]
        N["Next.js handler<br/>pages and /api"]
        W["WebSocket hub /ws"]
        S["Simulator<br/>(leader only)"]
        E["Match event bus"]
    end
    DB[("PostgreSQL")]
    U[("Upstash Redis<br/>optional")]
    R[("Redis pub/sub<br/>optional")]
    L["Groq, then Gemini<br/>optional"]

    B -- HTTPS --> N
    B <-- WebSocket --> W
    N --> DB
    N --> E
    S --> DB
    S --> E
    E --> W
    W --> DB
    N --> U
    E <--> R
    N --> L
    S --> L
```

Route handlers, the hub and the simulator share one process. Next.js bundles routes separately from `server.ts`, so the event bus, database pool and Redis bridge are kept on `globalThis`. That is how a chat message posted to an API route reaches the sockets.

## Modules

| Path | Responsibility |
| :--- | :--- |
| `server.ts` | Validates the environment, prepares the database, serves HTTP, handles the `/ws` upgrade, starts and stops the simulator |
| `server/bootstrap.ts` | Applies `db/schema.sql` and seeds users and the `demo` match, retrying up to 6 times |
| `server/simulator.ts`, `sim-leader.ts`, `sim-control.ts` | Timer loop, leader lock, admin actions |
| `server/ball-repo.ts` | The one path that writes a delivery |
| `server/ws-*.ts` | Connection handling, replay, heartbeats, backpressure |
| `server/bus.ts`, `redis-bus.ts`, `redis-resp.ts` | In-process events, cross-instance relay, a small RESP client |
| `server/prediction-repo.ts`, `leaderboard-repo.ts` | Picks, scoring, standings |
| `server/ai-worker.ts`, `summary-*.ts`, `ask-*.ts` | LLM commentary, innings summaries, question answering |
| `lib/cricket/` | Pure cricket engine, script generator, rosters, venue conditions |
| `lib/hooks/`, `lib/stores/` | Client feed connection and state |

## Data model

```mermaid
erDiagram
    matches ||--o{ balls : has
    matches ||--o{ predictions : has
    matches ||--o{ chat_messages : has
    matches ||--o{ innings_summaries : has
    users ||--o{ predictions : makes
    users ||--o{ chat_messages : writes
```

| Table | Key | Notes |
| :--- | :--- | :--- |
| `users` | `id` (unique `email`) | `role` is `fan` or `admin` |
| `matches` | `id` | Simulator cursor (`cycle`, `innings`, `script_id`, `delivery_index`), `last_seq`, `sim_running` |
| `balls` | `(match_id, seq)` | Also unique on `(match_id, cycle, innings, delivery_index)`. Stores a score snapshot as JSON. |
| `predictions` | `(match_id, cycle, innings, over_no, user_id)` | `points` is null until scored |
| `chat_messages` | `id` | |
| `innings_summaries` | `(match_id, cycle, innings)` | |

A **cycle** is one full two-innings match. `seq` rises across cycles and never resets.

The server runs `db/schema.sql`, which uses `CREATE ... IF NOT EXISTS`. It creates missing tables but does not alter existing ones; there are no migrations. `db/*.ts` holds the matching Drizzle definitions used for queries.

## The cricket simulation

- Three fixtures rotate: India v Australia, England v South Africa, Pakistan v New Zealand. Rosters come from `data/`.
- An innings is generated from a seeded random generator keyed on script, innings and cycle, so the same inputs always give the same balls.
- Outcome odds shift with the phase of the innings and the venue conditions (pitch type, humidity, dew).
- The engine handles strike rotation, wides and no-balls as illegal deliveries, free hits, and the end of an innings at 10 wickets, 120 legal balls or a successful chase.
- Simplifications: the only dismissals are caught and, on a free hit, run out.

## Life of a ball

```mermaid
sequenceDiagram
    participant S as Simulator
    participant DB as PostgreSQL
    participant B as Event bus
    participant C as Clients
    participant L as LLM

    S->>DB: BEGIN, lock match row
    S->>DB: advance cursor, last_seq + 1, insert ball
    S->>DB: score predictions if the over ended
    S->>DB: COMMIT
    S->>B: publish ball
    B->>C: ball
    S-)L: commentary request (if wanted)
    L--)S: line
    S->>DB: update commentary (if it passes the check)
    S->>B: publish commentary
    B->>C: commentary
```

- The timer fires every `BALL_MS` (2.5 s). Only the instance holding `pg_try_advisory_lock` steps the match.
- A ball is published only after its transaction commits.
- Commentary and summaries run after the publish and are not awaited, so a slow LLM does not delay the next ball.
- Tick errors back off exponentially up to 30 s. A paused match resumes after 30 s.
- A `step` action calls the same function directly, on whichever instance received the request.

## Realtime and replay

**Server, on connect** (`server/ws-client.ts`):

1. Subscribe to the bus and buffer incoming events.
2. Query balls with `seq > since`.
3. Send them, then flush the buffer, skipping balls already sent.
4. Send `hb` and switch to live.

Subscribing before querying closes the window in which a ball could be missed.

**Client** (`lib/hooks/use-match-ws.ts`):

- Loads a snapshot over HTTP, then opens a socket with `since=lastSeq`.
- Reconnects with exponential backoff (up to 15 s) plus jitter, and retries at once when the browser comes online or the tab becomes visible.
- Ignores duplicate balls. A gap in `seq`, or a heartbeat ahead of `lastSeq`, closes the socket so replay can fill it.
- If a replay itself starts with a gap, the older balls were pruned, so the client reloads the snapshot.
- Replay carries balls only. Chat, summary, title and conditions are refetched after a reconnect; title and conditions also refresh when a new cycle starts.

**Limits:** ping and `hb` every 25 s, sockets with more than 1 MB buffered are terminated, and incoming frames are capped at 1 KB.

## Running several instances

```mermaid
flowchart LR
    A["Instance A<br/>(leader)"] -- publish --> R[("Redis")]
    R -- relay --> B["Instance B"]
    A --> FA["A's clients"]
    B --> FB["B's clients"]
```

- Point every instance at the same database and set `REDIS_URL` on each.
- An instance delivers to its own sockets directly, then publishes with its instance id and ignores its own echo.
- If Redis drops, local delivery continues and the bridge reconnects with backoff. Clients elsewhere catch up through replay when a later ball or heartbeat reveals the gap.
- `REDIS_URL` relays events only. Set the Upstash variables too if rate limits and the `/ask` cache should be shared.

## Predictions

- Placing a pick locks the match row `FOR SHARE`, which conflicts with the ball transaction's `FOR UPDATE`. A pick and the over's first ball therefore cannot interleave.
- Any over from 1 to 20 is accepted if it has no ball yet. The UI offers the next one.
- The primary key allows one pick per user per over.
- An over is scored inside the ball's transaction, on its sixth legal ball or when the innings ends. An over that is never bowled stays unscored.

## AI and guardrails

**Commentary.** Every ball is stored with a line built from its own facts. In cycle 1 that line is read from `data/commentary.json` (currently identical to the template output). An LLM line replaces a ball's line only if each number written in digits appears in the ball's facts. See `LIVE_AI_COMMENTARY` in the README.

**Only while watched.** Clients report page visibility over the socket. A report counts for 30 s, renewed by each pong, and is shared across instances. LLM commentary and summary sentences are skipped when nobody is watching.

**Ask the match.** The LLM only picks one of 8 intents and an optional player name; a keyword router takes over if it fails. Answers are built in code from SQL results or the latest score snapshot, scoped to the current cycle and innings. Unknown intents are refused. Answers are cached for 300 s under the match's `last_seq`, so a new ball invalidates them.

**Innings summary.** Highlights (total, top batter, top bowler) come from SQL. The LLM sentence is used only if its digit numbers are among those values.

**Moderation.** A local word filter runs first. Then OpenAI moderation is used if `OPENAI_API_KEY` is set, otherwise a BLOCK/ALLOW prompt to Groq or Gemini.

**Limits of these checks.** They do not verify names or numbers written as words, and a permitted number can still be used in the wrong sense. AI moderation fails open: if it is unreachable, the local verdict stands.

## Auth and security

- Passwords are salted `scrypt` hashes compared in constant time.
- Tokens are 7-day HS256 JWTs, kept by the client in `localStorage`. `requireUser` and `requireAdmin` check them on the server.
- The role is read from the token, so a role change applies only to tokens issued afterwards. There is no revocation; logout clears the client.
- Rate limits cover chat and `/ask`, not login or signup.
- The WebSocket and read routes are public.
- Remote database connections use TLS without certificate verification (`rejectUnauthorized: false`).
- Seeded accounts exist in every environment; see the README warning.

## Client and PWA

- The match page is one client-rendered screen. On mobile it splits into Live, Predict and Chat tabs, and each panel has its own error boundary.
- Loading, empty and error states are distinct, and panels reserve their size to avoid layout shift.
- The service worker is network-first for `/`, the icon and `GET /api/matches/demo*`, falling back to cache offline.

## Tradeoffs and scaling

- **One process** keeps deployment simple but needs a long-running host with WebSocket support, not serverless functions.
- **Retention:** balls older than the previous 4 cycles are deleted. Users, predictions, chat and summaries are kept indefinitely.
- **Snapshot size:** `balls?since=0` returns every retained ball, up to five matches, on each page load. Limiting it to the current cycle would be an easy saving.
- **At much higher load (for example 100,000 fans):** ball writes stay at one per 2.5 s. The expected pressure points are WebSocket fan-out CPU and bandwidth, then reconnect storms running replay and detail queries against a 10-connection pool. More instances behind Redis and caching the snapshot are the next steps. This has not been load tested at that scale.