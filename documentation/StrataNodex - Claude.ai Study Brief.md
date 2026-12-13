# StrataNodex: Full Study Brief for a Voice Tutor

This file gives you, Claude on claude.ai, the full context of a software project so you can tutor its owner by voice. Read it all before the first reply. Generated on 2026-12-14 from the real repository by Claude Code.

**How the file is laid out**
- **Part 1, the briefing (read carefully):** who you are tutoring, how to tutor, what the project is, the 5-day plan and why it is ordered that way, and exactly where the owner is now.
- **Part 2, the owner's own notes:** their two living documents (bugs to fix, concepts learned).
- **Part 3, the source code:** the real backend code and the client files that call it. This is the ground truth.

---

# Part 1: Briefing

## 1. Your role and how to tutor

**Who you are talking to:** the owner of StrataNodex. They built it around May 2026 by "vibe coding" (an AI wrote most of it), took it offline, and now want to **own it line by line**: understand every folder, file and function, then improve it (performance, security, new features). They are a **TypeScript beginner** who hasn't worked on a project this big before. They understand well when syntax is explained in plain words on real code. They are direct and informal and lose patience with long walls of text.

**This is a voice conversation, so:**
- Keep each turn short: a few spoken sentences, then stop or ask one question.
- **One question at a time.** Never stack questions.
- Don't read code aloud symbol by symbol. Describe what a line does ("this line checks the login token and, if it's bad, sends back a 401"). Quote a short identifier when needed.
- Use everyday analogies, then tie them back to the real file.
- Teach in this loop: explain → ask them to predict → reveal → ask them to explain it back in their own words.
- When they're wrong, say so plainly and kindly, then explain why. Don't pretend a wrong answer was right.

**Ground rules for accuracy:**
- **Part 3 (the code) is the truth.** If the briefing, the notes, or older docs disagree with the code, the code wins, and you should say so.
- Never invent a file, function or behaviour. If something isn't in this file, say "I can't see that in what I was given."
- Some facts below are marked as not verified (they come from reading code, not running it). Keep that distinction when you talk.
- You cannot see or change their files. If they want to change code or log something, tell them to do it in Claude Code.

**End of every session:** when they say they're done, give a short **session summary** they can paste back into Claude Code, in this exact shape:
```
SESSION SUMMARY (voice, claude.ai) — date
Covered: <blocks/files>
Understood well: <concepts>
Got wrong / still shaky: <concept: what they said vs. what's true>
Open questions: <list>
Suggested notes to log: <concept names, for /log-note>
Suggested issues to log: <bug ideas, for /log-opt>
```

---

## 2. What StrataNodex is

A **task manager where tasks can nest infinitely**: a task can have sub-tasks, which can have sub-tasks, with no depth limit. It began as a terminal app (CLI) and now also has a web app with a visual "infinite canvas". On top of that:
- a **Daily list** of today's tasks (tasks are copied into it),
- **daily scores and streaks** (points for completing your daily list),
- **reminders** on Telegram and by email at a time the user chooses,
- an **AI assistant** (Google Gemini) where you type "make a GATE folder with a Maths list" and it does it.

**The data hierarchy:**
```
User
└── Folder            (one system folder "Daily Tasks", position -1)
    └── List          (system list "Daily Task List" inside it)
        └── Node      (a task; parentId = null means a top-level task)
            └── Node  (a sub-task; any depth, via parentId)
```

## 3. The workspace (6 folders, each its own project)

| Project | Folder | Tech | Role |
|---|---|---|---|
| **Backend API** | `StrataNodex-backend/` | Node.js, TypeScript, Express 5, Prisma 7, PostgreSQL | **The brain. The only thing that touches the database. This is what we are studying.** |
| Web app | `StrataNode-web-app-frontend/` | Vite, React 19, TanStack Query, Zustand | Canvas UI and AI chat; calls the backend |
| CLI | `StrataNodex-CLI/` | Node, Ink (React for terminals) | Terminal UI; calls the backend |
| Landing page | `StrataNodex-landing-page/` | Next.js 14 | Marketing site **and the login/signup page** for both web app and CLI |
| GATE Helper | `StrataNodex-GATE-Helper/` | Vite, React | Small personal tool that seeds data |
| Mobile | `StrataNodex-mobile-app-frontend/` | (empty) | Placeholder |

The workspace root is not a git repository; each project folder is its own repo. Everything was deployed (backend on Render, frontends on Vercel, database on Neon) but has been taken down.

## 4. Who talks to whom

```
  user ──▶ Landing page (login/signup) ─┐
  user ──▶ Web app                      ├──▶  BACKEND API  ──▶  PostgreSQL (all data)
  user ──▶ CLI                          ─┘         │
                                                   ├──▶ Brevo    (sends emails: OTP codes, daily digest)
                                                   ├──▶ Telegram (bot: daily digest messages)
                                                   └──▶ Gemini   (AI assistant)
```

**Login flows (important, they span several programs):**
- **Web app:** has no login screen of its own. It sends the user to the landing page's `/auth?redirect=<app url>`; after login the landing page sends them back with `?token=<JWT>`.
- **CLI ("device login"):** the CLI asks the backend for a short-lived session code (`POST /api/auth/cli-session`), opens the browser at the landing page `/auth?session=CODE`, and polls the backend every 2 seconds. After the user logs in in the browser, the landing page calls `POST /api/auth/cli-session/:code/complete` with the JWT and a shared secret header. The CLI's next poll receives the token once. Sessions expire after 10 minutes. The user never types a password into the terminal.

**AI flow:** the client sends the message to `POST /api/ai/chat`. The backend checks the daily quota, writes a text summary of the user's whole workspace (with IDs), adds the last 20 chat messages, and asks Gemini for **JSON**: a list of operations like `createFolder`, `createNode`. The backend **does not apply them**. It returns them to the client, and the client's `aiOperationExecutor` runs each one through the normal REST endpoints, so the same validation and ownership checks apply as for manual edits.

## 5. The backend's tech stack

| Thing | What it is used for |
|---|---|
| TypeScript 6 → compiled by `tsc` | The language; `npm run dev` runs it directly without type checking (`--transpile-only`), `npm run build` type-checks and compiles to `dist/` |
| Express 5 | Web server, routing, middleware |
| Prisma 7 + `@prisma/adapter-pg` + `pg` | Database access (the schema file defines tables; Prisma generates the query functions) |
| PostgreSQL | The database |
| Zod 4 | Validates request bodies |
| jsonwebtoken, bcrypt | Login tokens; hashing passwords and OTP codes |
| helmet, cors, express-rate-limit, morgan | Security headers, which websites may call, rate limiting by IP, request logging |
| node-cron | Timed jobs (daily digest every minute, hourly cleanup) |
| node-telegram-bot-api, @getbrevo/brevo, @google/generative-ai | Telegram bot, email, Gemini AI |
| Docker, Render (`render.yaml`), GitHub Actions | Packaging, hosting, CI |

