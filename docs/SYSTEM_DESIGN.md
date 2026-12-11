# System design

This document explains how the platform is put together, how a request moves through it, and why each major choice was made over its alternatives. Setup instructions are in the [README](../README.md).

## Architecture

```mermaid
flowchart LR
    browser["Browser<br/>React + Redux Toolkit"]

    subgraph web["web: Next.js server"]
        pages["Pages<br/>static, ISR and client-rendered"]
        rewrite["/api/* rewrite"]
        action["Server action<br/>expire a cached post page"]
    end

    subgraph api["api: NestJS"]
        pipeline["Guards → validation → controller"]
        services["Services<br/>business rules"]
        repos["Repositories<br/>Prisma"]
    end

    db[("PostgreSQL")]
    shared["shared: zod schemas + types"]

    browser -- "pages, JS, CSS" --> pages
    browser -- "JSON + cookies" --> rewrite
    browser -- "after edit or delete" --> action
    rewrite --> pipeline
    pages -- "server-side fetch<br/>(public post page)" --> pipeline
    pipeline --> services --> repos --> db
    shared -.->|same rules in forms| browser
    shared -.->|same rules in the API| pipeline
```

Three npm workspaces live in one repository:

| Part       | Role                                                                                                                                            |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `web`      | Next.js 16 App Router. Serves the pages, forwards `/api/*` to the API, renders public post pages on the server and caches them.                 |
| `api`      | NestJS 12 REST API under `/api/v1`. Owns every rule: authentication, validation, who may change what. The only part that talks to the database. |
| `shared`   | zod schemas, types and constants imported by both. One definition of "a valid post" or "a valid password".                                      |
| PostgreSQL | Users, posts, refresh tokens. Schema managed by Prisma migrations.                                                                              |

### How the parts talk

- **The browser only ever talks to the web app's origin.** The Next.js server forwards `/api/*` to the API. Cookies are therefore first-party and same-origin: no CORS preflights, no third-party cookie rules, and `SameSite=Lax` is enough. In Docker only Caddy is published, in front of the web app. It sets `X-Forwarded-For` to the visitor's address (dropping any value the client sent) and the rewrite passes it on, so the API's rate limits count each visitor. The API is reachable only inside the stack's network.
- **Client-side data** goes through RTK Query: one `baseApi`, with each feature injecting its endpoints (`features/auth/api`, `features/posts/api`).
- **The public post page is fetched by the Next.js server itself**, straight from the API (`API_URL`), without cookies. It is public content, so the same HTML can be cached and served to everyone.
- **Every error has one shape**, produced by the API's global exception filter: `{ "error": { "statusCode", "code", "message", "details?" } }`. The web maps `details` onto form fields and `code` onto specific messages (for example `EMAIL_TAKEN` on the email field).

### Inside the API

Each feature is a folder with a module, a controller, a service and a repository.

