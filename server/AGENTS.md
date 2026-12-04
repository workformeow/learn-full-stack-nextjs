# AGENTS.md

Rules for AI assistants (and humans) working in this repo. The code is the source of truth: this file states the rules and the _why_ the code can't show, and points at real files for examples. If the two disagree, fix this file in the same change.

## 1. Project

REST API: **Node.js 26 (ESM) + Express 5 + TypeScript 6**, Zod (env + request validation), Winston (logging), **PostgreSQL + TypeORM**. Feature folders, each layered so business rules never touch the DB directly.

- **Database:** Postgres runs in Docker (`npm run db:start` / `db:stop` / `db:logs`, see `docker-compose.yml`). `core/database/postgres.ts` owns the `DataSource`; `main.ts` awaits `connectDatabase()` before `startServer`.
- **Doesn't ship (add only when a real feature needs it):** i18n message keys. `AppError`/`createResponse` take plain strings.

## 2. Layout

```
src/
  core/          # app-wide infrastructure, knows no feature code
    config/      #   env.ts (load .env + Zod), options.ts (cors/helmet/rate-limit)
    database/    #   postgres.ts (DataSource, connectDatabase), schemas/
      schemas/   #     every table: one file per table, all exported from schemas/index.ts
    error/       #   AppError + domain errors (no Express — services import these)
    security/    #   jwt.ts (sign/verify access tokens; library errors → 401)
    http/        #   Express middleware: validateRequest, requestLogger, notFoundHandler, errorHandler
    logger/      #   Winston (no Express)
    server/      #   startServer + graceful shutdown (onShutdown)
    testing/     #   test-only helpers: requiredTestEnv, useTestDb, global-setup (creates/drops testdb); imports Vitest, so app code never imports it
  features/      # one folder per feature
  shared/        # pure building blocks: consts, types, utils (no imports from core/features)
  app.ts         # createApp(): middleware + routes + errorHandler (no listen — tests import it)
  main.ts        # await connectDatabase(), then startServer(createApp(), env.PORT)
  routes.ts      # mounts every feature router
```

Imports flow one way: `features → core → shared`.

**Tables live in `core/database/schemas/`, not in features.** Foreign keys tie tables together; keeping every table in one place lets schema files import each other while features never do. Several features may read the same table, each through its own repository.

### Between features

- Import another feature only through its public API (`@/features/<name>`), never its files.
- A service receives another feature's service through its deps (`import type` in the service); only `index.ts` imports the instance.
- Dependencies between features go one way. If two features need each other, move the shared part to `core/` instead of importing in a circle.
- Rows point at other features' rows by id (`userId: string`); the relation itself is declared in `schemas/`.

### Inside a feature

| File                      | Role                                                                       | Must NOT import                                   |
| ------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------- |
| `<feature>.entity.ts`     | every type of the feature (what it reads, creates, returns)                | Express, `@/core/http`, `HttpStatus`, DB (values) |
| `<feature>.repository.ts` | the only file that talks to the DB; maps rows to entities                  | Express, `@/core/http`, `HttpStatus`              |
| `<feature>.service.ts`    | business rules, throws domain errors                                       | Express, `@/core/http`, `HttpStatus`, DB (values) |
| `<feature>.schema.ts`     | Zod schemas grouped per route by `params`/`query`/`body`                   | DB (values)                                       |
| `<feature>.controller.ts` | Express handlers; builds the response `data`                               | DB (values)                                       |
| `<feature>.routes.ts`     | router: `validateRequest(...)` then the handler                            | DB (values)                                       |
| `<feature>.const.ts`      | `<FEATURE>_SUCCESS` / `<FEATURE>_ERRORS` client-facing text                | —                                                 |
| `index.ts`                | composition root: builds repository → service → controller, exports router | —                                                 |
| `<feature>.e2e.test.ts`   | one journey through the real `createApp()`                                 | —                                                 |

"DB (values)" = `@/core/database`, `typeorm`, `pg`, `node:sqlite`. **`import type` from them is allowed everywhere**: the schema is the single source of truth for types, while DB access stays in the repository. The column is lint-enforced by `@typescript-eslint/no-restricted-imports` (`allowTypeImports` on `NO_DB`), one `restrictImports(files, ...bans)` line per layer in `eslint.config.mjs`. Don't `eslint-disable` it; move the code.

**Entity** — `type` aliases built from the DB types with `Pick`/`Omit`, so a column change reaches every feature. Pick only the columns the feature uses; leave secrets (password hash, tokens) out unless the service needs them.

