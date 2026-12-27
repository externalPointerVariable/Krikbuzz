# Krikbuzz Live

A real-time cricket match centre: live scorecard and ball-by-ball commentary, over-by-over predictions with a leaderboard, moderated fan chat, and an "Ask the match" assistant. A built-in simulator plays an always-on T20 match with id `demo`.

It runs as one Node process (Next.js custom server, `ws` WebSocket hub and simulator) backed by PostgreSQL. LLM and Redis services are optional.

See [ARCHITECTURE.md](ARCHITECTURE.md) for how it works, and [PROBLEM.md](PROBLEM.md) for the brief it was built against.

## Features

- **Live match:** score, wickets, overs, run rate, target and required rate, batter and bowler figures, last 10 balls, venue conditions, and the 8 most recent commentary lines.
- **Realtime:** WebSocket fan-out with replay from the last sequence number after a disconnect.
- **Predictions:** pick `0-5`, `6-10` or `11+` runs for an over before it starts. 10 points for the right bucket, 3 for an adjacent one.
- **Fan chat:** 5 messages per 10 seconds, with a local English/Hinglish filter and an optional AI check.
- **Ask the match:** answers about the current innings from stored data, and refuses what it cannot answer.
- **AI commentary and innings summaries:** optional, with a check that rejects numbers not found in the data.
- **Roles:** `fan` and `admin`. Admins get start, pause, step and reset controls on the scorecard.
- **PWA:** installable, with a cached scorecard and a stale indicator when offline.

## Tech stack

| Area | Used |
| :--- | :--- |
| Web | Next.js 16 (App Router), React 19, Tailwind CSS 4, shadcn/ui, Base UI |
| Client state and forms | Zustand, React Hook Form, Zod |
| Server | Node custom server, `ws` |
| Data | PostgreSQL, Drizzle ORM, `pg` |
| Auth | `scrypt` password hashes, HS256 JWT (`jose`) |
| AI | Groq, with Gemini as fallback; OpenAI moderation |
| Optional scaling | Redis pub/sub, Upstash Redis REST |
| Tooling | TypeScript, Vitest, oxlint, oxfmt, pnpm |

## Getting started

### Prerequisites

- Node.js 22.12 or newer
- pnpm (the version is pinned in `package.json`)
- PostgreSQL

### Run locally

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create a `.env` file in the project root:

   ```bash
   DATABASE_URL=postgresql://postgres:password@localhost:5432/krikbuzz
   JWT_SECRET=replace-with-a-long-random-string
   ```

   The database itself must already exist (for example, `createdb krikbuzz`).

3. Start the app:

   ```bash
   pnpm dev
   ```

4. Open <http://localhost:3000>.

On startup the server applies `db/schema.sql` and inserts any missing seed users and the `demo` match, so `pnpm seed` is only needed to prepare a database without starting the app.

On a fresh database the match starts paused and **resumes by itself after about 30 seconds**. An admin can press **start** to begin sooner.

### Seeded accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@krikbuzz.local` | `admin12345` |
| Fan | `fan@krikbuzz.local` | `fan12345` |

`ADMIN_EMAIL` and `ADMIN_PASSWORD` override the admin defaults.

> **Before deploying publicly:** these accounts are created on every startup, in production too. Set `ADMIN_PASSWORD` before the first start. Changing it later does not update an existing account, and the fan account's password is fixed in the code.

## Configuration

Only `DATABASE_URL` is required in development. Production also requires `JWT_SECRET`.

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `DATABASE_URL` | none | PostgreSQL connection string. TLS is used for non-local hosts. |
| `JWT_SECRET` | insecure dev value | Signs session tokens. |
| `ADMIN_EMAIL` | `admin@krikbuzz.local` | Seeded admin email. |
| `ADMIN_PASSWORD` | `admin12345` | Seeded admin password. |
| `PORT` | `3000` | HTTP and WebSocket port. |
| `HOSTNAME` | `0.0.0.0` | Bind address. Some container runtimes set this themselves. |
| `BALL_MS` | `2500` | Milliseconds between deliveries. |
| `LIVE_AI_COMMENTARY` | unset | Unset: LLM lines from the second match cycle. `true`: from the first too. `false`: no LLM lines. |
| `GROQ_API_KEY` | none | Primary LLM. |
| `LLM_MODEL` | `openai/gpt-oss-20b` | Groq model name. |
| `GEMINI_API_KEY` | none | Fallback LLM (`gemini-3.5-flash-lite`). |
| `OPENAI_API_KEY` | none | Used only for chat moderation. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | none | Shared rate limits and `/ask` cache. In memory without them. |
| `REDIS_URL` | none | `redis://` or `rediss://` pub/sub between instances. |

