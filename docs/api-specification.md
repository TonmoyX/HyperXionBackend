# API specification

Base URL `/api/v1`. Interactive OpenAPI docs: `/api/docs` (JSON at `/api/docs/openapi.json`; disabled in production).

## Conventions

- Success: `{ "data": …, "meta": { "requestId": "…" } }`; lists add `page`, `limit`, `total`, `totalPages` (max `limit` 100).
- Errors: `{ "error": { "code", "message", "details", "requestId" } }`. Codes: `VALIDATION_ERROR` (422), `UNAUTHENTICATED` (401), `FORBIDDEN`/`CSRF_INVALID`/`MFA_REQUIRED`/`MFA_SETUP_REQUIRED` (403), `NOT_FOUND` (404), `CONFLICT`/`INVALID_STATE` (409), `ATTEMPT_EXPIRED` (410), `UPLOAD_INVALID` (422), `RATE_LIMITED` (429), `INTERNAL_ERROR` (500).
- Every response carries `x-request-id`.
- Admin endpoints: session cookie + `X-CSRF-Token` header on writes (token from `GET /auth/session` or login) + permission.

## Public

| Method | Endpoint | Notes |
|---|---|---|
| GET | `/site/settings` | Public settings (identity, contact, social, announcement, SEO, footer) |
| GET | `/navigation` | `{ header, footer }` trees |
| GET | `/pages/:slug` | Published CMS page with enabled sections |
| GET | `/articles` `?kind&tag&featured&q&page&limit` | Published articles |
| GET | `/articles/:slug` | Detail + related |
| GET | `/celestial-bodies` `?bodyType&featured&parent&q` | Published bodies |
| GET | `/celestial-bodies/:slug` | Detail, gallery, moons, related missions/articles/quizzes |
| GET | `/solar-system` | Star, planets, dwarf planets, counts |
| GET | `/missions` `?status&missionType&category&featured&q` | Published missions |
| GET | `/missions/:slug` | Detail, latest updates, public roadmap & milestones |
| GET | `/missions/:slug/updates` | Paginated published updates |
| GET | `/missions/:slug/roadmap` · `/milestones` | Public items |
| GET | `/mission-updates/latest` · `/roadmap/highlights` | Homepage feeds |
| GET | `/quiz-categories` · `/quizzes` · `/quizzes/:slug` | No questions or answer keys |
| POST | `/quizzes/:id/attempts` `{ guestSessionId? }` | Returns `attemptId`, `attemptToken`, shuffled questions without answer keys (10/min) |
| POST | `/quiz-attempts/:id/submit` `X-Attempt-Token` `{ answers:[{questionId, optionIds}] }` | Server scoring; once only (10/min) |
| GET | `/quiz-attempts/:id/result` `X-Attempt-Token` | Score, review; answer key/explanations only if quiz allows |
| GET | `/seo/sitemap` · `/health` | |

## Auth

`POST /auth/login` (5/min) · `POST /auth/logout` · `GET /auth/session` · `POST /auth/change-password` · `POST /auth/mfa/setup` · `POST /auth/mfa/verify`

## Admin (all require session + permission)

| Domain | Endpoints | Permission |
|---|---|---|
| Dashboard | `GET /admin/dashboard`, `/admin/dashboard/activity`, `/admin/analytics?days`, `/admin/system/health` | `analytics.view` |
| Celestial bodies | `GET/POST /admin/celestial-bodies`, `GET/PATCH /:id`, `POST /:id/publish {publishAt?}`, `/:id/unpublish`, `/:id/archive`, `POST /:id/media`, `DELETE /:id/media/:mediaId` | `planets.create` / `planets.update` / `planets.publish` |
| Media | `GET /admin/media`, `POST /upload-url`, `POST /:id/complete`, `GET/PATCH/DELETE /:id` | `media.upload` |
| Missions | `GET/POST /admin/missions`, `GET /categories`, `GET/PATCH /:id`, `POST /:id/publish|unpublish|archive`, `POST/DELETE /:id/media…` | `missions.manage` |
| Mission updates | `GET /admin/mission-updates`, `GET/POST /admin/missions/:id/updates`, `GET/PATCH /admin/mission-updates/:id`, `POST /:id/publish|unpublish|archive` | `missions.manage` |
| Roadmap & milestones | `GET/POST /admin/missions/:id/roadmap`, `PATCH/DELETE /admin/roadmap-items/:id`, `GET/POST /admin/missions/:id/milestones`, `PATCH/DELETE /admin/milestones/:id` | `roadmap.manage` |
| Quizzes | `GET/POST /admin/quiz-categories`, `PATCH /:id`; `GET/POST /admin/quizzes`, `GET/PATCH /:id`, `GET /:id/validate`, `POST /:id/publish|unpublish|archive`, `GET /:id/attempts`, `POST /:id/questions`, `POST /:id/questions/reorder`, `PATCH/DELETE /admin/questions/:id`, `POST /admin/questions/:id/options`, `PATCH/DELETE /admin/answer-options/:id` | `quizzes.manage` |
| CMS | `GET /admin/pages/section-types`, `GET/POST /admin/pages`, `GET/PATCH /:id`, `POST /:id/publish|unpublish|archive`; `GET/POST /admin/navigation`, `PATCH/DELETE /:id` | `content.manage` |
| Articles | `GET/POST /admin/articles`, `GET/PATCH /:id`, `POST /:id/publish|unpublish|archive` | `content.manage` |
| Settings | `GET/PATCH /admin/settings`, `GET /admin/settings/keys` | `settings.manage` |
| Users | `GET /admin/users`, `/admin/roles`, `/admin/permissions` | `users.manage` |
| Audit | `GET /admin/audit-logs?entityType&entityId&action&actorId&q` | `audit.view` |

## Permanent delete (`data.delete`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/purge/:entity/:id` | Preview: related rows removed with the record and media used only by it |
| DELETE | `/admin/purge/:entity/:id[?keepMedia=true]` | Permanently delete the record, its child rows (cascade) and — unless `keepMedia=true` — media no other item uses, from the database **and** storage (local / Cloudflare R2). Audited; public site revalidated. |

`entity`: `celestial-body`, `mission` (with updates, roadmap, milestones; spacecraft are unlinked), `mission-update`, `spacecraft`, `document` (PDF + cover), `quiz` (questions, options, attempts), `quiz-category` (quizzes become uncategorised), `article`, `page` (the homepage cannot be deleted). Media shared with other items, settings or pages are always kept.
