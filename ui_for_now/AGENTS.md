# Static UI

This folder is the independently deployable public UI. Use React + Vite and keep the bundle static. Do not add API, database, authentication, tracking, server rendering, or Worker request handlers here. The future backend will be integrated separately.

Keep UI copy and images from the existing Sprout design. Do not create clinical recommendations or activity content.

Build with `pnpm build`; Cloudflare serves `dist/` through Workers Assets.
