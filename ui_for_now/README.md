# Sprout static UI

This folder contains the standalone public Sprout landing page. It is a React + Vite app and builds to `dist/`; it does not start a server or call the Sprout API.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
pnpm preview
```

Cloudflare Workers serves `dist/` as static assets. Its SPA fallback supports the `/program` page. The separate FastAPI backend is not included in this deployment.
