# Runbook (pilot draft)

## Local startup

Install the API with `python -m pip install -e 'backend[dev]'`, then run `cd backend && uvicorn app.main:app --reload`. Start the PWA with `npm run dev`. `/healthz` is process health only; `/readyz` does not yet check Postgres.

## Deploy/rollback/restore

Not ready for production. Cloud Run, Cloudflare Pages, Secret Manager, backups, restore drills, monitoring and hard-delete jobs remain M5 work. Do not put real child data in this incomplete build.

## Account deletion

Until the privacy endpoints and scheduled hard-delete job are implemented, deletion is not supported by this API. A pilot operator must remove the Supabase Auth user manually after verifying the request and preserve the required audit record.