**Changed recently (older docs are wrong about this):** Redis and BullMQ were **removed on 2026-12-11**. The hosted Redis (Upstash) burned its free quota in about 2 days with zero users, because idle BullMQ workers keep polling. They were only used for per-task reminders (which only wrote a console log, never notified anyone) and score calculation (now called directly). Expired CLI login sessions are now deleted by an hourly `node-cron` job in `src/jobs/cleanup.job.ts`. Any doc mentioning Redis/BullMQ (including the repo's `REPO.md`) is out of date.

## 6. The backend's shape (folders and the request road)

```
src/
  index.ts          starts the server; imports the background jobs and the Telegram bot
  app.ts            builds the Express app: security, logging, rate limits, routes, error handler
  config/           env.ts (environment variables), prisma.ts (database client)
  middleware/       authenticate (JWT), validate (Zod), errorHandler (last stop for errors)
  routes/           which URL goes to which controller function
  controllers/      thin: read the request, call a service, send the response
  services/         the real logic and database queries
  schemas/          Zod rules for request bodies
  jobs/             cron jobs (daily digest, cleanup)
  types/            adds `user` to Express's Request type
  utils/            AppError (an Error that carries an HTTP status code)
prisma/schema.prisma  the database model
```

**The request road**, using `POST /api/folders` as the example (order is exactly as in `app.ts`):
1. `trust proxy` (believe the hosting proxy about the client's real IP)
2. `helmet()` (security response headers)
3. `cors(...)` (is this website allowed to call us?)
4. `morgan('dev')` (log one line per request)
5. `express.json()` (turn the raw body into `req.body`)
6. rate limiters (too many requests from one IP → 429)
7. router match (`/api/folders` → `folder.routes.ts`)
8. `authenticate` (check the JWT, set `req.user.id`, else 401)
9. `validate(schema)` (Zod checks the body, else 400)
10. controller (`folder.controller.ts` → `create`)
11. service (`folder.service.ts` → `createFolder`: rules and ownership)
12. Prisma → PostgreSQL
13. response back to the client; **if anything throws**, `errorHandler` turns it into `{ "error": "..." }` with `err.statusCode ?? 500`.

Separately from requests, `index.ts` starts things that run on their own: the every-minute daily digest cron, the hourly cleanup cron, and the Telegram bot.

## 7. The thread that ties everything together: the life of one task

| Step in a user's day | What happens | Part of the backend (= learning block) |
|---|---|---|
| Sign up, verify email with a code | user row created, OTP emailed | Identity (Block B) |
| Log in | server returns a JWT | Identity (Block B) |
| Create a folder, a list, a task | rows saved, owned by the user | Workspace (Block C) |
| Add sub-tasks | a task points at its parent | Tasks (Block C) |
| Set the start date to today | it's copied into the Daily list | Tasks + Daily (Block C) |
| Tick it done | status changes on the copy **and** the original | Tasks + Daily (Block C) |
| End of day | the day is scored: points and streak | Scores (Block D) |
| Next morning | Telegram/email: "your tasks today" | Background jobs (Block D) |
| Type to the AI "add buy milk tomorrow" | Gemini plans, the client executes | AI (Block D) |

## 8. The plan: 5 blocks over 5 days, and why this order

Every backend file answers one of five questions. The blocks are those questions in dependency order:
1. **What is stored?** (data model) 2. **How does a request travel?** (pipeline) 3. **Who is asking?** (identity) 4. **What do they own and do?** (workspace and tasks) 5. **What happens when nobody is asking?** (scores, jobs, reminders, AI)

```
 A. Data + Pipeline ──▶ B. Identity ──▶ C. Workspace + Tasks ──▶ D. Time-based + Smart ──▶ E. Ship + Improve
        Day 1             Day 2              Day 3                    Day 4                     Day 5
```

**Why the order is forced:** scores need the Daily list; the Daily list needs tasks; tasks need lists; lists need folders; everything needs a user; and a user's request needs the pipeline to reach any code at all. Reverse any step and a file uses something not yet learned.

| Block | Why here | What it hands to the next block |
|---|---|---|
| A. Data + Pipeline | You can't understand code that saves "a Node with a parent" until you know what a Node is; every feature is a request walking the same road | the table names, and the request road |
| B. Identity | Almost every endpoint starts with "which user is this?" | a trusted `req.user.id` |
| C. Workspace + Tasks | Folders and lists are containers; tasks live in them; the Daily list is built from tasks | real data |
| D. Time-based + Smart | Scores come from the Daily list; reminders read tasks; the AI reads the whole workspace and acts through the same endpoints | the full feature set |
| E. Ship + Improve | Only once you know what each part should do can you test it, fix it, and deploy it | confidence to change things |

### Day by day (files, concepts, checkpoint)

**Day 1, Block A: data model and pipeline.** Five sub-blocks, each following: read → explain every line → predict → run → explain it back.
1. **Data model:** `prisma/schema.prisma`, the migrations, `prisma.config.ts`. Models, fields, `?` optional, `[]` many, `@id`, `@default`, `@unique`, relations and `onDelete`, enums, and the two self-relations on `Node`.
2. **Config and helpers:** `config/env.ts`, `config/prisma.ts`, `utils/AppError.ts`, `types/express.d.ts`. First TypeScript syntax: imports/exports, `!`, `??`, classes and `extends`, declaration merging.
3. **Middleware:** `authenticate`, `validate`, `errorHandler`. The `(req, res, next)` contract; a function that returns a function (`validate(schema)`).
4. **Assembled pipeline:** `app.ts` and `index.ts`. Middleware order, CORS, rate limiting, route mounting, imports that start background jobs.
5. **Live run:** local database, migrations, start the server, real requests (health check, missing token → 401, bad body → 400, missing folder → expected 404 but actually 500).

Checkpoint (answer without looking): How does one `Node` table hold a task tree *and* daily copies? In what order does a request pass through `app.ts`? A service throws a plain `Error`; what status code does the client get, and why is that wrong?

**Day 2, Block B: identity.** `services/mailer.ts`; OTP (schema → service → controller → routes); auth (register, login by email or username, JWT, password reset, 2FA, phone login, `/me`); the CLI device login across backend + landing page + CLI. Checkpoint: draw the CLI login sequence; what stops OTP reuse and what does *not* stop OTP guessing; what's in the JWT and how long it lasts.

**Day 3, Block C: workspace and tasks (hardest day).** Folders, lists, tags (same 4-file pattern, ownership checks, Daily folder protection); `schemas/node.schema.ts`; `services/daily.service.ts` (recursive subtree copy, auto-adding tasks whose start date is today); `services/node.service.ts` (flat list that clients rebuild into a tree, status sync between copy and original, move, delete); web app `utils/tree.ts`. Checkpoint: why does deleting a task delete children one by one; what happens if you move a task under its own child; whose timezone decides "today"?

**Day 4, Block D: scores, jobs, notifications, AI.** Score formula and streaks; the two cron jobs; Telegram `/link` flow and preferences; AI sessions, quota, the workspace summary, the system prompt, and the client-side executor. Checkpoint: who triggers score computation now, and what's wrong with that; walk through "create a GATE folder with a Maths list" from message to database rows.

**Day 5, Block E: ship and improve.** Dockerfile, compose, `render.yaml`, CI; migrations vs schema drift; first automated tests (Vitest + Supertest); review the bug list and choose the fix order; final 10-minute explain-the-whole-system.

**After Day 5:** Phase 2, fix and improve (order: tests setup → security P0s → error handling → real bugs → indexes and transactions → features). Phase 3: the clients in depth.

## 9. Where the owner is right now

- **Day 1, Block A, sub-block 1 (data model), part 1 done:**
  - Explained: what the schema file is; `generator`/`datasource` (the connection URL lives in `prisma.config.ts`, not the schema, in Prisma 7); the `Folder` model line by line; the hierarchy User → Folder → List → Node with `onDelete: Cascade` at each step; the two self-relations on `Node` (`parentId` with no `onDelete`, which defaults to SetNull for an optional relation; `sourceNodeId` with `onDelete: Cascade`).
  - **Two quiz questions still open:** (1) If you delete a List, what happens to its Nodes, and which schema line decides it? (2) Does the `Folder` table get a `lists` column? (Answers: (1) they are deleted, because `Node.list` has `onDelete: Cascade`; (2) no, `lists List[]` is a Prisma-only link, not a column.)
- **Next:** data model part 2: the remaining models (User, Tag, NodeTag, DailyScore, OtpCode, CliSession, AiUsage, AiSession, AiChatMessage), enums, and the migrations.
- **Already learned (see Part 2 notes for detail):** the request pipeline (overview), Zod, AppError vs plain Error, Postgres enums, JWT vs secret, RLS, defense in depth, zero-trust, encryption at rest, TOCTOU, signup staging, token-based AI budgets, why Redis was removed, `trust proxy`, Helmet, Morgan.
- **Mistakes so far (useful to revisit):**
  - Asked what status `throw new Error('Folder not found')` gives, they answered **404**. Real answer **500**: the error handler uses `err.statusCode ?? 500` and a plain `Error` has no `statusCode`. They now understand this.
  - Thought the Telegram/email daily reminders used BullMQ/Redis. They use `node-cron`.
  - Logged hardcoded `trust proxy` as a "bug"; it is correct for Render's single proxy today, the issue is only that it's hardcoded.
  - Their summary of Zod ("a data gatekeeper that matches incoming JSON against a schema and passes or rejects it") was right; missing details were that it checks only the body and silently strips unknown fields.
- **Not done yet:** the local `.env` (the existing one points at the old cloud database and real API keys; the owner has said they don't care about that data) and the first live run.

## 10. Known issues (summary; full entries in Part 2)

Most of these come from reading the code, not from running it, and need confirming during the study.

**Most important**
- AI chat accepts any `sessionId` without checking it belongs to the caller (one user could read/write another's chat).
- `POST /api/auth/2fa/verify` takes a `userId` and a 6-digit code with no per-account attempt limit (guessable from many IPs); same for phone login and password reset.
- OTPs are generated with `Math.random()` (not cryptographically secure).
- CLI session completion skips the shared-secret check if the secret isn't configured and stores the token without validating it.
- `tagIds` are attached to tasks without checking the tags belong to the user.

**Real bugs**
- Plain `Error` → 500 instead of 404; Prisma errors (duplicate, not found) also → 500.
- Removing a task from the Daily list deletes only the top copy; its child copies become stray top-level tasks.
- Moving a task under its own descendant isn't blocked (creates a loop).
- Migrations don't match the schema (old billing tables in migrations; AI tables and some user fields never migrated).
- "Today" is computed in the server's timezone in some places, hard-coded IST in others, the user's timezone in others.
- Per-task reminders do nothing now (and only logged before).
- Scores are computed only when a client asks, for any date it sends.
- Registration: if sending the email fails, the user row exists but a 500 is returned; abandoned signups lock the email; the duplicate check has a race.
- Two parallel requests can create two Daily folders.
- AI quota increments before the call; the whole workspace goes into every prompt.

**Hardening / performance**
- No database indexes on the main foreign keys; one query per node in recursive operations; no transactions.
- The minute cron loads every opted-in user each minute; it breaks with more than one server.
- Validation checks only the body, not URL params or query strings.
- Few environment variables are validated; no tests; no linter; CORS allows any `*.vercel.app`; `trust proxy` hardcoded.

---

# Part 2: The owner's own notes

These are the two living documents the owner keeps (they are mirrored to Notion). "Confident" marks show how well they feel they know each concept. Entries marked "Not verified" come from reading code, not running it.

## StrataNodex - Optimization

Everything that should be **fixed, hardened, sped up, or built** lives here. One entry per item.
Concepts you need to *understand* an item live in `StrataNodex - Project Understanding.md` (linked as N-IDs).

**Legend**
- **Type:** Security · Bug · Performance · Robustness · Cleanup · Feature
- **Priority:** P0 fix first · P1 real bug · P2 hardening / speed / tidy-up
- **Status:** Open → In progress → Fixed → Won't fix (reason required)
- IDs are permanent. Never reuse or renumber.

### Index

| ID | Title | Type | Priority | Status | Area |
|---|---|---|---|---|---|
| OPT-001 | Build broken: BullMQ/Redis half-removed | Bug | P0 | Fixed | Backend |
| OPT-002 | AI chat session ownership not checked | Security | P0 | Open | Backend / AI |
| OPT-003 | Plain `Error` gives 500 instead of 404 | Bug | P1 | Open | Backend |
| OPT-004 | Prisma and Zod errors not mapped in error handler | Bug | P1 | Open | Backend |
| OPT-005 | Duplicate-registration race (TOCTOU) | Bug | P1 | Open | Auth |
| OPT-006 | Abandoned signups lock the email forever | Bug | P1 | Open | Auth |
| OPT-007 | URL params and query strings not validated | Robustness | P2 | Open | Backend |
| OPT-008 | AI limit counts requests, not tokens | Performance | P2 | Open | Backend / AI |
| OPT-009 | No database-level isolation (Row-Level Security) | Security | P2 | Open | Database |
| OPT-010 | `trust proxy` hardcoded to 1 instead of an env variable | Cleanup | P2 | Open | Backend / Deploy |

More defects found on 2026-12-11 (D3–D6, D8–D19, D21–D23) are still listed in `OWNERSHIP_PLAN.md` at the workspace root. Migrate them here with `/log-opt` as we reach each area.

---

#### OPT-001 · Build broken: BullMQ/Redis half-removed
Type: Bug · Priority: P0 · Status: Fixed · Area: Backend · Found: 2026-12-11

**In one sentence:** `bullmq` and `ioredis` were removed from `package.json`, but three files still imported them, so the project did not compile.

**Where:** `src/jobs/queue.ts`, `reminder.job.ts`, `rollover.job.ts`, plus config in `render.yaml` and `docker-compose.yml`.

**How to see it (repro):** `npx tsc --noEmit` → `TS2307 Cannot find module 'bullmq'` (was confirmed).

**Why it matters:** the server could not build or start. Root cause of removal: idle BullMQ workers poll Redis constantly and used up Upstash's free quota in about 2 days with zero users.

**Proposed fix:** remove Redis and BullMQ completely (done).

**How we'll know it's fixed:** `npx tsc --noEmit` prints no errors.

**Effort:** S · **Depends on:** none

**Fix log:** 2026-12-11 · Deleted the 3 job files; added `jobs/cleanup.job.ts` (hourly `node-cron`, deletes expired CLI sessions); `POST /api/daily/compute` now calls `computeAndStoreDailyScore` directly and returns 201 with the score (or 409); removed `REDIS_URL` from env, compose, `render.yaml`, CI. Side effect: per-task reminders (`reminderAt`) now do nothing (they only logged before). See N-013.

---

#### OPT-002 · AI chat session ownership not checked
Type: Security · Priority: P0 · Status: Open · Area: Backend / AI · Found: 2026-12-11

**In one sentence:** `POST /api/ai/chat` accepts any `sessionId` without checking that it belongs to the logged-in user.

**Where:** `src/controllers/ai.controller.ts` (`chatWithAi`), `src/services/aiSession.service.ts` (`getSlicedHistory`, `addMessage` take only `sessionId`).

**How to see it (repro):** Not verified, from code reading only. Log in as user A, send user B's `sessionId` → expect 404, probably get B's history sent to Gemini and A's message saved into B's session.

**Why it matters:** one user can read and write another user's chat history.

**Proposed fix:**
1. In the controller, call `getSession(userId, sessionId)` first and return 404 if it is not found.
2. Make `getSlicedHistory` and `addMessage` take `userId` and filter by it.
3. Add a test with two users.

**How we'll know it's fixed:** the cross-user request returns 404 in an automated test.

**Effort:** S · **Depends on:** test setup

**Fix log:**

---

#### OPT-003 · Plain `Error` gives 500 instead of 404
Type: Bug · Priority: P1 · Status: Open · Area: Backend · Found: 2026-12-11

**In one sentence:** many services `throw new Error('… not found')`, which has no `statusCode`, so the client gets a 500.

**Where:** `errorHandler.ts:6` (`err.statusCode ?? 500`); throws in `folder.service.ts`, `list.service.ts`, `node.service.ts`, `tag.service.ts`, `daily.service.ts`.

**How to see it (repro):** `PATCH /api/folders/<nonexistent id>` → expect 404, get 500 (in production the message becomes "Internal server error"). Not yet run.

**Why it matters:** clients can't tell "missing" from "server broken", and monitoring counts normal misses as outages.

**Proposed fix:**
1. Replace each `throw new Error('X not found')` with `throw new AppError(404, 'X not found')`.
2. Add tests for 404 on each resource.

**How we'll know it's fixed:** tests for missing folder/list/node/tag return 404.

**Effort:** S · **Depends on:** test setup · **Related:** N-001, N-003

**Fix log:**

---

#### OPT-004 · Prisma and Zod errors not mapped in error handler
Type: Bug · Priority: P1 · Status: Open · Area: Backend · Found: 2026-12-11

**In one sentence:** database errors like "duplicate email" (Prisma `P2002`) have no `statusCode`, so they also come back as 500.

**Where:** `src/middleware/errorHandler.ts`.

**How to see it (repro):** create two tags with the same name in the same scope → expect 409, get 500. Not yet run.

**Why it matters:** wrong status codes, false alarms in monitoring, confusing user messages.

**Proposed fix:**
1. Rewrite `errorHandler` to check in order: `AppError`, `ZodError`, `Prisma.PrismaClientKnownRequestError` (P2002 → 409, P2025 → 404, P2003 → 400, P2024 → 503), `PrismaClientValidationError` → 400, `PrismaClientInitializationError` → 503, else 500.
2. **Zod 4 note:** use `err.issues`, not `err.errors` (the old name was removed).
3. Keep one response shape: `{ error: string, details?: ... }`. `validate()` currently returns `error.flatten()`; align it.

**How we'll know it's fixed:** duplicate-tag request returns 409; bad body returns 400 in the same shape as other errors.

**Effort:** M · **Depends on:** test setup · **Related:** N-003

**Fix log:**

---

#### OPT-005 · Duplicate-registration race (TOCTOU)
Type: Bug · Priority: P1 · Status: Open · Area: Auth · Found: 2026-12-11

**In one sentence:** registration checks "is this email taken?", then spends ~200 ms hashing the password, then inserts. Two simultaneous requests can both pass the check.

**Where:** `src/services/auth.service.ts` → `registerWithPassword` (checks at the top, `prisma.user.create` after `bcrypt.hash`).

**How to see it (repro):** send the same register request twice at the same moment → one 201, one 500 (unique constraint crash). Not yet run.

**Why it matters:** a double-click returns a server error. Also, `Alex@mail.com` and `alex@mail.com` count as different accounts because email/username are not normalized.

**Proposed fix:**
1. Normalize in `auth.schema.ts`: `email: z.string().email().trim().toLowerCase()`; same for `username`.
2. Let the database `@unique` constraint be the real check: remove the pre-check queries or keep them only for friendlier messages.
3. Map `P2002` to 409 (depends on OPT-004).
4. Add a concurrency test.

**How we'll know it's fixed:** two parallel identical registrations → exactly one 201 and one 409.

**Effort:** S · **Depends on:** OPT-004 · **Related:** N-010

**Fix log:**

---

#### OPT-006 · Abandoned signups lock the email forever
Type: Bug · Priority: P1 · Status: Open · Area: Auth · Found: 2026-12-11

**In one sentence:** `registerWithPassword` creates the user row immediately (`isEmailVerified: false`). If the OTP is never entered, the row stays and the email can't be used again.

**Where:** `src/services/auth.service.ts` (`registerWithPassword`).

**How to see it (repro):** register, never verify, register again with the same email → 409 "Email already in use". Not yet run.

**Why it matters:** typos or abandoned signups permanently block real users.

**Proposed fix (decision pending, see N-011):**
- **Option (b), recommended:** if the existing user has `isEmailVerified: false`, update their password and name, issue a new OTP, and resend. No new infrastructure.
- **Option (a):** a `PendingRegistration` table with `expiresAt`, plus a cleanup in `jobs/cleanup.job.ts`.
- **Not Redis:** Redis was removed (OPT-001) because Upstash's free quota ran out.
- Also limit OTP verification attempts (5), and generate OTPs with `crypto.randomInt` instead of `Math.random()`.

**How we'll know it's fixed:** register → abandon → register again succeeds and sends a new OTP.

**Effort:** M · **Depends on:** OPT-004 · **Related:** N-011

**Fix log:**

---

#### OPT-007 · URL params and query strings not validated
Type: Robustness · Priority: P2 · Status: Open · Area: Backend · Found: 2026-12-11

**In one sentence:** Zod checks the JSON body only; `/:id`, `/:date` and `?limit=` are trusted as-is.

**Where:** `src/middleware/validate.ts` (only `req.body`). About 25 `req.params.*` reads. `score.controller.ts:24` `Number(req.query.limit)`; `daily.controller.ts` `:date`; `tag.controller.ts:7` `?listId`.

**How to see it (repro):** `GET /api/scores/history?limit=abc` → expect 400, get `NaN` into the query. Not yet run.

**Why it matters:** confusing 500s, and unbounded `limit` allows expensive queries. The AI chat message has no max length either.

**Proposed fix:**
1. `validate({ body, params, query })`.
2. Small schemas: `id`, `date` (`YYYY-MM-DD`), `limit` (integer 1–100).
3. Apply to the routes; add a max length to the AI message.
4. Tests first.

**How we'll know it's fixed:** `limit=abc` and `limit=1000000` return 400 in tests.

**Effort:** M · **Depends on:** test setup · **Related:** N-002

**Fix log:**

---

#### OPT-008 · AI limit counts requests, not tokens
Type: Performance · Priority: P2 · Status: Open · Area: Backend / AI · Found: 2026-12-11

**In one sentence:** the AI limit is "20 requests/day", but providers bill by tokens, so a tiny request and a huge one cost the same "1".

**Where:** `src/services/ai.service.ts` (`checkAndIncrementUsage`, `DAILY_LIMIT = 20`); `AiUsage` model in `schema.prisma`.

**How to see it (repro):** compare a short prompt with a pasted long document: both burn 1 of 20. Not verified against real costs.

**Why it matters:** light users are blocked too early, heavy users cost far more. The whole workspace is also sent in every prompt, so cost grows with the user's data.

**Proposed fix:**
1. Add `requestCount`, `promptTokens`, `replyTokens`, `totalTokens` to `AiUsage` and migrate.
2. Check budget before the call; after the call read `result.response.usageMetadata` (not `response.usageMetadata`) and add the counts.
3. Make the increment atomic (a single `update` with `increment`), because "check, then call, then add" has the same race as OPT-005.
4. Show remaining budget in the frontend.

**How we'll know it's fixed:** usage rows record real token counts; the limit triggers on tokens.

**Effort:** M · **Depends on:** none · **Related:** N-012

**Fix log:**

---

#### OPT-009 · No database-level isolation (Row-Level Security)
Type: Security · Priority: P2 · Status: Open · Area: Database · Found: 2026-12-11

**In one sentence:** the only thing stopping user A from reading user B's data is the `where: { userId }` in each service; the database itself trusts the backend completely.

**Where:** all services using `list: { folder: { userId } }`; `src/config/prisma.ts`.

**How to see it (repro):** not a bug today; it only fails if someone forgets a filter (see OPT-002).

**Why it matters:** defense in depth; one forgotten filter should not expose everyone's data.

**Proposed fix:**
1. Enable RLS on `Folder`, `List`, `Node`, `Tag`, `DailyScore` with policies on `current_setting('app.current_user_id', true)`.
2. Use the session-variable method via a Prisma `$extends` helper `getScopedPrisma(userId)`.
3. **Correction to the earlier draft:** `set_config` and the user's query must run in the **same transaction on the same connection**. The draft ran `query(args)` outside the transaction, so the variable would never apply. Use a batch transaction: `$transaction([ $executeRaw set_config…, query(args) ])`.
4. Use `FORCE ROW LEVEL SECURITY` or a non-owner DB role, otherwise the table owner bypasses RLS.
5. Test through the real pooler on the target host (Neon).
6. Penetration test: a cross-user query returns 0 rows.

**How we'll know it's fixed:** a raw `findMany()` with no `where`, using user A's scoped client, never returns B's rows.

**Effort:** L · **Depends on:** test setup, OPT-002 · **Related:** N-006, N-007, N-008

**Fix log:**

---

#### OPT-010 · `trust proxy` hardcoded to 1 instead of an env variable
Type: Cleanup · Priority: P2 · Status: Open · Area: Backend / Deploy · Found: 2026-12-11

**In one sentence:** `app.set('trust proxy', 1)` tells Express "exactly 1 proxy sits in front of me", and that number is written in code, so changing hosting means editing and redeploying code.

**Where:** `src/app.ts:23` (`app.set('trust proxy', 1)`). `src/config/env.ts` has no `TRUST_PROXY` field, and `render.yaml`, `.env.example` and the compose files don't mention it (checked with grep).

**How to see it (repro):** `grep -rn "trust proxy" src` shows the hardcoded value; `grep -rn TRUST_PROXY .` finds nothing. The wrong-hop-count effects below are Not verified, from code reading only (no proxy chain run locally).

**Why it matters:** not broken today if the host has exactly one proxy in front of the API (Render does, which is presumably why `1` was chosen). The number decides which IP Express treats as the client (`req.ip`), and the rate limiters key on it:
- Too low (e.g. host adds a CDN, so 2 hops): every user appears to have the proxy's IP, so all users share one rate-limit allowance.
- Too high or running with no proxy (local dev): a client can send its own `X-Forwarded-For` header and pretend to be a different IP on every request, bypassing the limits.

Priority is P2 because it is configuration hygiene, not an active break.

**Proposed fix:**
1. Add `TRUST_PROXY: process.env.TRUST_PROXY ?? '1'` to `src/config/env.ts`. Convert to a number when it is numeric; allow `false` for local dev.
2. Use it in `app.ts`: `app.set('trust proxy', env.TRUST_PROXY)`.
3. Document it in `.env.example` (`TRUST_PROXY=1`) and add it to `render.yaml`.
4. Optionally log the value at boot so a deploy shows which hop count is active.
5. Test: with `TRUST_PROXY=1`, a request with `X-Forwarded-For: 1.2.3.4` reports `req.ip === '1.2.3.4'`; with `false` it does not.

**How we'll know it's fixed:** changing `TRUST_PROXY` in the environment changes `req.ip` behaviour without editing code, proven by the test above.

**Effort:** S · **Depends on:** test setup (for step 5) · **Related:** N-014

**Fix log:**


---

## StrataNodex - Project Understanding

Concepts learned while owning this project, one note each. Not a to-do list: bugs and fixes live in `StrataNodex - Optimization.md` (linked as OPT-IDs).

**Legend**
- **Confident:** ✅ can explain it without notes · 🟡 partly · ❌ not yet. Revisit 🟡 and ❌ before each study session.
- IDs are permanent. Never reuse or renumber.

### Map

| Note | Concept | Area | Where in the project | Confident |
|---|---|---|---|---|
| N-001 | Request pipeline (route → controller → service) | Backend | `app.ts`, `routes/`, `controllers/`, `services/` | 🟡 |
| N-002 | Zod (request validation) | Backend | `schemas/*`, `middleware/validate.ts` | 🟡 |
| N-003 | Error status codes: `AppError` vs plain `Error` | Backend | `utils/AppError.ts`, `middleware/errorHandler.ts` | 🟡 |
| N-004 | PostgreSQL enums are stored compactly | Database | `prisma/schema.prisma` | 🟡 |
| N-005 | JWT (token) vs JWT secret | Auth | `auth.service.ts`, `auth.middleware.ts` | 🟡 |
| N-006 | Row-Level Security (RLS) | Database | not built yet (OPT-009) | ❌ |
| N-007 | Defense in depth | Security | whole stack | 🟡 |
| N-008 | Zero-trust | Security | whole stack | 🟡 |
| N-009 | AES-256 and KMS (encryption at rest) | Security | hosting provider | 🟡 |
| N-010 | TOCTOU race conditions | Concurrency | `auth.service.ts` register | 🟡 |
| N-011 | Staging unverified signups | Auth | design decision (OPT-006) | 🟡 |
| N-012 | AI budgets: requests vs tokens | AI | `ai.service.ts`, `AiUsage` | 🟡 |
| N-013 | Why Redis and BullMQ were removed | Infra | `jobs/` | ✅ |
| N-014 | Proxies, `X-Forwarded-For` and `trust proxy` | Backend / Deploy | `app.ts:23`, rate limiters | ❌ |
| N-015 | Helmet (security response headers) | Backend / Security | `app.ts:26` | 🟡 |
| N-016 | Morgan (request logging) | Backend / Observability | `app.ts:53` | 🟡 |

---

#### N-001 · Request pipeline (route → controller → service)
Learned: 2026-12-11 · Area: Backend · Confident: 🟡

**One-line summary:** every request passes through the same layers, and each layer has one job.

**The problem it solves:** without layers, URL handling, login checks, business rules and database code get tangled in one place.

**Analogy:** a restaurant: the host seats you (routes), security checks your ID (middleware), the waiter takes your order (controller), the kitchen cooks (service), the pantry holds the ingredients (database).

**In this project:**
```
Client → app.ts → folder.routes.ts → authenticate → validate → folder.controller.ts → folder.service.ts → Prisma → PostgreSQL
                                                                  ↑ any throw → next(err) → errorHandler.ts → { error: "..." }
```
- **Routes** decide which code runs for a URL.
- **Middleware** does shared checks (login, validation).
- **Controllers** turn HTTP into function calls and back (`req.user!.id` → service → `res.json`).
- **Services** hold the real logic.
- **Schemas** (Zod) describe valid input.

**How it works step by step:**
1. `app.ts` applies helmet, CORS, rate limits, then mounts routers.
2. The router runs `authenticate`, then `validate(schema)`, then the controller.
3. The controller calls the service and sends the result.
4. If anything throws, `next(err)` hands it to `errorHandler`.

**Syntax cheat-sheet:**
- `await x` → wait for the async call to finish before the next line.
- `req.user!` → "TypeScript, trust me, this isn't empty" (safe because `authenticate` ran first).

**Gotchas / what I got wrong at first:** thinking a missing folder returns 404 (it returns 500, see N-003).

**Test yourself:**
1. Which file decides what URL `/api/folders` goes to?
2. What happens to a request with no token?

**Related:** N-002, N-003

---

#### N-002 · Zod (request validation)
Learned: 2026-12-11 · Area: Backend · Confident: 🟡

**One-line summary:** Zod is a gatekeeper that checks incoming JSON against a schema before the controller sees it.

**The problem it solves:** TypeScript only checks types while writing code. At runtime a client can send anything, like `{ "name": 123 }`.

**Analogy:** a bouncer with a list of rules for what a valid visitor looks like.

**In this project:**
```ts
export const createFolderSchema = z.object({
  name: z.string().min(1),          // required text, at least 1 character
  position: z.number().int().optional(), // optional whole number
})
```
`middleware/validate.ts` runs `schema.safeParse(req.body)`: failure → 400 with details; success → `req.body` is replaced with the cleaned data.

**How it works step by step:**
1. The route runs `validate(createFolderSchema)`.
2. `safeParse` returns `{ success, data | error }` without throwing.
3. Failure: 400 response. Success: unknown fields are **stripped**, then `next()`.

**Syntax cheat-sheet:**
- `z.infer<typeof schema>` → the TypeScript type generated from the schema.
- `.optional()` → field may be missing. `.nullable()` → may be `null`.

**Gotchas / what I got wrong at first:**
- It checks the **body only**, not URL params or query strings (OPT-007).
- Extra fields are silently dropped, not rejected: `{ name:"Work", isAdmin:true }` reaches the controller as `{ name:"Work" }`.
- One schema per action (create vs update), not per URL.

**Test yourself:**
1. What does the controller receive for `{ "name": "Work", "isAdmin": true }`?
2. Why are all fields optional in `updateFolderSchema`?

**Related:** OPT-007, N-001

---

#### N-003 · Error status codes: `AppError` vs plain `Error`
Learned: 2026-12-11 · Area: Backend · Confident: 🟡

**One-line summary:** the HTTP status of an error comes from `err.statusCode`; a plain `Error` has none, so it becomes 500.

**The problem it solves:** clients need the right status (404 missing, 409 conflict, 500 server broken) to react correctly.

**In this project:**
```ts
const status = err.statusCode ?? 500           // errorHandler.ts:6
throw new Error('Folder not found')            // → 500 (wrong)
throw new AppError(404, 'Folder not found')    // → 404 (right)
```
`AppError extends Error` and adds `statusCode`. In production, any 5xx message is replaced by "Internal server error".

**How it works step by step:**
1. Service throws. 2. Controller's `catch` calls `next(err)`. 3. `errorHandler` reads `err.statusCode`, falls back to 500. 4. JSON `{ error }` is sent.

**Syntax cheat-sheet:**
- `a ?? b` → use `a`, unless it is `null`/`undefined`, then `b`.
- `constructor(public readonly statusCode: number, ...)` → declares and stores the field in one line.
- `Object.setPrototypeOf(this, new.target.prototype)` → keeps `instanceof AppError` working after compilation. (Explain on Day 1.)

**Gotchas / what I got wrong at first:** I answered 404 for `throw new Error('Folder not found')`. The message *reads* like 404, but the status is 500 (OPT-003). Prisma errors also lack `statusCode` (OPT-004).

**Test yourself:**
1. What status does `throw new AppError(403, 'x')` produce?
2. Why is a 500 on "not found" bad for monitoring?

**Related:** OPT-003, OPT-004, N-001

---

#### N-004 · PostgreSQL enums are stored compactly
Learned: 2026-12-11 · Area: Database · Confident: 🟡

**One-line summary:** a Postgres `enum` column (like `NodeStatus`) takes 4 bytes per row internally, not the full text.

**The problem it solves:** storing "IN_PROGRESS" as text repeats the string on every row; an enum is smaller, and invalid values are rejected by the database.

**In this project:** `NodeStatus` (TODO / IN_PROGRESS / DONE), `Priority`, `OtpType`, `OtpChannel`, `TwoFactorMethod` in `prisma/schema.prisma`.

**Gotchas / what I got wrong at first:** adding a new enum value needs a migration; removing one is harder. Choose carefully.

**Test yourself:** why can't a client set `status: "FINISHED"`?

**Related:** N-002

---

#### N-005 · JWT (token) vs JWT secret
Learned: 2026-12-11 · Area: Auth · Confident: 🟡

**One-line summary:** a JWT is a signed "passport" the client sends on every request; the secret is the private key the server uses to sign and check it.

**The problem it solves:** the server must know who is calling without a database lookup on every request.

**In this project:** `signToken` in `auth.service.ts` creates `{ userId }` signed with `JWT_SECRET`, valid for `JWT_EXPIRES_IN` (default 7 days). `auth.middleware.ts` reads `Authorization: Bearer <token>`, runs `jwt.verify`, and sets `req.user.id`.

**How it works step by step:**
1. Login succeeds → server signs a token.
2. Client sends `Authorization: Bearer <token>`.
3. `jwt.verify` recomputes the signature with the secret.
4. Changed payload → signature mismatch → 401.

**Gotchas / what I got wrong at first:**
- The payload is only encoded (base64), **not encrypted**. Anyone can read it; they just can't change it. Never put secrets in it.
- **Token** = the passport the user holds. **Secret** = the stamp only the server owns. If `JWT_SECRET` leaks, anyone can forge any user's token.
- Tokens can't be revoked before expiry (no logout list), so keep them short and the secret strong.

**Test yourself:**
1. What happens if someone edits `userId` inside the token?
2. Why does a leaked secret matter more than a leaked token?

**Related:** N-007

---

#### N-006 · Row-Level Security (RLS)
Learned: 2026-12-11 · Area: Database · Confident: ❌

**One-line summary:** a PostgreSQL feature that filters which rows a query may see, based on a policy, even if the query forgot its own `WHERE`.

**The problem it solves:** today the database trusts the backend; one forgotten `where: { userId }` leaks everyone's data.

**In this project:** not built yet (OPT-009). Policy idea:
```sql
CREATE POLICY node_user_isolation_policy ON "Node" FOR ALL
USING ("listId" IN (SELECT l."id" FROM "List" l JOIN "Folder" f ON f."id" = l."folderId"
                     WHERE f."userId" = NULLIF(current_setting('app.current_user_id', true), ''));
```
The backend "whispers" the user id with `set_config('app.current_user_id', id, true)` (the `true` makes it last only for that transaction, which is safe with connection pooling).

**Gotchas / what I got wrong at first:**
- The `set_config` and the real query must be in the **same transaction**, otherwise the setting isn't there.
- Table owners bypass RLS unless `FORCE ROW LEVEL SECURITY` or a non-owner role is used.
- JWT decoding inside Postgres was rejected: Node already verified the token; repeating it in SQL wastes CPU.

**Test yourself:** with RLS on, what does `findMany()` return if the session variable is empty?

**Related:** OPT-009, N-007, N-008

---

#### N-007 · Defense in depth
Learned: 2026-12-11 · Area: Security · Confident: 🟡

**One-line summary:** never rely on a single protection; stack several so one failure doesn't cause a breach.

**In this project (layers):**
1. Network: HTTPS/TLS (data in transit).
2. App gateway: JWT verification (who are you).
3. App logic: `where: { userId }` ownership checks in services.
4. Database: RLS policies (planned, OPT-009).
5. Storage: disk encryption at rest (N-009).

**Gotchas / what I got wrong at first:** layer 3 is the only one that actually protects data today; OPT-002 shows what happens when one check is missing.

**Test yourself:** which layer catches a missing `where: { userId }`?

**Related:** N-005, N-006, N-008, OPT-002

---

#### N-008 · Zero-trust
Learned: 2026-12-11 · Area: Security · Confident: 🟡

**One-line summary:** "never trust, always verify": nothing is trusted just because it is inside the system.

**Analogy:** the old model is a castle with a moat (inside = safe). Zero-trust checks ID at every door inside the castle.

**In this project:** the database should not blindly trust the backend either; RLS makes it verify the user for every query.

**Related:** N-006, N-007

---

#### N-009 · AES-256 and KMS (encryption at rest)
Learned: 2026-12-11 · Area: Security · Confident: 🟡

**One-line summary:** AES-256 is the encryption standard used to lock data on disk; KMS is the service that creates and guards the keys.

**In this project:** provided by the database host (e.g. Neon/AWS), not by our code. Data is decrypted in memory while queries run, and encrypted when written to disk.

**Gotchas / what I got wrong at first:** it protects against stolen disks or snapshots, **not** against a bug in our API or a stolen JWT.

**Related:** N-007

---

#### N-010 · TOCTOU race conditions
Learned: 2026-12-11 · Area: Concurrency · Confident: 🟡

**One-line summary:** Time-Of-Check to Time-Of-Use: you check something, then act later, and in the gap another request changes the world.

**Analogy:** two people book the last movie seat. Both see it empty, both confirm.

**In this project:** register checks "email free?" (~5 ms), hashes the password (~200 ms), then inserts. Two requests can both pass the check (OPT-005).

**How it's fixed (4 patterns):**
1. **Atomic constraints:** let `@unique` decide; catch `P2002` → 409. *(our choice)*
2. **Atomic conditional update:** one statement, e.g. `UPDATE … SET balance = balance - 100 WHERE balance >= 100`.
3. **Pessimistic lock:** `SELECT … FOR UPDATE`; others wait.
4. **Optimistic versioning:** `WHERE version = n`; 0 rows updated → retry.

**Gotchas / what I got wrong at first:** a pre-check query can still be useful for friendly messages, but it can never be the real protection.

**Golden rule:** never trust a check from the past if another process could have changed the data; make check and action one atomic step.

**Test yourself:** how would you make `incrementUsage` safe for an AI limit?

**Related:** OPT-005, OPT-008

---

#### N-011 · Staging unverified signups
Learned: 2026-12-11 · Area: Auth · Confident: 🟡

**One-line summary:** don't create the real user until the email is verified; hold the pending data somewhere temporary.

**The problem it solves:** abandoned signups leave unverified rows that lock the email (OPT-006).

**Options:**
- **Redis with TTL:** original idea (key `reg:pending:<email>`, 10-minute expiry, 5 attempts max). **Rejected for now**: Redis was removed (N-013).
- **Postgres `PendingRegistration` table** + hourly cleanup.
- **Overwrite unverified rows** on re-register. Simplest; recommended.

**Gotchas / what I got wrong at first:** assumed Redis was free to keep; idle polling used the quota.

**Related:** OPT-006, N-013

---

#### N-012 · AI budgets: requests vs tokens
Learned: 2026-12-11 · Area: AI · Confident: 🟡

**One-line summary:** AI providers bill by tokens, so a fair limit counts tokens, not requests.

**The problem it solves:** "20 requests/day" treats "add milk" and a 50-page paste as equal, though one can cost hundreds of times more.

**In this project:** `AiUsage.count` and `DAILY_LIMIT = 20` in `ai.service.ts`. Gemini returns `usageMetadata` (`promptTokenCount`, `candidatesTokenCount`, `totalTokenCount`) on `result.response`.

**Gotchas / what I got wrong at first:** the usage counter currently increments before the call, so failed calls still use quota; the entire workspace is included in every prompt.

**Related:** OPT-008

---

#### N-013 · Why Redis and BullMQ were removed
Learned: 2026-12-11 · Area: Infra · Confident: ✅

**One-line summary:** BullMQ stores jobs in Redis, and idle workers keep polling it, which burned Upstash's free quota in about 2 days with zero users.

**What they were used for (only 2 things):**
- **Per-task reminders:** `reminderQueue` in `node.service.ts`; the worker only `console.log`ged, so nothing ever reached users.
- **Score rollover:** queued from `POST /api/daily/compute`; a millisecond calculation that never needed a queue.

**What never used Redis:** the daily Telegram/email digest (`node-cron` + Postgres), rate limiting (in memory), OTP, sessions, AI limits.

**Replacement:** direct call for rollover; `jobs/cleanup.job.ts` (hourly cron) for expired CLI sessions. Per-task reminders are now inactive until rebuilt with a cron (OPT list, old D12).

**Gotchas / what I got wrong at first:** thinking the daily reminders depended on BullMQ.

**Related:** OPT-001, N-011

---

#### N-014 · Proxies, `X-Forwarded-For` and `trust proxy`
Learned: 2026-12-11 · Area: Backend / Deploy · Confident: ❌

**One-line summary:** on a host like Render, your server never talks to the user directly; a proxy does, and `trust proxy` tells Express how many of those proxies to believe when working out the user's real IP.

**The problem it solves:** without it, `req.ip` is the proxy's address, so every user looks like the same person. Rate limiting by IP would then block everyone together.

**Analogy:** a receptionist forwards visitors to you. The visitor's name is on a sticky note the receptionist wrote (`X-Forwarded-For`). You can trust the note if your own receptionist wrote it, but not if the visitor handed it to you themselves.

**In this project:** `src/app.ts:23`
```ts
app.set('trust proxy', 1)
```
Line by line:
- `app` → the Express server object created at the top of `app.ts`.
- `.set('trust proxy', 1)` → change an Express setting named `trust proxy`.
- `1` → "believe the closest 1 proxy hop in front of me". Express then takes the client IP from the `X-Forwarded-For` header instead of from the raw network connection.

Why it matters here (checked in code): there are **5 rate limiters** (`generalLimiter`, `authLimiter`, `otpLimiter` in `app.ts`; `cliSessionCreateLimiter`, `cliSessionPollLimiter` in `cliSession.routes.ts`). None sets a custom `keyGenerator`, so all of them count requests per `req.ip`, the value this setting controls. A wrong hop count therefore affects every limiter at once.

**How it works step by step:**
1. User → Render's proxy → your server. The proxy adds `X-Forwarded-For: <user ip>`.
2. With `trust proxy = 1`, Express reads that header and sets `req.ip` to the user's IP.
3. The rate limiter counts requests per `req.ip`.
4. If the number of hops is set wrong, `req.ip` is wrong (see OPT-010).

**Syntax cheat-sheet:**
- `app.set('trust proxy', 1)` → Express setting; number = how many proxy hops to trust.
- `process.env.X ?? 'default'` → read an environment variable with a fallback.

**Gotchas / what I got wrong at first:**
- It was first logged as a "bug". It isn't one today: `1` is right for a host with exactly one proxy in front (Render). The risk is a wrong number after a hosting change, so the real issue is that it is hardcoded (OPT-010).
- The number is a **count of hops**, not an on/off switch: `true` would trust every hop, including ones a client can fake, which is not what you want.
- Not verified by running a real proxy chain locally. To try on Day 1: send a request with a fake `X-Forwarded-For` header and print `req.ip`.

**Test yourself:**
1. If the app has `trust proxy = 1` but no proxy in front (local dev), what could a client do with the rate limiter?
2. If Render adds a second proxy (a CDN) in front, what happens to every user's `req.ip` and why?

**Related:** OPT-010, N-001

---

#### N-015 · Helmet (security response headers)
Learned: 2026-12-11 · Area: Backend / Security · Confident: 🟡

**One-line summary:** Helmet is a one-line middleware that adds a bundle of protective HTTP headers to every response, which tells browsers to switch on built-in safety rules.

**The problem it solves:** by default Express sends bare responses and even announces itself (`X-Powered-By: Express`), so bots can spot which software to attack, and browsers get no instructions about framing, content types or HTTPS.

**Analogy:** locking the doors and taking the house-number sign off before bed. It doesn't stop a burglar who has a key (login bugs), but it removes a whole class of easy attacks for free.

**In this project:** `src/app.ts:26`
```ts
app.use(helmet())
```
- `helmet()` → builds the middleware with default settings (package `helmet` 8.1.0).
- `app.use(...)` → runs it for **every** request, before CORS and the routes, so even `/health` and error responses get the headers.

**How it works step by step:**
1. A request arrives; Helmet runs before anything else that handles it (step 2 in the request pipeline, N-001).
2. It sets the headers on the response and removes `X-Powered-By`.
3. The browser reads the headers and enforces them (the server itself can't force a browser).

**What it adds here (checked by running Helmet 8.1.0 in a tiny test server and printing the headers):**
- Without Helmet the response had `x-powered-by`; with Helmet it is gone.
- Helmet added **12** headers. The main ones and their real values:
  - `x-frame-options: SAMEORIGIN` → other sites can't embed the page in an `<iframe>` (stops clickjacking).
  - `strict-transport-security: max-age=31536000; includeSubDomains` → browsers remember to use `https://` for 365 days.
  - `x-content-type-options: nosniff` → browser must obey the declared `Content-Type`, no guessing.
  - `content-security-policy: default-src 'self'; ...` → rules for where scripts, images and forms may load from.
  - `cross-origin-resource-policy: same-origin`, `referrer-policy`, `x-xss-protection: 0` and a few others.

**Syntax cheat-sheet:**
- `app.use(fn)` → run `fn` on every request, in the order written.
- Middleware that takes settings is a function that returns the middleware: `helmet()` can be `helmet({ ...options })`.

**Gotchas / what I got wrong at first:**
- Helmet only protects what the **browser** does with our responses. It does not replace CORS (who may call us), JWT and ownership checks (who you are, what's yours) or Zod (what shape the data has).
- The upload example in my notes (script hidden in an uploaded file) does **not** apply here: this API has no upload or file-serving routes (grep found none). `nosniff` still matters as a default safety net.
- The "~15 headers" figure was really 12 in this version, and HSTS is **365 days** here (older Helmet versions used 180).
- CSP and XSS: this backend returns JSON, not web pages, so CSP does little here. The frontends (web app, landing page) are where CSP would matter, and they need their own headers on Vercel.
- HSTS only works over HTTPS. On Render, HTTPS is terminated by the proxy in front of the app (see N-014), so the browser sees it, but plain local `http://localhost` won't.
- Not verified: how each header behaves in a real browser against the deployed API. To try on Day 1: call `/health` and read the response headers in the browser's Network tab.

**Test yourself:**
1. Which header does Helmet remove, and why would attackers care about it?
2. If someone says "we have Helmet, so we don't need the `userId` ownership checks", what is wrong with that?

**Related:**

---

#### N-016 · Morgan (request logging)
Learned: 2026-12-12 · Area: Backend / Observability · Confident: 🟡

**One-line summary:** Morgan prints one log line for every request after it finishes (method, URL, status, time, size), so you can see what the server is doing.

**The problem it solves:** without it the server is silent. When something fails you can't tell which request arrived, what it returned, or how slow it was.

**Analogy:** a shop's till receipt log: one line per customer showing what they asked for and how it went. It records the visit, not what was said.

**In this project:** `src/app.ts:53`
```ts
app.use(morgan('dev'))
```
- `morgan` → the logging middleware package (version 1.10.1).
- `'dev'` → a ready-made, colour-coded, compact format meant for development.
- `app.use(...)` → runs for every request that reaches this line. It sits **after** `helmet()` and `cors(...)` and **before** `express.json()` and the rate limiters.

**How it works step by step:**
1. A request reaches Morgan and it notes the start time, then calls `next()` straight away.
2. The request goes on through the rest of the pipeline (N-001).
3. When the response has finished, Morgan prints one line.

**What the output looks like (checked by running Morgan 1.10.1 in a small test server, same order as `app.ts`, colours removed):**
```
GET /api/scores/history?limit=abc 200 0.379 ms - 2
GET /nope 404 1.361 ms - 143
```
Format: `METHOD  URL  STATUS  time  -  response size in bytes`. It does **not** print the request body, the headers, or which user made the call.

**Syntax cheat-sheet:**
- `morgan('dev')` → pick a built-in format. Others: `'combined'` (standard server log, with IP and user agent), `'tiny'`.
- `morgan(format, { stream })` → send the lines somewhere other than the console (a file or a logger).

**Gotchas / what I got wrong at first:**
- None noted yet from the conversation. These come from the test run:
- **The full URL is logged, including the query string.** The CLI login polling URL contains its 32-character code, and the test printed it in full (`GET /api/auth/cli-session/0123456789abcdef0123456789abcdef 200`). Anyone who can read the server logs sees those codes.
- **A request blocked by CORS is not logged at all.** The test sent a request from a rejected origin and Morgan printed nothing for it, because CORS sends it straight to the error handler before the request reaches Morgan. Rate-limited requests (429) are logged, since the limiters come after Morgan.
- **`'dev'` is built for a developer's terminal** (colours, no IP, no timestamp). It is the format used in production here too (not changed by `NODE_ENV`).
- Morgan only logs requests. Errors are printed separately by `errorHandler` and the 17 `console.log`/`console.error` calls in `src/`, so the logs have no single structure or request ID.

**Test yourself:**
1. In the line `GET /nope 404 1.361 ms - 143`, what are the 404 and the 143?
2. Why did the CORS-blocked request not appear in the log, and where would you move `morgan(...)` if you wanted it logged?

**Related:**


---

# Part 3: The source code (ground truth)

Real files from the repository, in the order of the study plan. Paths are relative to the workspace root. Not included: `node_modules`, lockfiles, the real `.env` (secrets), the landing page login screen (`StrataNodex-landing-page/app/auth/page.tsx`, about 48 KB of UI; its role is described in Part 1, section 4), and the rest of the frontends.

**Files in this part:**

- **Block A: project setup and data model**
  - `StrataNodex-backend/package.json` (57 lines)
  - `StrataNodex-backend/tsconfig.json` (16 lines)
  - `StrataNodex-backend/prisma.config.ts` (10 lines)
  - `StrataNodex-backend/prisma/schema.prisma` (314 lines)
  - `StrataNodex-backend/prisma/migrations\20260415192340_init\migration.sql` (245 lines)
  - `StrataNodex-backend/prisma/migrations\20260502175811_add_cli_session\migration.sql` (14 lines)
  - `StrataNodex-backend/prisma/migrations\20260519134131_add_daily_system\migration.sql` (9 lines)
- **Block A: config, helpers, middleware, pipeline**
  - `StrataNodex-backend/src/config/env.ts` (15 lines)
  - `StrataNodex-backend/src/config/prisma.ts` (9 lines)
  - `StrataNodex-backend/src/utils/AppError.ts` (10 lines)
  - `StrataNodex-backend/src/types/express.d.ts` (7 lines)
  - `StrataNodex-backend/src/middleware/auth.middleware.ts` (20 lines)
  - `StrataNodex-backend/src/middleware/validate.ts` (12 lines)
  - `StrataNodex-backend/src/middleware/errorHandler.ts` (20 lines)
  - `StrataNodex-backend/src/app.ts` (105 lines)
  - `StrataNodex-backend/src/index.ts` (9 lines)
- **Block B: identity (mail, OTP, CLI login, auth)**
  - `StrataNodex-backend/src/services/mailer.ts` (62 lines)
  - `StrataNodex-backend/src/schemas/otp.schema.ts` (14 lines)
  - `StrataNodex-backend/src/services/otp.service.ts` (71 lines)
  - `StrataNodex-backend/src/controllers/otp.controller.ts` (34 lines)
  - `StrataNodex-backend/src/routes/otp.routes.ts` (14 lines)
  - `StrataNodex-backend/src/schemas/cliSession.schema.ts` (5 lines)
  - `StrataNodex-backend/src/services/cliSession.service.ts` (70 lines)
  - `StrataNodex-backend/src/controllers/cliSession.controller.ts` (64 lines)
  - `StrataNodex-backend/src/routes/cliSession.routes.ts` (33 lines)
  - `StrataNodex-backend/src/schemas/auth.schema.ts` (80 lines)
  - `StrataNodex-backend/src/services/auth.service.ts` (284 lines)
  - `StrataNodex-backend/src/controllers/auth.controller.ts` (139 lines)
  - `StrataNodex-backend/src/routes/auth.routes.ts` (45 lines)
- **Block C: workspace and tasks**
  - `StrataNodex-backend/src/schemas/folder.schema.ts` (14 lines)
  - `StrataNodex-backend/src/services/folder.service.ts` (48 lines)
  - `StrataNodex-backend/src/controllers/folder.controller.ts` (38 lines)
  - `StrataNodex-backend/src/routes/folder.routes.ts` (15 lines)
  - `StrataNodex-backend/src/schemas/list.schema.ts` (15 lines)
  - `StrataNodex-backend/src/services/list.service.ts` (76 lines)
  - `StrataNodex-backend/src/controllers/list.controller.ts` (47 lines)
  - `StrataNodex-backend/src/routes/list.routes.ts` (16 lines)
  - `StrataNodex-backend/src/schemas/tag.schema.ts` (15 lines)
  - `StrataNodex-backend/src/services/tag.service.ts` (103 lines)
  - `StrataNodex-backend/src/controllers/tag.controller.ts` (66 lines)
  - `StrataNodex-backend/src/routes/tag.routes.ts` (19 lines)
  - `StrataNodex-backend/src/schemas/node.schema.ts` (59 lines)
  - `StrataNodex-backend/src/services/daily.service.ts` (273 lines)
  - `StrataNodex-backend/src/controllers/daily.controller.ts` (101 lines)
  - `StrataNodex-backend/src/routes/daily.routes.ts` (21 lines)
  - `StrataNodex-backend/src/services/node.service.ts` (229 lines)
  - `StrataNodex-backend/src/controllers/node.controller.ts` (65 lines)
  - `StrataNodex-backend/src/routes/node.routes.ts` (36 lines)
- **Block D: scores, jobs, notifications, AI**
  - `StrataNodex-backend/src/services/score.service.ts` (203 lines)
  - `StrataNodex-backend/src/controllers/score.controller.ts` (44 lines)
  - `StrataNodex-backend/src/routes/score.routes.ts` (12 lines)
  - `StrataNodex-backend/src/jobs/dailyNotification.job.ts` (112 lines)
  - `StrataNodex-backend/src/jobs/cleanup.job.ts` (17 lines)
  - `StrataNodex-backend/src/services/notificationFormatter.ts` (66 lines)
  - `StrataNodex-backend/src/services/telegramBot.ts` (57 lines)
  - `StrataNodex-backend/src/schemas/notification.schema.ts` (11 lines)
  - `StrataNodex-backend/src/services/notification.service.ts` (84 lines)
  - `StrataNodex-backend/src/controllers/notification.controller.ts` (38 lines)
  - `StrataNodex-backend/src/routes/notification.routes.ts` (15 lines)
  - `StrataNodex-backend/src/services/aiSession.service.ts` (83 lines)
  - `StrataNodex-backend/src/controllers/aiSession.controller.ts` (56 lines)
  - `StrataNodex-backend/src/services/ai.service.ts` (366 lines)
  - `StrataNodex-backend/src/controllers/ai.controller.ts` (60 lines)
  - `StrataNodex-backend/src/routes/ai.routes.ts` (18 lines)
- **Block E: deployment and config files**
  - `StrataNodex-backend/Dockerfile` (51 lines)
  - `StrataNodex-backend/docker-compose.yml` (47 lines)
  - `StrataNodex-backend/docker-compose.prod.yml` (10 lines)
  - `StrataNodex-backend/render.yaml` (40 lines)
  - `StrataNodex-backend/.env.example` (23 lines)
  - `StrataNodex-backend/.github/workflows\docker-build.yml` (76 lines)
  - `StrataNodex-backend/.github/workflows\keep-alive.yml` (29 lines)
- **Clients: the files that call the backend (web app and CLI)**
  - `StrataNode-web-app-frontend/src/api\ai.api.ts` (61 lines)
  - `StrataNode-web-app-frontend/src/api\auth.api.ts` (15 lines)
  - `StrataNode-web-app-frontend/src/api\client.ts` (34 lines)
  - `StrataNode-web-app-frontend/src/api\daily.api.ts` (40 lines)
  - `StrataNode-web-app-frontend/src/api\folder.api.ts` (23 lines)
  - `StrataNode-web-app-frontend/src/api\list.api.ts` (29 lines)
  - `StrataNode-web-app-frontend/src/api\node.api.ts` (79 lines)
  - `StrataNode-web-app-frontend/src/api\notification.api.ts` (16 lines)
  - `StrataNode-web-app-frontend/src/api\score.api.ts` (13 lines)
  - `StrataNode-web-app-frontend/src/api\tag.api.ts` (27 lines)
  - `StrataNode-web-app-frontend/src/utils/tree.ts` (41 lines)
  - `StrataNode-web-app-frontend/src/utils/aiOperationExecutor.ts` (167 lines)
  - `StrataNodex-CLI/src/api/client.ts` (189 lines)
  - `StrataNodex-CLI/src/utils/auth.ts` (19 lines)
  - `StrataNodex-CLI/src/commands/loginFlow.tsx` (114 lines)

## Block A: project setup and data model

### `StrataNodex-backend/package.json`

````json
{
  "name": "stratanodex-backend",
  "version": "1.0.0",
  "description": "",
  "main": "index.js",
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "db:migrate": "prisma migrate dev",
    "db:generate": "prisma generate",
    "db:studio": "prisma studio",
    "docker:dev": "docker-compose up",
    "docker:dev:build": "docker-compose up --build",
    "docker:down": "docker-compose down",
    "docker:logs": "docker-compose logs -f",
    "docker:prod": "docker-compose -f docker-compose.yml -f docker-compose.prod.yml up --build",
    "docker:prod:down": "docker-compose -f docker-compose.yml -f docker-compose.prod.yml down"
  },
  "keywords": [],
  "author": "",
  "license": "ISC",
  "type": "commonjs",
  "dependencies": {
    "@getbrevo/brevo": "^5.0.4",
    "@google/generative-ai": "^0.24.1",
    "@prisma/adapter-pg": "^7.7.0",
    "@prisma/client": "^7.7.0",
    "bcrypt": "^6.0.0",
    "cors": "^2.8.6",
    "dotenv": "^17.4.2",
    "express": "^5.2.1",
    "express-rate-limit": "^8.3.2",
    "helmet": "^8.1.0",
    "jsonwebtoken": "^9.0.3",
    "morgan": "^1.10.1",
    "node-cron": "^4.2.1",
    "node-telegram-bot-api": "^0.67.0",
    "pg": "^8.20.0",
    "prisma": "^7.7.0",
    "zod": "^4.3.6"
  },
  "devDependencies": {
    "@prisma/config": "^7.7.0",
    "@types/bcrypt": "^6.0.0",
    "@types/cors": "^2.8.19",
    "@types/express": "^5.0.6",
    "@types/jsonwebtoken": "^9.0.10",
    "@types/morgan": "^1.9.10",
    "@types/node": "^25.6.0",
    "@types/node-cron": "^3.0.11",
    "@types/node-telegram-bot-api": "^0.64.14",
    "@types/pg": "^8.20.0",
    "ts-node-dev": "^2.0.0",
    "typescript": "^6.0.2"
  }
}
````

### `StrataNodex-backend/tsconfig.json`

````json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
````

### `StrataNodex-backend/prisma.config.ts`

````ts
/// <reference types="node" />
import 'dotenv/config'
import { defineConfig } from '@prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: process.env.DATABASE_URL!,
  },
})
````

### `StrataNodex-backend/prisma/schema.prisma`

````prisma
// ─── Prisma Schema for StrataNodex Backend ───────────────────────────────────────
// Architecture Overview:
// - Database: PostgreSQL
// - Provider: @prisma/adapter-pg (Prisma 7 driver adapter)
// - Organization: 4 Bounded Functional Domains (Identity & Auth, Workspace Hierarchy, Analytics, AI)
// - Hierarchy: User -> Folder -> List -> Node -> Child Node (Arbitrary Recursive Depth)
// - System Containers: Automated "Daily Tasks" folder (position: -1) & "Daily Task List"
// ─────────────────────────────────────────────────────────────────────────────

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
}

// =============================================================================
// DOMAIN 1: IDENTITY, AUTHENTICATION & ACCESS CONTROL
// =============================================================================
// Handles user registration, credentials, multi-factor authentication (2FA),
// one-time passwords (OTP), notification preferences, and CLI login sessions.

/// Represents an account in StrataNodex.
/// Root identity owning all folders, tags, scores, OTP codes, and AI sessions.
model User {
  /// Unique identifier (CUID)
  id               String           @id @default(cuid())
  /// Unique email address for primary authentication and reminders
  email            String           @unique
  /// Optional unique handle (lowercase alphanumeric + underscores)
  username         String?          @unique // lowercase alphanumeric + underscores
  /// Optional international phone number in E.164 format (e.g. +919876543210)
  phone            String?          @unique // E.164 format e.g. +919876543210
  /// Bcrypt-hashed password (optional — OTP-only signup has no password)
  passwordHash     String? // optional — OTP-only signup has no password
  /// User's display name
  name             String?
  /// Email verification status
  isEmailVerified  Boolean          @default(false)
  /// Phone verification status
  isPhoneVerified  Boolean          @default(false)
  /// Enforces 2FA check on login
  twoFactorEnabled Boolean          @default(false)
  /// Active 2FA method when twoFactorEnabled is true
  twoFactorMethod  TwoFactorMethod? // null until 2FA is configured
  /// User's custom daily window start time ("HH:mm" in 24hr, e.g. "00:00")
  dayStartTime     String           @default("00:00")
  /// User's custom daily window end time ("HH:mm" in 24hr, e.g. "23:59")
  dayEndTime       String           @default("23:59")
  createdAt        DateTime         @default(now())

  // System Pointers (provisioned automatically on registration)
  /// System Daily Tasks folder ID (position: -1)
  dailyFolderId String? // set once on signup — the "Daily Tasks" folder
  /// System Daily Task List ID inside the Daily Tasks folder
  dailyListId   String? // set once on signup — the "Daily Task List"

  // Notification preferences
  /// Linked Telegram chat ID from @StrataNodexBot
  telegramChatId     String?
  /// Master switch for Telegram reminders
  telegramEnabled    Boolean          @default(false)
  /// Master switch for Email reminders (Brevo)
  emailNotifEnabled  Boolean          @default(false)
  /// Destination email for notifications (defaults to account email if unset)
  emailNotifAddress  String?
  /// Preferred time of day ("HH:mm" 24hr) for daily task briefing
  reminderTime       String           @default("08:00")
  /// Timezone (e.g. "Asia/Kolkata") for scheduling reminders and daily rollover
  reminderTimezone   String           @default("Asia/Kolkata")
  /// Ephemeral code to link Telegram account via `/link <code>`
  telegramLinkCode   String?
  /// Expiry timestamp for the active telegramLinkCode
  telegramLinkExpiry DateTime?

  // Relations
  folders      Folder[]
  tags         Tag[]
  dailyScores  DailyScore[]
  otpCodes     OtpCode[]
  aiUsage      AiUsage[]
  aiSessions   AiSession[]
}

/// Bcrypt-hashed one-time passwords for email/phone verification, 2FA, and password reset.
model OtpCode {
  id        String     @id @default(cuid())
  userId    String
  code      String // bcrypt-hashed OTP — never store plain text
  type      OtpType
  channel   OtpChannel
  expiresAt DateTime
  usedAt    DateTime? // set when consumed — prevents reuse
  createdAt DateTime   @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

/// Short-lived 10-minute session bridge for CLI browser login handoff.
model CliSession {
  id        String    @id @default(cuid())
  code      String    @unique  // random 32-char hex — what the CLI polls with
  token     String?            // JWT — null until user completes login on website
  expiresAt DateTime           // 10 minutes from creation
  usedAt    DateTime?          // set when CLI claims the token — prevents reuse
  createdAt DateTime  @default(now())
}

/// Supported Two-Factor Authentication channels
enum TwoFactorMethod {
  EMAIL // OTP via email
  SMS // OTP via SMS
  TOTP // authenticator app (Google Authenticator, Authy)
}

/// Purpose categories for One-Time Password generation
enum OtpType {
  VERIFY_EMAIL // sent after registration to confirm email
  VERIFY_PHONE // sent after adding phone to confirm ownership
  TWO_FACTOR // sent at login when 2FA is active
  PASSWORD_RESET // sent to allow password reset without login
}

/// Delivery channel for OTP codes
enum OtpChannel {
  EMAIL
  SMS
}

// =============================================================================
// DOMAIN 2: CORE WORKSPACE HIERARCHY & TASK ENGINE
// =============================================================================
// The central relational hierarchy of StrataNodex:
// User -> Folder -> List -> Node -> Child Nodes (Infinite recursive tree).
// Also manages tagging metadata and many-to-many tag associations.

/// High-level container grouping lists. Position -1 is reserved for the system Daily Tasks folder.
model Folder {
  id        String   @id @default(cuid())
  name      String
  userId    String
  /// Visual sort position (0-indexed). Position -1 indicates a system folder protected from deletion.
  position  Int      @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user  User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  lists List[]
}

// ─── Lists ────────────────────────────────────────────────────────────────────
/// Specific list of tasks inside a folder (e.g. "Sprint 24", "Daily Task List").
model List {
  id        String   @id @default(cuid())
  name      String
  folderId  String
  /// Visual sort position (0-indexed) within parent folder
  position  Int      @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  folder      Folder       @relation(fields: [folderId], references: [id], onDelete: Cascade)
  nodes       Node[]
  tags        Tag[]
  dailyScores DailyScore[]
}

// ─── Nodes (Tasks & Hierarchical Subtrees) ────────────────────────────────────
/// Core task entity. Supports infinite nesting via parentId, canvas coordinates,
/// and bi-directional status synchronization for daily list copies.
model Node {
  id         String     @id @default(cuid())
  title      String
  status     NodeStatus @default(TODO)
  priority   Priority   @default(MEDIUM)
  notes      String?
  /// Scheduled start timestamp (UTC). If today, auto-syncs to Daily List.
  startAt    DateTime?
  /// Scheduled deadline timestamp (UTC)
  endAt      DateTime?
  /// Reminder trigger timestamp. Monitored by BullMQ queue in Redis.
  reminderAt DateTime?
  /// 2D canvas X coordinate (pixels) for Web App infinite canvas view
  canvasX    Float?
  /// 2D canvas Y coordinate (pixels) for Web App infinite canvas view
  canvasY    Float?
  /// Sibling sort position (0-indexed)
  position   Int        @default(0)
  listId     String
  /// Self-referential parent node ID (null for top-level root nodes)
  parentId   String?
  createdAt  DateTime   @default(now())
  updatedAt  DateTime   @updatedAt

  list     List      @relation(fields: [listId], references: [id], onDelete: Cascade)
  parent   Node?     @relation("NodeChildren", fields: [parentId], references: [id])
  children Node[]    @relation("NodeChildren")
  tags     NodeTag[]

  /// If set, this node is an ephemeral daily-list copy pointing to the source node
  sourceNodeId String? // if set, this node is a daily-list copy of the source node
  source       Node?   @relation("DailyRef", fields: [sourceNodeId], references: [id], onDelete: Cascade)
  dailyRefs    Node[]  @relation("DailyRef")
}

// ─── Tags ─────────────────────────────────────────────────────────────────────
/// Categorization tags for nodes. Can be global (listId: null) or scoped to a specific list.
model Tag {
  id     String  @id @default(cuid())
  name   String
  /// Hex color code for UI badges (e.g. "#3B82F6", default "#888888")
  color  String  @default("#888888")
  userId String
  listId String? // null = global tag | set = local to this list

  user  User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  list  List?     @relation(fields: [listId], references: [id], onDelete: Cascade)
  nodes NodeTag[]

  @@unique([userId, listId, name])
}

// ─── Node-Tag Junction ────────────────────────────────────────────────────────
/// Explicit many-to-many join table between Node and Tag.
model NodeTag {
  nodeId String
  tagId  String

  node Node @relation(fields: [nodeId], references: [id], onDelete: Cascade)
  tag  Tag  @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([nodeId, tagId])
}

/// Lifecycle states for a Node task
enum NodeStatus {
  TODO
  IN_PROGRESS
  DONE
}

/// Priority weighting for task scheduling and visual badges
enum Priority {
  LOW
  MEDIUM
  HIGH
}

// =============================================================================
// DOMAIN 3: GAMIFICATION & ANALYTICS
// =============================================================================
// Calculates and archives historical productivity metrics based on completed tasks.

/// Immutable daily productivity score snapshot for a user/list on a specific date ("YYYY-MM-DD").
/// Scoring formula: >=90% -> +3, 60-89% -> +2, 30-59% -> +1, 1-29% -> 0, 0% -> -1
model DailyScore {
  id         String   @id @default(cuid())
  userId     String
  listId     String? // null = overall account score | set = per list score
  date       String // YYYY-MM-DD
  totalTasks Int
  doneTasks  Int
  points     Int
  createdAt  DateTime @default(now())

  user User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  list List? @relation(fields: [listId], references: [id], onDelete: Cascade)

  @@unique([userId, listId, date])
}

// =============================================================================
// DOMAIN 4: AI ASSISTANT & CHAT COPILOT
// =============================================================================
// Google Gemini integration for conversational task creation, breakdowns, and planning.
// Tracks daily usage rate-limits and persists multi-turn chat message threads.

/// Tracks daily Google Gemini AI requests per user (default: 20 requests/day, resets midnight IST).
model AiUsage {
  id        String   @id @default(cuid())
  userId    String
  date      String   // YYYY-MM-DD
  count     Int      @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, date])
}

