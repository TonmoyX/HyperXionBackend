# Database schema

Source of truth: `BackendHyp/prisma/schema.prisma` + migrations in `BackendHyp/prisma/migrations/`.

## Standards

UUID primary keys · `timestamptz` (UTC) · created/updated timestamps on managed content · FKs and unique constraints · public APIs return published records only · binaries live in object storage · scientific measurements carry units in column names and `scientific_sources` JSONB · answer keys (`answer_options.is_correct`) never leave admin endpoints · important content is archived, not deleted.

## Tables

| Domain | Tables |
|---|---|
| Authentication | `users` (email CITEXT unique, argon2id hash, AES-GCM-encrypted TOTP secret, lockout fields), `roles`, `permissions`, `user_roles`, `role_permissions`, `admin_sessions` (token **hash** only) |
| Media | `media_assets` (provider, bucket, object_key, mime, size, dimensions, checksum, variants, attribution: alt/caption/credit/license/source), `body_media`, `mission_media` |
| Solar System | `celestial_bodies` (self-referencing `parent_body_id`, `diameter_km`, `mass_kg`, `mean_distance_from_sun_km`, `orbital_period_days`, `rotation_period_hours`, `gravity_m_s2`, `mean_temperature_c`, …) |
| Missions | `missions` (separate `operational_status` and `publishing_status`, `mission_type` classification), `mission_updates`, `roadmap_items`, `mission_milestones` |
| Quiz | `quiz_categories`, `quizzes`, `questions`, `answer_options`, `quiz_attempts` (token hash, expiry, scores), `quiz_attempt_questions`, `quiz_attempt_answers`, `quiz_attempt_answer_options` |
| CMS | `pages`, `page_sections` (`content_json` validated per block type), `navigation_items`, `site_settings` |
| Articles | `articles` (kind: article/discovery/educational, tags) |
| System | `audit_logs` |

## Integrity rules (migration `*_integrity_constraints`)

- `progress_percent` between 0 and 100 (missions, roadmap items); quiz passing % 0–100; positive time limits, attempts, points.
- Positive diameter/mass, non-negative moon count, a body cannot be its own parent.
- Slug format `^[a-z0-9]+(-[a-z0-9]+)*$` on bodies, missions, articles, quizzes, pages.
- Partial unique indexes: one cover and one thumbnail per body and per mission.
- `audit_logs` is append-only: a trigger rejects UPDATE and DELETE.

## Enums

`account_status`, `account_type`, `content_status` (draft/published/archived), `body_type`, `mission_status`, `mission_type`, `roadmap_status`, `media_status`, `media_kind`, `media_role`, `update_type`, `quiz_question_type`, `quiz_difficulty`, `attempt_status`, `article_kind`, `nav_location`.

## Migrations

Development: `npx prisma migrate dev`. Staging/production: `npx prisma migrate deploy` as a release step before the new API version starts. Keep migrations backward-compatible and verify a recent restorable backup before risky changes.
