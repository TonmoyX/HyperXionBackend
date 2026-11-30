# HyperXion — Backend API (`BackendHyp`)

NestJS 11 · Prisma 6 · **PostgreSQL 16**. The single source of truth for the public website (`FrontHyp`) and the Admin Control Center (`AdminHyp`) — both read and write data only through this API.

## Requirements

- Node.js 20+
- PostgreSQL 16 (local install, e.g. `brew install postgresql@16 && brew services start postgresql@16`)
- Optional: Redis (`REDIS_URL`) for shared cache/jobs, S3/R2 for media in production. Without them the API uses an in-memory cache, in-process jobs and local-disk media storage.

## Setup

```bash
# 1. Create the databases (adjust host/port/user to your PostgreSQL)
createdb hyperxion
createdb hyperxion_test        # used only by the e2e tests

# 2. Configure
cp .env.example .env
#   DATABASE_URL=postgresql://USER@localhost:5432/hyperxion?schema=public
#   SESSION_SECRET=<64 random chars>   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
#   REVALIDATE_SECRET=<random>         (same value in FrontHyp/.env.local)
#   ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD

# 3. Install, migrate, seed
npm install
npx prisma migrate deploy      # tables, constraints, append-only audit trigger
npm run db:seed                # roles & permissions, Super Admin, initial planets/missions/quizzes/pages

# 4. Run
npm run dev                    # watch mode
# or: npm run build && npm start
```

API: http://localhost:4000/api/v1 · OpenAPI docs: http://localhost:4000/api/docs · Health: `/api/v1/health`

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` / `npm start` | Run the API (dev watch / compiled) |
| `npm run build` | Compile to `dist/` |
| `npx prisma migrate dev` | Create a new migration after editing `prisma/schema.prisma` |
| `npx prisma migrate deploy` | Apply migrations (staging/production) |
| `npm run db:seed` | Idempotent seed of RBAC + initial content (restart a running API afterwards so its in-memory cache picks up seeded data) |
| `npm run admin:bootstrap` | Create the Super Admin (prints a generated password if none is set) |
| `npm run admin:reset-password -- <email> [--disable-mfa]` | Operator password reset (revokes sessions) |
| `npm test` | Unit tests |
| `npm run test:e2e` | API integration tests against `<database>_test` (non-destructive) |
| `npm run typecheck` | TypeScript check |

## Database

Schema: `prisma/schema.prisma`; migrations: `prisma/migrations/`. Details in [docs/database-schema.md](docs/database-schema.md).

Backups: schedule a daily `pg_dump --format=custom "$DATABASE_URL" -f hyperxion-$(date +%F).dump`, keep copies off the server, and test `pg_restore` into a scratch database periodically.

## Cloudflare R2 (media + backups)

Two ways to give the API your R2 credentials (permission `integrations.manage` for the admin page):

- **`.env` (recommended)** — fill the five `CLOUDFLARE_R2_*` values in `BackendHyp/.env` (the file explains where each one comes from) and restart the API. Values later saved on the admin page take priority over `.env` (button **Use .env values** switches back).
- **Control Center** — leave them empty in `.env` and enter them in **System Settings → Cloudflare Storage**; no restart needed.

1. In Cloudflare, create an R2 bucket, enable its r2.dev public URL (or a custom domain), and create an API token with *Object Read & Write*.
2. Put the Account ID, bucket, Access Key ID, Secret and public URL in `.env` (restart) or the Control Center (**Save**) → **Test connection** (write, read, public URL, delete).
3. Apply the CORS rule (automatic button, or copy it into the bucket settings) so the browser can upload directly to R2.
4. Switch **Store new uploads on Cloudflare R2** on. Use **Move existing media** to copy current files (verified one by one; website URLs update automatically). You can move them back at any time.
5. Turn on **Content backups** (daily/weekly, retention) or press **Back up now**. Backups are gzip-compressed JSON of all content tables, stored under `backups/` with unguessable names; passwords, sessions, MFA secrets and integration credentials are excluded. Prefer a separate private bucket for backups.

Credentials are encrypted with a key derived from `SESSION_SECRET` (rotating it requires re-entering the R2 secret). Every change, test, migration and backup is written to the audit log. Text content stays in PostgreSQL (the source of truth); R2 holds media and backup copies.

## Production notes

`NODE_ENV=production` enforces `MFA_REQUIRED=true` at startup. Configure Cloudflare R2 (above) so media is served from object storage rather than the API server's disk. Serve over HTTPS, set `ALLOWED_ORIGINS` to the real site/admin origins, and route `/api/v1` to this service.

## Documentation

- [docs/architecture.md](docs/architecture.md) — modules, publishing & cache flow, media pipeline
- [docs/api-specification.md](docs/api-specification.md) — every endpoint and permission
- [docs/database-schema.md](docs/database-schema.md) — tables, constraints, enums
- [docs/security.md](docs/security.md) — sessions, MFA, CSRF, uploads, quiz integrity, audit
