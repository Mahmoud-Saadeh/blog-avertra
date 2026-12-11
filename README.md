# Blog platform

[![CI](https://github.com/Mahmoud-Saadeh/blog-avertra/actions/workflows/ci.yml/badge.svg)](https://github.com/Mahmoud-Saadeh/blog-avertra/actions/workflows/ci.yml)

A full-stack blogging platform: readers browse and search posts; signed-in writers create, edit and delete their own.

- **Frontend:** Next.js 16 (App Router), React 19, Redux Toolkit with RTK Query, Tailwind CSS v4, shadcn/ui
- **Backend:** NestJS 12 REST API, Prisma 7, PostgreSQL 18
- **Shared:** one package of zod schemas and types used by both, so a form and the API check the same rules
- **Delivery:** GitHub Actions (format, lint, typecheck, tests with coverage, then Docker images published to GitHub Container Registry), Docker Compose

How the parts fit together, and why, is in **[docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md)**.

## Features

- Register, sign in, sign out. The session lives in HttpOnly cookies and renews itself silently.
- Home feed, newest first, with search (title and content) and "Load more" paging.
- Post page, rendered on the server and cached (incremental static regeneration), refreshed as soon as its author edits or deletes it.
- Write, edit and delete your own posts; "My posts" lists them. Other people's posts can't be changed (the API answers 403).
- Validation in the browser and on the server from the same schemas; API errors appear on the right field.
- Responsive layout; follows the system's light or dark setting.

## Getting started

### Requirements

- Node.js 24 (`.nvmrc`; with nvm: `nvm use`)
- Docker (for PostgreSQL, or for the whole stack)

### Configure

There is one `.env` file, at the repository root, for everything: Docker Compose, the Prisma CLI, the API and the web app.

```bash
cp .env.example .env
```

Then replace the two placeholders, `JWT_ACCESS_SECRET` and `DOCS_SECRET` (the API refuses to start with them). Generate each with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

No variable has a default anywhere: a missing or invalid one stops the app at startup with a message naming it.

| Variable                                            | Used by                   | Meaning                                                                                           |
| --------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------- |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Compose, API              | Database credentials; Compose creates the database with them                                      |
| `DB_HOST`, `DB_PORT`                                | API, Prisma               | Where Postgres listens (`localhost:5433` in development)                                          |
| `NODE_ENV`                                          | API                       | `development` or `production`                                                                     |
| `PORT`                                              | API                       | API port (4000)                                                                                   |
| `WEB_ORIGIN`                                        | API                       | The web app's origin, the only one CORS and CSRF protection accept                                |
| `TRUST_PROXY_HOPS`                                  | API                       | Proxies in front of the API (1: the web app's `/api` rewrite), so rate limits see real client IPs |
| `JWT_ACCESS_SECRET`                                 | API                       | Signs access tokens; at least 32 bytes                                                            |
| `DOCS_SECRET`                                       | API                       | Secret path segment of the API docs                                                               |
| `API_URL`                                           | Web                       | Where the web server sends `/api/*` and its own server-side requests                              |
| `IMAGE_PREFIX`, `IMAGE_TAG`                         | `docker-compose.prod.yml` | Which published images to run                                                                     |

### Option A: run it in development

```bash
npm ci                                  # install all workspaces (also generates the Prisma client)
npm run build:shared                    # compile the shared schemas used by api and web
npm run db:up                           # start PostgreSQL in Docker (host port 5433)
npm run prisma:deploy -w @blog/api      # create the tables (applies the migrations)
```

Then, in two terminals:

```bash
npm run dev:api                         # http://localhost:4000
npm run dev:web                         # http://localhost:3000
```

Open http://localhost:3000 and create an account. The browser only talks to the web app: it forwards `/api/*` to the API, so cookies stay on one origin.

The API docs (Swagger) are at `http://localhost:4000/api/docs/<DOCS_SECRET>`; the API prints the link at startup in development.

### Option B: run the production stack in Docker

`docker-compose.prod.yml` runs PostgreSQL, a one-off migration job, the API, the web app and Caddy in front of it. Only Caddy is published on the host: it sets `X-Forwarded-For` to each visitor's address, so the API's rate limits count visitors separately and a client can't fake its IP.

```bash
# Build the images locally:
docker compose -f docker-compose.prod.yml run --rm --build migrate   # create or update the tables
docker compose -f docker-compose.prod.yml up -d --build              # start db, api, web and caddy

# Or run the images the CI pipeline published:
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml run --rm migrate
docker compose -f docker-compose.prod.yml up -d
```

Open http://localhost:3000 once `docker compose -f docker-compose.prod.yml ps` shows the API as healthy. This stack has its own database volume, separate from development. `down` stops it; `down -v` also deletes its data.

## Scripts

Run from the repository root.

| Command                                 | What it does                                                      |
| --------------------------------------- | ----------------------------------------------------------------- |
| `npm run dev:api` / `npm run dev:web`   | Start the API / web app in watch mode                             |
| `npm run build`                         | Build shared, api and web                                         |
| `npm test`                              | Unit tests in every workspace                                     |
| `npm run test:cov`                      | Unit tests with coverage; fails below the thresholds              |
| `npm run lint`                          | oxlint (api), ESLint (web)                                        |
| `npm run typecheck`                     | TypeScript in every workspace                                     |
| `npm run format` / `format:check`       | Prettier                                                          |
| `npm run db:up` / `db:down` / `db:logs` | Development database                                              |
| `npm run db:migrate`                    | Create a migration after changing the Prisma schema (development) |
| `npm run db:studio`                     | Prisma Studio                                                     |

A Git pre-commit hook (Husky and lint-staged) formats staged files.

## Testing

Unit tests run with Vitest in all three workspaces.

- **api:** services with in-memory repositories (sign-in rules, token rotation and reuse detection, post ownership, slugs), password hashing, the JWT guard, the exception filter, the auth controller's cookies, the env schema, health checks, app setup.
- **web:** the request layer that refreshes an expired session and retries (including parallel requests sharing one refresh), the auth state through the real store, and the login and post forms with Testing Library.
- **shared:** the validation schemas.

Coverage counts every source file, tested or not. Each workspace has a threshold just under its current numbers, so CI fails if coverage drops; on the web, the request layer, hooks and auth state are held to 85–90%. Left out, with the reason in each `vitest.config`: generated code, Nest module wiring, Prisma repositories and startup code (they need a running database), shadcn's generated components and Next's routing files.

## CI/CD

`.github/workflows/ci.yml` runs on every pull request and every push to `main`:

1. **quality:** install, build shared, Prettier check, lint, typecheck.
2. **test:** unit tests with coverage thresholds; the coverage reports are uploaded as an artifact.
3. **deploy** (pushes to `main` only, after both pass): builds the `api`, `migrate` and `web` images and publishes them to GitHub Container Registry as `ghcr.io/mahmoud-saadeh/blog-avertra-{api,migrate,web}`, tagged `latest` and `sha-<commit>`.

Any Docker host deploys a release with the three commands in [Option B](#option-b-run-the-production-stack-in-docker); a specific commit is pinned with `IMAGE_TAG=sha-<commit>`, which also makes rollback a one-line change. See the [Actions tab](https://github.com/Mahmoud-Saadeh/blog-avertra/actions) for runs.

## Design pattern: Repository

**Problem.** If services call Prisma directly, the business rules (who may edit a post, how refresh tokens rotate) are tied to the database: testing them needs a real database, and changing the ORM means changing every service.

**Solution.** Each feature's data access is an abstract class that doubles as the dependency-injection token: `PostsRepository`, `UsersRepository`, `RefreshTokenRepository`. Its module binds it to the Prisma implementation:

```ts
providers: [{ provide: PostsRepository, useClass: PrismaPostsRepository }, PostsService];
```

Services depend only on the abstract class and never import Prisma. Unit tests bind the same token to in-memory implementations (`api/test/`), so the services' rules run in milliseconds without a database.

**Why this and not something heavier.** There is no generic `Repository<T>` base: the three contracts share almost nothing (owner-scoped updates, credential lookups, atomic token rotation), so a generic base would force unused methods on each. Record types are derived from the Prisma models, so they can't drift from the schema.

Also used on purpose: **Dependency Injection** (Nest's container wires everything), **Decorators** (`@Public()`, `@CurrentUser()`), **Chain of Responsibility** (Nest's middleware → guards → pipes → handler → exception filter pipeline), and a **single `PrismaService`** (one connection pool).

The reasons behind the other decisions are in [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md#decisions-and-trade-offs).

## Project structure

```
.
├─ api/                      NestJS REST API
│  ├─ prisma/schema/         one .prisma file per model
│  ├─ prisma/migrations/
│  ├─ src/
│  │  ├─ auth/               register, login, refresh, logout; JWT guard; tokens/
│  │  ├─ posts/              controller → service → repository
│  │  ├─ users/
│  │  ├─ common/             exception filter, Prisma error mapping
│  │  ├─ config/             env schema (zod), .env loading
│  │  ├─ database/           PrismaService
│  │  ├─ health/             /health and /ready
│  │  └─ rate-limit/
│  ├─ test/                  in-memory repositories, factories
│  └─ Dockerfile             runtime and migrate images
├─ web/                      Next.js app
│  ├─ src/app/               routes only: (public), (auth), (protected)
│  ├─ src/features/          auth/, posts/: api endpoints, components, hooks; index.ts is the public API
│  ├─ src/store/             Redux store, RTK Query base API with session refresh
│  ├─ src/components/        shadcn/ui, form fields, layout
│  ├─ src/proxy.ts           sends signed-out visitors of protected pages to /login
│  └─ Dockerfile
├─ shared/                   zod schemas, types and constants used by api and web
├─ docs/SYSTEM_DESIGN.md
├─ docker-compose.yml        development database
├─ docker-compose.prod.yml   production stack
└─ .github/workflows/ci.yml
```
