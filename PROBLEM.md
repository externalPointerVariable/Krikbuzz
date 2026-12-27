# Krikbuzz Live: Real-Time Cricket Match Centre with AI

**Role:** Full Stack Developer

## Overview

India watches cricket on its phone. When a match is on, millions of fans open the same screen at the same second: the score must update in under a second for everyone, a fan who loses network must catch up without missing a ball, and the app should feel alive with commentary, predictions, and chat.

Build **Krikbuzz Live**: a real-time match centre that any fan would keep open through a match.

## Expected Architecture

* **Web client (mobile-first):** Live scoreboard, ball-by-ball feed, predictions, leaderboard, fan chat, and "Ask the match".
* **Backend & Realtime:** API (auth, matches, predictions, chat, ask) and a WebSocket hub that fans out every ball to every connected fan.
* **Ball simulator:** Drives an always-live demo match with id `demo`, emitting at least one ball every 3 seconds, looping forever.
* **Persistence & AI:** Persistent storage for users, balls, predictions, and chat; an LLM for commentary, Q&A, and moderation (e.g., Gemini, Groq, OpenRouter, Bedrock).

## Tech Stack

Any stack is permitted. Suggested:

* **Frontend:** Next.js or React
* **Backend:** Node (Express or NestJS), Python (FastAPI), or Java (Spring Boot)
* **Database:** Postgres or MongoDB
* **Realtime:** `ws`, Socket.IO, or native WebSockets; Redis for pub/sub when scaling out

## Required Contract

Automated tests target this contract:

* `GET /api/health` → `{ "status": "ok" }`
* `POST /api/auth/signup` `{email, password, name}` and `POST /api/auth/login` `{email, password}` → `{ "token": "...", "user": {...} }` (Bearer token auth)
* `GET /api/matches`
* `GET /api/matches/:id/balls?since=<seq>` → `{ "balls": [...] }` (every ball after `seq`)
* WebSocket at `/ws?matchId=<id>&since=<seq>` → every ball is a JSON message with `"type": "ball"` and an increasing integer `"seq"`
* `POST /api/matches/:id/predictions` `{innings, over, bucket}` with `bucket` in `0-5`, `6-10`, or `11+`
* `GET /api/matches/:id/leaderboard`
* `POST /api/matches/:id/chat` `{text}`
* `POST /api/matches/:id/ask` `{question}` → `{ "answer": "..." }`
* `POST /api/matches/:id/simulate` (admin only)

## Core Requirements

### Mandatory

* **M1 — Auth and roles:** Sign up and log in; `fan` and `admin` roles enforced on the server.
* **M2 — Live feed:** Every delivery stored with a sequence number; scoreboard with runs, wickets, overs (legal balls only), and run rate, correct to the ball.
* **M3 — Realtime:** WebSocket fan-out to every fan of a match within 1 second; a reconnecting client sends its last `seq` and gets every missed ball, in order, before live ones.
* **M4 — Predictions:** Before each over, fans predict the runs bucket for the next over. Locked when the over starts, one prediction per fan per over, scored after the over (`10` for the right bucket, `3` for the next one), with a live leaderboard.
* **M5 — Fan chat:** Realtime chat per match, rate limit (5 messages per 10 seconds), and AI moderation that blocks abuse (HTTP `422`).
* **M6 — AI:**
  * **(a)** One line of AI commentary for every ball, generated from the ball data only and never blocking the live feed.
  * **(b)** "Ask the match" answers questions like "who is the top scorer?" from stored data, never inventing a number, and refusing what the data cannot answer.
* **M7 — Product quality:** Responsive mobile UI, loading, empty, and error states, plus keyboard and screen-reader basics.

### Good to Have

* **G1:** Scale the WebSocket hub across 2 instances with Redis pub/sub.
* **G2:** AI innings summary with 3 highlights when an innings ends.

### Bonus

* Push notifications for wickets.
* PWA that works offline for the scorecard.
* Voice "Ask the match".

## Evaluation Checklist

| Area | What We Look For | Points |
| :--- | :--- | ---: |
| Auth and roles | Secure auth, roles on the server | 10 |
| Live feed and data model | Sequenced balls, replay, correct scorecard | 12 |
| Realtime | Test with 50 clients on live link: every ball to every client within 1 s; reconnect replay | 20 |
| Predictions and leaderboard | Locking, scoring, no double predictions | 15 |
| Fan chat | Realtime, rate limit, AI moderation | 10 |
| AI features | Grounded commentary and answers, guardrails | 18 |
| Engineering | Contract tests, unit tests, docs, commits, UX | 15 |
| Bonus | Any bonus feature, working live | +30 |

## Walkthrough Topics

Be prepared to discuss:

1. How a reconnecting fan gets missed balls.
2. How you stop the AI from inventing stats.
3. What breaks first at 100,000 fans.