Without any LLM key the app still works: commentary and summaries use templates, "Ask the match" routes questions by keyword, and chat uses the local filter (plus OpenAI moderation if that key is set).

## Scripts

| Command | What it does |
| :--- | :--- |
| `pnpm dev` | Development server with WebSocket and simulator |
| `pnpm build` | Production build (downloads Google Fonts) |
| `pnpm start` | Production server |
| `pnpm seed` | Apply the schema and seed data |
| `pnpm test:run` | Run the tests once (`pnpm test` watches) |
| `pnpm lint` / `pnpm lint:fix` | Lint with oxlint |
| `pnpm fmt` / `pnpm fmt:check` | Format with oxfmt |
| `pnpm db:push` | Push the Drizzle schema (the app itself applies `db/schema.sql`) |
| `pnpm load-test` | WebSocket load test against a running server |
| `pnpm exec tsx scripts/gen-commentary.ts [--llm]` | Regenerate `data/commentary.json` |

The load test reads `WS_URL` (default `ws://localhost:3000`), `MATCH_ID`, `CLIENTS` (50) and `DURATION_MS` (15000). It reconnects 10 clients halfway through and exits non-zero on any gap or duplicate.

To type-check a fresh clone, generate the Next.js route types first:

```bash
pnpm exec next typegen
pnpm exec tsc --noEmit
```

## API

Protected routes take `Authorization: Bearer <token>`.

| Method and path | Auth | Body or query | Notes |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | none | | `{ "status": "ok" }`. Does not check the database. |
| `POST /api/auth/signup` | none | `{email, password, name}` | `201 {token, user}`; `409` if the email is taken. Always creates a fan. |
| `POST /api/auth/login` | none | `{email, password}` | `200 {token, user}`; `401` on bad credentials |
| `GET /api/auth/me` | user | | `{user}` |
| `GET /api/matches` | none | | `{matches}` |
| `GET /api/matches/:id` | none | | `{match, latestBall, conditions}` |
| `GET /api/matches/:id/balls` | none | `?since=<seq>` | `{balls}` after `seq` |
| `GET /api/matches/:id/chat` | none | | Last 30 messages |
| `POST /api/matches/:id/chat` | user | `{text}` (1–280) | `201`; `422` blocked; `429` rate limited |
| `POST /api/matches/:id/predictions` | user | `{innings, over, bucket}` | `201`; `409` over started, duplicate or innings finished |
| `GET /api/matches/:id/leaderboard` | none | | Top 50 across all cycles |
| `POST /api/matches/:id/ask` | user | `{question}` (2–200) | `{answer}`; 10 per minute |
| `GET /api/matches/:id/summary` | none | | Latest innings summary, or `null` |
| `POST /api/matches/:id/simulate` | admin | `{action}`: `start`, `pause`, `step`, `reset` | `403` for fans. A pause lasts about 30 seconds before auto-resume on `demo`. |

### WebSocket

Connect to `/ws?matchId=demo&since=<seq>`. No token is needed. Every message is JSON with a `type`:

| `type` | Fields |
| :--- | :--- |
| `ball` | `seq`, `ball` |
| `commentary` | `seq`, `commentary` (replaces that ball's line) |
| `chat` | `message` |
| `summary` | `cycle`, `innings`, `summary`, `highlights` |
| `hb` | `seq` (latest known) |

A client may send its page visibility (`visible` or `hidden`) as plain text. LLM commentary is requested only while at least one client reports `visible`.

## Project layout

```
server.ts      Entry point: Next.js, WebSocket upgrade, simulator
server/        WebSocket hub, event bus, simulator, database repositories
app/           Pages, PWA manifest and /api route handlers
components/    Auth, match and shadcn/ui components
lib/           Cricket engine, auth, LLM, moderation, client stores and hooks
db/            SQL schema and matching Drizzle definitions
data/          Teams, players, stadiums, rules and seeded commentary
scripts/       Seed, load test, commentary generator
tests/         Vitest unit and contract tests
public/        Service worker and static assets
docs/          Local library reference used by coding agents
```

## Known issues

- One test fails on a fresh clone: it compares `lib/env.ts` against `.env.example`, which is not in the repository (`.gitignore` excludes `.env*`).
- Only the `demo` match is simulated automatically.
- Push notifications and voice input from the brief's bonus list are not implemented.

## AI usage log

- **Design and coding:** built phase by phase with Antigravity, working from phase specs, with a target of small modules (about 100 lines) and Vitest unit and contract tests.
- **Runtime AI:** Groq primary and Gemini Flash-Lite fallback, with 1.5–5 s timeouts and deterministic fallbacks when no key is configured.