**Repository** — CRUD only, plus normalizing a row to an entity.

- `create<Feature>Repository(dataSource)` returns its methods; its type is `export type <Feature>Repository = ReturnType<typeof create<Feature>Repository>`.
- Every method declares its return type with entity types, so the derived type never exposes the TypeORM class.
- Return through a mapper that lists each field in an object literal. Never `return row` or `{ ...row }`: TypeScript accepts a row with extra columns as the entity, so the type would hide data that is really there.
- Get the TypeORM repository lazily (`const repo = () => dataSource.getRepository(User)`): `index.ts` runs at import time, before `connectDatabase()` resolves.
- Insert with `repo().save(repo().create(data))`; never `save` a plain object.
- Never throw for "not found": reads/updates return `null`, `remove` returns `false`. Only the **service** decides it's a `NotFoundError`.

**Service** — `create<Feature>Service(deps)` with deps as an object (`{ authRepo, mailer }`): names instead of positions, so adding a dependency changes no call site. Password hashing, comparing, token checks and every other rule live here, never in a schema class.

**Controller** — `create<Feature>Controller(service)`. Sends what the service returns as `data`. If that entity carries a secret the service needed, map it to a type without the secret (fields listed in an object literal) before it becomes `data`.

**Factories, not classes.** `create<Feature><Role>(deps)` returns `<feature><Role>`; its type is `ReturnType<typeof create…>`. Factories are never `async` (they only build an object); the methods are. Called only in `index.ts` and tests. Methods are single verbs (`list`, `getById`, `create`, `toggle`, `remove`); use `remove`, since `delete` is a reserved word.

A feature with no rules or storage (`health`) is just routes + a plain-function controller.

### Tables (`core/database/schemas/`)

- One class per table, `@Entity('<plural_name>')`, exported from `schemas/index.ts`; `postgres.ts` registers them with `entities: Object.values(schemas)`.
- **Every `@Column` states its `type`.** `tsx` and Vitest compile with esbuild, which emits no decorator metadata, so TypeORM cannot guess types.
- `nullable: true` ⇔ `| null` on the property.
- Types: `uuid` primary keys, `text` by default, `varchar` + `length` only for a real limit that matches the Zod `.max()`, `timestamptz` for every date/time, `boolean`, `integer`.
- Relations: `@ManyToOne(() => Other)` / `@OneToMany(...)` with the property typed `Relation<Other>`, so schema files can import each other under ESM.
- No logic in table classes: no `@BeforeInsert` hooks, no methods.
- `synchronize` is never on in production; schema changes there go through migrations.

## 3. Conventions

**Imports** — ESM. `./x` only within the same folder; anything else uses the `@/` alias (`import/no-relative-parent-imports`). Order and `import type` are enforced and auto-fixed by `npm run fix`. Node built-ins use the `node:` prefix (`node:crypto`, `node:path`).

**Formatting** — Prettier: 2 spaces, single quotes, no semicolons, width 100, LF.

**TypeScript**

- `strict`; no `any` (use `unknown` + narrowing); unused params start with `_`; every Promise awaited or `void`-ed on purpose.
- `experimentalDecorators` is on for TypeORM; `strictPropertyInitialization` is off because TypeORM, not a constructor, fills table classes.
- `type` for every shape. `interface` only where declaration merging is needed (e.g. augmenting Express types).
- Return types: omit for `void`/`Promise<void>` (handlers, middleware). Write them on functions returning data others rely on (services, repositories, mappers) so a missed `null` check fails where it happens.
- `async` only when the body `await`s. Single-line guard clauses may skip braces (`if (!x) return`).
- `null` = "deliberately absent" in our own returns (`Promise<Entity | null>`). `undefined` = optional params/props and values from runtime APIs. Don't swap them in logs or responses: `JSON.stringify` drops `undefined` but prints `null`.

**Env** (`core/config/env.ts`) — one Zod schema is the source of truth (`Env = z.infer`). Give a var a `.default()` only if that value is safe in every environment; secrets and `NODE_ENV` stay required, so a missing one exits with code 1 (locally: `cp .env.example .env`). Numbers: `z.coerce.number()` with bounds; booleans: `z.stringbool()`. New var → schema + `.env.example` (+ `requiredTestEnv` if required, §6). Never read `process.env` outside `core/config`. Loaded with Node's `process.loadEnvFile()` (no dotenv); a missing `.env` only logs, since platforms inject env themselves, while an invalid one exits with code 1.

