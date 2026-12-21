# Decisions

- 2026-12-20: Keep the plan's Supabase/Postgres architecture, store all application data in `sprout`, and use Alembic as the only schema migration path.
- 2026-12-20: Pin Postgres major to 15 for local/CI compatibility with the planned Supabase baseline; verify the actual Supabase project version during setup.
- 2026-12-20: The provided workbook is not imported or seeded in this implementation. Content must remain draft until reviewed by a clinician; no code writes `approved`.
- 2026-12-20: The current `/api/v1/me` endpoint authenticates JWT signature/issuer/audience but does not yet persist or return a database-backed role. Child data routes must not be added until user/consent/ownership storage and authorization checks exist.
- 2026-12-21: Deploy the `ui_for_now` app to Cloudflare Workers (Nitro `cloudflare_module`) instead of the plan's Cloudflare Pages target, per user direction. Workers Builds uses `ui_for_now` as its root directory, `pnpm build` as the build command, and `pnpm deploy:worker` as the deploy command.
- 2026-12-21: Serve the `ui_for_now` preview as static Worker assets with React Router SSR disabled. The UI is standalone until backend integration is added; Worker deployment must not require Better Auth or a database. Workers Builds runs from the repository root with `npm run build` and `npx wrangler deploy`.
- 2026-12-21: Replace the Agent-Native/Nitro UI runtime with a plain Vite React static app. The live blank page was caused by the existing CSP blocking the framework-generated inline bootstrap scripts. Vite emits an external module script allowed by the CSP, and Workers Assets serves only `ui_for_now/dist`; the FastAPI backend remains separate and is not part of this deployment.