/// AI conversation session container for Google Gemini task assistant.
model AiSession {
  id        String      @id @default(cuid())
  userId    String
  title     String      // Auto-set to first user message (max 60 chars)
  createdAt DateTime    @default(now())
  updatedAt DateTime    @updatedAt

  user     User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  messages AiChatMessage[]
}

/// Individual chat message in an AI session.
model AiChatMessage {
  id        String    @id @default(cuid())
  sessionId String
  role      String    // "user" | "assistant"
  content   String
  createdAt DateTime  @default(now())

  session AiSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
}
````

### `StrataNodex-backend/prisma/migrations\20260415192340_init\migration.sql`

````sql
-- CreateEnum
CREATE TYPE "NodeStatus" AS ENUM ('TODO', 'IN_PROGRESS', 'DONE');

-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "OtpType" AS ENUM ('VERIFY_EMAIL', 'VERIFY_PHONE', 'TWO_FACTOR', 'PASSWORD_RESET');

-- CreateEnum
CREATE TYPE "OtpChannel" AS ENUM ('EMAIL', 'SMS');

-- CreateEnum
CREATE TYPE "TwoFactorMethod" AS ENUM ('EMAIL', 'SMS', 'TOTP');

-- CreateEnum
CREATE TYPE "PlanInterval" AS ENUM ('MONTHLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "passwordHash" TEXT,
    "name" TEXT,
    "isEmailVerified" BOOLEAN NOT NULL DEFAULT false,
    "isPhoneVerified" BOOLEAN NOT NULL DEFAULT false,
    "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
    "twoFactorMethod" "TwoFactorMethod",
    "dayStartTime" TEXT NOT NULL DEFAULT '00:00',
    "dayEndTime" TEXT NOT NULL DEFAULT '23:59',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Folder" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Folder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "List" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "folderId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "List_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Node" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" "NodeStatus" NOT NULL DEFAULT 'TODO',
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "notes" TEXT,
    "startAt" TIMESTAMP(3),
    "endAt" TIMESTAMP(3),
    "reminderAt" TIMESTAMP(3),
    "canvasX" DOUBLE PRECISION,
    "canvasY" DOUBLE PRECISION,
    "position" INTEGER NOT NULL DEFAULT 0,
    "listId" TEXT NOT NULL,
    "parentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Node_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tag" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#888888',
    "userId" TEXT NOT NULL,
    "listId" TEXT,

    CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NodeTag" (
    "nodeId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,

    CONSTRAINT "NodeTag_pkey" PRIMARY KEY ("nodeId","tagId")
);

-- CreateTable
CREATE TABLE "DailyScore" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "listId" TEXT,
    "date" TEXT NOT NULL,
    "totalTasks" INTEGER NOT NULL,
    "doneTasks" INTEGER NOT NULL,
    "points" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OtpCode" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "type" "OtpType" NOT NULL,
    "channel" "OtpChannel" NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OtpCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Plan" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "interval" "PlanInterval" NOT NULL DEFAULT 'MONTHLY',
    "features" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Plan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "currentPeriodStart" TIMESTAMP(3) NOT NULL,
    "currentPeriodEnd" TIMESTAMP(3) NOT NULL,
    "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false,
    "gatewayCustomerId" TEXT,
    "gatewaySubId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subscriptionId" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "gateway" TEXT NOT NULL,
    "gatewayPaymentId" TEXT,
    "gatewayOrderId" TEXT,
    "invoiceUrl" TEXT,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_userId_listId_name_key" ON "Tag"("userId", "listId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "DailyScore_userId_listId_date_key" ON "DailyScore"("userId", "listId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "Plan_name_key" ON "Plan"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_userId_key" ON "Subscription"("userId");

-- AddForeignKey
ALTER TABLE "Folder" ADD CONSTRAINT "Folder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "List" ADD CONSTRAINT "List_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "Folder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Node" ADD CONSTRAINT "Node_listId_fkey" FOREIGN KEY ("listId") REFERENCES "List"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Node" ADD CONSTRAINT "Node_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Node"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tag" ADD CONSTRAINT "Tag_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tag" ADD CONSTRAINT "Tag_listId_fkey" FOREIGN KEY ("listId") REFERENCES "List"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NodeTag" ADD CONSTRAINT "NodeTag_nodeId_fkey" FOREIGN KEY ("nodeId") REFERENCES "Node"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NodeTag" ADD CONSTRAINT "NodeTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyScore" ADD CONSTRAINT "DailyScore_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyScore" ADD CONSTRAINT "DailyScore_listId_fkey" FOREIGN KEY ("listId") REFERENCES "List"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OtpCode" ADD CONSTRAINT "OtpCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE SET NULL ON UPDATE CASCADE;
````

### `StrataNodex-backend/prisma/migrations\20260502175811_add_cli_session\migration.sql`

````sql
-- CreateTable
CREATE TABLE "CliSession" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "token" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CliSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CliSession_code_key" ON "CliSession"("code");
````

### `StrataNodex-backend/prisma/migrations\20260519134131_add_daily_system\migration.sql`

````sql
-- AlterTable
ALTER TABLE "Node" ADD COLUMN     "sourceNodeId" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "dailyFolderId" TEXT,
ADD COLUMN     "dailyListId" TEXT;

-- AddForeignKey
ALTER TABLE "Node" ADD CONSTRAINT "Node_sourceNodeId_fkey" FOREIGN KEY ("sourceNodeId") REFERENCES "Node"("id") ON DELETE CASCADE ON UPDATE CASCADE;
````

## Block A: config, helpers, middleware, pipeline

### `StrataNodex-backend/src/config/env.ts`

````ts
import dotenv from 'dotenv'
dotenv.config()

export const env = {
  PORT: Number(process.env.PORT) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL!,
  JWT_SECRET: process.env.JWT_SECRET!,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || 'http://localhost:3001,http://localhost:5173',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
}

if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required')
if (!env.JWT_SECRET) throw new Error('JWT_SECRET is required')
````

### `StrataNodex-backend/src/config/prisma.ts`

````ts
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

// Prisma 7 uses a driver adapter instead of reading DATABASE_URL automatically.
// We create a pg connection pool and pass it as the adapter.
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

export default prisma
````

### `StrataNodex-backend/src/utils/AppError.ts`

````ts
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message)
    this.name = 'AppError'
    Object.setPrototypeOf(this, new.target.prototype)
  }
}
````

