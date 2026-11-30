# Architecture

## Applications

```
Browser ──► FrontHyp (Next.js, SSR/ISR) ──server-side fetch──► BackendHyp /api/v1 ──► PostgreSQL
Browser ──► AdminHyp (Next.js /admin)   ──same-origin /api/v1──► BackendHyp          ├─► Redis (cache, jobs) [optional]
                                                                                     └─► Object storage (S3/R2/local)
```

- **No browser talks to PostgreSQL.** The public site fetches on the server via `API_INTERNAL_URL`; the quiz player and admin call `/api/v1` on their own origin (proxied to the backend by a Next.js rewrite).
- **Modular monolith** (NestJS): one deployable API with domain modules.

## Backend modules (`BackendHyp/src`)

| Module | Responsibility |
|---|---|
| `auth` | Login, server-side sessions, MFA (TOTP), password change, guards (`SessionGuard`, `CsrfGuard`, `PermissionsGuard`), `@AdminRoute(...permissions)` |
| `users` | Admin users, roles, permission catalogue (read) |
| `cms` | Pages + structured sections, navigation, site settings (zod-validated blocks) |
| `celestial-bodies` | Sun/planets/dwarf planets/moons, scientific data, media links, Solar System overview |
| `media` | Pre-signed uploads, signature validation, Sharp renditions (WebP/AVIF), library, cleanup |
| `missions` | Missions, classification, operational state machine, publishing, media |
| `mission-updates` | Chronological updates and the latest-updates feed |
| `roadmaps` | Roadmap items and milestones (public/private, progress, dates) |
| `quizzes` | Categories, quiz builder, questions/options, validation, attempt analytics |
| `quiz-attempts` | Attempt lifecycle, token binding, server-side scoring, results |
| `articles` | Articles, discoveries, educational content |
| `analytics` | Dashboard metrics, activity, quiz/publishing analytics |
| `seo` | Sitemap inputs |
| `audit-logs` | Append-only audit trail (DB trigger) |
| `health` | Database/cache/storage/jobs checks |
| `cache`, `jobs`, `scheduler` | Cache + content events, BullMQ/in-process jobs, scheduled publishing & cleanup |

Layering: controllers (HTTP) → services (business rules, transactions) → Prisma. DTOs validate input (`class-validator`, whitelist + forbid unknown). Multi-table writes and their audit records share one transaction.

## Publishing & cache flow

1. Admin saves/publishes → service runs a transaction and writes the audit record.
2. After commit, `ContentEventsService.changed()` checks visibility before/after. **Draft-only edits do nothing.**
3. Otherwise, matching Redis/memory keys (`public:<domain>*`) are invalidated and a `revalidate` job POSTs tags to the website (`/api/revalidate`, shared secret).
4. Next.js revalidates tagged fetches (`missions`, `missions:<slug>`, `home`, …) — visitors see the change within seconds.

Scheduled publishing: publishing with a future `publishedAt` hides the record until then (public queries filter on it); a per-minute task invalidates caches when the time arrives.

## Storage providers

`StorageRegistry` resolves providers at runtime: `local` (disk, always available), `s3` (from env, optional) and `r2` (Cloudflare, configured in the Control Center and stored encrypted in `integration_settings`). Each `media_assets.provider` records where a file lives, so reads, deletes and public URLs always use the right store — local and R2 files can coexist during a migration. The admin toggle only decides where *new* uploads go. Media migrations copy and verify every object (original + renditions) before switching the record, then invalidate all public caches. Content backups export all content tables to gzip JSON in R2 on demand or on a daily/weekly schedule.

## Media pipeline

`upload-url` (validate type/size, pending record, backend-generated key) → browser `PUT` to the signed URL → `complete` (exists, size, magic-byte signature) → `process-media` job (SHA-256, dimensions, thumb/small/medium/large WebP + medium AVIF) → `ready`. Stale pending/failed uploads are removed every 30 minutes.

## Frontend (`FrontHyp`)

Server components with tagged fetches (`lib/api.ts`), sanitized markdown (`marked` + `sanitize-html`), CMS block renderer (`components/sections`), CSS planet illustrations when no image exists, JSON-LD, canonical URLs, sitemap/robots, proper 404s. The quiz player is the only client-side data flow.

## Admin (`AdminHyp`)

Client app under `/admin`: session gate + middleware redirect, sidebar per blueprint §10, TanStack Query for data, React Hook Form editors, shared `PublishBar` (save draft / schedule / publish / unpublish / archive with confirmation), media picker/uploader, structured section builder, unsaved-change warnings.
