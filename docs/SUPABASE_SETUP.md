# Supabase setup checklist

Not yet completed against a live project. For local work use the Supabase CLI and Postgres 15.

- [ ] Create staging and production projects in Mumbai (`ap-south-1`), both on Pro.
- [ ] Enable email OTP, disable anonymous sign-in, and configure custom SMTP before staging.
- [ ] Keep `sprout` out of exposed Data API schemas. Browser access is auth/session only.
- [ ] Apply Alembic migrations using `DATABASE_URL_MIGRATIONS` (session pooler/direct).
- [ ] API uses transaction pooler URL as `DATABASE_URL`, with prepared statements disabled.
- [ ] Keep service role/secret keys out of API and browser environments; use public key only in PWA.
- [ ] Configure `activity-media` for approved non-personal media only.
- [ ] Confirm database major version and record any change in `DECISIONS.md`.
