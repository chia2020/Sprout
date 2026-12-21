# Runbook (pilot draft)

## Local startup

Install the API with `python -m pip install -e 'backend[dev]'`, then run `cd backend && uvicorn app.main:app --reload`. Start the UI from `ui_for_now/` with `pnpm dev`. `/healthz` is process health only; `/readyz` does not yet check Postgres.

## Deploy/rollback/restore

Not ready for production. Cloud Run, Cloudflare Workers, Worker secrets, backups, restore drills, monitoring and hard-delete jobs remain M5 work. Do not put real child data in this incomplete build.

## Account deletion

Until the privacy endpoints and scheduled hard-delete job are implemented, deletion is not supported by this API. A pilot operator must remove the Supabase Auth user manually after verifying the request and preserve the required audit record.

## Cloudflare Workers static UI preview

The Sprout UI source lives in `ui_for_now/` and is deployed as static Worker assets from the React Router client build. No API, auth secret or database is needed for this preview. In Cloudflare **Workers & Pages**, select the Worker connected to this repository and set:

- Root directory: repository root (leave blank or set to `.`)
- Build command: `npm run build`
- Deploy command: `npm run deploy:worker`

The root `package.json` installs the locked UI dependencies and forwards build/deploy commands to `ui_for_now/`. Wrangler runs from that directory and reads `ui_for_now/wrangler.jsonc`, which serves `build/client` through Workers Assets and handles unknown paths with its SPA fallback. Do not add a root `.wrangler/deploy/config.json` or a Pages-style `_redirects` file; both conflict with the static config or duplicate its fallback. The root `.nvmrc` pins Node to the version required by the app. This static preview needs no Worker secrets or database bindings. Add backend/auth configuration only when that integration is implemented.
