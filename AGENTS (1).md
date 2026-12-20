# AGENTS.md — Sprout

Sprout is a parent-guidance app for autistic children aged 2–6. It recommends home activities from a clinician-reviewed skill/activity library. **Child data and clinical content are involved; follow the safety rules below without exception.**

Authoritative documents (read in this order before changing anything):
1. `docs/BUILD_PLAN.md` — what to build, in which order, with acceptance criteria.
2. `docs/ENGINE_SPEC.md` — recommendation engine formulas (wins over the plan on formulas).
3. `docs/SUPABASE_SETUP.md` and `docs/RUNBOOK.md` — environments, dashboard settings, deploy, rollback, restore.
4. `docs/DECISIONS.md` — append a short entry whenever you deviate from the plan.

## Stack
- Backend: Python 3.12, FastAPI, SQLAlchemy 2, Alembic, pydantic v2, psycopg 3, pytest.
- Database, Auth, Storage: **Supabase** (managed PostgreSQL, Supabase Auth, Storage), region `ap-south-1` (Mumbai). Pin the Postgres major version in `docs/DECISIONS.md` and match it locally.
- Frontend: React + TypeScript + Vite + Tailwind, PWA, `react-i18next`, `supabase-js` (auth only), vitest, Playwright.
- Hosting: API on Google Cloud Run `asia-south1`; PWA on Cloudflare Pages; secrets in Google Secret Manager; CI/CD on GitHub Actions with OIDC (no long-lived cloud keys); Terraform in `infra/gcp/`.

## Commands (run from the repo root)
- `make dev` start the local Supabase stack (`supabase start`) + API + web
- `make test` backend pytest + frontend vitest
- `make migrate` run `alembic upgrade head` (uses `DATABASE_URL_MIGRATIONS`)
- `make db-reset` drop and recreate the local database, then migrate
- `make lint` ruff, mypy (backend), eslint + `tsc --noEmit` (frontend)
- `make import-library` run `python -m tools.import_library ../data/library/SPROUT_ACTIVITY_LIBRARY.xlsx` from `backend/` (idempotent; supports `--dry-run`)

Run lint and tests before every commit. Keep commits small and scoped to one work package from the plan.

## Hard rules
1. **Never invent clinical content.** Do not write activities, prerequisite edges, sensory loads, ages, or safety guidance. Content comes only from the imported library and clinician edits.
2. **Never set an activity to `approved`** in code, seeds, migrations or tests against real data. Only the clinician approve endpoint may do so. A test must fail if any activity is approved right after import.
3. **Release gate:** caregiver-facing endpoints return only approved activities unless `ALLOW_DRAFT_CONTENT=true` (default `false`, never `true` in prod; the prod deploy fails if it is). When true, the UI shows a "Draft — not clinically reviewed" banner.
4. **Safety filters are never relaxed** (safety flags, sensory exclusion, review status, age). Only interest, effort and duration may be relaxed, in that order.
5. **No hard-coded weights or thresholds.** Everything numeric in the engine loads from `backend/app/engine/config/weights_*.yaml`, and the version is stored on every plan.
6. **Engine package is pure:** no DB, network or clock access inside `backend/app/engine/`; pass data in, return data out.
7. **Authorisation on every child-scoped route:** caregivers see only their children; clinicians only linked children. Add a test for each new route.
8. **Privacy:** no third-party analytics or trackers on child data; redact emails and free-text notes from logs; every clinician action and consent change writes `audit_log`.
9. **Do not reproduce copyrighted instruments** (CDDC, ISAA items) in code, content or UI. Parents never self-score ISAA.
10. Do not read the xlsx at runtime. Content lives in Postgres.
11. Do not carry over data from the old `mvp.db` or `seed.py` placeholders (fabricated prerequisites, sensory masks, interest tags, priority weights).

### Supabase rules
12. **The browser never queries Postgres.** All child data goes through the FastAPI API. `supabase-js` is allowed only for sign-in/session handling and public media URLs.
13. **All tables live in schema `sprout`, never `public`.** Every table has RLS enabled, with policies only for the `sprout_app` role. Never add `sprout` to the Data API's exposed schemas. A CI test must fail if any table has RLS disabled or if `anon`/`authenticated` can read a `sprout` table.
14. **No service-role / secret key** in the API runtime, the PWA or any `VITE_*` variable. Only the public anon/publishable key may reach the browser. Never commit secrets; `.env.example` has names only.
15. **Roles and consent come from the database** (`app_users.role`, `consents`), read on every request. Never trust JWT `user_metadata` or any token claim for authorisation. Verify JWT signature (JWKS), `exp`, `aud` and `iss`.
16. **Connection modes:** API runtime uses `DATABASE_URL` (shared pooler, transaction mode, prepared statements off). Alembic, the importer, backups and `pg_dump` use `DATABASE_URL_MIGRATIONS` (session mode or direct). No session state in request code (`SET`, session advisory locks, `LISTEN/NOTIFY`, temp tables); use `SET LOCAL` inside a transaction.
17. **Alembic is the only schema migration tool.** Do not create `supabase/migrations/`. Migrations are forward-only and expand/contract so the previous API revision keeps working during a rollout.
18. **Storage holds only non-personal, approved media.** Never store child photos, videos, notes or data exports there.

## Conventions
- API prefix `/api/v1`; JSON snake_case; errors use `{ "error": { "code", "message" } }`.
- All migrations via Alembic; never edit an applied migration.
- Child-scoped tables use UUID primary keys. Offline-created records carry a client UUID; endpoints must be idempotent on it.
- User-facing text goes through i18n keys; plain language (Grade 6), no diagnostic wording or scores that could read as a diagnosis.
- Accessibility: WCAG 2.2 AA; large tap targets; works one-handed on mobile.
- Tests: golden engine test from the plan (§5.4), API authorisation tests, JWT validation tests (generated key pair + JWKS fixture), RLS isolation tests, import tests against the real workbook (191 skills, 468 activity records, 29 quarantined, 1,672 review issues). CI runs against a plain Postgres container with `backend/tests/bootstrap.sql`; the nightly e2e job uses `supabase start`.

## When unsure
Stop and ask, or leave a `TODO(clinician)` / `TODO(legal)` note and a failing-closed default (e.g. treat unknown sensory load as 2, show nothing rather than draft content).
