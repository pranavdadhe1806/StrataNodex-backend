# StrataNodex - Project Understanding

Concepts learned while owning this project, one note each. Not a to-do list: bugs and fixes live in `StrataNodex - Optimization.md` (linked as OPT-IDs).

**Legend**
- **Confident:** ✅ can explain it without notes · 🟡 partly · ❌ not yet. Revisit 🟡 and ❌ before each study session.
- IDs are permanent. Never reuse or renumber.

## Map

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

### N-001 · Request pipeline (route → controller → service)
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

### N-002 · Zod (request validation)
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

### N-003 · Error status codes: `AppError` vs plain `Error`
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

### N-004 · PostgreSQL enums are stored compactly
Learned: 2026-12-11 · Area: Database · Confident: 🟡

**One-line summary:** a Postgres `enum` column (like `NodeStatus`) takes 4 bytes per row internally, not the full text.

**The problem it solves:** storing "IN_PROGRESS" as text repeats the string on every row; an enum is smaller, and invalid values are rejected by the database.

**In this project:** `NodeStatus` (TODO / IN_PROGRESS / DONE), `Priority`, `OtpType`, `OtpChannel`, `TwoFactorMethod` in `prisma/schema.prisma`.

**Gotchas / what I got wrong at first:** adding a new enum value needs a migration; removing one is harder. Choose carefully.

**Test yourself:** why can't a client set `status: "FINISHED"`?

**Related:** N-002

---

### N-005 · JWT (token) vs JWT secret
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

### N-006 · Row-Level Security (RLS)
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

### N-007 · Defense in depth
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

### N-008 · Zero-trust
Learned: 2026-12-11 · Area: Security · Confident: 🟡

**One-line summary:** "never trust, always verify": nothing is trusted just because it is inside the system.

**Analogy:** the old model is a castle with a moat (inside = safe). Zero-trust checks ID at every door inside the castle.

**In this project:** the database should not blindly trust the backend either; RLS makes it verify the user for every query.

**Related:** N-006, N-007

---

### N-009 · AES-256 and KMS (encryption at rest)
Learned: 2026-12-11 · Area: Security · Confident: 🟡

**One-line summary:** AES-256 is the encryption standard used to lock data on disk; KMS is the service that creates and guards the keys.

**In this project:** provided by the database host (e.g. Neon/AWS), not by our code. Data is decrypted in memory while queries run, and encrypted when written to disk.

**Gotchas / what I got wrong at first:** it protects against stolen disks or snapshots, **not** against a bug in our API or a stolen JWT.

**Related:** N-007

---

### N-010 · TOCTOU race conditions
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

### N-011 · Staging unverified signups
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

### N-012 · AI budgets: requests vs tokens
Learned: 2026-12-11 · Area: AI · Confident: 🟡

**One-line summary:** AI providers bill by tokens, so a fair limit counts tokens, not requests.

**The problem it solves:** "20 requests/day" treats "add milk" and a 50-page paste as equal, though one can cost hundreds of times more.

**In this project:** `AiUsage.count` and `DAILY_LIMIT = 20` in `ai.service.ts`. Gemini returns `usageMetadata` (`promptTokenCount`, `candidatesTokenCount`, `totalTokenCount`) on `result.response`.

**Gotchas / what I got wrong at first:** the usage counter currently increments before the call, so failed calls still use quota; the entire workspace is included in every prompt.

**Related:** OPT-008

---

### N-013 · Why Redis and BullMQ were removed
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

### N-014 · Proxies, `X-Forwarded-For` and `trust proxy`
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

### N-015 · Helmet (security response headers)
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

### N-016 · Morgan (request logging)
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