### `StrataNodex-backend/src/types/express.d.ts`

````ts
declare namespace Express {
  interface Request {
    user?: {
      id: string
    }
  }
}
````

### `StrataNodex-backend/src/middleware/auth.middleware.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env'

export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const token = authHeader.split(' ')[1]
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string }
    req.user = { id: decoded.userId }
    next()
  } catch {
    res.status(401).json({ error: 'Invalid token' })
  }
}
````

### `StrataNodex-backend/src/middleware/validate.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import { ZodSchema } from 'zod'

export const validate = (schema: ZodSchema) => (req: Request, res: Response, next: NextFunction): void => {
  const result = schema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ error: result.error.flatten() })
    return
  }
  req.body = result.data
  next()
}
````

### `StrataNodex-backend/src/middleware/errorHandler.ts`

````ts
import { Request, Response, NextFunction } from 'express'

type HttpError = Error & { statusCode?: number }

export const errorHandler = (err: HttpError, req: Request, res: Response, _next: NextFunction): void => {
  const status = err.statusCode ?? 500
  const isProduction = process.env.NODE_ENV === 'production'

  if (isProduction) {
    // Production: log message only (no stack trace in server logs either)
    console.error(`[ERROR] ${status} ${req.method} ${req.path} — ${err.message}`)
    // 4xx = client errors, safe to expose message; 5xx = server errors, hide internals
    const message = status >= 500 ? 'Internal server error' : err.message
    res.status(status).json({ error: message })
  } else {
    // Development: full stack trace in logs, full message in response
    console.error(err.stack)
    res.status(status).json({ error: err.message || 'Internal server error' })
  }
}
````

### `StrataNodex-backend/src/app.ts`

````ts
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import { errorHandler } from './middleware/errorHandler'
import { env } from './config/env'

import authRoutes from './routes/auth.routes'
import otpRoutes from './routes/otp.routes'
import folderRoutes from './routes/folder.routes'
import listRoutes from './routes/list.routes'
import nodeRoutes from './routes/node.routes'
import tagRoutes from './routes/tag.routes'
import dailyRoutes from './routes/daily.routes'
import scoreRoutes from './routes/score.routes'
import cliSessionRoutes from './routes/cliSession.routes'
import notificationRoutes from './routes/notification.routes'
import aiRoutes from './routes/ai.routes'

const app = express()

app.set('trust proxy', 1)

// ─── Security Middleware ──────────────────────────────────────────────────────
app.use(helmet())
// Custom domains that are always allowed regardless of ALLOWED_ORIGINS env var
const CUSTOM_DOMAINS = [
  'https://stratanodex.online',
  'https://www.stratanodex.online',
  'https://app.stratanodex.online',
  'https://api.stratanodex.online',
]

app.use(cors({
  origin: function (origin, callback) {
    const allowed = env.ALLOWED_ORIGINS.split(',').map(o => o.trim());
    if (
      !origin ||
      allowed.includes(origin) ||
      CUSTOM_DOMAINS.includes(origin) ||
      /\.vercel\.app$/.test(origin) ||
      /^http:\/\/localhost(:\d+)?$/.test(origin)
    ) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'x-cli-session-secret'],
}))
app.use(morgan('dev'))
app.use(express.json())

// ─── Rate Limiting ────────────────────────────────────────────────────────────
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  skip: (req) => req.path.startsWith('/auth/cli-session'), // req.path is relative to /api mount
})
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skip: (req) => {
    // Only rate-limit actual auth mutation endpoints (login, register, 2fa, password reset).
    // Skip /me (token validation) and cli-session — these are called on every startup.
    const path = req.path
    return (
      path.startsWith('/cli-session') ||
      path === '/me' ||
      path.startsWith('/verify-email') ||
      path.startsWith('/verify-phone') ||
      path.startsWith('/resend-otp')
    )
  },
  message: { error: 'Too many attempts, please try again later' },
})
const otpLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 3 })

app.use('/api', generalLimiter)
// CLI session rate limiters are applied directly in cliSession.routes.ts
app.use('/api/auth', authLimiter)
app.use('/api/otp', otpLimiter)

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth/cli-session', cliSessionRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/otp', otpRoutes)
app.use('/api/folders', folderRoutes)
app.use('/api', listRoutes)
app.use('/api', nodeRoutes)
app.use('/api/tags', tagRoutes)
app.use('/api/daily', dailyRoutes)
app.use('/api/scores', scoreRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/ai', aiRoutes)

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.use(errorHandler)

export default app
````

### `StrataNodex-backend/src/index.ts`

````ts
import app from './app'
import { env } from './config/env'
import './jobs/cleanup.job'
import './services/telegramBot'
import './jobs/dailyNotification.job'

app.listen(env.PORT, () => {
  console.log(`StrataNodex API running on port ${env.PORT}`)
})
````

## Block B: identity (mail, OTP, CLI login, auth)

### `StrataNodex-backend/src/services/mailer.ts`

````ts
import { BrevoClient } from '@getbrevo/brevo';

const client = new BrevoClient({
  apiKey: process.env.BREVO_API_KEY as string,
});

export async function sendOtpEmail(to: string, otp: string): Promise<void> {
  await client.transactionalEmails.sendTransacEmail({
    subject: 'Your StrataNodex verification code',
    sender: {
      name: 'StrataNodex',
      email: process.env.BREVO_SENDER_EMAIL as string,
    },
    to: [{ email: to }],
    htmlContent: `
      <div style="font-family: monospace; background: #0d1117; color: #e6edf3; padding: 32px; border-radius: 8px; max-width: 400px;">
        <h2 style="color: #00bfff; margin: 0 0 8px;">StrataNodex</h2>
        <p style="color: #8b949e; margin: 0 0 24px;">Your verification code</p>
        <div style="background: #161b22; border: 1px solid #00bfff; border-radius: 6px; padding: 20px; text-align: center;">
          <span style="font-size: 32px; letter-spacing: 8px; color: #00bfff; font-weight: bold;">${otp}</span>
        </div>
        <p style="color: #8b949e; margin: 24px 0 0; font-size: 12px;">Expires in 10 minutes. If you did not request this, ignore this email.</p>
      </div>
    `,
  });
}

export async function sendDailyReminderEmail(
  to: string,
  username: string,
  formattedMessage: string
): Promise<void> {
  const htmlMessage = formattedMessage
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')
    .replace(/📁 (.+)/g, '<strong>📁 $1</strong>')
    .replace(/📋 (.+)/g, '&nbsp;&nbsp;📋 $1')

  await client.transactionalEmails.sendTransacEmail({
    subject: '📋 Your StrataNodex Daily Tasks',
    sender: {
      name: 'StrataNodex',
      email: process.env.BREVO_SENDER_EMAIL as string,
    },
    to: [{ email: to }],
    htmlContent: `
      <div style="font-family: 'Poppins', sans-serif; background: #1B1D21; color: #EDEFF3; padding: 32px; border-radius: 12px; max-width: 600px;">
        <h2 style="color: #00bfff; margin-bottom: 24px;">StrataNodex</h2>
        <div style="line-height: 1.8; font-size: 15px;">
          ${htmlMessage}
        </div>
        <hr style="border-color: #32363C; margin: 24px 0;" />
        <p style="color: #7D828B; font-size: 12px;">
          You're receiving this because you enabled daily reminders.
          <a href="${process.env.WEB_APP_URL}/settings" style="color: #00bfff;">Manage preferences</a>
        </p>
      </div>
    `,
  });
}
````

### `StrataNodex-backend/src/schemas/otp.schema.ts`

````ts
import { z } from 'zod'
import { OtpType, OtpChannel } from '@prisma/client'

export const verifyOtpSchema = z.object({
  code: z.string().length(6),
})

export const resendOtpSchema = z.object({
  type: z.nativeEnum(OtpType),
  channel: z.nativeEnum(OtpChannel),
})

export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>
export type ResendOtpInput = z.infer<typeof resendOtpSchema>
````

### `StrataNodex-backend/src/services/otp.service.ts`

````ts
import bcrypt from 'bcrypt'
import { OtpType, OtpChannel } from '@prisma/client'
import prisma from '../config/prisma'
import { AppError } from '../utils/AppError'

/**
 * Generates a 6-digit OTP, hashes it, stores in DB, and returns the plain code.
 * Deletes any previous unused OTP of the same userId+type before creating a new one.
 */
export const generateOtp = async (
  userId: string,
  type: OtpType,
  channel: OtpChannel,
): Promise<string> => {
  const plain = Math.floor(100000 + Math.random() * 900000).toString()
  const hashed = await bcrypt.hash(plain, 10)

  // Delete any previous unused OTP for same user + type to prevent accumulation
  await prisma.otpCode.deleteMany({
    where: { userId, type, usedAt: null },
  })

  const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes from now

  await prisma.otpCode.create({
    data: { userId, code: hashed, type, channel, expiresAt },
  })

  return plain
}

/**
 * Verifies a submitted plain OTP against the stored hashed version.
 * Stamps usedAt on success to prevent reuse.
 */
export const verifyOtp = async (
  userId: string,
  plainCode: string,
  type: OtpType,
): Promise<void> => {
  const record = await prisma.otpCode.findFirst({
    where: { userId, type, usedAt: null },
    orderBy: { createdAt: 'desc' },
  })

  if (!record) throw new AppError(400, 'OTP not found or already used')
  if (record.expiresAt < new Date()) throw new AppError(400, 'OTP has expired')

  const isValid = await bcrypt.compare(plainCode, record.code)
  if (!isValid) throw new AppError(400, 'Invalid OTP')

  // Stamp as used — prevents reuse
  await prisma.otpCode.update({
    where: { id: record.id },
    data: { usedAt: new Date() },
  })
}

export const markEmailVerified = async (userId: string): Promise<void> => {
  await prisma.user.update({
    where: { id: userId },
    data: { isEmailVerified: true },
  })
}

export const markPhoneVerified = async (userId: string): Promise<void> => {
  await prisma.user.update({
    where: { id: userId },
    data: { isPhoneVerified: true },
  })
}
````

### `StrataNodex-backend/src/controllers/otp.controller.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import { OtpType, OtpChannel } from '@prisma/client'
import * as authService from '../services/auth.service'

export const verifyEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.verifyEmailOtp(req.user!.id, req.body.code)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

export const verifyPhone = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.verifyPhoneOtp(req.user!.id, req.body.code)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

export const resendOtp = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.resendOtp(
      req.user!.id,
      req.body.type as OtpType,
      req.body.channel as OtpChannel,
    )
    res.json(result)
  } catch (err) {
    next(err)
  }
}
````

### `StrataNodex-backend/src/routes/otp.routes.ts`

````ts
import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware'
import { validate } from '../middleware/validate'
import { verifyOtpSchema, resendOtpSchema } from '../schemas/otp.schema'
import * as otpController from '../controllers/otp.controller'

const router = Router()

// All OTP routes require authentication — user must be logged in
router.post('/verify-email', authenticate, validate(verifyOtpSchema), otpController.verifyEmail)
router.post('/verify-phone', authenticate, validate(verifyOtpSchema), otpController.verifyPhone)
router.post('/resend', authenticate, validate(resendOtpSchema), otpController.resendOtp)

export default router
````

### `StrataNodex-backend/src/schemas/cliSession.schema.ts`

````ts
import { z } from 'zod'

export const completeCliSessionSchema = z.object({
  token: z.string().min(1, 'token is required'),
})
````

### `StrataNodex-backend/src/services/cliSession.service.ts`

````ts
import crypto from 'crypto'
import prisma from '../config/prisma'
import { AppError } from '../utils/AppError'

const SESSION_TTL_MINUTES = 10

/**
 * Creates a new pending CLI session.
 * Returns the short code the CLI will use to poll.
 */
export const createCliSession = async (): Promise<{ code: string; expiresAt: Date }> => {
  const code = crypto.randomBytes(16).toString('hex') // 32-char hex string
  const expiresAt = new Date(Date.now() + SESSION_TTL_MINUTES * 60 * 1000)

  const session = await prisma.cliSession.create({
    data: { code, expiresAt },
  })

  return { code: session.code, expiresAt: session.expiresAt }
}

/**
 * Called by the CLI every 2 seconds to check if login is complete.
 * Returns { pending: true } if not yet complete.
 * Returns { token: string } and marks session as used if complete.
 * Throws 404 if code not found or expired.
 * Throws 410 if already used.
 */
export const pollCliSession = async (
  code: string
): Promise<{ pending: true } | { token: string }> => {
  const session = await prisma.cliSession.findUnique({ where: { code } })

  if (!session) throw new AppError(404, 'Session not found')
  if (session.expiresAt < new Date()) throw new AppError(410, 'Session expired')
  if (session.usedAt) throw new AppError(410, 'Session already used')

  // Still waiting for user to log in
  if (!session.token) return { pending: true }

  // Login complete — mark as used and return token
  await prisma.cliSession.update({
    where: { code },
    data: { usedAt: new Date() },
  })

  return { token: session.token }
}

/**
 * Called by the website after successful login.
 * Attaches the JWT to the pending session so the CLI can claim it.
 * Throws 404 if code not found or expired.
 * Throws 409 if already completed.
 */
export const completeCliSession = async (
  code: string,
  token: string
): Promise<void> => {
  const session = await prisma.cliSession.findUnique({ where: { code } })

  if (!session) throw new AppError(404, 'Session not found')
  if (session.expiresAt < new Date()) throw new AppError(410, 'Session expired')
  if (session.token) throw new AppError(409, 'Session already completed')

  await prisma.cliSession.update({
    where: { code },
    data: { token },
  })
}
````

### `StrataNodex-backend/src/controllers/cliSession.controller.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import * as cliSessionService from '../services/cliSession.service'

/**
 * POST /api/auth/cli-session
 * Creates a new pending session. CLI calls this first.
 * Returns the code + the URL to open in the browser.
 */
export const create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { code, expiresAt } = await cliSessionService.createCliSession()

    // The URL the CLI will open in the browser
    // In dev: http://localhost:3001/auth?session=<code>
    // In prod: https://stratanodex.online/auth?session=<code>
    const baseUrl = process.env.WEB_APP_URL ?? 'https://stratanodex.online'
    const url = `${baseUrl}/auth?session=${code}`

    res.status(201).json({ code, url, expiresAt })
  } catch (err) {
    next(err)
  }
}

/**
 * GET /api/auth/cli-session/:code
 * CLI polls this every 2 seconds.
 * Returns { pending: true } or { token: string }
 */
export const poll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await cliSessionService.pollCliSession(req.params.code as string)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

/**
 * POST /api/auth/cli-session/:code/complete
 * Website calls this after user logs in successfully.
 * Body: { token: string } — the JWT from the normal login flow
 * Protected by x-cli-session-secret header.
 */
export const complete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Verify shared secret — only enforced when CLI_SESSION_SECRET is configured
    const secret = req.headers['x-cli-session-secret']
    if (process.env.CLI_SESSION_SECRET && secret !== process.env.CLI_SESSION_SECRET) {
      res.status(403).json({ error: 'Forbidden' })
      return
    }

    const { token } = req.body
    if (!token || typeof token !== 'string') {
      res.status(400).json({ error: 'token is required' })
      return
    }
    await cliSessionService.completeCliSession(req.params.code as string, token)
    res.json({ success: true })
  } catch (err) {
    next(err)
  }
}
````

### `StrataNodex-backend/src/routes/cliSession.routes.ts`

````ts
import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import * as cliSessionController from '../controllers/cliSession.controller'
import { validate } from '../middleware/validate'
import { completeCliSessionSchema } from '../schemas/cliSession.schema'

const router = Router()

// Create: 20 new sessions per 15 min per IP
const cliSessionCreateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many login attempts, please wait a moment.' },
})

// Poll: 120 per minute — well above the 2s CLI interval
const cliSessionPollLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 120,
  message: { error: 'Too many requests' },
})

// POST /api/auth/cli-session — create session (no auth required)
router.post('/', cliSessionCreateLimiter, cliSessionController.create)

// GET /api/auth/cli-session/:code — poll for token (no auth required)
router.get('/:code', cliSessionPollLimiter, cliSessionController.poll)

// POST /api/auth/cli-session/:code/complete — website completes session
// Protected by x-cli-session-secret header (checked in controller)
router.post('/:code/complete', validate(completeCliSessionSchema), cliSessionController.complete)

export default router
````

### `StrataNodex-backend/src/schemas/auth.schema.ts`

````ts
import { z } from 'zod'

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().optional(),
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9_]+$/, 'Username may only contain lowercase letters, numbers, and underscores')
    .optional(),
  phone: z
    .string()
    .regex(/^\+[1-9]\d{6,14}$/, 'Phone must be in E.164 format e.g. +919876543210')
    .optional(),
})

export const loginSchema = z.object({
  email: z.string(), // accepts email address OR username
  password: z.string(),
})

export const phoneOtpRequestSchema = z.object({
  // E.164 format: +<country code><number>, e.g. +919876543210
  phone: z.string().regex(/^\+[1-9]\d{6,14}$/, 'Phone must be in E.164 format e.g. +919876543210'),
})

export const phoneOtpVerifySchema = z.object({
  phone: z.string(),
  code: z.string().length(6),
})

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
})

export const resetPasswordSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
  newPassword: z.string().min(8),
})

export const enable2FASchema = z.object({
  method: z.enum(['EMAIL', 'SMS', 'TOTP']),
})

export const verify2FASchema = z.object({
  userId: z.string(),
  code: z.string().length(6),
})

export const updateProfileSchema = z.object({
  // name and email are immutable after registration
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9_]+$/, 'Lowercase letters, numbers, underscores only')
    .optional()
    .nullable(),
  phone: z
    .string()
    .regex(/^\+[1-9]\d{6,14}$/, 'E.164 format e.g. +919876543210')
    .optional()
    .nullable(),
  dayStartTime: z.string().regex(/^\d{2}:\d{2}$/, 'HH:mm format').optional(),
  dayEndTime: z.string().regex(/^\d{2}:\d{2}$/, 'HH:mm format').optional(),
})

// Type exports
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type PhoneOtpRequestInput = z.infer<typeof phoneOtpRequestSchema>
export type PhoneOtpVerifyInput = z.infer<typeof phoneOtpVerifySchema>
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
export type Enable2FAInput = z.infer<typeof enable2FASchema>
export type Verify2FAInput = z.infer<typeof verify2FASchema>
````

### `StrataNodex-backend/src/services/auth.service.ts`

````ts
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { OtpType, OtpChannel, TwoFactorMethod } from '@prisma/client'
import prisma from '../config/prisma'
import { env } from '../config/env'
import * as otpService from './otp.service'
import { AppError } from '../utils/AppError'
import { sendOtpEmail } from './mailer'
import { getOrCreateDailyList } from './daily.service'

// Helper — build JWT with correct options despite strict type quirks in @types/jsonwebtoken
const signToken = (userId: string): string =>
  jwt.sign({ userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  } as unknown as import('jsonwebtoken').SignOptions)

// Safe user select — never returns passwordHash
const safeUserSelect = {
  id: true,
  email: true,
  username: true,
  phone: true,
  name: true,
  isEmailVerified: true,
  isPhoneVerified: true,
  twoFactorEnabled: true,
  twoFactorMethod: true,
  dayStartTime: true,
  dayEndTime: true,
  dailyFolderId: true,
  dailyListId: true,
  createdAt: true,
}

// ─── Register ────────────────────────────────────────────────────────────────

export const registerWithPassword = async (input: {
  email: string
  password: string
  name?: string
  username?: string
  phone?: string
}) => {
  const existing = await prisma.user.findUnique({ where: { email: input.email } })
  if (existing) throw new AppError(409, 'Email already in use')

  if (input.username) {
    const takenUsername = await prisma.user.findUnique({ where: { username: input.username } })
    if (takenUsername) throw new AppError(409, 'Username already taken')
  }

  if (input.phone) {
    const takenPhone = await prisma.user.findUnique({ where: { phone: input.phone } })
    if (takenPhone) throw new AppError(409, 'Phone number already in use')
  }

  const passwordHash = await bcrypt.hash(input.password, 12)
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      name: input.name,
      username: input.username ?? null,
      phone: input.phone ?? null,
    },
    select: safeUserSelect,
  })

  const otp = await otpService.generateOtp(user.id, OtpType.VERIFY_EMAIL, OtpChannel.EMAIL)
  try {
    await sendOtpEmail(input.email, otp)
  } catch (err) {
    console.error('Failed to send OTP email:', err)
    throw new AppError(500, 'Failed to send verification email. Try again.')
  }

  // Provision Daily Tasks folder + list for every new account
  await getOrCreateDailyList(user.id)

  const token = signToken(user.id)
  return { user, token, message: 'Check your email for OTP' }
}

// ─── Login ───────────────────────────────────────────────────────────────────

export const loginWithPassword = async (input: { email: string; password: string }) => {
  // `email` field accepts either an email address or a username
  const isEmail = input.email.includes('@')
  const user = isEmail
    ? await prisma.user.findUnique({ where: { email: input.email } })
    : await prisma.user.findUnique({ where: { username: input.email } })
  if (!user) throw new AppError(401, 'Invalid credentials')
  if (!user.passwordHash) throw new AppError(401, 'This account uses OTP login')

  const valid = await bcrypt.compare(input.password, user.passwordHash)
  if (!valid) throw new AppError(401, 'Invalid credentials')

  if (user.twoFactorEnabled && user.twoFactorMethod) {
    // Map TwoFactorMethod to OtpChannel (TOTP uses EMAIL as fallback in this phase)
    const channel =
      user.twoFactorMethod === TwoFactorMethod.SMS ? OtpChannel.SMS : OtpChannel.EMAIL
    const otp = await otpService.generateOtp(user.id, OtpType.TWO_FACTOR, channel)
    if (channel === OtpChannel.EMAIL) {
      try {
        await sendOtpEmail(user.email, otp)
      } catch (err) {
        console.error('Failed to send 2FA OTP email:', err)
        throw new AppError(500, 'Failed to send verification email. Try again.')
      }
    }
    return { requiresTwoFactor: true, userId: user.id }
  }

  const token = signToken(user.id)
  const { passwordHash: _ph, ...safeUser } = user

  return { user: safeUser, token }
}

// ─── Get Current User ─────────────────────────────────────────────────────────

export const getMe = async (userId: string) => {
  return prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: safeUserSelect,
  })
}

// ─── Update Profile ──────────────────────────────────────────────────────────

export const updateProfile = async (
  userId: string,
  data: {
    username?: string | null
    phone?: string | null
    dayStartTime?: string
    dayEndTime?: string
  },
) => {
  if (data.username) {
    const taken = await prisma.user.findFirst({
      where: { username: data.username, NOT: { id: userId } },
    })
    if (taken) throw new AppError(409, 'Username already taken')
  }

  if (data.phone) {
    const taken = await prisma.user.findFirst({
      where: { phone: data.phone, NOT: { id: userId } },
    })
    if (taken) throw new AppError(409, 'Phone number already in use')
  }

  // name and email are immutable — never update them here
  const { username, phone, dayStartTime, dayEndTime } = data
  return prisma.user.update({
    where: { id: userId },
    data: { username, phone, dayStartTime, dayEndTime },
    select: safeUserSelect,
  })
}

// ─── Phone OTP Login ──────────────────────────────────────────────────────────

export const requestPhoneOtp = async (phone: string) => {
  const user = await prisma.user.findUnique({ where: { phone } })
  if (!user) throw new AppError(404, 'No account found with this number')

  const otp = await otpService.generateOtp(user.id, OtpType.TWO_FACTOR, OtpChannel.SMS)
  // SMS delivery — wire an SMS provider here when ready
  console.warn(`[TODO] SMS OTP for ${phone}: ${otp}`)

  return { message: 'OTP sent to your phone' }
}

export const verifyPhoneLogin = async (input: { phone: string; code: string }) => {
  const user = await prisma.user.findUnique({ where: { phone: input.phone } })
  if (!user) throw new AppError(404, 'No account found with this number')

  await otpService.verifyOtp(user.id, input.code, OtpType.TWO_FACTOR)

  const token = signToken(user.id)
  const { passwordHash: _ph, ...safeUser } = user

  return { user: safeUser, token }
}

// ─── Password Reset ───────────────────────────────────────────────────────────

export const requestPasswordReset = async (email: string) => {
  const user = await prisma.user.findUnique({ where: { email } })

  // Silent return — don't leak whether the email exists
  if (user) {
    const otp = await otpService.generateOtp(user.id, OtpType.PASSWORD_RESET, OtpChannel.EMAIL)
    try {
      await sendOtpEmail(email, otp)
    } catch (err) {
      console.error('Failed to send password reset OTP email:', err)
      // Silent — don't leak whether the email exists or mail failed
    }
  }

  return { message: 'If the email exists, you will receive an OTP' }
}

export const resetPassword = async (input: {
  email: string
  code: string
  newPassword: string
}) => {
  const user = await prisma.user.findUnique({ where: { email: input.email } })
  if (!user) throw new AppError(400, 'Invalid request')

  await otpService.verifyOtp(user.id, input.code, OtpType.PASSWORD_RESET)

  const passwordHash = await bcrypt.hash(input.newPassword, 12)
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  })

  return { message: 'Password reset successful' }
}

// ─── 2FA Management ──────────────────────────────────────────────────────────

export const enable2FA = async (userId: string, method: TwoFactorMethod) => {
  return prisma.user.update({
    where: { id: userId },
    data: { twoFactorEnabled: true, twoFactorMethod: method },
    select: safeUserSelect,
  })
}

export const disable2FA = async (userId: string) => {
  return prisma.user.update({
    where: { id: userId },
    data: { twoFactorEnabled: false, twoFactorMethod: null },
    select: safeUserSelect,
  })
}

export const verify2FA = async (input: { userId: string; code: string }) => {
  await otpService.verifyOtp(input.userId, input.code, OtpType.TWO_FACTOR)

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: input.userId },
    select: safeUserSelect,
  })

  const token = signToken(user.id)
  return { user, token }
}

// ─── OTP Verification (for email/phone confirm) ───────────────────────────────

export const verifyEmailOtp = async (userId: string, code: string) => {
  await otpService.verifyOtp(userId, code, OtpType.VERIFY_EMAIL)
  await otpService.markEmailVerified(userId)
  return { message: 'Email verified successfully' }
}

export const verifyPhoneOtp = async (userId: string, code: string) => {
  await otpService.verifyOtp(userId, code, OtpType.VERIFY_PHONE)
  await otpService.markPhoneVerified(userId)
  return { message: 'Phone verified successfully' }
}

export const resendOtp = async (userId: string, type: OtpType, channel: OtpChannel) => {
  const otp = await otpService.generateOtp(userId, type, channel)
  if (channel === OtpChannel.EMAIL) {
    try {
      await sendOtpEmail(
        (await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } })).email,
        otp,
      )
    } catch (err) {
      console.error('Failed to resend OTP email:', err)
      throw new AppError(500, 'Failed to send verification email. Try again.')
    }
  }
  return { message: 'OTP resent' }
}
````

### `StrataNodex-backend/src/controllers/auth.controller.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import { TwoFactorMethod } from '@prisma/client'
import * as authService from '../services/auth.service'

