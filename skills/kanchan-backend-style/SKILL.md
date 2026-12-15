---
name: kanchan-backend-style
description: "Kanchan Nath's personal Node.js / Express backend coding style, architecture conventions, folder layout, dual-DB patterns, Redis caching, BullMQ workers, Zod validation, and Jest + Supertest testing philosophy. Load and apply whenever writing, refactoring, or planning server-side backend logic in any repository for Kanchan."
---

# Kanchan Nath — Personal Backend Engineering Style & Playbook

Extracted directly from Kanchan Nath's hand-written backend codebase in `StudeQ-App/server/`. Follow these exact structural, syntactic, operational, and testing conventions whenever authoring backend code for Kanchan across any project.

---

## 1. Module System, Syntax & File Organization

- **Runtime & Modules:** Node.js pure ES Modules (`"type": "module"`). **Every relative import MUST include explicit `.js` extension** (`import { app } from "./app.js"`).
- **Formatting Cadence:**
  - Double quotes (`"..."`), **semicolons omitted** in controllers, routes, services, lib, and index files (avoid introducing noisy mixed formatting).
  - Concise inline `//` section comments & practical "why" notes (e.g., `// non-fatal`, `// query Prisma user for current plan`) instead of verbose multi-line JSDoc blocks.
- **Directory Layout:**
  - `configs/` (`env.js`, `cors.js`) — env bootstrapping and allowlist helpers loaded first in `index.js`.
  - `constants/` (`*.constant.js`) — static seed arrays and `Object.freeze()` maps.
  - `controllers/` (`<domain>.controller.js`) — HTTP request handlers wrapped in `asyncHandler`, exporting named handlers grouped cleanly at EOF (`export { ... }`).
  - `routes/` (`<domain>.route.js`) — `const router = Router()`, chaining `router.route("/path").get(verifyJWT, handler).post(...)` and exporting `export default router`.
  - `validators/` (`<domain>.validator.js`) — inline exported Zod schemas (`export const ...Schema = z.object(...)`).
  - `middlewares/` (`auth.middleware.js`, `multer.middleware.js`, `rateLimiter.middleware.js`).
  - `models/` (`<entity>.model.js`) — Mongoose document schemas (`timestamps: true`), using `returnDocument: "after"` on `findOneAndUpdate`.
  - `prisma/` — PostgreSQL relational core (`User`, billing plans, XP/streak, relational rooms) via Prisma + `@prisma/adapter-pg` `pg.Pool`.
  - `lib/` — singletons & external adapters (`mongoClient.js`, `prisma.js`, `redisClient.js`, `socket.js`, `razorpay.js`, `groq/*`, `cronJobs/*`).
  - `services/` & `worker/` & `queue/` — pure domain engines (chunking, vectorDb, xpService, icsFile, textExtractor) and BullMQ producers/workers/QueueEvents.
  - `utils/` (`Async.js` for `ApiError` & `ApiResponse`, `asyncHandler.js`, `llm.utils.js`).
  - `helpers/` (`generateToken.js`) & `logger/` (`index.js` switching `developmentLogger` / `productionLogger`).

---

## 2. Core Request, Error & Response Contract

- **Uniform Response Envelope (`utils/Async.js`):**
  ```js
  return res.status(200).json(new ApiResponse(200, data, "Human-readable message"))
  ```
  - Use `{}` for empty/ack payloads (deletes, pin toggles, logout, `202 Accepted` queued jobs, verification acks).
- **Exception-Driven Control Flow (`utils/Async.js` + `utils/asyncHandler.js`):**
  - Every async route handler wraps with `asyncHandler(async (req, res) => { ... })`.
  - Reject invalid state/auth/inputs immediately with `throw new ApiError(statusCode, "Contextual message")`.
  - End `app.js` with a JSON 404 handler (`{ success: false, message: "Route not found" }`) and 4-arg global error middleware (`statusCode`, `success: false`, `message`, optional dev `stack`).
- **Validation Standard:**
  - Validate `req.body`, `req.params`, and `req.query` using Zod `.safeParse(...)` -> throw `new ApiError(400, error.issues.map(e => e.message).join(", "))` (no duplicated redundant `if (!field)` checks after strict Zod validation).
  - Always guard Mongo IDs (`mongoose.Types.ObjectId.isValid(id)`), coerce Postgres IDs strictly, and scope EVERY query/mutation to `req.user.id` (`{ _id: id, userId }`) to prevent IDOR.

