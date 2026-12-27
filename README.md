# Krikbuzz Live

Real-time cricket scorecard, over-by-over predictions, moderated fan chat, and AI match Q&A built with a single-process Next.js custom server, WebSockets (`ws`), and PostgreSQL (`pg`).

## Quick Setup
```bash
cp .env.example .env   # set DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
pnpm install
pnpm seed              # applies db/schema.sql and seeds admin, fan, and 'demo' match
pnpm dev               # starts custom server (Next.js + /ws + simulator)
```

### Test Logins (seeded by `pnpm seed`)
- **Admin**: `admin@krikbuzz.local` / `admin12345` (or `ADMIN_EMAIL` / `ADMIN_PASSWORD`)
- **Fan**: `fan@krikbuzz.local` / `fan12345`

## Implemented Features
- **M1 Auth & RBAC**: `scrypt` password hashing, 7-day HS256 JWT (`jose`), server-side `requireUser` / `requireAdmin` guards, `/login` & `/signup`.
- **M2 Simulator & Scorecard**: Pure cricket engine (`lib/cricket/engine.ts`), 3 deterministic 2-innings T20 scripts, 2.5s simulator with 30s auto-resume, transactional `last_seq` allocation, overs counted from `1`.
- **M3 Realtime**: Buffered `/ws?matchId=demo&since=N` replay, 25s ping/pong + `hb` frames, 1 MB `bufferedAmount` backpressure drop, Zustand reconnect with backoff + jitter.
- **M4 Predictions & Chat**: `FOR SHARE` over-locking, 10/3/0 scoring on over completion, leaderboard, 5-msg/10s sliding-window rate limit, Hinglish/English local filter + AI moderation (OpenAI, or Groq/Gemini without an OpenAI key).
- **M5 / G2 AI**: every ball is stored with a line built from its own facts, then replaced by an LLM line if it passes the number-hallucination guard (LLM lines are requested only while someone has the match on screen, to save quota; `LIVE_AI_COMMENTARY=false` turns LLM lines off, `true` also enables them in the first match, which otherwise uses `data/commentary.json`; `tsx scripts/gen-commentary.ts --llm` regenerates that file with an LLM); `/ask` with 8 fixed SQL intents, refusal for unknown questions, and caching; 3-highlight innings summaries.
- **Bonus & G1**: Installable PWA (`app/manifest.ts`, `public/sw.js`) with offline stale indicator; Upstash REST caching (`lib/upstash.ts`) + optional `rediss://` TLS pub/sub (`server/redis-bus.ts`) & `pg_try_advisory_lock`.

## AI Usage Log
- **Design & Coding**: Built phase-by-phase with Antigravity using `Phase/` specs and strict ≤ 100-line modules; all API contracts, cricket rules, and SQL queries verified with Vitest unit & contract tests.
- **Runtime AI**: Groq (`openai/gpt-oss-20b`) primary + Gemini Flash-Lite (`gemini-3.5-flash-lite`) fallback with 1.5–5 s timeouts and zero-key deterministic fallbacks.

## Tests & Verification
```bash
pnpm test:run          # unit & contract tests (Vitest)
pnpm lint              # oxlint
pnpm exec tsc --noEmit # TypeScript check
pnpm build -- --webpack
pnpm load-test         # 50-client WebSocket load test (against running server)
```