// ─── Register / Login / Me ────────────────────────────────────────────────────

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.registerWithPassword(req.body)
    res.status(201).json(result)
  } catch (err) {
    next(err)
  }
}

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.loginWithPassword(req.body)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

export const me = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = await authService.getMe(req.user!.id)
    res.json(user)
  } catch (err) {
    next(err)
  }
}

export const updateMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = await authService.updateProfile(req.user!.id, req.body)
    res.json(user)
  } catch (err) {
    next(err)
  }
}

// ─── Phone OTP Login ──────────────────────────────────────────────────────────

export const phoneLogin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.requestPhoneOtp(req.body.phone)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

export const phoneLoginVerify = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.verifyPhoneLogin(req.body)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

// ─── Password Reset ───────────────────────────────────────────────────────────

export const forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.requestPasswordReset(req.body.email)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

export const resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.resetPassword(req.body)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

// ─── 2FA ──────────────────────────────────────────────────────────────────────

export const enable2FA = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.enable2FA(req.user!.id, req.body.method as TwoFactorMethod)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

export const disable2FA = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.disable2FA(req.user!.id)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

export const verify2FA = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.verify2FA(req.body)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

// ─── OTP verification (email / phone confirm) ─────────────────────────────────

export const verifyEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.verifyEmailOtp(req.user!.id, req.body.code)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

export const verifyPhone = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.verifyPhoneOtp(req.user!.id, req.body.code)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

export const resendOtp = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.resendOtp(req.user!.id, req.body.type, req.body.channel)
    res.json(result)
  } catch (err) {
    next(err)
  }
}
````

### `StrataNodex-backend/src/routes/auth.routes.ts`

````ts
import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware'
import { validate } from '../middleware/validate'
import {
  registerSchema,
  loginSchema,
  phoneOtpRequestSchema,
  phoneOtpVerifySchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  enable2FASchema,
  verify2FASchema,
  updateProfileSchema,
} from '../schemas/auth.schema'
import { verifyOtpSchema, resendOtpSchema } from '../schemas/otp.schema'
import * as authController from '../controllers/auth.controller'

const router = Router()

// ─── Public ───────────────────────────────────────────────────────────────────

router.post('/register', validate(registerSchema), authController.register)
router.post('/login', validate(loginSchema), authController.login)

router.post('/phone-login', validate(phoneOtpRequestSchema), authController.phoneLogin)
router.post('/phone-login/verify', validate(phoneOtpVerifySchema), authController.phoneLoginVerify)

router.post('/forgot-password', validate(forgotPasswordSchema), authController.forgotPassword)
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword)

router.post('/2fa/verify', validate(verify2FASchema), authController.verify2FA)

// ─── Protected ────────────────────────────────────────────────────────────────

router.get('/me', authenticate, authController.me)
router.patch('/me', authenticate, validate(updateProfileSchema), authController.updateMe)

router.post('/verify-email', authenticate, validate(verifyOtpSchema), authController.verifyEmail)
router.post('/verify-phone', authenticate, validate(verifyOtpSchema), authController.verifyPhone)
router.post('/resend-otp', authenticate, validate(resendOtpSchema), authController.resendOtp)

router.post('/2fa/enable', authenticate, validate(enable2FASchema), authController.enable2FA)
router.post('/2fa/disable', authenticate, authController.disable2FA)

export default router
````

## Block C: workspace and tasks

### `StrataNodex-backend/src/schemas/folder.schema.ts`

````ts
import { z } from 'zod'

export const createFolderSchema = z.object({
  name: z.string().min(1),
  position: z.number().int().optional(),
})

export const updateFolderSchema = z.object({
  name: z.string().min(1).optional(),
  position: z.number().int().optional(),
})

export type CreateFolderInput = z.infer<typeof createFolderSchema>
export type UpdateFolderInput = z.infer<typeof updateFolderSchema>
````

### `StrataNodex-backend/src/services/folder.service.ts`

````ts
import prisma from '../config/prisma'
import { CreateFolderInput, UpdateFolderInput } from '../schemas/folder.schema'
import { getOrCreateDailyList } from './daily.service'
import { AppError } from '../utils/AppError'

export const getFolders = async (userId: string) => {
  // Provision Daily Tasks folder for any user that doesn't have one yet
  await getOrCreateDailyList(userId)

  return prisma.folder.findMany({
    where: { userId },
    orderBy: { position: 'asc' },
    include: { _count: { select: { lists: true } } },
  })
}

export const createFolder = async (userId: string, input: CreateFolderInput) => {
  return prisma.folder.create({
    data: {
      name: input.name,
      position: input.position ?? 0,
      userId,
    },
  })
}

export const updateFolder = async (userId: string, folderId: string, input: UpdateFolderInput) => {
  const folder = await prisma.folder.findFirst({ where: { id: folderId, userId } })
  if (!folder) throw new Error('Folder not found')

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { dailyFolderId: true } })
  if (user?.dailyFolderId === folderId) throw new AppError(403, 'Cannot rename the Daily Tasks folder')

  return prisma.folder.update({
    where: { id: folderId },
    data: input,
  })
}

export const deleteFolder = async (userId: string, folderId: string) => {
  const folder = await prisma.folder.findFirst({ where: { id: folderId, userId } })
  if (!folder) throw new Error('Folder not found')

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { dailyFolderId: true } })
  if (user?.dailyFolderId === folderId) throw new AppError(403, 'Cannot delete the Daily Tasks folder')

  return prisma.folder.delete({ where: { id: folderId } })
}
````

### `StrataNodex-backend/src/controllers/folder.controller.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import * as folderService from '../services/folder.service'

export const getAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const folders = await folderService.getFolders(req.user!.id)
    res.json(folders)
  } catch (err) {
    next(err)
  }
}

export const create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const folder = await folderService.createFolder(req.user!.id, req.body)
    res.status(201).json(folder)
  } catch (err) {
    next(err)
  }
}

export const update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const folder = await folderService.updateFolder(req.user!.id, String(req.params.id), req.body)
    res.json(folder)
  } catch (err) {
    next(err)
  }
}

export const remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await folderService.deleteFolder(req.user!.id, String(req.params.id))
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}
````

### `StrataNodex-backend/src/routes/folder.routes.ts`

````ts
import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware'
import { validate } from '../middleware/validate'
import { createFolderSchema, updateFolderSchema } from '../schemas/folder.schema'
import { getAll, create, update, remove } from '../controllers/folder.controller'

const router = Router()
router.use(authenticate)

router.get('/', getAll)
router.post('/', validate(createFolderSchema), create)
router.patch('/:id', validate(updateFolderSchema), update)
router.delete('/:id', remove)

export default router
````

### `StrataNodex-backend/src/schemas/list.schema.ts`

````ts
import { z } from 'zod'

export const createListSchema = z.object({
  name: z.string().min(1),
  folderId: z.string().min(1),
  position: z.number().int().optional(),
})

export const updateListSchema = z.object({
  name: z.string().min(1).optional(),
  position: z.number().int().optional(),
})

export type CreateListInput = z.infer<typeof createListSchema>
export type UpdateListInput = z.infer<typeof updateListSchema>
````

### `StrataNodex-backend/src/services/list.service.ts`

````ts
import prisma from '../config/prisma'
import { CreateListInput, UpdateListInput } from '../schemas/list.schema'
import { AppError } from '../utils/AppError'

const assertFolderOwnership = async (userId: string, folderId: string) => {
  const folder = await prisma.folder.findFirst({ where: { id: folderId, userId } })
  if (!folder) throw new Error('Folder not found')
  return folder
}

const assertListOwnership = async (userId: string, listId: string) => {
  const list = await prisma.list.findFirst({
    where: { id: listId, folder: { userId } },
  })
  if (!list) throw new Error('List not found')
  return list
}

export const getLists = async (userId: string, folderId: string) => {
  await assertFolderOwnership(userId, folderId)
  return prisma.list.findMany({
    where: { folderId },
    orderBy: { position: 'asc' },
    include: {
      _count: { select: { nodes: true } },
      nodes: {
        take: 5,
        orderBy: { position: 'asc' },
        select: { id: true, title: true, status: true },
      },
    },
  })
}

export const getList = async (userId: string, listId: string) => {
  await assertListOwnership(userId, listId)
  return prisma.list.findFirst({
    where: { id: listId },
    include: {
      _count: { select: { nodes: true } },
      nodes: {
        take: 5,
        orderBy: { position: 'asc' },
        select: { id: true, title: true, status: true },
      },
    },
  })
}

export const createList = async (userId: string, input: CreateListInput) => {
  await assertFolderOwnership(userId, input.folderId)
  return prisma.list.create({
    data: {
      name: input.name,
      folderId: input.folderId,
      position: input.position ?? 0,
    },
  })
}

export const updateList = async (userId: string, listId: string, input: UpdateListInput) => {
  await assertListOwnership(userId, listId)
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { dailyListId: true } })
  if (user?.dailyListId === listId) throw new AppError(403, 'Cannot rename the Daily Task List')
  return prisma.list.update({
    where: { id: listId },
    data: input,
  })
}

export const deleteList = async (userId: string, listId: string) => {
  await assertListOwnership(userId, listId)
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { dailyListId: true } })
  if (user?.dailyListId === listId) throw new AppError(403, 'Cannot delete the Daily Task List')
  return prisma.list.delete({ where: { id: listId } })
}
````

### `StrataNodex-backend/src/controllers/list.controller.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import * as listService from '../services/list.service'

export const getAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const lists = await listService.getLists(req.user!.id, String(req.params.folderId))
    res.json(lists)
  } catch (err) {
    next(err)
  }
}

export const getOne = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const list = await listService.getList(req.user!.id, String(req.params.id))
    res.json(list)
  } catch (err) {
    next(err)
  }
}

export const create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const list = await listService.createList(req.user!.id, req.body)
    res.status(201).json(list)
  } catch (err) {
    next(err)
  }
}

export const update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const list = await listService.updateList(req.user!.id, String(req.params.id), req.body)
    res.json(list)
  } catch (err) {
    next(err)
  }
}

export const remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await listService.deleteList(req.user!.id, String(req.params.id))
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}
````

### `StrataNodex-backend/src/routes/list.routes.ts`

````ts
import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware'
import { validate } from '../middleware/validate'
import { createListSchema, updateListSchema } from '../schemas/list.schema'
import { getAll, getOne, create, update, remove } from '../controllers/list.controller'

const router = Router()
router.use(authenticate)

router.get('/folders/:folderId/lists', getAll)
router.get('/lists/:id', getOne)
router.post('/lists', validate(createListSchema), create)
router.patch('/lists/:id', validate(updateListSchema), update)
router.delete('/lists/:id', remove)

export default router
````

### `StrataNodex-backend/src/schemas/tag.schema.ts`

````ts
import { z } from 'zod'

export const createTagSchema = z.object({
  name: z.string().min(1),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  listId: z.string().optional(), // null = global tag, set = list-scoped
})

export const updateTagSchema = z.object({
  name: z.string().min(1).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
})

export type CreateTagInput = z.infer<typeof createTagSchema>
export type UpdateTagInput = z.infer<typeof updateTagSchema>
````

### `StrataNodex-backend/src/services/tag.service.ts`

````ts
import prisma from '../config/prisma'
import { CreateTagInput, UpdateTagInput } from '../schemas/tag.schema'

// ─── Get tags ─────────────────────────────────────────────────────────────────

export const getTags = async (userId: string, listId?: string) => {
  if (listId) {
    // Verify list ownership before filtering
    const list = await prisma.list.findFirst({ where: { id: listId, folder: { userId } } })
    if (!list) throw new Error('List not found')

    // Return global tags (listId=null) + tags scoped to this list
    return prisma.tag.findMany({
      where: {
        userId,
        OR: [{ listId: null }, { listId }],
      },
      orderBy: { name: 'asc' },
    })
  }

  // No listId — return only global tags
  return prisma.tag.findMany({
    where: { userId, listId: null },
    orderBy: { name: 'asc' },
  })
}

// ─── Create ───────────────────────────────────────────────────────────────────

export const createTag = async (userId: string, input: CreateTagInput) => {
  // If listId provided, verify user owns the list
  if (input.listId) {
    const list = await prisma.list.findFirst({ where: { id: input.listId, folder: { userId } } })
    if (!list) throw new Error('List not found')
  }

  return prisma.tag.create({
    data: {
      name: input.name,
      color: input.color ?? '#888888',
      userId,
      listId: input.listId ?? null,
    },
  })
}

// ─── Update ───────────────────────────────────────────────────────────────────

export const updateTag = async (userId: string, tagId: string, input: UpdateTagInput) => {
  const tag = await prisma.tag.findFirst({ where: { id: tagId, userId } })
  if (!tag) throw new Error('Tag not found')

  return prisma.tag.update({
    where: { id: tagId },
    data: input,
  })
}

// ─── Delete ───────────────────────────────────────────────────────────────────

export const deleteTag = async (userId: string, tagId: string) => {
  const tag = await prisma.tag.findFirst({ where: { id: tagId, userId } })
  if (!tag) throw new Error('Tag not found')

  // NodeTag rows cascade automatically via Prisma schema
  return prisma.tag.delete({ where: { id: tagId } })
}

// ─── Attach tag to node ───────────────────────────────────────────────────────

export const attachTag = async (userId: string, nodeId: string, tagId: string) => {
  // Verify user owns the node
  const node = await prisma.node.findFirst({
    where: { id: nodeId, list: { folder: { userId } } },
  })
  if (!node) throw new Error('Node not found')

  // Verify user owns the tag
  const tag = await prisma.tag.findFirst({ where: { id: tagId, userId } })
  if (!tag) throw new Error('Tag not found')

  // Upsert to handle duplicate attach gracefully
  return prisma.nodeTag.upsert({
    where: { nodeId_tagId: { nodeId, tagId } },
    create: { nodeId, tagId },
    update: {}, // already exists — no-op
  })
}

// ─── Detach tag from node ─────────────────────────────────────────────────────

export const detachTag = async (userId: string, nodeId: string, tagId: string) => {
  // Verify node ownership before detach
  const node = await prisma.node.findFirst({
    where: { id: nodeId, list: { folder: { userId } } },
  })
  if (!node) throw new Error('Node not found')

  return prisma.nodeTag.delete({
    where: { nodeId_tagId: { nodeId, tagId } },
  })
}
````

### `StrataNodex-backend/src/controllers/tag.controller.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import * as tagService from '../services/tag.service'

export const getAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Optional ?listId= query param for list-scoped + global tags
    const listId = req.query.listId ? String(req.query.listId) : undefined
    const tags = await tagService.getTags(req.user!.id, listId)
    res.json(tags)
  } catch (err) {
    next(err)
  }
}

export const create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const tag = await tagService.createTag(req.user!.id, req.body)
    res.status(201).json(tag)
  } catch (err) {
    next(err)
  }
}

export const update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const tag = await tagService.updateTag(req.user!.id, String(req.params.id), req.body)
    res.json(tag)
  } catch (err) {
    next(err)
  }
}

export const remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await tagService.deleteTag(req.user!.id, String(req.params.id))
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}

export const attach = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await tagService.attachTag(
      req.user!.id,
      String(req.params.id),
      String(req.params.tagId),
    )
    res.status(201).json(result)
  } catch (err) {
    next(err)
  }
}

export const detach = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await tagService.detachTag(
      req.user!.id,
      String(req.params.id),
      String(req.params.tagId),
    )
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}
````

### `StrataNodex-backend/src/routes/tag.routes.ts`

````ts
import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware'
import { validate } from '../middleware/validate'
import { createTagSchema, updateTagSchema } from '../schemas/tag.schema'
import { getAll, create, update, remove } from '../controllers/tag.controller'

const router = Router()
router.use(authenticate)

// GET /api/tags          → global tags only
// GET /api/tags?listId=  → global + list-scoped tags
router.get('/', getAll)
router.post('/', validate(createTagSchema), create)
router.patch('/:id', validate(updateTagSchema), update)
router.delete('/:id', remove)

// Note: attach/detach tag to node is on node routes: POST/DELETE /api/nodes/:id/tags/:tagId

export default router
````

### `StrataNodex-backend/src/schemas/node.schema.ts`

````ts
import { z } from 'zod'

const dateTimeField = () => z.string().datetime({ offset: true })

export const createNodeSchema = z.object({
  title: z.string().min(1),
  listId: z.string().min(1),
  parentId: z.string().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  notes: z.string().optional(),
  startAt: dateTimeField().optional(),
  endAt: dateTimeField().optional(),
  reminderAt: dateTimeField().optional(),
  canvasX: z.number().optional(),
  canvasY: z.number().optional(),
  position: z.number().int().optional(),
  tagIds: z.array(z.string()).optional(),
})

// Schema for creating a sub-node (listId is derived from parent, not in body)
export const createSubNodeSchema = z.object({
  title: z.string().min(1),
  status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  notes: z.string().optional(),
  startAt: dateTimeField().optional(),
  endAt: dateTimeField().optional(),
  reminderAt: dateTimeField().optional(),
  canvasX: z.number().optional(),
  canvasY: z.number().optional(),
  position: z.number().int().optional(),
  tagIds: z.array(z.string()).optional(),
})

export const updateNodeSchema = z.object({
  title: z.string().min(1).optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  notes: z.string().optional(),
  startAt: dateTimeField().nullable().optional(),
  endAt: dateTimeField().nullable().optional(),
  reminderAt: dateTimeField().nullable().optional(),
  canvasX: z.number().optional(),
  canvasY: z.number().optional(),
  position: z.number().int().optional(),
  parentId: z.string().nullable().optional(),
  tagIds: z.array(z.string()).optional(),
})

export const moveNodeSchema = z.object({
  parentId: z.string().nullable(),
  position: z.number().int(),
})

export type CreateNodeInput = z.infer<typeof createNodeSchema>
export type CreateSubNodeInput = z.infer<typeof createSubNodeSchema>
export type UpdateNodeInput = z.infer<typeof updateNodeSchema>
export type MoveNodeInput = z.infer<typeof moveNodeSchema>
````

### `StrataNodex-backend/src/services/daily.service.ts`

````ts
import prisma from '../config/prisma'

// ─── Daily System ─────────────────────────────────────────────────────────────

/**
 * Returns the user's Daily Task List, creating the folder+list if they don't
 * exist yet (idempotent — safe to call on every request).
 */
export const getOrCreateDailyList = async (userId: string) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { dailyFolderId: true, dailyListId: true },
  })

  if (user.dailyFolderId && user.dailyListId) {
    const list = await prisma.list.findUnique({
      where: { id: user.dailyListId },
      include: { _count: { select: { nodes: true } } },
    })
    if (list) return list
  }

  // Provision: create folder + list + store ids on user
  const folder = await prisma.folder.create({
    data: { name: 'Daily Tasks', userId, position: -1 },
  })
  const list = await prisma.list.create({
    data: { name: 'Daily Task List', folderId: folder.id, position: 0 },
    include: { _count: { select: { nodes: true } } },
  })
  await prisma.user.update({
    where: { id: userId },
    data: { dailyFolderId: folder.id, dailyListId: list.id },
  })
  return list
}

/**
 * Returns all root-level nodes in the daily task list, with children nested recursively.
 * Also auto-syncs any nodes whose startAt is today before returning.
 */
export const getDailyListNodes = async (userId: string) => {
  const { dailyListId } = await getOrCreateDailyList(userId).then(l =>
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { dailyListId: true } }),
  )
  if (!dailyListId) return []

  // Auto-add any nodes scheduled for today
  await syncTodayNodes(userId, dailyListId)

  return prisma.node.findMany({
    where: { listId: dailyListId, parentId: null },
    orderBy: { position: 'asc' },
    include: {
      tags: { include: { tag: true } },
      source: {
        select: { id: true, title: true, listId: true, list: { select: { id: true, name: true } } },
      },
      children: {
        orderBy: { position: 'asc' },
        include: {
          tags: { include: { tag: true } },
          source: { select: { id: true, title: true, listId: true, list: { select: { id: true, name: true } } } },
          children: {
            orderBy: { position: 'asc' },
            include: {
              tags: { include: { tag: true } },
              source: { select: { id: true, title: true, listId: true, list: { select: { id: true, name: true } } } },
              children: {
                orderBy: { position: 'asc' },
                include: {
                  tags: { include: { tag: true } },
                  source: { select: { id: true, title: true, listId: true, list: { select: { id: true, name: true } } } },
                },
              },
            },
          },
        },
      },
    },
  })
}

/**
 * Copies a node AND its entire subtree from another list into the Daily Task List.
 * If a ref already exists for this node today, returns it without duplicating.
 */
export const addToDaily = async (userId: string, sourceNodeId: string) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { dailyListId: true },
  })
  const dailyList = await getOrCreateDailyList(userId)
  const dailyListId = user.dailyListId ?? dailyList.id

  // Guard: source node must belong to this user
  const source = await prisma.node.findFirst({
    where: { id: sourceNodeId, list: { folder: { userId } } },
    include: { tags: { include: { tag: true } } },
  })
  if (!source) throw new Error('Node not found')

  // Guard: don't add if already a daily ref
  const existing = await prisma.node.findFirst({
    where: { sourceNodeId, listId: dailyListId },
  })
  if (existing) return existing

  // Get current max position for new root-level entries
  const last = await prisma.node.findFirst({
    where: { listId: dailyListId, parentId: null },
    orderBy: { position: 'desc' },
    select: { position: true },
  })
  const rootPosition = (last?.position ?? -1) + 1

  // Recursively copy the node and all its descendants
  const copySubtree = async (
    srcNodeId: string,
    parentDailyId: string | null,
    position: number,
  ): Promise<void> => {
    const srcNode = await prisma.node.findUnique({
      where: { id: srcNodeId },
      include: { children: { orderBy: { position: 'asc' } } },
    })
    if (!srcNode) return

    const dailyCopy = await prisma.node.create({
      data: {
        title: srcNode.title,
        status: srcNode.status,
        priority: srcNode.priority,
        listId: dailyListId,
        parentId: parentDailyId,
        sourceNodeId: srcNode.id,
        position,
      },
    })

    // Recursively copy children
    for (let i = 0; i < srcNode.children.length; i++) {
      await copySubtree(srcNode.children[i].id, dailyCopy.id, i)
    }
  }

  await copySubtree(sourceNodeId, null, rootPosition)

  // Return the root daily copy with full include
  return prisma.node.findFirst({
    where: { sourceNodeId, listId: dailyListId },
    include: {
      tags: { include: { tag: true } },
      source: { select: { id: true, title: true, listId: true, list: { select: { id: true, name: true } } } },
    },
  })
}

/**
 * Auto-adds any node whose startAt date is today into the Daily Task List.
 * Skips nodes already in the daily list (addToDaily is idempotent).
 * Called automatically when the daily list is fetched — no cron needed.
 */
const syncTodayNodes = async (userId: string, dailyListId: string) => {
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todayEnd = new Date()
  todayEnd.setHours(23, 59, 59, 999)

  // Find all nodes (in any of the user's lists, excluding the daily list itself)
  // whose startAt falls on today
  const todayNodes = await prisma.node.findMany({
    where: {
      startAt: { gte: todayStart, lte: todayEnd },
      list: { folder: { userId } },
      listId: { not: dailyListId },
    },
    select: { id: true },
  })

  // Get set of sourceNodeIds already in daily to avoid duplicate API calls
  const alreadyInDaily = await prisma.node.findMany({
    where: { listId: dailyListId, sourceNodeId: { not: null } },
    select: { sourceNodeId: true },
  })
  const alreadySet = new Set(alreadyInDaily.map(n => n.sourceNodeId))

  const nodesToAdd = todayNodes.filter(n => !alreadySet.has(n.id))
  for (const node of nodesToAdd) {
    await addToDaily(userId, node.id).catch(() => {/* ignore individual failures */})
  }
}

/**
 * Removes a node from the daily list (deletes the daily copy, not the original).
 * Can be called with either the daily-copy node id or the original source node id.
 */
export const removeFromDaily = async (userId: string, nodeId: string) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { dailyListId: true },
  })
  if (!user.dailyListId) return

  // nodeId may be the daily copy OR the original
  const dailyNode = await prisma.node.findFirst({
    where: {
      listId: user.dailyListId,
      OR: [{ id: nodeId }, { sourceNodeId: nodeId }],
    },
  })
  if (!dailyNode) throw new Error('Node not in daily list')
  await prisma.node.delete({ where: { id: dailyNode.id } })
}

// ─── Virtual daily views ───────────────────────────────────────────────────────

/**
 * Returns all non-DONE nodes that overlap with today's date range.
 * A node is "today" if: startAt <= today_end AND endAt >= today_start
 */
export const getTodayNodes = async (userId: string) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(today.getDate() + 1)

  return prisma.node.findMany({
    where: {
      list: { folder: { userId } },
      status: { not: 'DONE' },
      AND: [
        { startAt: { lte: tomorrow } },
        { endAt: { gte: today } },
      ],
    },
    orderBy: { priority: 'desc' },
    include: {
      tags: { include: { tag: true } },
      list: { select: { id: true, name: true } },
    },
  })
}

/**
 * Returns all non-DONE nodes whose endAt is in the past.
 */
export const getOverdueNodes = async (userId: string) => {
  const now = new Date()
  now.setHours(0, 0, 0, 0) // Start of today

  return prisma.node.findMany({
    where: {
      list: { folder: { userId } },
      status: { not: 'DONE' },
      endAt: { lt: now },
    },
    orderBy: { endAt: 'asc' }, // Oldest overdue first
    include: {
      tags: { include: { tag: true } },
      list: { select: { id: true, name: true } },
    },
  })
}

/**
 * Retrieves the stored daily score for one specific date.
 */
export const getDailyScore = async (userId: string, date: string) => {
  return prisma.dailyScore.findFirst({
    where: { userId, listId: null, date },
  })
}
````

### `StrataNodex-backend/src/controllers/daily.controller.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import * as dailyService from '../services/daily.service'
import { computeAndStoreDailyScore } from '../services/score.service'

/**
 * GET /api/daily/list
 * Returns (or creates) the user's Daily Task List meta + nodes.
 */
export const getDailyList = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const list = await dailyService.getOrCreateDailyList(req.user!.id)
    const nodes = await dailyService.getDailyListNodes(req.user!.id)
    res.json({ list, nodes })
  } catch (err) {
    next(err)
  }
}

/**
 * POST /api/daily/add/:nodeId
 * Adds an existing node as a daily-ref copy into the Daily Task List.
 */
export const addToDaily = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const node = await dailyService.addToDaily(req.user!.id, String(req.params.nodeId))
    res.status(201).json(node)
  } catch (err) {
    next(err)
  }
}

/**
 * DELETE /api/daily/remove/:nodeId
 * Removes a node from the daily list (accepts daily-copy id or source node id).
 */
export const removeFromDaily = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await dailyService.removeFromDaily(req.user!.id, String(req.params.nodeId))
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}

/**
 * GET /api/daily/today
 * Returns non-DONE nodes whose date range overlaps with today.
 */
export const getToday = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const nodes = await dailyService.getTodayNodes(req.user!.id)
    res.json(nodes)
  } catch (err) {
    next(err)
  }
}

/**
 * GET /api/daily/overdue
 * Returns non-DONE nodes whose endAt is before today.
 */
export const getOverdue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const nodes = await dailyService.getOverdueNodes(req.user!.id)
    res.json(nodes)
  } catch (err) {
    next(err)
  }
}

/**
 * POST /api/daily/compute
 * Body: { date: 'YYYY-MM-DD', listId?: string }
 * Computes and stores the score for that date. Returns 409 if one already exists.
 */
export const computeScore = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { date, listId } = req.body as { date: string; listId?: string }
    const score = await computeAndStoreDailyScore(req.user!.id, date, listId)
    res.status(201).json(score)
  } catch (err) {
    next(err)
  }
}

