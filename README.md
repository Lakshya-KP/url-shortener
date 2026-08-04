# URL Shortener

Express 5 + TypeScript + Prisma (PostgreSQL) API with an Angular 20 frontend.

```
url-shortener/
├── backend/             Express API
│   ├── src/
│   │   ├── common/      errors, middlewares, mappers, shared services
│   │   ├── config/      env validation, Prisma client
│   │   ├── modules/     auth, users, urls, redirect, analytics, health
│   │   └── routes/      route registration
│   └── prisma/          schema + migrations
└── frontend/            Angular 20 app (standalone components, signals)
```

## Setup

A local Postgres, if you don't want to develop against Supabase directly:

```bash
docker run --name url-shortener-pg \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=url_shortener \
  -p 5432:5432 \
  -v url-shortener-pg-data:/var/lib/postgresql/data \
  -d postgres:16
```

Then:

```bash
# API
cd backend
cp .env.example .env          # set DATABASE_URL, DIRECT_URL and the secrets
npm install
npx prisma migrate deploy     # or `npx prisma migrate dev` while developing
npm run dev                   # http://localhost:3000

# Frontend (separate terminal)
cd frontend
npm install
npm start                     # http://localhost:4200
```

Every `npm` and `npx` command below runs from `backend/`.

The Angular dev server proxies `/api/v1` to `http://localhost:3000`
(`frontend/proxy.conf.json`), which keeps requests same-origin so the httpOnly
refresh cookie is sent.

## Layout of the URL space

Everything under `/api/v1` is the API. The application root is reserved for
short codes, so `GET /:shortCode` is the redirect and must stay the last
route registered.

## API

All responses are `{ success, message, data }`. Paginated endpoints add a
`meta` object. Errors are `{ success: false, message }`, plus `errors` (a
field → messages map) on validation failures.

### Auth — `/api/v1/auth`

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | `/register` | — | Returns user + access token, sets refresh cookie |
| POST | `/login` | — | Same |
| POST | `/refresh` | cookie | Rotates the refresh token |
| POST | `/logout` | cookie | Revokes the current refresh token |
| POST | `/logout-all` | Bearer | Revokes every session |

Access tokens are short-lived and returned in the body; the refresh token is an
httpOnly cookie scoped to `/api/v1/auth`. Only a SHA-256 hash of the refresh
token is stored.

### Links — `/api/v1/urls` (Bearer)

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/` | `originalUrl`, optional `title`, `customAlias`, `expiresAt`, `password` |
| GET | `/` | `page`, `limit`, `search`, `status`, `sortBy`, `sortOrder` |
| GET | `/alias-available?alias=` | Live check for the create form |
| GET | `/:id` | Single link |
| PATCH | `/:id` | Any subset; `null` clears `title`, `expiresAt` or `password` |
| DELETE | `/:id` | Cascades to its clicks |

### Public link endpoints — `/api/v1/links`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/:shortCode/preview` | Metadata without consuming a click; hides the target when protected |
| POST | `/:shortCode/unlock` | `{ password }` → destination, records the click |

### Redirect — root

`GET /:shortCode` responds `302` to the destination and records the click
asynchronously. Password-protected codes redirect to the frontend's
`/unlock/:shortCode` page instead. Disabled and expired links return `410`.

302 rather than 301 on purpose: a permanently cached redirect would bypass both
analytics and any later edit to the destination.

### Analytics — Bearer

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/v1/urls/:id/analytics` | Totals, unique visitors, 24h/7d/30d |
| GET | `/api/v1/urls/:id/analytics/timeseries?range=` | `24h` (hourly) or `7d`/`30d`/`90d`/`all` (daily) |
| GET | `/api/v1/urls/:id/analytics/breakdown?by=&limit=` | `country`, `device`, `browser`, `os`, `referrer` |
| GET | `/api/v1/urls/:id/analytics/clicks?limit=` | Recent click log |
| GET | `/api/v1/analytics/overview?range=` | Dashboard rollup across all links |

### Users — `/api/v1/users` (Bearer)

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/me` | any | Current profile |
| PATCH | `/me` | any | `name`, `email` |
| PATCH | `/me/password` | any | Revokes every session |
| DELETE | `/me` | any | Cascades to links and clicks |
| GET | `/` | ADMIN | `page`, `limit`, `search`, `role`, `sortBy`, `sortOrder` |
| GET | `/:id` | ADMIN | |
| PATCH | `/:id/role` | ADMIN | Rejects self-targeting |
| DELETE | `/:id` | ADMIN | Rejects self-targeting |

### Health

`GET /health` and `GET /api/v1/health`.

## Privacy and abuse controls

- Visitor IPs are never stored. Each click keeps `sha256(CLICK_HASH_SALT + ip)`,
  which is enough to count unique visitors. Rotating the salt resets those
  counts.
- Only `http` and `https` destinations are accepted — a stored `javascript:`
  target would be an XSS payload the moment the frontend rendered it.
