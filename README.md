# Sprout web (caregiver PWA)
React + TypeScript + Vite + Tailwind. `supabase-js` is used for sign-in only; all child data goes to the FastAPI API.

## Run locally
cp .env.example .env.local   # fill in the three values
npm install && npm run dev

## Deploy on Vercel
1. Push this folder to a GitHub repo.
2. vercel.com → Add New → Project → import the repo. Framework: Vite (auto-detected). Build: `npm run build`, output: `dist`.
3. Settings → Environment Variables (Production and Preview): VITE_API_URL, VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY. Use the public/publishable key only, never the service-role key.
4. Deploy.
5. Add the Vercel URL to the API's CORS_ORIGINS (exact origin, no wildcard) and to Supabase Auth → URL Configuration (Site URL and redirect allow-list).
6. If your API is not on *.run.app, edit connect-src in vercel.json.

## Local product preview

The default local development environment uses `VITE_DEMO_MODE=true` in the ignored `.env.development.local` file. It skips sign-in and uses synthetic child/progress data. The activity catalogue is a static preview extraction of the supplied workbook at `src/data/activityLibrary.json`; it preserves workbook activity names, skill mappings, steps, materials and outcomes. Every record is shown as draft and is not a caregiver recommendation. Do not use demo mode with real child information or enable it in a deployed environment.

Pages in the preview: Home, Activity Library, How it works, Progress and Settings. The helper chat is a small scripted navigation aid, not an AI or clinical service. Remove the local demo env file or set `VITE_DEMO_MODE=false` to return to Supabase sign-in.