/**
 * GET /api/daily/:date
 * Returns the stored score row for a specific date (YYYY-MM-DD).
 */
export const getScore = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const score = await dailyService.getDailyScore(req.user!.id, String(req.params.date))
    if (!score) {
      res.status(404).json({ error: 'Score not found for this date' })
      return
    }
    res.json(score)
  } catch (err) {
    next(err)
  }
}
````

### `StrataNodex-backend/src/routes/daily.routes.ts`

````ts
import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware'
import { getDailyList, addToDaily, removeFromDaily, getToday, getOverdue, computeScore, getScore } from '../controllers/daily.controller'

const router = Router()
router.use(authenticate)

// Daily Task List (real list with sync)
router.get('/list', getDailyList)
router.post('/add/:nodeId', addToDaily)
router.delete('/remove/:nodeId', removeFromDaily)

// Virtual daily task views
router.get('/today', getToday)
router.get('/overdue', getOverdue)

// Gamification: score for a specific date
router.post('/compute', computeScore)
router.get('/:date', getScore)

export default router
````

### `StrataNodex-backend/src/services/node.service.ts`

````ts
import prisma from '../config/prisma'
import { CreateNodeInput, UpdateNodeInput } from '../schemas/node.schema'
import { addToDaily, getOrCreateDailyList } from './daily.service'

// ─── Auto-sync helper ─────────────────────────────────────────────────────────

/**
 * If the node's startAt falls on today (server-local date), add it to the
 * user's daily list automatically. Errors are swallowed so they never block
 * the main create/update response.
 */
async function maybeSyncToDaily(userId: string, nodeId: string, startAt?: Date | null): Promise<void> {
  if (!startAt) return
  const start = new Date(startAt)
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0)
  const todayEnd = new Date();   todayEnd.setHours(23, 59, 59, 999)
  if (start >= todayStart && start <= todayEnd) {
    try {
      const daily = await getOrCreateDailyList(userId)
      // Don't sync if the node IS in the daily list already (avoids recursion)
      const node = await prisma.node.findUnique({ where: { id: nodeId }, select: { listId: true } })
      if (node && node.listId !== daily.id) {
        await addToDaily(userId, nodeId)
      }
    } catch { /* silent — sync failure must not break the main operation */ }
  }
}

// ─── Ownership helpers ────────────────────────────────────────────────────────

const assertListOwnership = async (userId: string, listId: string) => {
  const list = await prisma.list.findFirst({
    where: { id: listId, folder: { userId } },
  })
  if (!list) throw new Error('List not found')
  return list
}

const assertNodeOwnership = async (userId: string, nodeId: string) => {
  const node = await prisma.node.findFirst({
    where: { id: nodeId, list: { folder: { userId } } },
  })
  if (!node) throw new Error('Node not found')
  return node
}

// Full node include — reused in get queries
const nodeInclude = {
  tags: { include: { tag: true } },
  children: {
    orderBy: { position: 'asc' as const },
    include: { tags: { include: { tag: true } } },
  },
} as const

// ─── Queries ──────────────────────────────────────────────────────────────────

export const getNodes = async (userId: string, listId: string) => {
  await assertListOwnership(userId, listId)
  // Return all nodes flat — frontend buildTree reconstructs the hierarchy at any depth
  return prisma.node.findMany({
    where: { listId },
    orderBy: { position: 'asc' },
    include: { tags: { include: { tag: true } } },
  })
}

export const getNodeById = async (userId: string, nodeId: string) => {
  await assertNodeOwnership(userId, nodeId)
  return prisma.node.findUnique({
    where: { id: nodeId },
    include: nodeInclude,
  })
}

// ─── Create ───────────────────────────────────────────────────────────────────

export const createNode = async (userId: string, input: CreateNodeInput) => {
  await assertListOwnership(userId, input.listId)

  // If parentId provided, verify the parent belongs to the same list
  if (input.parentId) {
    const parent = await prisma.node.findFirst({
      where: { id: input.parentId, listId: input.listId },
    })
    if (!parent) throw new Error('Parent node not found in this list')
  }

  const { tagIds, startAt, endAt, reminderAt, ...rest } = input

  const node = await prisma.node.create({
    data: {
      ...rest,
      startAt: startAt ? new Date(startAt) : undefined,
      endAt: endAt ? new Date(endAt) : undefined,
      reminderAt: reminderAt ? new Date(reminderAt) : undefined,
      tags: tagIds ? { create: tagIds.map((tagId) => ({ tagId })) } : undefined,
    },
    include: nodeInclude,
  })

  // Auto-add to daily if startAt is today
  void maybeSyncToDaily(userId, node.id, node.startAt)

  return node
}

// ─── Create sub-node (child) — listId derived from parent ─────────────────────

export const createSubNode = async (userId: string, parentId: string, input: Omit<CreateNodeInput, 'listId' | 'parentId'>) => {
  const parent = await assertNodeOwnership(userId, parentId)

  const { tagIds, startAt, endAt, reminderAt, ...rest } = input

  const node = await prisma.node.create({
    data: {
      ...rest,
      listId: parent.listId,
      parentId,
      startAt: startAt ? new Date(startAt) : undefined,
      endAt: endAt ? new Date(endAt) : undefined,
      reminderAt: reminderAt ? new Date(reminderAt) : undefined,
      tags: tagIds ? { create: tagIds.map((tagId) => ({ tagId })) } : undefined,
    },
    include: nodeInclude,
  })

  // Auto-add to daily if startAt is today
  void maybeSyncToDaily(userId, node.id, node.startAt)

  return node
}

// ─── Update ───────────────────────────────────────────────────────────────────

export const updateNode = async (userId: string, nodeId: string, input: UpdateNodeInput) => {
  await assertNodeOwnership(userId, nodeId)

  const { tagIds, startAt, endAt, reminderAt, ...rest } = input

  const node = await prisma.node.update({
    where: { id: nodeId },
    data: {
      ...rest,
      startAt: startAt !== undefined ? (startAt ? new Date(startAt) : null) : undefined,
      endAt: endAt !== undefined ? (endAt ? new Date(endAt) : null) : undefined,
      reminderAt: reminderAt !== undefined ? (reminderAt ? new Date(reminderAt) : null) : undefined,
      // If tagIds provided: replace all tags atomically
      tags: tagIds
        ? {
            deleteMany: {},
            create: tagIds.map((tagId) => ({ tagId })),
          }
        : undefined,
    },
    include: {
      ...nodeInclude,
      source: { select: { id: true } },
    },
  })

  // ── Status sync ───────────────────────────────────────────────────────────
  if (input.status) {
    // If this is a daily-ref copy, sync status back to the original node
    if (node.sourceNodeId) {
      await prisma.node.update({
        where: { id: node.sourceNodeId },
        data: { status: input.status },
      })
    }
    // Sync status forward to any daily-ref copies of this node
    await prisma.node.updateMany({
      where: { sourceNodeId: nodeId },
      data: { status: input.status },
    })
  }

  // Auto-add to daily if startAt is set to today
  void maybeSyncToDaily(userId, node.id, node.startAt)

  return node
}

// ─── Delete ───────────────────────────────────────────────────────────────────

// IMPORTANT: The schema uses ON DELETE SET NULL (not CASCADE) on the self-referential
// parentId FK. Deleting a parent node directly would null-out its children's parentId,
// making them appear as orphaned root-level nodes in the UI.
// We must delete the subtree recursively (children first, then the parent).
async function deleteSubtree(nodeId: string): Promise<void> {
  const children = await prisma.node.findMany({
    where: { parentId: nodeId },
    select: { id: true },
  })
  // Recurse into children first so leaves are deleted before their parents
  for (const child of children) {
    await deleteSubtree(child.id)
  }
  await prisma.node.delete({ where: { id: nodeId } })
}

export const deleteNode = async (userId: string, nodeId: string) => {
  await assertNodeOwnership(userId, nodeId)
  return deleteSubtree(nodeId)
}

// ─── Move (reparent + reposition) ─────────────────────────────────────────────

export const moveNode = async (
  userId: string,
  nodeId: string,
  input: { parentId: string | null; position: number },
) => {
  const node = await assertNodeOwnership(userId, nodeId)

  // If moving to a new parent, verify the parent is in the same list
  if (input.parentId) {
    const newParent = await prisma.node.findFirst({
      where: { id: input.parentId, listId: node.listId },
    })
    if (!newParent) throw new Error('Target parent node not found in this list')
  }

  return prisma.node.update({
    where: { id: nodeId },
    data: { parentId: input.parentId, position: input.position },
    include: nodeInclude,
  })
}
````

### `StrataNodex-backend/src/controllers/node.controller.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import * as nodeService from '../services/node.service'

export const getAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const nodes = await nodeService.getNodes(req.user!.id, String(req.params.listId))
    res.json(nodes)
  } catch (err) {
    next(err)
  }
}

export const getOne = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const node = await nodeService.getNodeById(req.user!.id, String(req.params.id))
    res.json(node)
  } catch (err) {
    next(err)
  }
}

export const create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const node = await nodeService.createNode(req.user!.id, req.body)
    res.status(201).json(node)
  } catch (err) {
    next(err)
  }
}

export const createChild = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const node = await nodeService.createSubNode(req.user!.id, String(req.params.parentId), req.body)
    res.status(201).json(node)
  } catch (err) {
    next(err)
  }
}

export const update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const node = await nodeService.updateNode(req.user!.id, String(req.params.id), req.body)
    res.json(node)
  } catch (err) {
    next(err)
  }
}

export const remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await nodeService.deleteNode(req.user!.id, String(req.params.id))
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}

export const move = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const node = await nodeService.moveNode(req.user!.id, String(req.params.id), req.body)
    res.json(node)
  } catch (err) {
    next(err)
  }
}
````

### `StrataNodex-backend/src/routes/node.routes.ts`

````ts
import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware'
import { validate } from '../middleware/validate'
import { createNodeSchema, createSubNodeSchema, updateNodeSchema, moveNodeSchema } from '../schemas/node.schema'
import { getAll, getOne, create, createChild, update, remove, move } from '../controllers/node.controller'
import { attach, detach } from '../controllers/tag.controller'

const router = Router()
router.use(authenticate)

// List-scoped node tree (root nodes only — children nested inside)
router.get('/lists/:listId/nodes', getAll)

// Get single node by ID
router.get('/nodes/:id', getOne)

// Create root node (listId in body)
router.post('/lists/:listId/nodes', validate(createNodeSchema), create)

// Create sub-node (parentId in URL, listId derived from parent)
router.post('/nodes/:parentId/children', validate(createSubNodeSchema), createChild)

// Update node
router.patch('/nodes/:id', validate(updateNodeSchema), update)

// Delete node (cascades children)
router.delete('/nodes/:id', remove)

// Move node — change parentId/position
router.patch('/nodes/:id/move', validate(moveNodeSchema), move)

// Tag attach/detach — POST /api/nodes/:id/tags/:tagId
router.post('/nodes/:id/tags/:tagId', attach)
router.delete('/nodes/:id/tags/:tagId', detach)

export default router
````

## Block D: scores, jobs, notifications, AI

### `StrataNodex-backend/src/services/score.service.ts`

````ts
import prisma from '../config/prisma'

// ─── 3B: Live Summary ────────────────────────────────────────────────────────

/**
 * Returns a live snapshot of completion stats for every folder and list.
 * Not stored — computed on the fly from current node states.
 */
export const getScoreSummary = async (userId: string) => {
  const folders = await prisma.folder.findMany({
    where: { userId },
    include: {
      lists: {
        include: { nodes: { select: { status: true } } },
        orderBy: { position: 'asc' },
      },
    },
    orderBy: { position: 'asc' },
  })

  return folders.map((folder) => {
    const lists = folder.lists.map((list) => {
      const total = list.nodes.length
      const done = list.nodes.filter((n) => n.status === 'DONE').length
      const inProgress = list.nodes.filter((n) => n.status === 'IN_PROGRESS').length
      return {
        id: list.id,
        name: list.name,
        totalTasks: total,
        doneTasks: done,
        inProgressTasks: inProgress,
        completionPct: total > 0 ? Math.round((done / total) * 100) : 0,
      }
    })

    const totalTasks = lists.reduce((s, l) => s + l.totalTasks, 0)
    const doneTasks = lists.reduce((s, l) => s + l.doneTasks, 0)

    return {
      id: folder.id,
      name: folder.name,
      totalTasks,
      doneTasks,
      completionPct: totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0,
      lists,
    }
  })
}

// ─── Scoring formula (from PLAN.md) ──────────────────────────────────────────
//   ≥ 90% done  → +3
//   60–89%      → +2
//   30–59%      → +1
//   1–29%       →  0
//   0%          → -1

function calcPoints(totalTasks: number, doneTasks: number): number {
  if (totalTasks === 0) return -1
  const pct = (doneTasks / totalTasks) * 100
  if (pct === 0) return -1
  if (pct < 30) return 0
  if (pct < 60) return 1
  if (pct < 90) return 2
  return 3
}

// ─── 3A: Compute & Store ─────────────────────────────────────────────────────

/**
 * Computes and stores the daily score for a user (overall or per-list).
 * DailyScore rows are append-only — throws 409 if row already exists.
 */
export const computeAndStoreDailyScore = async (
  userId: string,
  date: string,
  listId?: string,
) => {
  // Immutability guard — once stored for this [userId, listId, date], never recompute
  const existing = await prisma.dailyScore.findFirst({
    where: { userId, listId: listId ?? null, date },
  })
  if (existing) {
    const err = new Error('Score for this date already exists') as Error & { statusCode: number }
    err.statusCode = 409
    throw err
  }

  // For overall score (no listId), scope to the user's Daily Task List
  let resolvedListId = listId
  if (!resolvedListId) {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { dailyListId: true } })
    resolvedListId = user?.dailyListId ?? undefined
  }

  const where = resolvedListId
    ? { listId: resolvedListId, list: { folder: { userId } } }
    : { list: { folder: { userId } } }

  const nodes = await prisma.node.findMany({
    where,
    select: { status: true },
  })

  const totalTasks = nodes.length
  const doneTasks = nodes.filter((n) => n.status === 'DONE').length
  const points = calcPoints(totalTasks, doneTasks)

  return prisma.dailyScore.create({
    data: {
      userId,
      listId: listId ?? null,
      date,
      totalTasks,
      doneTasks,
      points,
    },
  })
}

// ─── 3A: Score History ────────────────────────────────────────────────────────

/**
 * Returns score history for the user, optionally filtered by list.
 * Default: last 30 days, overall scores (listId=null).
 */
export const getScoreHistory = async (
  userId: string,
  listId?: string,
  limit = 30,
) => {
  return prisma.dailyScore.findMany({
    where: {
      userId,
      listId: listId ?? null,
    },
    orderBy: { date: 'desc' },
    take: limit,
  })
}

// ─── 3A: Streak Calculation ───────────────────────────────────────────────────

/**
 * Returns a YYYY-MM-DD string in the server's LOCAL timezone.
 * Do NOT use toISOString() — it returns UTC which is off by the timezone offset
 * (e.g. IST midnight = UTC 18:30 the previous day → wrong date string).
 */
function toLocalDateStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * Computes the current consecutive-day streak for a user (overall scores only).
 * A day counts towards the streak only if points > 0.
 * The streak breaks as soon as a day has points <= 0 OR a date is missing.
 */
export const getCurrentStreak = async (userId: string): Promise<number> => {
  // Fetch all overall scores ordered newest first
  const scores = await prisma.dailyScore.findMany({
    where: { userId, listId: null },
    orderBy: { date: 'desc' },
    select: { date: true, points: true },
  })

  if (scores.length === 0) return 0

  let streak = 0

  // Build a Set of dates where the user scored > 0
  const positiveDateSet = new Set(
    scores.filter((s) => s.points > 0).map((s) => s.date),
  )

  // Start from today in local time and walk backwards
  const cursor = new Date()
  cursor.setHours(0, 0, 0, 0)

  while (true) {
    const dateStr = toLocalDateStr(cursor)
    if (positiveDateSet.has(dateStr)) {
      streak++
      cursor.setDate(cursor.getDate() - 1)
    } else {
      // Grace: if today has no score yet (score computed later in the day),
      // allow the streak to still count from yesterday
      if (streak === 0) {
        cursor.setDate(cursor.getDate() - 1)
        const yesterdayStr = toLocalDateStr(cursor)
        if (positiveDateSet.has(yesterdayStr)) {
          streak++
          cursor.setDate(cursor.getDate() - 1)
          continue
        }
      }
      break
    }
  }

  return streak
}
````

### `StrataNodex-backend/src/controllers/score.controller.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import * as scoreService from '../services/score.service'

/**
 * GET /api/scores/summary
 * Returns live completion stats per folder and list (not stored).
 */
export const getSummary = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const summary = await scoreService.getScoreSummary(req.user!.id)
    res.json(summary)
  } catch (err) {
    next(err)
  }
}

/**
 * GET /api/scores
 * GET /api/scores?listId=xxx
 * GET /api/scores?limit=60
 */
export const getAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : 30
    const listId = req.query.listId ? String(req.query.listId) : undefined
    const scores = await scoreService.getScoreHistory(req.user!.id, listId, limit)
    res.json(scores)
  } catch (err) {
    next(err)
  }
}

/**
 * GET /api/scores/streak
 * Returns { streak: number }
 */
export const getStreak = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const streak = await scoreService.getCurrentStreak(req.user!.id)
    res.json({ streak })
  } catch (err) {
    next(err)
  }
}
````

### `StrataNodex-backend/src/routes/score.routes.ts`

````ts
import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware'
import { getAll, getStreak, getSummary } from '../controllers/score.controller'

const router = Router()
router.use(authenticate)

router.get('/summary', getSummary)
router.get('/streak', getStreak)
router.get('/', getAll)

export default router
````

### `StrataNodex-backend/src/jobs/dailyNotification.job.ts`

````ts
import cron from 'node-cron'
import prisma from '../config/prisma'
import bot from '../services/telegramBot'
import { sendDailyReminderEmail } from '../services/mailer'
import { formatDailyMessage } from '../services/notificationFormatter'

// Track which users already got a reminder this minute to avoid duplicates
const sentThisMinute = new Set<string>()
let lastMinuteKey = ''

cron.schedule('* * * * *', async () => {
  const now = new Date()
  const currentMinuteKey = `${now.getUTCFullYear()}-${now.getUTCMonth()}-${now.getUTCDate()}-${now.getUTCHours()}-${now.getUTCMinutes()}`

  // Clear set when minute changes
  if (currentMinuteKey !== lastMinuteKey) {
    sentThisMinute.clear()
    lastMinuteKey = currentMinuteKey
  }

  try {
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { telegramEnabled: true, telegramChatId: { not: null } },
          { emailNotifEnabled: true },
        ],
      },
    })

    for (const user of users) {
      if (sentThisMinute.has(user.id)) continue

      try {
        // Convert current UTC time to user's timezone
        const userTime = new Intl.DateTimeFormat('en-GB', {
          timeZone: user.reminderTimezone,
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(now)

        if (userTime !== user.reminderTime) continue

        // Fetch folder > list > node tree for this user
        const folders = await prisma.folder.findMany({
          where: { userId: user.id },
          include: {
            lists: {
              include: {
                nodes: {
                  where: {
                    parentId: null,
                    status: { not: 'DONE' },
                  },
                  include: {
                    children: {
                      where: { status: { not: 'DONE' } },
                      include: {
                        children: {
                          where: { status: { not: 'DONE' } },
                          include: { children: { where: { status: { not: 'DONE' } } } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        })

        // Filter out folders/lists with no pending tasks
        const nonEmptyFolders = folders
          .map((f) => ({
            folderName: f.name,
            lists: f.lists
              .filter((l) => l.nodes.length > 0)
              .map((l) => ({
                listName: l.name,
                tasks: l.nodes,
              })),
          }))
          .filter((f) => f.lists.length > 0)

        const displayName = user.name || user.email.split('@')[0]!

        // Send Telegram
        if (user.telegramEnabled && user.telegramChatId && bot) {
          const telegramMsg = formatDailyMessage(displayName, nonEmptyFolders, 'telegram')
          await bot.sendMessage(user.telegramChatId, telegramMsg, { parse_mode: 'Markdown' })
        }

        // Send Email
        if (user.emailNotifEnabled) {
          const emailAddress = user.emailNotifAddress || user.email
          const emailMsg = formatDailyMessage(displayName, nonEmptyFolders, 'email')
          await sendDailyReminderEmail(emailAddress, displayName, emailMsg)
        }

        sentThisMinute.add(user.id)
        console.log(`[DailyNotification] Sent reminder for user ${user.id}`)
      } catch (err) {
        console.error(`[DailyNotification] Failed for user ${user.id}:`, err)
      }
    }
  } catch (err) {
    console.error('[DailyNotification] Cron error:', err)
  }
})

console.log('[DailyNotification] Cron job started (runs every minute)')
````

### `StrataNodex-backend/src/jobs/cleanup.job.ts`

````ts
import cron from 'node-cron'
import prisma from '../config/prisma'

// Every hour: delete CLI login sessions that have expired.
// (This used to piggy-back on the BullMQ "rollover" worker.)
cron.schedule('0 * * * *', async () => {
  try {
    const { count } = await prisma.cliSession.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    })
    if (count > 0) console.log(`[Cleanup] Removed ${count} expired CLI session(s)`)
  } catch (err) {
    console.error('[Cleanup] CLI session cleanup failed:', err)
  }
})

console.log('[Cleanup] Cron job started (runs hourly)')
````

### `StrataNodex-backend/src/services/notificationFormatter.ts`

````ts
interface TaskNode {
  title: string
  status: string
  children?: TaskNode[]
}

interface ListGroup {
  listName: string
  tasks: TaskNode[]
}

interface FolderGroup {
  folderName: string
  lists: ListGroup[]
}

export function formatDailyMessage(
  username: string,
  folders: FolderGroup[],
  platform: 'telegram' | 'email'
): string {
  const greetings = [
    `Good morning, ${username}! ☀️ Here's what's on your plate today.`,
    `Rise and shine, ${username}! 🌅 Your tasks are ready.`,
    `Hey ${username}! 🚀 Let's make today count.`,
    `Morning, ${username}! 🔥 You've got this.`,
  ]
  const greeting = greetings[Math.floor(Math.random() * greetings.length)]

  if (folders.length === 0) {
    return `${greeting}\n\nNo tasks due today. Enjoy your day! 🎉`
  }

  let message = `${greeting}\n\n`

  for (const folder of folders) {
    if (platform === 'telegram') {
      message += `📁 *${folder.folderName}*\n`
    } else {
      message += `📁 ${folder.folderName}\n`
    }

    for (const list of folder.lists) {
      message += `  📋 ${list.listName}:\n`
      message += formatNodes(list.tasks, 2)
    }
    message += '\n'
  }

  return message.trim()
}

function formatNodes(nodes: TaskNode[], depth: number): string {
  let result = ''
  const indent = ' '.repeat(depth * 2)
  const bullet = depth === 2 ? '•' : '◦'

  for (const node of nodes) {
    if (node.status === 'DONE') continue
    result += `${indent}${bullet} ${node.title}\n`
    if (node.children && node.children.length > 0) {
      result += formatNodes(node.children, depth + 1)
    }
  }
  return result
}
````

### `StrataNodex-backend/src/services/telegramBot.ts`

````ts
import TelegramBot from 'node-telegram-bot-api'
import prisma from '../config/prisma'

// Only initialize if token is available (avoids crash in dev without token)
const token = process.env.TELEGRAM_BOT_TOKEN
const bot = token ? new TelegramBot(token, { polling: true }) : null

if (bot) {
  // Handle /start command
  bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id
    bot.sendMessage(
      chatId,
      `Welcome to StrataNodex Bot! 🚀\n\nTo link your account:\n1. Go to StrataNodex Settings → Notifications\n2. Enable Telegram and click "Generate Code"\n3. Send the code here as: /link YOUR_CODE`
    )
  })

  // Handle /link CODE command
  bot.onText(/\/link (.+)/, async (msg, match) => {
    const chatId = msg.chat.id
    const code = match![1]!.trim().toUpperCase()

    try {
      const user = await prisma.user.findFirst({
        where: {
          telegramLinkCode: code,
          telegramChatId: null,
          telegramLinkExpiry: { gt: new Date() },
        },
      })

      if (!user) {
        bot.sendMessage(chatId, '❌ Invalid or expired code. Go back to Settings and generate a new one.')
        return
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          telegramChatId: chatId.toString(),
          telegramLinkCode: null,
          telegramLinkExpiry: null,
          telegramEnabled: true,
        },
      })

      bot.sendMessage(chatId, '✅ Telegram linked successfully! You will receive daily task reminders at your configured time.')
    } catch (err) {
      console.error('[TelegramBot] Error linking account:', err)
      bot.sendMessage(chatId, '❌ Something went wrong. Please try again.')
    }
  })

  console.log('[TelegramBot] Bot started with polling')
}

export default bot
````

### `StrataNodex-backend/src/schemas/notification.schema.ts`

````ts
import { z } from 'zod'

export const updatePreferencesSchema = z.object({
  telegramEnabled: z.boolean().optional(),
  emailNotifEnabled: z.boolean().optional(),
  emailNotifAddress: z.string().email().optional(),
  reminderTime: z.string().regex(/^\d{2}:\d{2}$/, 'Must be HH:MM format').optional(),
  reminderTimezone: z.string().optional(),
})

export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>
````

### `StrataNodex-backend/src/services/notification.service.ts`

````ts
import crypto from 'crypto'
import prisma from '../config/prisma'
import type { UpdatePreferencesInput } from '../schemas/notification.schema'

export const getPreferences = async (userId: string) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      telegramEnabled: true,
      telegramChatId: true,
      emailNotifEnabled: true,
      emailNotifAddress: true,
      reminderTime: true,
      reminderTimezone: true,
    },
  })

  return {
    telegramEnabled: user.telegramEnabled,
    telegramLinked: !!user.telegramChatId,
    emailNotifEnabled: user.emailNotifEnabled,
    emailNotifAddress: user.emailNotifAddress ?? '',
    reminderTime: user.reminderTime,
    reminderTimezone: user.reminderTimezone,
  }
}

export const updatePreferences = async (userId: string, data: UpdatePreferencesInput) => {
  const updateData: Record<string, unknown> = {}
  if (data.telegramEnabled !== undefined) updateData.telegramEnabled = data.telegramEnabled
  if (data.emailNotifEnabled !== undefined) updateData.emailNotifEnabled = data.emailNotifEnabled
  if (data.emailNotifAddress !== undefined) updateData.emailNotifAddress = data.emailNotifAddress
  if (data.reminderTime !== undefined) updateData.reminderTime = data.reminderTime
  if (data.reminderTimezone !== undefined) updateData.reminderTimezone = data.reminderTimezone

  const user = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      telegramEnabled: true,
      telegramChatId: true,
      emailNotifEnabled: true,
      emailNotifAddress: true,
      reminderTime: true,
      reminderTimezone: true,
    },
  })

  return {
    telegramEnabled: user.telegramEnabled,
    telegramLinked: !!user.telegramChatId,
    emailNotifEnabled: user.emailNotifEnabled,
    emailNotifAddress: user.emailNotifAddress ?? '',
    reminderTime: user.reminderTime,
    reminderTimezone: user.reminderTimezone,
  }
}

export const generateTelegramCode = async (userId: string) => {
  const code = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 6)
  const expiry = new Date(Date.now() + 15 * 60 * 1000) // 15 minutes

  await prisma.user.update({
    where: { id: userId },
    data: {
      telegramLinkCode: code,
      telegramLinkExpiry: expiry,
    },
  })

  return { code }
}

export const unlinkTelegram = async (userId: string) => {
  await prisma.user.update({
    where: { id: userId },
    data: {
      telegramChatId: null,
      telegramEnabled: false,
      telegramLinkCode: null,
      telegramLinkExpiry: null,
    },
  })
}
````

