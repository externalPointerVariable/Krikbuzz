# Architecture — Krikbuzz Live

```
Browser (Next.js App Router + Zustand + PWA service worker)
   │  HTTPS /api/*                 WSS /ws?matchId=demo&since=N
   ▼                                  ▼
Single Node process (server.ts)
   ├── Next.js request handler (/api/*, pages)
   ├── WebSocket hub (server/ws-hub.ts, server/ws-client.ts)
   ├── Match event bus (server/bus.ts ──► optional Redis pub/sub, server/redis-bus.ts)
   └── Simulator (server/simulator.ts, one leader via pg_try_advisory_lock)
          │
          ├──► PostgreSQL (users, matches, balls, predictions, chat_messages, innings_summaries)
          ├──► Upstash Redis REST (/ask cache and rate limits, in-memory fallback)
          └──► LLM: Groq, then Gemini (lib/llm.ts)
```

## Life of a ball

1. The leader's simulator calls `stepMatch` (`server/ball-repo.ts`) every `BALL_MS` (2.5 s by default).
2. One transaction locks the match row, resolves the next delivery, increments `matches.last_seq`, inserts the ball with a commentary line, scores predictions if the over ended, and prunes old balls.
3. After `COMMIT`, the ball is published on the bus and every socket for that match sends it.
4. LLM commentary and innings summaries run after the publish and arrive later as `commentary` and `summary` events, so they never delay a ball.

Outcomes are deterministic: the cricket engine (`lib/cricket/`) is seeded by script, innings and cycle. Three fixtures rotate, and each new match is a new `cycle`.

## Realtime and replay

- **Server:** on connect, the socket subscribes to the bus first and buffers events while the replay query runs. It then sends the replay, flushes the buffer and goes live. `maxSent` lives as long as the socket, so a ball at or below it is never sent twice.
- **Client** (`lib/hooks/use-match-ws.ts`): loads a snapshot, then opens one socket with `since=lastSeq`. A dropped socket reconnects with exponential backoff and jitter, and replays only the missed balls.
- **Gaps:** a gap in `seq` closes the socket so the replay fills it. If the replay itself starts with a gap, the missed balls have been pruned, and the client reloads the snapshot instead.
- **What replay does not carry:** chat, summary, title and conditions are refetched after a reconnect. Title and conditions are also refetched when a new match starts.
- **Limits:** 25 s ping and `hb` frames carrying the latest `seq`, a 1 MB `bufferedAmount` cut-off for slow clients, and a 1 KB cap on incoming frames. Malformed frames close that socket only.

## Running more than one instance

Set `REDIS_URL` on every instance. Each one always delivers to its own sockets directly and publishes to Redis tagged with its id; the others deliver it and the sender ignores its own echo. If Redis drops, the leader's fans are unaffected, both Redis connections are reopened with backoff, and fans on other instances recover the missed balls through replay. The advisory lock keeps exactly one simulator running.

## Predictions

`POST /predictions` takes the match row `FOR SHARE` and rejects an over that already has a ball. The primary key `(match_id, cycle, innings, over_no, user_id)` allows one pick per fan per over (409 otherwise). An over is scored in the ball's own transaction, on its sixth legal ball or when the innings ends: 10 points for the right bucket, 3 for the one next to it.

## AI and its guardrails

- **Commentary:** every ball is stored with a line built from its own facts. For cycle 1 this is the matching entry in `data/commentary.json`; that file currently holds the same template text, not LLM output. An LLM line replaces it only if every number in it appears in the ball's facts. `LIVE_AI_COMMENTARY=true` also does this in cycle 1, and `false` turns live LLM lines off.
- **Only while someone is watching:** the match runs all day, so LLM commentary and summary sentences are requested only while a fan has the page on screen. Each page reports its visibility over the WebSocket, and that counts for 30 s, renewed by every answered ping. Instances share it over Redis, because the one running the match may have no fans of its own. Balls and innings nobody watched keep their template text.
- **Ask the match:** the LLM only picks an intent and a player name. Fixed SQL computes every number, and unknown questions or players get a refusal. Without an LLM, keywords and the squad lists choose the intent.
- **Innings summary:** highlights come from SQL; the LLM sentence is dropped if it contains any other number.
- **Moderation:** a local English and Hinglish filter runs first, then OpenAI moderation if `OPENAI_API_KEY` is set, otherwise a BLOCK/ALLOW check by Groq or Gemini. If the AI check is unavailable, the local verdict stands.

## Auth

Passwords use `scrypt`; sessions are 7-day HS256 JWTs. `requireUser` and `requireAdmin` enforce roles on the server, and signup always creates a `fan`. In production the server refuses to start without `JWT_SECRET`.

## UI rules

- **No layout shift:** loading states use the same boxes as loaded content. The leaderboard (`h-64`), chat, commentary and summary have fixed heights and scroll inside. Numbers that start as "–" use `FixedNumber`, which reserves their width.
- **Loading, empty and error are separate states:** "No messages yet" appears only after a successful load.
- **Fonts** (`next/font`, self-hosted, metric-matched fallbacks): Barlow for UI text, Barlow Condensed for headings and scores, Manrope for commentary, JetBrains Mono for ball numbers and leaderboard figures.
- **Flags** are inline SVGs (`components/match/team-flag.tsx`). A new team in `rosters.ts` needs an entry there; a test checks this.

## Tradeoffs

- **Retention:** balls more than 4 cycles behind the current one are pruned to bound free-tier storage. Users, predictions, chat and summaries are kept.
- **What breaks first at 100,000 fans:** not database writes, which stay at one ball every 2.5 s. It is WebSocket fan-out CPU and bandwidth, then reconnect storms, when every client runs a replay query and refetches details against a 10-connection pool. Delta replay, jittered backoff, the slow-client cut-off and more instances behind Redis push that limit back; caching the snapshot and details would be the next step.