**Logging** — use `logger` from `@/core/logger` (plain Winston): `logger.info(message, meta)`, or `logger.log(level, …)` for a runtime level. `meta` is a flat object (`{ id }`), no secrets. Write log text inline at the call. `console.*` only in `env.ts` (runs before the logger). Behavior comes from env: `LOG_LEVEL`, `LOG_FILE` (daily JSON files), `NODE_ENV=test` (silent).

**Messages** — client-facing text comes from `SUCCESS`/`ERRORS` (`@/shared/consts`, flat: `UPPER_CASE` fixed text, `camelCase` builders) or a feature's `<FEATURE>_SUCCESS` / `<FEATURE>_ERRORS` in `<feature>.const.ts` (same split as the shared ones: success and error text never share an object; `as const`). Never inline in responses.

**HTTP status** — `HttpStatus` enum, never magic numbers, and never in the business layer.

**File names** — kebab-case + role suffix (table in §2). Middleware in `core/http/` has no `.middleware` suffix.

## 4. Errors and responses

Every success response: `createResponse(message, data?)` → `{ message, timestamp, data? }`. Controllers go `data` → `response` → `res.status(...).json(response)`, one step per line, with `data` typed and free of secrets (§2).

All errors live in `core/error/app-error.ts`: `new AppError(message, status = 500, metadata?, { cause }?)`.

| Throw in the **service**                | When                            | Status |
| --------------------------------------- | ------------------------------- | ------ |
| `NotFoundError(resource, metadata?)`    | referenced record doesn't exist | 404    |
| `ConflictError(message, metadata?)`     | duplicate / state conflict      | 409    |
| `UnauthorizedError(message, metadata?)` | bad credentials / token         | 401    |
| `BusinessRuleError(message, metadata?)` | well-formed input breaks a rule | 422    |

Need another? Add a subclass in `app-error.ts` (no `http-errors`: domain errors keep HTTP status out of services). Outside the business layer, `throw new AppError(msg, HttpStatus.X, metadata)` directly.

**Just throw.** Express 5 forwards sync throws and rejected promises, so no `try/catch`/`next(err)` in controllers or middleware. Use `try/catch` only to _do_ something with an error (e.g. rethrow with `{ cause }`).

`errorHandler` (`core/http/error-handler.ts`, last in `app.ts`) is the single place that:

1. **Normalizes** to `AppError`: passes `AppError` through, malformed JSON → 400, anything else → 500 with a generic message (raw driver messages never reach clients).
2. **Logs** `warn` (< 500) or `error` (≥ 500) with the original message, `metadata`, `status`, `method`, `url`, `stack`.
3. **Responds**; development adds `{ name, metadata, stack }` as `data`.

It must keep 4 params (`error, req, res, _next`) — Express spots error middleware by arity. Just before it, `notFoundHandler` throws a 404 for any unmatched path or method, so unknown routes get the same JSON shape instead of Express's default HTML.

**Validation** — routes run `validateRequest(<feature>Schema.<action>)` first; it parses and replaces `params`/`query`/`body`, or throws a 422 with `metadata.source`. Only request input becomes 422; a `ZodError` elsewhere is a server bug (500). Controllers type `req` with the schema's `z.infer` types.

## 5. Adding a feature

Work inside out:

1. Table in `core/database/schemas/<table>.ts` (if new) + export from `schemas/index.ts` → 2. `entity` → 3. `repository` → 4. `service` → 5. `schema` → 6. `controller` + `routes` → 7. `index.ts` (wire, export the router) → 8. mount in `src/routes.ts`.

Then: messages in `SUCCESS`/`ERRORS` or `<feature>.const.ts`; connections register cleanup with `onShutdown` where they're created. After manual testing (Postman or `/docs`), add `<feature>.e2e.test.ts` (§6) and the OpenAPI path under `src/features/docs/spec/paths/<feature>/` and reference it from `openapi.yaml` (`npm run build` copies `spec/` into `dist/`).

## 6. Testing (Vitest)

