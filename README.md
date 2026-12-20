# Sprout

The current Sprout web UI is in [`ui_for_now/`](ui_for_now/). It uses React Router and Nitro and deploys to Cloudflare Workers.

## Local development

- API: install `backend[dev]`, then run `make api`.
- UI: from `ui_for_now/`, run `pnpm install` and `pnpm dev`.
- Production build: from `ui_for_now/`, run `pnpm build` (Nitro's `cloudflare_module` preset).

## Cloudflare Workers Builds

Set the Workers Build root directory to `ui_for_now`, build command to `pnpm build`, and deploy command to `pnpm deploy:worker`. Set `BETTER_AUTH_SECRET` and a persistent `DATABASE_URL` as Worker secrets before enabling authenticated or database-backed features.

The previous root Vite UI is retained under `.legacy-ui/` and is not used by the active build.