| Layer      | Responsibility                                                                                       | Never                          |
| ---------- | ---------------------------------------------------------------------------------------------------- | ------------------------------ |
| Controller | HTTP: route, status code, cookies, mapping records to response DTOs                                  | holds business rules           |
| Service    | Rules: ownership, slug generation, token rotation; throws Nest exceptions                            | touches HTTP objects or Prisma |
| Repository | Queries, behind an abstract class (the [Repository pattern](../README.md#design-pattern-repository)) | decides what is allowed        |

Every request passes the same chain before a controller sees it: Helmet headers → CSRF check (Fetch Metadata, `Origin` fallback) → JWT guard (every route is private unless marked `@Public()`) → rate limiter → zod validation of body, query and params → controller → service. Any exception ends in the one exception filter.

## Request flows

### Sign-in and keeping the session

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as Next.js (/api rewrite)
    participant A as API
    participant D as PostgreSQL

    B->>W: POST /api/v1/auth/login {email, password}
    W->>A: forwarded
    A->>D: find user and password hash
    Note over A: scrypt compare (against a dummy hash if the email is unknown)
    A->>D: store SHA-256 of a new refresh token (new family)
    A-->>B: 200 user + cookies: access_token (15 min), refresh_token (7 days), has_session

    Note over B: 15 minutes later
    B->>A: GET /api/v1/posts/mine (expired access token)
    A-->>B: 401
    B->>A: POST /api/v1/auth/refresh (refresh cookie)
    A->>D: mark old token used, store the next one (same family)
    A-->>B: 200 + new cookies
    B->>A: GET /api/v1/posts/mine (retried once)
    A-->>B: 200
```

- **Cookies.** `access_token` (JWT, `Path=/`) and `refresh_token` (opaque, `Path=/api/v1/auth`, so it is only sent to the auth routes) are HttpOnly: page scripts can't read them, so an XSS bug can't steal the session. A third cookie, `has_session=1`, is deliberately readable and carries no secret. It only says "a session probably exists".
- **Why the hint cookie.** On a fresh page load the app has to know whether to show the signed-in UI. Without the hint, every visitor (most of whom are anonymous) would cost an API call. With it, anonymous visitors cost nothing, and signed-in visitors make one `GET /auth/me`. The same cookie lets `proxy.ts` send anonymous visitors of protected pages to `/login?next=...` before any page code runs. The API still checks every request: a forged hint gets nothing but a redirect to login.
- **Refresh in the client.** `baseQueryWithReauth` wraps every request: on a 401 it calls `/auth/refresh` once and retries. Parallel requests that all get a 401 share one refresh call, because two rotations of the same token would look like theft. Tabs share the cookie too, so they take turns through a Web Lock (`navigator.locks`). If the refresh fails, the auth state becomes signed out and protected pages redirect to login.
- **Refresh tokens rotate, and reuse is detected.** Each refresh replaces the token. If an old one is presented again, someone else has a copy, so the whole family (that sign-in on every device that shared it) is revoked.
- **Login is timing-safe.** An unknown email still runs a password hash, and gets the same 401 and message as a wrong password, so neither the response nor its timing reveals which emails have accounts.

### Reading and changing a post

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js
    participant A as API

    B->>N: GET /posts/my-post
    alt cached and fresh (under 5 minutes)
        N-->>B: cached HTML
    else not cached yet, or stale
        N->>A: GET /api/v1/posts/my-post (no cookies)
        A-->>N: post
        N-->>B: HTML (cached under tag post:my-post)
    end

    Note over B: the author edits the post
    B->>A: PATCH /api/v1/posts/:id (via the rewrite, with cookies)
    A-->>B: 200, only if the user is the author
    B->>N: server action refreshPostPage("my-post")
    Note over N: updateTag("post:my-post"): the next visit renders fresh
```

- **Rendering modes, per route.** The home feed, login and register pages are static shells whose data loads in the browser (inside `Suspense`, since they read the query string). Protected pages are static shells guarded on the client. Post pages use incremental static regeneration: rendered on the first visit, cached, and regenerated in the background at most every 5 minutes.
- **No stale pages after a change.** After the API accepts an edit or delete, the browser calls a server action that expires that post's cache tag, so the next visitor sees the change immediately instead of waiting up to 5 minutes. It does the same after a new post, because a visit to that URL before the post existed may have cached a 404. The action only expires a cache entry; the change itself was authorised by the API.
- **Ownership is enforced in the API, twice.** The service loads the post (404 if missing) and compares the author (403 if not yours), then the write itself is scoped with `WHERE id = ? AND authorId = ?`, so a race can't slip through. Hiding the buttons in the UI is for convenience only.
- **Content is rendered as text**, never as HTML, so a post can't inject script.

### Listing posts

The feed uses cursor paging: `WHERE (createdAt, id) < cursor ORDER BY createdAt DESC, id DESC LIMIT n + 1`, backed by an index on `(createdAt, id)`. The extra row tells whether there is a next page, without a `COUNT(*)`. Unlike page numbers, a cursor doesn't skip or repeat posts when new ones are published while someone is reading. On the web it is an RTK Query infinite query with a "Load more" button. Search (`?q=`) filters title and content, case-insensitively.

## Data model

```mermaid
erDiagram
    User ||--o{ Post : writes
    User ||--o{ RefreshToken : "signs in with"
    User {
        uuid id PK
        string email UK
        string name
        string passwordHash
        timestamptz createdAt
    }
    Post {
        uuid id PK
        string title
        string slug UK
        string content
        string excerpt
        uuid authorId FK
        timestamptz createdAt
        timestamptz updatedAt
    }
    RefreshToken {
        uuid id PK
        string tokenHash UK
        uuid family
        uuid userId FK
        timestamptz expiresAt
        timestamptz revokedAt
    }
```

- IDs are UUID v7: time-ordered, so they index well, and they reveal no row counts.
- All timestamps are `timestamptz` (UTC).
- Foreign keys cascade on delete.
- Slugs are unique. A clash is caught from the insert's unique-constraint error and retried with a random suffix. Checking first and then inserting would race.
- The same approach maps a duplicate email at registration to 409.
- Refresh tokens are stored only as SHA-256 hashes, so a database leak doesn't hand out sessions.

## Decisions and trade-offs

| Decision             | Chosen                                                          | Over                                                                 | Why                                                                                                                                                                                                                                              |
| -------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Repository layout    | npm workspaces with a `shared` package                          | separate repositories; copying types                                 | One source of truth for validation and types; one install, one CI run.                                                                                                                                                                           |
| Backend framework    | NestJS                                                          | Express alone; Next.js route handlers                                | Structure that scales with features (modules, DI), a request pipeline (guards, pipes, filters) and testability out of the box. Route handlers would mix the API's lifetime and scaling with the web app's.                                       |
| Validation           | zod schemas with Nest 12's built-in Standard Schema pipe        | class-validator DTOs                                                 | The same schema runs in the browser form and the API, and Swagger is generated from it. Unknown keys are stripped, so a client can't set `authorId`.                                                                                             |
| Authentication       | Hand-written: scrypt, JWT access token, rotating refresh tokens | an auth library or hosted provider                                   | Small enough to own and to explain in full: timing-safe login, token rotation with reuse detection, the user reloaded on every request (a deleted user loses access at once). The cost: security fixes are this codebase's job, not a library's. |
| Token storage        | HttpOnly cookies                                                | `localStorage` with an `Authorization` header                        | Scripts can't read the tokens, so an XSS bug can't steal them. Cookies bring CSRF risk, handled by `SameSite=Lax`, Fetch Metadata checks and a single origin.                                                                                    |
| Refresh token        | Opaque, hashed, rotated, family revocation                      | a long-lived JWT                                                     | It can be revoked (logout, theft), and reuse is detectable. Access tokens stay short (15 min) and stateless.                                                                                                                                     |
| Client data          | RTK Query                                                       | hand-written thunks; component-level fetching                        | Caching, deduplication, tag-based refetching and loading states with no boilerplate. The one base query adds session refresh for every endpoint.                                                                                                 |
| Session on page load | Readable `has_session` hint cookie                              | calling `/auth/me` on every load; reading cookies in the root layout | Anonymous visitors cost no API call, and pages stay static. Reading cookies in the layout would make every page dynamic.                                                                                                                         |
| Post pages           | ISR with on-demand expiry                                       | server-rendering on every request; client-only                       | Served from cache like a static page, searchable by search engines, and fresh right after an edit.                                                                                                                                               |
| Paging               | Cursor                                                          | offset (`?page=3`)                                                   | Stable while posts are added, constant cost at any depth, no count query.                                                                                                                                                                        |
| Delivery             | Images to GitHub Container Registry; Compose runs them          | deploying to a specific host                                         | Any Docker host or orchestrator can run a release; every commit is a pinned, rollback-able tag. Migrations are a separate one-off job, so a failed migration stops the release instead of a half-started API.                                    |
| Configuration        | No defaults; validated at startup                               | defaults in code                                                     | A missing or weak secret stops the app with a clear message instead of running with a guessed value.                                                                                                                                             |

## Security summary

- Passwords: scrypt with a random salt and constant-time comparison; at least 8 characters with a letter and a number (the shared schema, so the form says so before the API does).
- Sessions: HttpOnly, `Secure` (in production) and `SameSite=Lax` cookies; refresh token scoped to the auth routes; rotation with reuse detection; logout revokes the token family.
- CSRF: Nest's built-in Fetch Metadata check, with `WEB_ORIGIN` as the only trusted origin.
- Abuse: rate limits of 100 requests per minute per user or IP, and 10 per minute on login, register and refresh. In Docker the IP comes from Caddy, so a client can't fake it with its own `X-Forwarded-For`.
- Input: zod validation on every body, query and parameter; unknown keys stripped; JSON bodies capped at 100 kB.
- Output: Helmet security headers; post content rendered as text; production logs as JSON with passwords, cookies and authorization headers redacted.
- Errors: unexpected exceptions are logged once and answered with a generic 500, never a stack trace.
- Redirects: `?next=` after login is only followed to a path on this site.

## Scaling

- **The API is stateless.** Sessions live in cookies and the database, so more API containers can run behind a load balancer. The one in-memory piece is the rate-limit counters, which would move to Redis so all instances share them.
- **Reads are cheap.** Post pages are cached by Next.js, and in a multi-instance setup that cache would move to a shared store as well. Feed queries hit an index and never count rows. Static assets can be served from a CDN.
- **The database** is the shared resource. The next steps would be connection pooling (PgBouncer), read replicas for the feed, and full-text search (a `tsvector` index) when `ILIKE` search gets slow.
- **Health checks.** `/health` (process up) and `/ready` (database reachable) sit outside the API prefix, so an orchestrator can restart a stuck instance and keep traffic away from one that can't reach the database.
