# StrataNodex - Optimization

Everything that should be **fixed, hardened, sped up, or built** lives here. One entry per item.
Concepts you need to *understand* an item live in `StrataNodex - Project Understanding.md` (linked as N-IDs).

**Legend**
- **Type:** Security · Bug · Performance · Robustness · Cleanup · Feature
- **Priority:** P0 fix first · P1 real bug · P2 hardening / speed / tidy-up
- **Status:** Open → In progress → Fixed → Won't fix (reason required)
- IDs are permanent. Never reuse or renumber.

## Index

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

### OPT-001 · Build broken: BullMQ/Redis half-removed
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

### OPT-002 · AI chat session ownership not checked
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

### OPT-003 · Plain `Error` gives 500 instead of 404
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

### OPT-004 · Prisma and Zod errors not mapped in error handler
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

### OPT-005 · Duplicate-registration race (TOCTOU)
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

### OPT-006 · Abandoned signups lock the email forever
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

### OPT-007 · URL params and query strings not validated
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

### OPT-008 · AI limit counts requests, not tokens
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

### OPT-009 · No database-level isolation (Row-Level Security)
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

### OPT-010 · `trust proxy` hardcoded to 1 instead of an env variable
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
