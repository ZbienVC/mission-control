# Mission Control

Zach's personal command center: a single-page Next.js dashboard for tracking
work across projects and running a few AI helpers.

## What's on the page

- **Overview and Kanban board**: tasks across projects, moved between columns
- **Agent Monitor**: status of the coding, research, operations and growth
  agents and what each is working on
- **Daily Memory**: a per-day log of notes and activity
- **Trends**: scans X, Reddit and YouTube for tracked AI/dev keywords, scores
  posts by how fast they gain engagement, flags spikes, and can push spikes to
  Telegram (`/api/trending`, `/api/trending/scan`)
- **R&D Team**: five Claude personas (strategist, engineer, growth, contrarian,
  editor) debate a topic and write a strategy memo (`/api/rd`, `/api/rd/session`)
- **Autonomous tasks**: Claude picks and drafts one task a day for a project and
  can send it to Telegram (`/api/autonomous`)

Task and memory data live in the browser's `localStorage`. The API routes cache
their results as JSON files under `data/` (gitignored).

## Stack

Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4. AI calls go to
the Anthropic API from the server routes only.

## Run locally

```bash
npm install
cp .env.example .env.local   # set AUTH_USER and AUTH_PASS at minimum
npm run dev                  # http://localhost:3001
```

Port 3001 avoids a clash with Splash Signal on 3000. The whole site, API
included, sits behind HTTP Basic auth (`middleware.ts`). If `AUTH_USER` or
`AUTH_PASS` is not set, every request is refused. There is no default login.

## Environment variables

| Name | Needed for |
|---|---|
| `AUTH_USER`, `AUTH_PASS` | Basic auth login (required) |
| `ANTHROPIC_API_KEY` | R&D Team and autonomous tasks |
| `AI_DAILY_CALL_CAP` | Daily limit on Claude calls (optional, default 60) |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Telegram alerts (optional) |
| `X_BEARER_TOKEN` | X trend source (optional) |
| `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET` | Reddit trend source (optional) |
| `YOUTUBE_API_KEY` | YouTube trend source (optional) |

The daily call cap is kept in server memory, so it stops runaway loops and
double clicks, not a determined attacker. Set a monthly spend limit in the
Anthropic console as the real hard stop.

## Tests

```bash
npm test
```

Runs the Basic auth and AI guard tests with Node's built-in test runner. No
install needed.

## Deploy notes

`vercel.json` schedules `/api/trending/scan` and `/api/autonomous` once a day.
As written those jobs do not succeed on Vercel: Vercel sends cron requests as
`GET` while both routes only accept `POST`, the Basic auth check answers them
with 401, and Vercel's file system is read-only outside `/tmp`, so the JSON
caches in `data/` cannot be written. It works as a local tool today.