- In production, destinations resolving to loopback, link-local or RFC1918
  literals are rejected. This checks the literal hostname only; a public name
  that resolves to a private address still gets through, so egress filtering is
  the real defence.
- Rate limits: credentials 20/15min, link creation 100/hour, unlock attempts
  10/15min, plus a 1000/15min backstop across the API.

## Deployment — Render (API) + Netlify (frontend)

Config lives in [`render.yaml`](render.yaml) and
[`frontend/netlify.toml`](frontend/netlify.toml).

### 1. Database — Supabase

Create a Supabase project and open **Project Settings → Database**. You need
both connection strings, because Prisma uses them for different jobs:

| Variable | Port | Used for |
| --- | --- | --- |
| `DATABASE_URL` | 6543 (pooler) | Runtime queries. Append `?pgbouncer=true` |
| `DIRECT_URL` | 5432 (direct) | Prisma Migrate — DDL needs a real session |

`?pgbouncer=true` is not optional. Supabase's pooler runs in transaction mode,
where prepared statements don't survive between queries; without the flag you
get intermittent `prepared statement "s0" already exists` errors under load —
the kind that pass every test and fail in production.

Prisma refuses to start if `DIRECT_URL` is declared but unset, so set both even
when they point at the same server.

### 2. Render

Create a Web Service from this repo. `render.yaml` sets everything except the
secrets, which you fill in through the dashboard:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Supabase pooler URL (port 6543, `?pgbouncer=true`) |
| `DIRECT_URL` | Supabase direct URL (port 5432) |
| `BASE_URL` | `https://<your-service>.onrender.com` — short links are built from this |
| `CORS_ORIGIN` | `https://<your-site>.netlify.app` — also hosts the unlock page |

`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` and `CLICK_HASH_SALT` are generated by
Render on first deploy. Don't rotate `CLICK_HASH_SALT` afterwards — it resets
every unique-visitor count.

If you configure the service by hand instead of using the blueprint, set **Root
Directory** to `backend` and use:

```
Build:  npm ci --include=dev && npm run migrate:deploy && npm run build
Start:  npm start
```

`--include=dev` is required. `NODE_ENV=production` makes npm skip
devDependencies, and `typescript` lives there — without the flag the build fails
with `tsc: not found`.

Migrations run in the build command, not at startup, so a cold start doesn't
pay for schema work. That also means the database must exist and be reachable
before the first deploy, or the build fails.

### 3. Netlify

Create a site from the same repo and set **Base directory** to `frontend`.

That setting is load-bearing: Netlify reads `netlify.toml` from the base
directory, not the repository root, which is why the file lives in `frontend/`.
Leave the base unset and the config is silently ignored — you get Netlify's
auto-detected defaults instead, with no error to tell you.

Everything else (build command, publish directory, Node version, redirects)
comes from the file. **Edit the Render hostname in the `/api/v1/*` redirect**
before the first deploy.

That redirect is a rewrite (`status = 200`), not a 301. It matters: the browser
only ever talks to the Netlify origin, so the refresh-token cookie stays
first-party. Pointing the frontend straight at `onrender.com` would make it a
third-party cookie, which Safari and Firefox block by default — sessions would
stop surviving a page reload, for some users only.

### 4. Deploy order

Render first (you need its URL for `netlify.toml`), then Netlify, then set
`CORS_ORIGIN` on Render to the Netlify URL and redeploy.

### Independent deploys from one repository

Both services are path-filtered, so a commit only rebuilds the service it
touches — no need to split this into two repositories.

- Render uses `buildFilters` in `render.yaml`: it deploys on changes under
  `backend/**` and ignores `frontend/**`.
- Netlify uses the `ignore` command in `frontend/netlify.toml`, which exits 0
  (skip) when nothing under `frontend/` changed.

Both filters compare against the repository root. If you move directories
around, update them together — a wrong path fails silently in the worst
direction, skipping builds rather than erroring.

### Free tier caveat

Render's free plan sleeps a service after 15 minutes idle, and waking it takes
roughly 50 seconds. Every short link is served by that service, so the first
click on a cold link stalls for about a minute. Fine for a demo, not for real
traffic — the paid instance is what removes it.

### About `TRUST_PROXY_HOPS`

Two proxies sit in front of the API in this setup: Netlify's rewrite and
Render's own. `TRUST_PROXY_HOPS=2` is what makes `req.ip` resolve to the real
visitor rather than Netlify's edge — verified against both request paths, since
short-link redirects reach Render directly with only one hop.

Get it wrong and it fails quietly but badly: too low and every API caller shares
one rate-limit bucket, so a handful of failed logins locks out the whole site.
If you later move the API to its own subdomain and drop the Netlify rewrite, set
it back to `1`.

Because the Render origin stays publicly reachable, a determined attacker can
still forge `X-Forwarded-For` and rotate rate-limit keys. Treat IP limiting as a
speed bump. Putting the API and frontend on sibling subdomains of one custom
domain removes the rewrite, and with it this whole class of problem.