---

## 3. Production Infrastructure Patterns

- **Lazy Singletons Everywhere:** Initialize external SDKs (`getPaymentQueue`, `getAIResponseQueue`, `getRazorpay`, `getIndex`, `getEmbedder`, `initSocket/getIO`) lazily via module-scoped `let instance = null` so importing `app.js` in unit tests never crashes on missing env vars.
- **Redis (`ioredis`) Standard Usage:**
  - Configure TLS automatically when `REDIS_URL` starts with `rediss://`, plus `maxRetriesPerRequest: null` for BullMQ compatibility.
  - Clear namespaced key prefixes: `user-cache:${userId}`, `entitlement:${userId}`, `quota:${userId}:${period}`, `webhook:${provider}:${eventId}`, `rl:${prefix}:`.
  - Wrap cache reads/writes/deletes in non-fatal `try/catch` (`logger.error(...)`) so Redis outages gracefully degrade to DB instead of failing user requests, while **invalidating** `user-cache:${userId}` on profile, login/logout, XP, and subscription changes.
  - Use `SET key '1' EX <ttl> NX` for webhook/job idempotency locks.
- **BullMQ Queues, Workers & Realtime Feedback:**
  - Deterministic SHA-256 `jobId`s for idempotent AI jobs (`attempts: 3` or `5`, exponential backoff).
  - Support both standalone worker execution (`node worker.js`) and `RUN_EMBEDDED_WORKER === "true"` inside `index.js` for free-tier single-container deploys.
  - Clean `SIGTERM` / `SIGINT` graceful shutdown sequence: close `io`, workers, `QueueEvents`, Redis, BullMQ queues, Prisma pool, and HTTP server cleanly.
- **Webhook Middleware Ordering Guardrail:** Mount `express.raw({ type: "application/json" })` webhook routes **before** global `express.json()` in `app.js` so HMAC signature verification hashes the exact raw body.
- **AI / LLM Safety & Resilience:**
  - Isolate untrusted user/document text inside XML tags (`<document>`, `<search_results>`) with prompt-injection instructions ignoring directives inside tags.
  - Enforce input truncation caps, `429` rate-limit detection, `extractJSON()` fence-stripping parser, non-fatal `AIResponse` token/latency telemetry, and BullMQ `202` async fallback when synchronous calls degrade.
- **Side-Effect Isolation:** Secondary side effects (gamification XP grants, cache warming/invalidation, analytics logs, temp file unlinks via `safeUnlink`) run inside non-fatal `try/catch` blocks so primary actions never fail if telemetry/XP hiccups.

---

- **Testing Playbook (Jest + Supertest + DI):**
  - Framework: Jest in native ESM mode (`NODE_OPTIONS='--experimental-vm-modules'`) + `supertest` + `mongodb-memory-server`.
  - Set `process.env.NODE_ENV = "test"` before dynamic `await import(...)` of `app.js`/services.
  - Prefer lightweight dependency injection (`fn({ WorkerClass, RedisClass })` or adapter params) alongside mocked Redis/Groq/Pinecone clients so unit & integration tests run fast with zero external network dependencies.
  - Restore `process.env` and tear down workers/timers/DB handles cleanly in `afterEach`/`afterAll`.

---

## 5. Mandatory UI-First Backend Build & Batch Workflow

1. **Sequential Tested Batches (`Batch 0 -> Batch 1 -> ... -> Batch N`):** Never jump ahead. Build and verify every test suite for Batch `K` before starting Batch `K+1`.
2. **Screen-by-Screen UI Inspection Before Coding:** Before writing ANY schema/controller/route for a module (e.g., Notes, Quizzes, Flashcards, Billing):
   - Open and inspect the actual frontend React screen component(s) first.
   - Inventory every UI field, filter, tab, modal trigger, and clickable button (`Synthesize`, `Pin`, `Reveal`, `Export .ics`, `Apply Coupon`, etc.).
   - Plan exact request/response payloads, validation, and Redis cache keys -> create DB tables / Mongoose schemas -> create repository & service logic -> create controller + validator + route -> write & run Jest + Supertest tests.
3. **Adapter Isolation Against npm Breakage:** Never couple business services directly to third-party npm packages (`pdfjs-dist`, `tesseract.js`, `groq-sdk`, `razorpay`, `@pinecone-database/pinecone`). Always place them behind `server/adapters/` interfaces so a Node.js upgrade or breaking npm release only requires editing one small adapter file.