- **Write tests only when the developer asks.** A feature "looking done" is not a request.
- `<name>.test.ts` next to the file. One `describe` per export (e2e: per feature API, e.g. `'auth API'`), one `it` per behavior, named by outcome.
- **Real repository on a real Postgres, clean per test.** Repository, service and HTTP tests run the real `create<Feature>Repository(dataSource)` against Postgres. No hand-written fake repository (e.g. `auth.repository.memory.ts`) and no storage mocks: a fake re-implements the queries, drifts from them, and can't catch what the DB enforces (unique, FK, column types). Don't substitute an emulator (`pg-mem`, PGlite): it isn't the Postgres the app runs on.
- **Test DB:** the `testdb` database in the Docker Postgres. Run `npm run db:start` before `npm test`; `src/core/testing/global-setup.ts` (Vitest `globalSetup`) drops and recreates `testdb` before the run and drops it after. `requiredTestEnv` points every `DB_*` var at it, so under Vitest the app's own `dataSource` connects there and `synchronize` builds the tables.
- **`useTestDb()`** from `@/core/testing`, called once at the top of a test file, returns the `DataSource` and registers the hooks: `initialize()` in `beforeAll`, `TRUNCATE <every entity table> RESTART IDENTITY CASCADE` in `beforeEach`, `destroy()` in `afterAll`. `core/testing` imports Vitest, so only `*.test.ts` may import it (lint-enforced by `NO_TESTING` in `eslint.config.mjs`). Only `core/testing/db.ts` knows the engine: moving to Testcontainers locally or a service container in CI means rewriting that file only.
- **Files run in series:** every file shares `testdb`, so `vitest.config.ts` sets `fileParallelism: false`. To run in parallel later, give each worker its own DB/schema (`VITEST_POOL_ID`) or roll back a transaction per test instead of truncating.
- **Stub a repository only for what the DB can't produce** (e.g. the driver throwing): a `vi.fn()` for that one method, inside that one test.
- **Repositories:** cover the row → entity mapping (assert with `toEqual` on the whole object, so an extra column fails) and the `null`/`false` signals.
- **Services:** wire on the test DB (`create<Feature>Service({ <feature>Repo: create<Feature>Repository(db) })`), seed through the repository, assert business rules and domain errors (`await expect(...).rejects.toThrow(ConflictError)`).
- **HTTP:** build an isolated app per test (`express()` + `express.json()` + router on the real repository + `errorHandler`). Edge cases (422, 404, 409) live here.
- **E2E:** `<feature>.e2e.test.ts` runs one main journey (create → … → delete) through the real `createApp()`, so it catches what isolated tests can't: a router not mounted, wrong wiring, middleware order. `app.test.ts` covers app-level wiring only (`/health`, malformed JSON → 400). Keep e2e to the happy path; edge cases belong in controller tests. Don't assume an empty DB: create its own data, use the ids the API returns, and never assert whole-table counts.
- Assert against constants (`SUCCESS.OK`), not copied strings. Cast `res.body` once to `AppResponse<T>`. Avoid `expect.any(...)` (trips `no-unsafe-assignment`).
- Mocks: keep `vi.fn()` in typed local variables; type `next` as `vi.fn<(err?: unknown) => void>()`, not `NextFunction`. For values computed from `env` at import time, use `vi.resetModules()` + `vi.doMock('@/core/config', …)` + dynamic `import()`.
- **Required env vars** (no `.default()`, e.g. secrets): add a fake, low-entropy value to `requiredTestEnv` in `core/testing/env.ts`, the only place; its `DB_*` must match the Docker Postgres user from `.env.example`. `vitest.config.ts` loads it into `process.env`, importing it by file path (the `@/core/testing` barrel loads Vitest, which a config cannot), so any test importing `env` doesn't `exit(1)`), `env.test.ts` spreads it into every schema case (those parse plain objects), and `names every missing required variable` fails if the fixture and schema disagree.
- `NODE_ENV=test` keeps the logger silent. To assert on logs, create `vi.spyOn(logger, 'log')` inside the `it` and call `vi.restoreAllMocks()` in `afterEach` (a spy made outside the `it` stops recording after the first restore). See `error-handler.test.ts`.

## 7. Done, commits, git

- **Done** = implemented → manually tested → tests + OpenAPI doc → `npm run fix` and `npm run check` (lint + typecheck + test + build) pass → router mounted. CI runs lint, typecheck, and tests on every PR/push to `main`.
- **Commits:** Conventional Commits, imperative English title ≤ 72 chars (`<type>(<scope>): <summary>`; types `feat` `fix` `refactor` `test` `chore` `docs`), bullet body explaining _why_. One logical change per commit. Never commit `.env` or secrets.
- **Git:** don't `git commit` or `git push` unless asked; otherwise suggest a message.
