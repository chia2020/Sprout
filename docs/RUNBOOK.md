# Runbook (pilot draft)

## Local startup

Install the API with `python -m pip install -e 'backend[dev]'`, then run `cd backend && uvicorn app.main:app --reload`. Start the UI from `ui_for_now/` with `pnpm dev`. `/healthz` is process health only; `/readyz` does not yet check Postgres.

## Deploy/rollback/restore

Not ready for production. Cloud Run, Cloudflare Workers, Worker secrets, backups, restore drills, monitoring and hard-delete jobs remain M5 work. Do not put real child data in this incomplete build.

## Account deletion

Until the privacy endpoints and scheduled hard-delete job are implemented, deletion is not supported by this API. A pilot operator must remove the Supabase Auth user manually after verifying the request and preserve the required audit record.

## Cloudflare Pages static UI preview

The Sprout UI source lives in `ui_for_now/` and is deployed as a static React Router client build. No API, auth secret or database is needed for this preview. In Cloudflare **Workers & Pages**, create/select a **Pages** project connected to this repository and set:

- Root directory: repository root (leave blank or set to `.`)
- Build command: `npm run build`
- Build output directory: `ui_for_now/build/client`

The root `package.json` installs the locked UI dependencies and forwards the build to `ui_for_now/`. The app builds with SSR disabled; Cloudflare Pages serves `build/client` directly and `_redirects` sends client routes to `index.html`. The root `.nvmrc` pins Node to the version required by the app. The old Worker build path is not used for this static preview. Add backend/auth configuration only when that integration is implemented.
