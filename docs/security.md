# Security

## Super Admin model

- One Super Admin created by `npm run admin:bootstrap` (or the seed). **No public registration endpoint.**
- Roles/permissions are enforced server-side on every admin route (`@AdminRoute(...)`); the Super Admin role holds every permission. Hiding UI is never authorization.
- Passwords: argon2id; policy ≥12 chars, mixed case, digit. 5 failed logins → 15-minute lockout; login also rate-limited (5/min per IP).
- Operator password reset: `npm run admin:reset-password -- <email>` (revokes all sessions, audited).

## Sessions

- 32-byte random token in an HttpOnly, `SameSite=Strict` cookie: `__Host-hx_admin_session` (Secure, staging/production) or `hx_admin_session` (local HTTP). Only the SHA-256 hash is stored.
- New session on every login (rotation); expiry `SESSION_TTL_HOURS`; logout revokes; password change revokes all sessions; enabling MFA revokes other sessions.
- Nothing sensitive in `localStorage`.

## MFA

TOTP (RFC 6238) via authenticator apps. Secrets encrypted at rest (AES-256-GCM, key derived from `SESSION_SECRET`). `MFA_REQUIRED=true` (mandatory in production; enforced at startup) blocks admin access until MFA is configured; sessions require MFA verification when it is enabled.

## CSRF & origin

Cookie-authenticated writes need (1) an allowed `Origin`/`Referer` (`ALLOWED_ORIGINS`) and (2) `X-CSRF-Token` = HMAC(session id). Combined with `SameSite=Strict`.

## Input & output

- Global `ValidationPipe` (whitelist, forbid unknown properties, transform). Prisma parameterizes all queries; the few raw SQL queries use tagged templates with constants.
- CMS uses structured, schema-validated blocks; links must be `/path`, `http(s)://`, `mailto:` or `#`. Markdown is stripped of script/iframe/style/event handlers on write and sanitized again when rendered (`sanitize-html` on the site, DOMPurify in admin previews).
- Helmet security headers on the API; security headers + `X-Frame-Options: DENY` on both Next apps; admin is `noindex`.

## Uploads

Allow-list of MIME types (no SVG), per-type size limits, backend-generated object keys, short-lived signed upload URLs (storage credentials never reach the browser), post-upload size + magic-byte verification, Sharp re-encoding for images, provenance fields (credit, license, source).

## Quiz integrity

Answer keys never serialized publicly before submission; attempt token required (ID alone is not authorization); answers validated against the attempt's own questions/options; server-side time limits with expiry; atomic single submission; attempt creation and submission rate-limited; optional per-visitor attempt limits.

## Cloudflare R2 credentials

Entered in the Control Center (permission `integrations.manage`), validated, and stored AES-256-GCM encrypted in `integration_settings`. The API returns only a masked key ID and a "secret saved" flag — never the secret. Changing credentials disables the R2 toggle until a new connection test passes. Backups exclude password hashes, sessions, MFA secrets, quiz attempt tokens and integration credentials, and use random object names; downloads use 5-minute pre-signed URLs.

## Audit

Logins (success/failure/blocked), MFA events, password changes, every create/update/publish/archive/delete, media events, settings and navigation changes. Stored: actor, action, entity, before/after (credentials redacted), request ID, keyed IP hash. Append-only enforced by a database trigger.

## Secrets

Validated at startup (zod). Never commit `.env`; never expose storage credentials via `NEXT_PUBLIC_*`; use separate secrets per environment; rotate `SESSION_SECRET` (invalidates sessions and requires re-enrolling MFA) and `REVALIDATE_SECRET` under a documented procedure.
