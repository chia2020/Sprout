# Sprout

This repository contains the Sprout UI and a separate FastAPI backend. The current Cloudflare Worker deployment serves only the static React UI from `ui_for_now/dist`; it does not run the API or connect to a database.

## UI

```sh
npm run build
```

Workers Builds uses the repository root, `npm run build`, and `npm run deploy:worker`. No Worker secrets or database bindings are required for the public landing pages.

## API

The backend source is in `backend/` and is not included in the current UI deployment. See `docs/BUILD_PLAN.md` and `docs/RUNBOOK.md` for the planned backend architecture and its current status.
