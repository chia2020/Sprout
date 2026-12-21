# Runbook (pilot draft)

## Local startup

Install the API with `python -m pip install -e 'backend[dev]'`, then run `cd backend && uvicorn app.main:app --reload`. Start the UI from `ui_for_now/` with `pnpm dev`. `/healthz` is process health only; `/readyz` does not yet check Postgres.

## Deploy/rollback/restore

Not ready for production. Cloud Run, Cloudflare Workers, Worker secrets, backups, restore drills, monitoring and hard-delete jobs remain M5 work. Do not put real child data in this incomplete build.

## Account deletion

Until the privacy endpoints and scheduled hard-delete job are implemented, deletion is not supported by this API. A pilot operator must remove the Supabase Auth user manually after verifying the request and preserve the required audit record.

## Cloudflare Workers static UI

The Sprout UI source lives in `ui_for_now/` and is a plain Vite React app. It deploys as static Worker assets; no React Router server, API, auth secret or database is part of this deployment. In Cloudflare **Workers & Pages**, select the Worker connected to this repository and set:

- Root directory: repository root (leave blank or set to `.`)
- Build command: `npm run build`
- Deploy command: `npm run deploy:worker`

The root `package.json` installs the locked UI dependencies and forwards build/deploy commands to `ui_for_now/`. Wrangler runs from that directory and reads `ui_for_now/wrangler.jsonc`, which serves Vite's `dist/` directory through Workers Assets and handles unknown paths with its SPA fallback. Keep generated `dist/` ignored. The root `.nvmrc` pins Node to the version required by the app. This UI deployment needs no Worker secrets or database bindings. Integrate the FastAPI backend separately when it is ready.
