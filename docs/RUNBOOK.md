# Runbook (pilot draft)

## Local startup

Install the API with `python -m pip install -e 'backend[dev]'`, then run `cd backend && uvicorn app.main:app --reload`. Start the UI from `ui_for_now/` with `pnpm dev`. `/healthz` is process health only; `/readyz` does not yet check Postgres.

## Deploy/rollback/restore

Not ready for production. Cloud Run, Cloudflare Workers, Worker secrets, backups, restore drills, monitoring and hard-delete jobs remain M5 work. Do not put real child data in this incomplete build.

## Account deletion

Until the privacy endpoints and scheduled hard-delete job are implemented, deletion is not supported by this API. A pilot operator must remove the Supabase Auth user manually after verifying the request and preserve the required audit record.

## Cloudflare Workers UI

The Sprout UI source lives in `ui_for_now/` and builds with Nitro's `cloudflare_module` preset. Configure the Cloudflare Workers Build root directory as `ui_for_now`, build command as `pnpm build`, and deploy command as `pnpm deploy:worker`. Workers Builds must provide `BETTER_AUTH_SECRET` and a persistent `DATABASE_URL` as runtime secrets before the production Worker can serve authenticated or database-backed features. Keep these values in Cloudflare's secret settings, not in repository files.