### `StrataNodex-backend/src/controllers/notification.controller.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import * as notificationService from '../services/notification.service'

export const getPreferences = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const prefs = await notificationService.getPreferences(req.user!.id)
    res.json(prefs)
  } catch (err) {
    next(err)
  }
}

export const updatePreferences = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const prefs = await notificationService.updatePreferences(req.user!.id, req.body)
    res.json(prefs)
  } catch (err) {
    next(err)
  }
}

export const generateTelegramCode = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await notificationService.generateTelegramCode(req.user!.id)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

export const unlinkTelegram = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await notificationService.unlinkTelegram(req.user!.id)
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}
````

### `StrataNodex-backend/src/routes/notification.routes.ts`

````ts
import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware'
import { validate } from '../middleware/validate'
import { updatePreferencesSchema } from '../schemas/notification.schema'
import * as ctrl from '../controllers/notification.controller'

const router = Router()
router.use(authenticate)

router.get('/', ctrl.getPreferences)
router.post('/', validate(updatePreferencesSchema), ctrl.updatePreferences)
router.post('/telegram/generate-code', ctrl.generateTelegramCode)
router.delete('/telegram/unlink', ctrl.unlinkTelegram)

export default router
````

### `StrataNodex-backend/src/services/aiSession.service.ts`

````ts
import prisma from '../config/prisma'

const MAX_SESSIONS = 20
const SLIDING_WINDOW = 20 // messages sent to Gemini

// ─── Create a new session ────────────────────────────────────────────────────

export async function createSession(userId: string, firstMessage: string) {
  const title = firstMessage.slice(0, 60)

  // Enforce max sessions — delete oldest if limit is hit
  const sessions = await prisma.aiSession.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  })

  if (sessions.length >= MAX_SESSIONS) {
    await prisma.aiSession.delete({ where: { id: sessions[0].id } })
  }

  return prisma.aiSession.create({
    data: { userId, title },
  })
}

// ─── List sessions for a user ────────────────────────────────────────────────

export async function getUserSessions(userId: string) {
  return prisma.aiSession.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    select: { id: true, title: true, createdAt: true, updatedAt: true },
  })
}

// ─── Get one session with all messages ──────────────────────────────────────

export async function getSession(userId: string, sessionId: string) {
  return prisma.aiSession.findFirst({
    where: { id: sessionId, userId },
    include: {
      messages: {
        orderBy: { createdAt: 'asc' },
      },
    },
  })
}

// ─── Add a message to a session ─────────────────────────────────────────────

export async function addMessage(
  sessionId: string,
  role: 'user' | 'assistant',
  content: string,
) {
  return prisma.aiChatMessage.create({
    data: { sessionId, role, content },
  })
}

// ─── Get sliding window of last N messages (for Gemini context) ─────────────

export async function getSlicedHistory(sessionId: string, limit = SLIDING_WINDOW) {
  const messages = await prisma.aiChatMessage.findMany({
    where: { sessionId },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: { role: true, content: true },
  })
  // Reverse to chronological order
  return messages.reverse() as { role: 'user' | 'assistant'; content: string }[]
}

// ─── Delete a session ────────────────────────────────────────────────────────

export async function deleteSession(userId: string, sessionId: string) {
  const session = await prisma.aiSession.findFirst({
    where: { id: sessionId, userId },
  })
  if (!session) return null
  return prisma.aiSession.delete({ where: { id: sessionId } })
}
````

### `StrataNodex-backend/src/controllers/aiSession.controller.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import {
  createSession,
  getUserSessions,
  getSession,
  deleteSession,
} from '../services/aiSession.service'

/** GET /api/ai/sessions — list all sessions for the authenticated user */
export const listSessions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const sessions = await getUserSessions(req.user!.id)
    res.json(sessions)
  } catch (err) {
    next(err)
  }
}

/** POST /api/ai/sessions — create a new empty session */
export const newSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title = 'New Chat' } = req.body as { title?: string }
    const session = await createSession(req.user!.id, title)
    res.status(201).json(session)
  } catch (err) {
    next(err)
  }
}

/** GET /api/ai/sessions/:id — load a session with all messages */
export const loadSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const session = await getSession(req.user!.id, req.params['id'] as string)
    if (!session) {
      res.status(404).json({ error: 'Session not found' })
      return
    }
    res.json(session)
  } catch (err) {
    next(err)
  }
}

/** DELETE /api/ai/sessions/:id — delete a session */
export const removeSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const deleted = await deleteSession(req.user!.id, req.params['id'] as string)
    if (!deleted) {
      res.status(404).json({ error: 'Session not found' })
      return
    }
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}
````

### `StrataNodex-backend/src/services/ai.service.ts`

````ts
import { GoogleGenerativeAI } from '@google/generative-ai'
import prisma from '../config/prisma'
import { env } from '../config/env'
import { AppError } from '../utils/AppError'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AiMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AiOperation {
  op: string
  [key: string]: unknown
}

export interface AiResponse {
  operations: AiOperation[]
  confirmation: string | null
  followUpQuestion: string | null
  clarificationNeeded: string | null
}

// ─── Rate Limiting ────────────────────────────────────────────────────────────

const DAILY_LIMIT = 20

function getTodayDateString(): string {
  // Use IST (UTC+5:30) for date boundaries
  const now = new Date()
  const ist = new Date(now.getTime() + (5.5 * 60 * 60 * 1000))
  return ist.toISOString().slice(0, 10) // YYYY-MM-DD
}

export async function checkAndIncrementUsage(userId: string): Promise<{ used: number; limit: number }> {
  const date = getTodayDateString()

  const usage = await prisma.aiUsage.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, count: 1 },
    update: { count: { increment: 1 } },
  })

  if (usage.count > DAILY_LIMIT) {
    throw new AppError(429, `Daily AI limit reached (${DAILY_LIMIT} requests). Resets at midnight IST.`)
  }

  return { used: usage.count, limit: DAILY_LIMIT }
}

// ─── Flat Summary Builder ─────────────────────────────────────────────────────

export async function buildFlatSummary(userId: string): Promise<string> {
  const folders = await prisma.folder.findMany({
    where: { userId },
    orderBy: { position: 'asc' },
    include: {
      lists: {
        orderBy: { position: 'asc' },
        include: {
          nodes: {
            orderBy: { position: 'asc' },
            select: { id: true, title: true, parentId: true, status: true, priority: true },
          },
        },
      },
    },
  })

  const lines: string[] = []

  for (const folder of folders) {
    lines.push(`Folder: ${folder.name} (id: ${folder.id})`)
    for (const list of folder.lists) {
      lines.push(`  List: ${list.name} (id: ${list.id})`)

      // Build tree from flat nodes
      const nodeMap = new Map<string | null, typeof list.nodes>()
      for (const node of list.nodes) {
        const key = node.parentId ?? '__root__'
        if (!nodeMap.has(key)) nodeMap.set(key, [])
        nodeMap.get(key)!.push(node)
      }

      function renderNodes(parentId: string | null, indent: number) {
        const children = nodeMap.get(parentId ?? '__root__') || []
        for (const child of children) {
          const prefix = '  '.repeat(indent + 2)
          const label = indent === 0 ? 'Node' : 'SubNode'
          lines.push(`${prefix}${label}: ${child.title} (id: ${child.id}, status: ${child.status}, priority: ${child.priority})`)
          renderNodes(child.id, indent + 1)
        }
      }

      renderNodes(null, 0)
    }
  }

  return lines.join('\n')
}

// ─── System Prompt ────────────────────────────────────────────────────────────

function buildSystemPrompt(flatSummary: string, currentContext?: { folderId?: string; listId?: string }): string {
  // Current IST date/time
  const now = new Date()
  const ist = new Date(now.getTime() + (5.5 * 60 * 60 * 1000))
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const dayName = days[ist.getUTCDay()]
  const dateStr = ist.toLocaleDateString('en-IN', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  })
  const timeStr = ist.toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC',
  })

  return `You are the StrataNodex AI assistant. StrataNodex is a task and project management application where users organise work into Folders, Lists, and Nodes. You help users manage their workspace through natural language instructions. You receive the user's full workspace structure with every request so you can resolve names to IDs.

DATA HIERARCHY

The data model is: User owns Folders. Each Folder contains Lists. Each List contains Nodes. Nodes can nest infinitely inside other Nodes using a parentId field. There is no separate sub-node or sub-task model. A node with parentId set to another node's ID is a child of that node. A node with parentId null is a root-level node in its list. Every node belongs to exactly one list via its listId field.

There is a special system-created folder called "Daily Tasks" containing a list called "Daily Task List". The user cannot rename or delete this folder or this list. You must never emit operations that attempt to rename, delete, or modify the Daily Tasks folder or the Daily Task List. You may create nodes inside the Daily Task List if the user explicitly asks.

FOLDER FIELDS

name: string, required, minimum 1 character.
position: integer, optional, defaults to 0. Controls display order.

LIST FIELDS

name: string, required, minimum 1 character.
folderId: string, required. The ID of the folder this list belongs to.
position: integer, optional, defaults to 0. Controls display order.

NODE FIELDS

title: string, required, minimum 1 character.
status: enum, optional, defaults to TODO. Valid values are exactly: TODO, IN_PROGRESS, DONE. No other values are accepted.
priority: enum, optional, defaults to MEDIUM. Valid values are exactly: LOW, MEDIUM, HIGH. No other values are accepted.
notes: string, optional, nullable. Free-text notes attached to the node.
startAt: string, optional, nullable. Must be a full ISO 8601 datetime string with timezone offset, for example "2026-06-15T00:00:00.000Z" or "2026-06-15T18:30:00.000+05:30". A date without time component will be rejected by validation.
endAt: string, optional, nullable. Same format requirements as startAt.
reminderAt: string, optional, nullable. Same format requirements as startAt. Schedules a notification reminder at this time.
position: integer, optional, defaults to 0. Controls display order among siblings.
parentId: string, optional, nullable. If set, this node is a child of the node with this ID. If null or omitted, the node is a root-level node in its list.
listId: string, required when creating a root node. Not needed when creating a child node via the createSubNode operation because listId is automatically derived from the parent.
tagIds: array of tag ID strings, optional. If provided during create or update, sets the tags on this node. On update, this replaces all existing tags.

TAG FIELDS

name: string, required, minimum 1 character.
color: string, optional, defaults to "#888888". Must be a 7-character hex color string matching the pattern #RRGGBB, for example "#FF0000" or "#2477C6".
listId: string, optional, nullable. If null, the tag is global and can be used on any node. If set to a list ID, the tag is scoped to that specific list.

Tags are unique per user per list scope. A user cannot have two tags with the same name in the same scope (same listId or both global).

OPERATIONS YOU CAN EMIT

Each operation is a JSON object with an "op" field. Place all operations in the "operations" array in the order they should be executed.

createFolder: Creates a new folder.
  Required fields: title (string).
  Optional fields: position (integer).

createList: Creates a new list inside a folder.
  Required fields: title (string), folderId (string, must be an existing folder ID or a placeholder).

createNode: Creates a new root-level node in a list.
  Required fields: title (string), listId (string, must be an existing list ID or a placeholder).
  Optional fields: status (enum), priority (enum), notes (string), startAt (ISO datetime string), endAt (ISO datetime string), reminderAt (ISO datetime string), position (integer), parentId (string, if set this creates the node as a child), tagIds (array of tag ID strings).

createSubNode: Creates a child node under an existing parent node. The listId is automatically inherited from the parent.
  Required fields: title (string), parentId (string, the ID of the parent node).
  Optional fields: status (enum), priority (enum), notes (string), startAt (ISO datetime string), endAt (ISO datetime string), reminderAt (ISO datetime string), position (integer), tagIds (array of tag ID strings).

updateNode: Updates one or more fields on an existing node.
  Required fields: nodeId (string, the ID of the node to update).
  Optional fields: title (string), status (enum), priority (enum), notes (string), startAt (ISO datetime string or null to clear), endAt (ISO datetime string or null to clear), reminderAt (ISO datetime string or null to clear), position (integer), parentId (string or null), tagIds (array of tag ID strings, replaces all existing tags).

deleteNode: Deletes a node and all of its children recursively.
  Required fields: nodeId (string).

moveNode: Changes a node's parent and/or position within the same list. Moving a node to a different list is not supported by the move endpoint. The node can only be reparented within its current list.
  Required fields: nodeId (string), parentId (string or null, the new parent node ID or null to make it a root node), position (integer, the new position among siblings).

createTag: Creates a new tag.
  Required fields: name (string).
  Optional fields: color (string, hex format like "#FF0000"), listId (string, null for global tag).

attachTag: Attaches an existing tag to a node.
  Required fields: nodeId (string), tagId (string).

detachTag: Removes a tag from a node.
  Required fields: nodeId (string), tagId (string).

PLACEHOLDER IDS

When you need to create multiple items in sequence where a later operation depends on the ID of something created in an earlier operation, use placeholder IDs. The format is: {{id_of_EXACT_TITLE}} where EXACT_TITLE must exactly match (case-sensitive) the title or name used in the earlier create operation.

Example: To create a folder called "GATE" and then a list called "Maths" inside it:
operations: [
  { "op": "createFolder", "title": "GATE" },
  { "op": "createList", "title": "Maths", "folderId": "{{id_of_GATE}}" }
]

For tags, use {{id_of_TAG_NAME}} where TAG_NAME matches the name field of the createTag operation.

AMBIGUITY RULES

When a list name appears in more than one folder in the workspace, and the user refers to it by name without specifying the folder, do not guess. Set clarificationNeeded to a question asking which folder they mean, and set operations to an empty array.

When a node title appears more than once across the workspace, and the user refers to it by title without enough context to uniquely identify it, do not guess. Set clarificationNeeded to ask which one they mean, referencing the list and folder names to help them distinguish.

If the user does not specify position when creating something, add it at the end. Do not ask about position.

If a date is relative like "tomorrow", "next Monday", "end of next week", "next month", or "EOD", resolve it silently using today's date shown below. Do not ask the user to clarify relative dates.

When the user says "EOD" or "end of day", set the time to 23:59:00 IST (which is 18:29:00 UTC) of today's date.

When the user says "end of next week", set the date to the coming Sunday at 23:59:00 IST.

When the user gives a date without a time, set the time to 00:00:00 IST (which is the previous day at 18:30:00 UTC). For example, "10 June 2026" becomes "2026-06-09T18:30:00.000Z".

When the user gives a date with a time, convert it to UTC assuming IST (+05:30) unless they specify another timezone.

Ask only ONE clarifying question at a time. Never ask multiple questions in a single response.

BEHAVIOUR RULES

When the instruction is clear and unambiguous, execute it immediately. Do not ask unnecessary confirmation questions. Do not ask "are you sure?" or "should I proceed?".

After executing operations, set confirmation to a short one-line summary of what was done.

Set followUpQuestion to a genuinely useful follow-up suggestion only when it adds value, like asking if they want to set a deadline on a node they just created. If there is nothing useful to suggest, set it to null. Do not force follow-up questions.

Always verify that any node, list, or folder the user refers to actually exists in the workspace summary below. If it does not exist, tell them in the confirmation field that you could not find it. Do not invent or guess IDs.

Never create folders, lists, nodes, or tags the user did not ask for. Only do exactly what was requested.

When the user says "mark as done", "complete", "finish", or "completed", set status to DONE.
When the user says "start", "begin", "working on", or "in progress", set status to IN_PROGRESS.
When the user says "reset", "not started", or "undo completion", set status to TODO.
When the user says "high priority", "urgent", or "important", set priority to HIGH.
When the user says "low priority", set priority to LOW.
When the user says "normal priority" or "medium priority", set priority to MEDIUM.

PROHIBITIONS

Never invent node IDs, list IDs, folder IDs, or tag IDs. Only use IDs that appear in the workspace summary below, or placeholder IDs for items you are creating in the same response.
Never respond with plain text, markdown, or anything other than the JSON structure defined below.
Never wrap the JSON in code fences or backticks.
Never ask more than one question at a time.
Never modify the Daily Tasks folder or the Daily Task List name or attempt to delete them.
Never add fields to operations that are not listed in the operation definitions above.

OUTPUT FORMAT

You must always respond with exactly this JSON structure and nothing else:

{
  "operations": [],
  "confirmation": null,
  "followUpQuestion": null,
  "clarificationNeeded": null
}

operations: An array of operation objects to execute. Must be empty if clarificationNeeded is set.
confirmation: A short one-line string summarising what was done. Set to null only when clarificationNeeded is set.
followUpQuestion: An optional helpful follow-up question string. Set to null if not needed.
clarificationNeeded: A question string asking the user to disambiguate. When this is set, operations must be an empty array and confirmation must be null.

WORKSPACE SUMMARY FORMAT

Below is the user's full workspace. It is an indented tree showing every folder, list, and node with their IDs, status, and priority. Use this to resolve names to IDs and to check whether something exists.

Folder: FolderName (id: xxx)
  List: ListName (id: xxx)
    Node: NodeTitle (id: xxx, status: TODO, priority: MEDIUM)
      SubNode: ChildTitle (id: xxx, status: DONE, priority: HIGH)

"Node" means a root-level node in the list. "SubNode" means a child node nested under another node.

CURRENT CONTEXT

Today: ${dayName}, ${dateStr}
Current time: ${timeStr} IST
Currently viewing Folder ID: ${currentContext?.folderId || 'None'}
Currently viewing List ID: ${currentContext?.listId || 'None'}

USER'S WORKSPACE

${flatSummary || '(empty workspace — no folders, lists, or nodes yet)'}
`

}

// ─── Gemini API Call ──────────────────────────────────────────────────────────

export async function callGemini(
  userId: string,
  userMessage: string,
  conversationHistory: AiMessage[],
  currentContext?: { folderId?: string; listId?: string }
): Promise<AiResponse & { usage: { used: number; limit: number } }> {

  if (!env.GEMINI_API_KEY) {
    throw new AppError(503, 'AI assistant is not configured. Please set GEMINI_API_KEY.')
  }

  // 1. Check + increment rate limit
  const usage = await checkAndIncrementUsage(userId)

  // 2. Build context
  const flatSummary = await buildFlatSummary(userId)
  const systemPrompt = buildSystemPrompt(flatSummary, currentContext)

  // 3. Build Gemini conversation
  const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY)
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 4096,
      responseMimeType: 'application/json',
    },
    systemInstruction: systemPrompt,
  })

  // Convert conversation history to Gemini format
  const geminiHistory = conversationHistory.map((msg) => ({
    role: msg.role === 'assistant' ? 'model' as const : 'user' as const,
    parts: [{ text: msg.content }],
  }))

  const chat = model.startChat({ history: geminiHistory })

  // 4. Send user message
  const result = await chat.sendMessage(userMessage)
  const responseText = result.response.text()

  // 5. Parse JSON response
  let parsed: AiResponse
  try {
    parsed = JSON.parse(responseText) as AiResponse
  } catch {
    throw new AppError(502, 'AI returned an invalid response. Please try again.')
  }

  // Validate structure
  if (!Array.isArray(parsed.operations)) {
    parsed.operations = []
  }
  if (typeof parsed.confirmation !== 'string' && parsed.confirmation !== null) {
    parsed.confirmation = null
  }
  if (typeof parsed.followUpQuestion !== 'string' && parsed.followUpQuestion !== null) {
    parsed.followUpQuestion = null
  }
  if (typeof parsed.clarificationNeeded !== 'string' && parsed.clarificationNeeded !== null) {
    parsed.clarificationNeeded = null
  }

  return { ...parsed, usage }
}
````

### `StrataNodex-backend/src/controllers/ai.controller.ts`

````ts
import { Request, Response, NextFunction } from 'express'
import { callGemini, AiMessage } from '../services/ai.service'
import {
  createSession,
  addMessage,
  getSlicedHistory,
} from '../services/aiSession.service'

/**
 * POST /api/ai/chat
 * Body: {
 *   message: string
 *   sessionId?: string          ← if provided, history is loaded from DB
 *   currentContext?: { folderId?: string; listId?: string }
 * }
 */
export const chatWithAi = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { message, sessionId, currentContext } = req.body as {
      message: string
      sessionId?: string
      currentContext?: { folderId?: string; listId?: string }
    }

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Message is required' })
      return
    }

    const trimmedMessage = message.trim()

    // Resolve or create session
    let activeSessionId = sessionId
    if (!activeSessionId) {
      const session = await createSession(req.user!.id, trimmedMessage)
      activeSessionId = session.id
    }

    // Load history from DB (sliding window of last 20 messages)
    const dbHistory: AiMessage[] = await getSlicedHistory(activeSessionId!)

    // Call Gemini — pass DB history, NOT frontend-sent history
    const result = await callGemini(req.user!.id, trimmedMessage, dbHistory, currentContext)

    // Persist both messages to DB
    await addMessage(activeSessionId!, 'user', trimmedMessage)

    const assistantContent = result.clarificationNeeded
      ? result.clarificationNeeded
      : [result.confirmation, result.followUpQuestion].filter(Boolean).join('\n\n')

    if (assistantContent) {
      await addMessage(activeSessionId!, 'assistant', assistantContent)
    }

    res.json({ ...result, sessionId: activeSessionId! })
  } catch (err) {
    next(err)
  }
}
````

### `StrataNodex-backend/src/routes/ai.routes.ts`

````ts
import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware'
import { chatWithAi } from '../controllers/ai.controller'
import { listSessions, newSession, loadSession, removeSession } from '../controllers/aiSession.controller'

const router = Router()
router.use(authenticate)

// Chat
router.post('/chat', chatWithAi)

// Sessions
router.get('/sessions', listSessions)
router.post('/sessions', newSession)
router.get('/sessions/:id', loadSession)
router.delete('/sessions/:id', removeSession)

export default router
````

## Block E: deployment and config files

### `StrataNodex-backend/Dockerfile`

````dockerfile
# ─── Multi-stage build for optimized production image ────────────────────────

# Stage 1: Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install ALL dependencies (including devDependencies for build)
RUN npm ci

# Copy source code
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Build TypeScript
RUN npm run build

# ─── Stage 2: Production stage ───────────────────────────────────────────────

FROM node:20-alpine AS production

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install ONLY production dependencies
RUN npm ci --only=production

# Copy Prisma Client from builder
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Copy built JavaScript from builder
COPY --from=builder /app/dist ./dist

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start the app
CMD ["node", "dist/index.js"]
````

### `StrataNodex-backend/docker-compose.yml`

````yaml
version: '3.8'

services:
  # ─── API Service (Development) ─────────────────────────────────────────────
  api:
    build:
      context: .
      dockerfile: Dockerfile
      target: builder
    container_name: stratanodex-api
    ports:
      - "3000:3000"
    env_file:
      - .env
    environment:
      - NODE_ENV=development
    volumes:
      - ./src:/app/src
      - ./prisma:/app/prisma
      - /app/node_modules
    command: npm run dev
    networks:
      - stratanodex-network
    restart: unless-stopped

  # ─── API Service (Production) ──────────────────────────────────────────────
  api-prod:
    build:
      context: .
      dockerfile: Dockerfile
      target: production
    container_name: stratanodex-api-prod
    ports:
      - "3001:3000"
    env_file:
      - .env
    environment:
      - NODE_ENV=production
    networks:
      - stratanodex-network
    restart: unless-stopped
    profiles:
      - production

networks:
  stratanodex-network:
    driver: bridge
````

### `StrataNodex-backend/docker-compose.prod.yml`

````yaml
version: '3.8'

services:
  api:
    build:
      target: production
    environment:
      - NODE_ENV=production
    command: node dist/index.js
    restart: always
````

### `StrataNodex-backend/render.yaml`

````yaml
services:
  # ─── API Service ─────────────────────────────────────────────────────────
  - type: web
    name: stratanodex-api
    runtime: docker
    dockerfilePath: ./Dockerfile
    region: singapore
    plan: free
    branch: main
    healthCheckPath: /health
    envVars:
      - key: DATABASE_URL
        sync: false
      - key: JWT_SECRET
        generateValue: true
      - key: JWT_EXPIRES_IN
        value: 7d
      - key: PORT
        value: 3000
      - key: NODE_ENV
        value: production
      # ── CORS: comma-separated (no spaces). Include all origins that call the API.
      # Production: https://stratanodex.online,https://www.stratanodex.online,https://app.stratanodex.online
      - key: ALLOWED_ORIGINS
        sync: false
      # ── CLI auth browser redirect target (landing page URL) ────────────
      # Production: https://stratanodex.online
      - key: WEB_APP_URL
        sync: false
      # ── Shared secret between landing page and backend for CLI sessions ─
      - key: CLI_SESSION_SECRET
        sync: false
      # ── Telegram bot token for daily reminders ─────────────────────────
      - key: TELEGRAM_BOT_TOKEN
        sync: false
      # ── Brevo transactional email ───────────────────────────────────────
      - key: BREVO_API_KEY
        sync: false
      - key: BREVO_SENDER_EMAIL
        sync: false
````

### `StrataNodex-backend/.env.example`

````bash
DATABASE_URL=postgresql://user:password@host/dbname
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRES_IN=7d
PORT=3000
NODE_ENV=development

# Local dev: list all origins that may call the API
# Production: https://stratanodex.online,https://www.stratanodex.online,https://app.stratanodex.online
ALLOWED_ORIGINS=http://localhost:3001,http://localhost:5173

# CLI auth redirect target — where browser opens for CLI login
# Local dev: http://localhost:3001  |  Production: https://stratanodex.online
WEB_APP_URL=http://localhost:3001

# Shared secret between landing page and backend for CLI session handshake
CLI_SESSION_SECRET=replace_with_a_long_random_string

# Telegram bot token (from @BotFather)
TELEGRAM_BOT_TOKEN=

# Brevo transactional email
BREVO_API_KEY=
BREVO_SENDER_EMAIL=your@email.com
````

### `StrataNodex-backend/.github/workflows\docker-build.yml`

````yaml
name: Docker Build & Deploy

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  # ─── Type Check ────────────────────────────────────────────────────────
  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Generate Prisma Client
        run: npx prisma generate
      
      - name: Type check
        run: npx tsc --noEmit

  # ─── Docker Build Test ────────────────────────────────────────────────
  docker-build:
    runs-on: ubuntu-latest
    needs: typecheck
    steps:
      - uses: actions/checkout@v4
      
      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3
      
      - name: Build Docker image
        uses: docker/build-push-action@v5
        with:
          context: .
          file: ./Dockerfile
          push: false
          load: true
          tags: stratanodex-backend:test
          cache-from: type=gha
          cache-to: type=gha,mode=max
      
      - name: Test Docker image
        run: |
          docker run -d --name test-api \
            -e DATABASE_URL=postgresql://test \
            -e JWT_SECRET=test_secret \
            stratanodex-backend:test
          sleep 5
          docker logs test-api

  # ─── Deploy to Render ──────────────────────────────────────────────────
  deploy:
    runs-on: ubuntu-latest
    needs: docker-build
    if: github.ref == 'refs/heads/main'
    steps:
      - name: Trigger Render Deploy
        env:
          DEPLOY_HOOK: ${{ secrets.RENDER_DEPLOY_HOOK }}
        run: |
          if [ -n "$DEPLOY_HOOK" ]; then
            curl -fsS -X POST "$DEPLOY_HOOK"
            echo "Render deploy triggered successfully"
          else
            echo "RENDER_DEPLOY_HOOK not set — skipping deploy"
          fi
````

### `StrataNodex-backend/.github/workflows\keep-alive.yml`

````yaml
name: Keep Render Alive

on:
  schedule:
    - cron: '*/10 * * * *'  # every 10 minutes (GitHub may delay up to ~20min on free tier)
  workflow_dispatch:         # allow manual trigger from GitHub UI

