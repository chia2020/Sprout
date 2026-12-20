# Agent handoff

## Current state

The React caregiver PWA was already present and remains at `src/App.tsx`. A FastAPI skeleton now exists in `backend/app/`; Supabase JWT validation checks signature via JWKS, `exp`, audience `authenticated`, issuer and subject. `/healthz`, `/readyz`, and `/api/v1/me` exist. `0001_bootstrap.py` creates the first private `sprout` library/review tables with RLS. No content has been imported or approved.

## Critical unfinished work

1. Complete the data model and add child/user/consent/profile/attempt/plan/audit tables plus secure authorisation policies. Roles and consent must be read from the database on each request. Avoid any child-scoped endpoint before this is in place.
2. Build `tools/import_library.py` and review queue importer with dry-run, stable IDs, SHA-256 versioning, quarantine, and all records defaulting to draft. Never use workbook content as fabricated clinical metadata.
3. Implement M2 engine functions from `docs/ENGINE_SPEC.md` as pure Python and pass the golden fixture. Add tests before claiming M2 done.
4. Connect frontend contracts; the current UI's request/response types are assumptions. Add missing auth error, assessment, clinician review and operational flows.
5. Add local Supabase config, Makefile, CI, RLS/JWT/authorization/import tests, migrations, and deployment infrastructure.

## Known caveats

- Current `/api/v1/me` authenticates a JWT but does not upsert `app_users`; it returns token subject/email only. It has no role and grants no child access.
- `/readyz` is static and does not establish DB readiness.
- No caregiver endpoints currently exist, so the current frontend cannot complete onboarding against this backend yet.
- Root plan/spec files were copied to `docs/`; preserve these docs as source of truth and update both only intentionally.
