# Decisions

- 2026-12-20: Keep the plan's Supabase/Postgres architecture, store all application data in `sprout`, and use Alembic as the only schema migration path.
- 2026-12-20: Pin Postgres major to 15 for local/CI compatibility with the planned Supabase baseline; verify the actual Supabase project version during setup.
- 2026-12-20: The provided workbook is not imported or seeded in this implementation. Content must remain draft until reviewed by a clinician; no code writes `approved`.
- 2026-12-20: The current `/api/v1/me` endpoint authenticates JWT signature/issuer/audience but does not yet persist or return a database-backed role. Child data routes must not be added until user/consent/ownership storage and authorization checks exist.