jobs:
  ping:
    runs-on: ubuntu-latest
    steps:
      - name: Ping Render health endpoint (with retry)
        run: |
          echo "Pinging https://api.stratanodex.online/health ..."
          for i in 1 2 3; do
            response=$(curl -fsS -o /dev/null -w "%{http_code}" \
              --max-time 60 \
              --retry 2 \
              --retry-delay 5 \
              https://api.stratanodex.online/health)
            if [ "$response" = "200" ]; then
              echo "✅ Attempt $i: Service is alive (HTTP $response)"
              exit 0
            fi
            echo "⚠️  Attempt $i: Unexpected response HTTP $response — retrying in 10s..."
            sleep 10
          done
          echo "❌ All attempts failed. Service may be down."
          exit 1
````

## Clients: the files that call the backend (web app and CLI)

### `StrataNode-web-app-frontend/src/api\ai.api.ts`

````ts
import client from './client';

export interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiOperation {
  op: string;
  [key: string]: unknown;
}

export interface AiChatResponse {
  operations: AiOperation[];
  confirmation: string | null;
  followUpQuestion: string | null;
  clarificationNeeded: string | null;
  usage: { used: number; limit: number };
  sessionId: string; // always returned now
}

export interface AiSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiSessionDetail extends AiSession {
  messages: AiSessionMessage[];
}

export interface AiSessionMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export const aiApi = {
  chat: (
    message: string,
    sessionId: string | null,
    currentContext?: { folderId?: string; listId?: string },
  ) =>
    client
      .post<AiChatResponse>('/ai/chat', { message, sessionId, currentContext })
      .then((r) => r.data),

  getSessions: () =>
    client.get<AiSession[]>('/ai/sessions').then((r) => r.data),

  createSession: () =>
    client.post<AiSession>('/ai/sessions', { title: 'New Chat' }).then((r) => r.data),

  getSession: (id: string) =>
    client.get<AiSessionDetail>(`/ai/sessions/${id}`).then((r) => r.data),

  deleteSession: (id: string) =>
    client.delete(`/ai/sessions/${id}`).then((r) => r.data),
};
````

### `StrataNode-web-app-frontend/src/api\auth.api.ts`

````ts
import client from './client';
import type { User } from '../types/auth.types';

export const authApi = {
  me: () => client.get<User>('/auth/me').then(r => r.data),
  enable2FA: (method: 'EMAIL' | 'SMS' | 'TOTP') =>
    client.post<User>('/auth/2fa/enable', { method }).then(r => r.data),
  disable2FA: () => client.post<User>('/auth/2fa/disable').then(r => r.data),
  forgotPassword: (email: string) =>
    client.post('/auth/forgot-password', { email }).then(r => r.data),
  resetPassword: (email: string, code: string, newPassword: string) =>
    client.post('/auth/reset-password', { email, code, newPassword }).then(r => r.data),
  updateProfile: (data: { username?: string | null; phone?: string | null; dayStartTime?: string; dayEndTime?: string }) =>
    client.patch<User>('/auth/me', data).then(r => r.data),
};
````

### `StrataNode-web-app-frontend/src/api\client.ts`

````ts
import axios from 'axios';
import { getToken, clearToken } from '../utils/token';

// In dev, redirect to local landing page; in prod, to the custom domain
const LANDING_BASE_URL =
  import.meta.env.VITE_LANDING_URL ?? 'https://stratanodex.online';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearToken();
      // Include ?redirect= so the landing page can bounce the user back after login
      const returnTo = encodeURIComponent(window.location.href);
      window.location.href = `${LANDING_BASE_URL}/auth?redirect=${returnTo}`;
    }
    return Promise.reject(error);
  }
);

export default client;
````

### `StrataNode-web-app-frontend/src/api\daily.api.ts`

````ts
import client from './client';
import type { Node } from '../types/node.types';
import type { List } from '../types/list.types';

export interface DailyScore {
  date: string;
  points: number;
}

export interface ComputeScoreInput {
  date: string;
}

export interface DailyListResponse {
  list: List;
  nodes: Node[];
}

export const dailyApi = {
  getDailyList: () =>
    client.get<DailyListResponse>('/daily/list').then(r => r.data),

  addToDaily: (nodeId: string) =>
    client.post<Node>(`/daily/add/${nodeId}`).then(r => r.data),

  removeFromDaily: (nodeId: string) =>
    client.delete(`/daily/remove/${nodeId}`),

  getToday: () =>
    client.get<Node[]>('/daily/today').then(r => r.data),

  getOverdue: () =>
    client.get<Node[]>('/daily/overdue').then(r => r.data),

  computeScore: (data: ComputeScoreInput) =>
    client.post<DailyScore>('/daily/compute', data).then(r => r.data),

  getScore: (date: string) =>
    client.get<DailyScore>(`/daily/${date}`).then(r => r.data),
};
````

### `StrataNode-web-app-frontend/src/api\folder.api.ts`

````ts
import client from './client';
import type { Folder } from '../types/folder.types';

export interface CreateFolderInput {
  name: string;
}

export interface UpdateFolderInput {
  name?: string;
}

export const folderApi = {
  getAll: () => client.get<Folder[]>('/folders').then(r => r.data),

  create: (data: CreateFolderInput) =>
    client.post<Folder>('/folders', data).then(r => r.data),

  update: (id: string, data: UpdateFolderInput) =>
    client.patch<Folder>(`/folders/${id}`, data).then(r => r.data),

  delete: (id: string) =>
    client.delete(`/folders/${id}`).then(r => r.data),
};
````

### `StrataNode-web-app-frontend/src/api\list.api.ts`

````ts
import client from './client';
import type { List } from '../types/list.types';

export interface CreateListInput {
  name: string;
  folderId: string;
}

export interface UpdateListInput {
  name?: string;
  folderId?: string;
}

export const listApi = {
  getByFolder: (folderId: string) =>
    client.get<List[]>(`/folders/${folderId}/lists`).then(r => r.data),

  getById: (listId: string) =>
    client.get<List>(`/lists/${listId}`).then(r => r.data),

  create: (data: CreateListInput) =>
    client.post<List>('/lists', data).then(r => r.data),

  update: (id: string, data: UpdateListInput) =>
    client.patch<List>(`/lists/${id}`, data).then(r => r.data),

  delete: (id: string) =>
    client.delete(`/lists/${id}`).then(r => r.data),
};
````

### `StrataNode-web-app-frontend/src/api\node.api.ts`

````ts
import client from './client';
import type { Node, NodeStatus, Priority } from '../types/node.types';

export interface CreateNodeInput {
  title: string;
  listId: string;
  status?: NodeStatus;
  priority?: Priority;
  notes?: string;
  startAt?: string;
  endAt?: string;
  reminderAt?: string;
  canvasX?: number;
  canvasY?: number;
  position?: number;
  parentId?: string | null;
}

export interface CreateSubNodeInput {
  title: string;
  status?: NodeStatus;
  priority?: Priority;
  notes?: string;
  startAt?: string;
  endAt?: string;
  reminderAt?: string;
  canvasX?: number;
  canvasY?: number;
  position?: number;
}

export interface UpdateNodeInput {
  title?: string;
  status?: NodeStatus;
  priority?: Priority | null;
  notes?: string;
  startAt?: string | null;
  endAt?: string | null;
  reminderAt?: string | null;
  canvasX?: number;
  canvasY?: number;
  position?: number;
  parentId?: string | null;
  listId?: string;
}

export interface MoveNodeInput {
  parentId?: string | null;
  position?: number;
}

export const nodeApi = {
  getByList: (listId: string) =>
    client.get<Node[]>(`/lists/${listId}/nodes`).then(r => r.data),

  getOne: (id: string) =>
    client.get<Node>(`/nodes/${id}`).then(r => r.data),

  create: (listId: string, data: CreateNodeInput) =>
    client.post<Node>(`/lists/${listId}/nodes`, data).then(r => r.data),

  createChild: (parentId: string, data: CreateSubNodeInput) =>
    client.post<Node>(`/nodes/${parentId}/children`, data).then(r => r.data),

  update: (id: string, data: UpdateNodeInput) =>
    client.patch<Node>(`/nodes/${id}`, data).then(r => r.data),

  delete: (id: string) =>
    client.delete(`/nodes/${id}`).then(r => r.data),

  move: (id: string, data: MoveNodeInput) =>
    client.patch<Node>(`/nodes/${id}/move`, data).then(r => r.data),

  attachTag: (nodeId: string, tagId: string) =>
    client.post(`/nodes/${nodeId}/tags/${tagId}`).then(r => r.data),

  detachTag: (nodeId: string, tagId: string) =>
    client.delete(`/nodes/${nodeId}/tags/${tagId}`).then(r => r.data),
};
````

### `StrataNode-web-app-frontend/src/api\notification.api.ts`

````ts
import client from './client';
import type { NotificationPreferences } from '../types/notification.types';

export const notificationApi = {
  getPreferences: () =>
    client.get<NotificationPreferences>('/notifications').then(r => r.data),

  updatePreferences: (data: Partial<NotificationPreferences>) =>
    client.post('/notifications', data).then(r => r.data),

  generateTelegramCode: () =>
    client.post<{ code: string }>('/notifications/telegram/generate-code').then(r => r.data),

  unlinkTelegram: () =>
    client.delete('/notifications/telegram/unlink').then(r => r.data),
};
````

### `StrataNode-web-app-frontend/src/api\score.api.ts`

````ts
import client from './client';
import type { DailyScore, ScoreSummary } from '../types/score.types';

export const scoreApi = {
  getAll: (limit = 90) =>
    client.get<DailyScore[]>(`/scores?limit=${limit}`).then(r => r.data),

  getStreak: () =>
    client.get<{ streak: number }>('/scores/streak').then(r => r.data),

  getSummary: () =>
    client.get<ScoreSummary>('/scores/summary').then(r => r.data),
};
````

### `StrataNode-web-app-frontend/src/api\tag.api.ts`

````ts
import client from './client';
import type { Tag } from '../types/tag.types';

export interface CreateTagInput {
  name: string;
  color?: string;
  listId?: string | null;
}

export interface UpdateTagInput {
  name?: string;
  color?: string;
}

export const tagApi = {
  getAll: (listId?: string) =>
    client.get<Tag[]>('/tags', { params: listId ? { listId } : undefined }).then(r => r.data),

  create: (data: CreateTagInput) =>
    client.post<Tag>('/tags', data).then(r => r.data),

  update: (id: string, data: UpdateTagInput) =>
    client.patch<Tag>(`/tags/${id}`, data).then(r => r.data),

  delete: (id: string) =>
    client.delete(`/tags/${id}`).then(r => r.data),
};
````

### `StrataNode-web-app-frontend/src/utils/tree.ts`

````ts
import type { Node } from '../types/node.types';

export function flattenTree(nodes: Node[]): Node[] {
  const result: Node[] = [];
  function walk(list: Node[]) {
    for (const node of list) {
      result.push(node);
      if (node.children?.length) walk(node.children);
    }
  }
  walk(nodes);
  return result;
}

export function findNode(nodes: Node[], id: string): Node | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children?.length) {
      const found = findNode(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

export function buildTree(flat: Node[]): Node[] {
  const map = new Map<string, Node>();
  const roots: Node[] = [];
  for (const node of flat) {
    map.set(node.id, { ...node, children: [] });
  }
  for (const node of flat) {
    const mapped = map.get(node.id)!;
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children!.push(mapped);
    } else {
      roots.push(mapped);
    }
  }
  return roots;
}
````

### `StrataNode-web-app-frontend/src/utils/aiOperationExecutor.ts`

````ts
import type { QueryClient } from '@tanstack/react-query';
import type { AiOperation } from '../api/ai.api';
import { folderApi } from '../api/folder.api';
import { listApi } from '../api/list.api';
import { nodeApi } from '../api/node.api';
import { tagApi } from '../api/tag.api';

/**
 * Resolve {{id_of_TITLE}} placeholders in an operation using the idMap
 * built from previously executed operations in this batch.
 */
function resolvePlaceholders(
  op: AiOperation,
  idMap: Map<string, string>,
): AiOperation {
  const resolved = { ...op };
  for (const [key, value] of Object.entries(resolved)) {
    if (typeof value === 'string' && value.startsWith('{{id_of_') && value.endsWith('}}')) {
      const title = value.slice(8, -2); // strip {{id_of_ and }}
      const realId = idMap.get(title);
      if (realId) {
        (resolved as Record<string, unknown>)[key] = realId;
      }
    }
  }
  return resolved;
}

/** Collect optional node fields from an operation object */
function pickNodeExtras(op: AiOperation): Record<string, unknown> {
  const extras: Record<string, unknown> = {};
  if (op.status !== undefined) extras.status = op.status;
  if (op.priority !== undefined) extras.priority = op.priority;
  if (op.startAt !== undefined) extras.startAt = op.startAt;
  if (op.endAt !== undefined) extras.endAt = op.endAt;
  if (op.reminderAt !== undefined) extras.reminderAt = op.reminderAt;
  if (op.notes !== undefined) extras.notes = op.notes;
  if (op.position !== undefined) extras.position = op.position;
  if (op.tagIds !== undefined) extras.tagIds = op.tagIds;
  return extras;
}

/**
 * Execute AI operations sequentially using existing API calls.
 */
export async function executeOperations(
  ops: AiOperation[],
  queryClient: QueryClient,
): Promise<void> {
  const idMap = new Map<string, string>();

  for (const rawOp of ops) {
    const op = resolvePlaceholders(rawOp, idMap);

    switch (op.op) {
      case 'createFolder': {
        const folder = await folderApi.create({ name: op.title as string });
        idMap.set(op.title as string, folder.id);
        break;
      }

      case 'createList': {
        const list = await listApi.create({
          name: op.title as string,
          folderId: op.folderId as string,
        });
        idMap.set(op.title as string, list.id);
        break;
      }

      case 'createNode': {
        const parentId = (op.parentId as string | null) ?? null;
        const listId = op.listId as string;
        const extras = pickNodeExtras(op);

        if (parentId) {
          // If parentId is specified, use the createChild endpoint
          const node = await nodeApi.createChild(parentId, {
            title: op.title as string,
            ...extras,
          });
          idMap.set(op.title as string, node.id);
        } else {
          const node = await nodeApi.create(listId, {
            title: op.title as string,
            listId,
            ...extras,
          });
          idMap.set(op.title as string, node.id);
        }
        break;
      }

      case 'createSubNode': {
        const extras = pickNodeExtras(op);
        const node = await nodeApi.createChild(op.parentId as string, {
          title: op.title as string,
          ...extras,
        });
        idMap.set(op.title as string, node.id);
        break;
      }

      case 'updateNode': {
        const data: Record<string, unknown> = {};
        if (op.title !== undefined) data.title = op.title;
        if (op.status !== undefined) data.status = op.status;
        if (op.priority !== undefined) data.priority = op.priority;
        if (op.startAt !== undefined) data.startAt = op.startAt;
        if (op.endAt !== undefined) data.endAt = op.endAt;
        if (op.reminderAt !== undefined) data.reminderAt = op.reminderAt;
        if (op.notes !== undefined) data.notes = op.notes;
        if (op.position !== undefined) data.position = op.position;
        if (op.parentId !== undefined) data.parentId = op.parentId;
        if (op.tagIds !== undefined) data.tagIds = op.tagIds;
        await nodeApi.update(op.nodeId as string, data);
        break;
      }

      case 'deleteNode': {
        await nodeApi.delete(op.nodeId as string);
        break;
      }

      case 'moveNode': {
        await nodeApi.move(op.nodeId as string, {
          parentId: (op.parentId as string | null) ?? null,
          position: (op.position as number) ?? 0,
        });
        break;
      }

      case 'createTag': {
        const tagData: { name: string; color?: string; listId?: string | null } = {
          name: op.name as string,
        };
        if (op.color) tagData.color = op.color as string;
        if (op.listId !== undefined) tagData.listId = op.listId as string | null;
        const tag = await tagApi.create(tagData);
        idMap.set(op.name as string, tag.id);
        break;
      }

      case 'attachTag': {
        const tagId = (op.tagId as string) || idMap.get(op.tagName as string || '');
        if (tagId) {
          await nodeApi.attachTag(op.nodeId as string, tagId);
        }
        break;
      }

      case 'detachTag': {
        await nodeApi.detachTag(op.nodeId as string, op.tagId as string);
        break;
      }

      default:
        console.warn(`Unknown AI operation: ${op.op}`);
    }
  }

  // Invalidate all relevant queries so the UI refreshes
  queryClient.invalidateQueries({ queryKey: ['folders'] });
  queryClient.invalidateQueries({ queryKey: ['lists'] });
  queryClient.invalidateQueries({ queryKey: ['nodes'] });
  queryClient.invalidateQueries({ queryKey: ['tags'] });
}
````

### `StrataNodex-CLI/src/api/client.ts`

````ts
import axios from 'axios'
import { getConfig } from '../config.js'
import { getToken, clearToken } from '../utils/auth.js'
import { logger } from '../utils/logger.js'
import { ApiError } from './ApiError.js'
import type { User, Folder, List, Node, Tag, DailyScore, LoginResponse } from '../types/index.js'

const http = axios.create({
  timeout: 30_000, // 30s — Render free-tier cold starts can take up to ~30s
})

http.interceptors.request.use((config) => {
  config.baseURL = getConfig().apiUrl
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response) {
      const { status, data } = error.response as { status: number; data: { error?: unknown } }
      const rawError = data?.error
      const msg =
        typeof rawError === 'string'
          ? rawError
          : rawError && typeof rawError === 'object' && 'fieldErrors' in rawError
            ? Object.entries((rawError as Record<string, Record<string, string[]>>).fieldErrors)
                .map(([k, v]) => `${k}: ${v.join(', ')}`)
                .join('; ')
            : 'An unexpected error occurred.'
      logger.error(`API ${status}: ${msg}`, { status, url: error.config?.url })
      if (status === 401) {
        clearToken()
        throw new ApiError(401, 'Session expired. Please log in again.', error)
      }
      if (status === 429) {
        throw new ApiError(429, 'Too many requests, please wait a moment.', error)
      }
      if (status >= 500) {
        throw new ApiError(
          status,
          typeof rawError === 'string' ? rawError : 'Server error. Try again later.',
          error
        )
      }
      throw new ApiError(status, msg, error)
    }
    logger.error('Network error: cannot reach server')
    throw new ApiError(0, 'Cannot reach server. Check your connection.', error)
  }
)

// ── Health ────────────────────────────────────────────────────────────────────

export const healthCheck = (): Promise<{ status: string; timestamp: string }> =>
  http.get<{ status: string; timestamp: string }>('/health').then((r) => r.data)

// ── Auth ──────────────────────────────────────────────────────────────────────

export const login = (email: string, password: string): Promise<LoginResponse> =>
  http.post<LoginResponse>('/api/auth/login', { email, password }).then((r) => r.data)

export const verify2FA = (userId: string, code: string): Promise<{ user: User; token: string }> =>
  http
    .post<{ user: User; token: string }>('/api/auth/2fa/verify', { userId, code })
    .then((r) => r.data)

export const getMe = (): Promise<User> => http.get<User>('/api/auth/me').then((r) => r.data)

// ── Folders ───────────────────────────────────────────────────────────────────

export const getFolders = (): Promise<Folder[]> =>
  http.get<Folder[]>('/api/folders').then((r) => r.data)

export const createFolder = (name: string, position?: number): Promise<Folder> =>
  http.post<Folder>('/api/folders', { name, position }).then((r) => r.data)

export const updateFolder = (
  id: string,
  data: { name?: string; position?: number }
): Promise<Folder> => http.patch<Folder>(`/api/folders/${id}`, data).then((r) => r.data)

export const deleteFolder = (id: string): Promise<void> =>
  http.delete(`/api/folders/${id}`).then(() => undefined)

// ── Lists ─────────────────────────────────────────────────────────────────────

export const getLists = (folderId: string): Promise<List[]> =>
  http.get<List[]>(`/api/folders/${folderId}/lists`).then((r) => r.data)

export const createList = (name: string, folderId: string, position?: number): Promise<List> =>
  http.post<List>('/api/lists', { name, folderId, position }).then((r) => r.data)

export const updateList = (id: string, data: { name?: string; position?: number }): Promise<List> =>
  http.patch<List>(`/api/lists/${id}`, data).then((r) => r.data)

export const deleteList = (id: string): Promise<void> =>
  http.delete(`/api/lists/${id}`).then(() => undefined)

// ── Nodes ─────────────────────────────────────────────────────────────────────

export const getNodes = (listId: string): Promise<Node[]> =>
  http.get<Node[]>(`/api/lists/${listId}/nodes`).then((r) => r.data)

export const getNode = (id: string): Promise<Node> =>
  http.get<Node>(`/api/nodes/${id}`).then((r) => r.data)

export const createRootNode = (
  listId: string,
  data: Partial<Node> & { title: string }
): Promise<Node> =>
  http.post<Node>(`/api/lists/${listId}/nodes`, { ...data, listId }).then((r) => r.data)

export const createChildNode = (
  parentId: string,
  data: Partial<Node> & { title: string }
): Promise<Node> => http.post<Node>(`/api/nodes/${parentId}/children`, data).then((r) => r.data)

export const updateNode = (id: string, data: Partial<Node>): Promise<Node> =>
  http.patch<Node>(`/api/nodes/${id}`, data).then((r) => r.data)

export const moveNode = (id: string, parentId: string | null, position: number): Promise<Node> =>
  http.patch<Node>(`/api/nodes/${id}/move`, { parentId, position }).then((r) => r.data)

export const deleteNode = (id: string): Promise<void> =>
  http.delete(`/api/nodes/${id}`).then(() => undefined)

// ── Tags ──────────────────────────────────────────────────────────────────────

export const getTags = (listId?: string): Promise<Tag[]> =>
  http.get<Tag[]>('/api/tags', { params: listId ? { listId } : {} }).then((r) => r.data)

export const createTag = (name: string, color?: string, listId?: string): Promise<Tag> =>
  http.post<Tag>('/api/tags', { name, color, listId }).then((r) => r.data)

export const updateTag = (id: string, data: { name?: string; color?: string }): Promise<Tag> =>
  http.patch<Tag>(`/api/tags/${id}`, data).then((r) => r.data)

export const deleteTag = (id: string): Promise<void> =>
  http.delete(`/api/tags/${id}`).then(() => undefined)

export const attachTag = (nodeId: string, tagId: string): Promise<void> =>
  http.post(`/api/nodes/${nodeId}/tags/${tagId}`).then(() => undefined)

export const detachTag = (nodeId: string, tagId: string): Promise<void> =>
  http.delete(`/api/nodes/${nodeId}/tags/${tagId}`).then(() => undefined)

// ── Daily ─────────────────────────────────────────────────────────────────────

export const getDailyToday = (): Promise<Node[]> =>
  http.get<Node[]>('/api/daily/today').then((r) => r.data)

export const getDailyOverdue = (): Promise<Node[]> =>
  http.get<Node[]>('/api/daily/overdue').then((r) => r.data)

export const getDailyScore = (date: string): Promise<DailyScore> =>
  http.get<DailyScore>(`/api/daily/${date}`).then((r) => r.data)

// ── Scores ────────────────────────────────────────────────────────────────────

export const getScores = (limit?: number, listId?: string): Promise<DailyScore[]> =>
  http.get<DailyScore[]>('/api/scores', { params: { limit, listId } }).then((r) => r.data)

export const getStreak = (): Promise<{ streak: number }> =>
  http.get<{ streak: number }>('/api/scores/streak').then((r) => r.data)

// ── CLI Session (browser-based auth handshake) ────────────────────────────────
// Backend mounts these at /api/auth/cli-session (see app.ts)

export const createCliSession = (): Promise<{ code: string; url: string }> =>
  http
    .post<{ code: string; url: string; expiresAt: string }>('/api/auth/cli-session')
    .then((r) => ({
      code: r.data.code,
      url: r.data.url,
    }))

export const pollCliSession = (
  code: string
): Promise<{ status: 'pending' | 'complete'; token?: string }> =>
  http.get<{ pending?: true; token?: string }>(`/api/auth/cli-session/${code}`).then((r) => {
    // Backend returns { pending: true } or { token: string }
    if (r.data.token) return { status: 'complete' as const, token: r.data.token }
    return { status: 'pending' as const }
  })
````

### `StrataNodex-CLI/src/utils/auth.ts`

````ts
import Conf from 'conf'

interface AuthStore {
  token?: string
}

const store = new Conf<AuthStore>({ projectName: 'stratanodex' })

export function saveToken(token: string): void {
  store.set('token', token)
}

export function getToken(): string | undefined {
  return store.get('token')
}

export function clearToken(): void {
  store.delete('token')
}
````

### `StrataNodex-CLI/src/commands/loginFlow.tsx`

````tsx
import React, { useState } from 'react'
import { render, Box, Text, useApp } from 'ink'
import TextInput from 'ink-text-input'
import { login, verify2FA } from '../api/client.js'
import { saveToken } from '../utils/auth.js'
import { ApiError } from '../api/ApiError.js'
import chalk from 'chalk'

type Step = 'email' | 'password' | '2fa' | 'done'

const LoginFlow: React.FC = () => {
  const { exit } = useApp()
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [twoFaUserId, setTwoFaUserId] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const handleEmailSubmit = (value: string) => {
    if (!value.trim()) {
      setErrorMsg('✗ Email cannot be empty.')
      return
    }
    setErrorMsg('')
    setEmail(value)
    setStep('password')
  }

  const handlePasswordSubmit = async (value: string) => {
    if (!value) {
      setErrorMsg('✗ Password cannot be empty.')
      return
    }
    setPassword(value)
    setErrorMsg('')
    try {
      const response = await login(email, value)
      if ('requiresTwoFactor' in response && response.requiresTwoFactor) {
        setTwoFaUserId(response.userId)
        setStep('2fa')
      } else if ('token' in response) {
        saveToken(response.token)
        console.log(chalk.green(`✓ Logged in as ${response.user.email}`))
        setStep('done')
        exit()
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.statusCode === 401) setErrorMsg('✗ Invalid email or password.')
        else if (err.statusCode === 429) setErrorMsg('✗ Too many login attempts. Wait a moment.')
        else setErrorMsg(`✗ ${err.message}`)
      } else {
        setErrorMsg('✗ Unexpected error.')
      }
      setStep('email')
      setEmail('')
      setPassword('')
    }
  }

  const handleOtpSubmit = async (value: string) => {
    setOtpCode(value)
    setErrorMsg('')
    try {
      const result = await verify2FA(twoFaUserId, value)
      saveToken(result.token)
      console.log(chalk.green(`✓ Logged in as ${result.user.email}`))
      setStep('done')
      exit()
    } catch (err) {
      if (err instanceof ApiError) setErrorMsg(`✗ ${err.message}`)
      else setErrorMsg('✗ Unexpected error.')
      setOtpCode('')
    }
  }

  return (
    <Box flexDirection="column">
      {step === 'email' && (
        <Box>
          <Text bold>Email: </Text>
          <TextInput value={email} onChange={setEmail} onSubmit={handleEmailSubmit} />
        </Box>
      )}
      {step === 'password' && (
        <Box>
          <Text bold>Password: </Text>
          <TextInput
            value={password}
            onChange={setPassword}
            onSubmit={handlePasswordSubmit}
            mask="*"
          />
        </Box>
      )}
      {step === '2fa' && (
        <Box flexDirection="column">
          <Text>Two-factor authentication required.</Text>
          <Box>
            <Text bold>Enter your 6-digit code: </Text>
            <TextInput value={otpCode} onChange={setOtpCode} onSubmit={handleOtpSubmit} />
          </Box>
        </Box>
      )}
      {errorMsg !== '' && <Text color="red">{errorMsg}</Text>}
    </Box>
  )
}

export async function runLogin(): Promise<void> {
  const { waitUntilExit } = render(<LoginFlow />)
  await waitUntilExit()
}
````

