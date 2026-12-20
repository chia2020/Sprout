# Sprout — Final Outlook & Build Plan (deployable pilot)

**Audience:** Codex (or any coding agent) and the two founders.
**Goal:** take the current MVP to a deployed, pilot-ready product that delivers the deck's loop: **Assess → Map → Recommend → Practise → Adapt**, with a therapist-in-the-loop release gate.
**Date of plan:** 2026-12-20. Library snapshot referenced: workbook "v2.1 Data Repairs", verified 2026-11-23.
**Revision v2 (hosting):** AWS replaced by **Supabase** (managed Postgres + Auth + Storage, Mumbai) + **Google Cloud Run** (FastAPI, Mumbai) + **Cloudflare Pages** (PWA). Changed sections: §2 (D1, D2, D5, D6, new D10–D12), §3 (rewritten), §4 (people tables), M0, M1, M2, M4, M5 (rewritten), §9 (R3, new R11–R16), §10. Everything about the library, engine, pilot scope and calibration is unchanged.

> Read **§1 (ground truth)** and **§2 (decisions)** before writing any code. Everything after is the work, in order.

---

## 1. Ground truth: what actually exists today

### 1.1 The MVP code and database

| Item | State |
|---|---|
| `mvp.db` (SQLite) | 1 domain (Social Skills), 6 subdomains, **12 skills**, **39 activities**, 6 sensory tags, 12 interest tags, 1 test child, 5 mastered-skill rows. |
| Data model (`models.py`) | Reasonable core: domain → subdomain → skill → activity; child with `trigger_mask`, `interest_tag_ids`, mastered skills. No auth, no attempts, no plans, no review status, no skill edges table. |
| Engine (per `test_manual.py`) | Frontier (prereqs mastered) → sensory safety filter (bitmask) → rank by interest overlap + clinical priority. A small subset of the full engine spec. |
| **Placeholder data** | Prerequisite graph, per-activity sensory masks, interest tags and `clinical_priority_weight` in `seed.py` are **fabricated** (assigned by variant letter A/B/C and by ESDM level). They are not clinical data. **Do not migrate them.** |

**Inconsistencies in the uploaded code that must be fixed first:**

1. `main.py` is a **read-only xlsx API** (reads `seed_data/SPROUT ACTIVITY LIBRARY.xlsx` at runtime, serves `frontend/intake.html`). It does **not** contain the routes that `schemas.py` and `test_manual.py` expect (`/reference/skills`, `/reference/sensory-tags`, `/reference/interest-tags`, `/intake`, `/children/{id}`, `/children/{id}/daily-plan`). Either the SQLAlchemy version was overwritten or it was never committed. Treat the DB-backed API as **to be rebuilt**, using the models/schemas as a starting point.
2. `requirements.txt` lists only `fastapi`, `uvicorn`, `openpyxl`. Missing: `sqlalchemy`, `pydantic`, `psycopg`, `requests`/`httpx`, `alembic`, `pytest`.
3. `seed.py` reads `seed_data/skills.csv` and `activities.csv`, which were not provided, and `models.py` references a `db/schema.sql` that was not provided.
4. `schemas.py` uses the deprecated pydantic v2 `class Config` style; use `model_config = ConfigDict(from_attributes=True)`.
5. The prototype (`Sprout_ADG___workflow_prototype.html`) already encodes the target workflow (Profile → Target skill → Recommend → Practise → Observe → Review → Next step) and uses fields (prep level, duration bucket, supervision level) that are **not columns in the workbook sheets** I inspected. Reconcile where those come from before building the import.

### 1.2 The real content: `SPROUT_ACTIVITY_LIBRARY.xlsx`

| Metric | Value |
|---|---|
| Canonical skills | **191** across 9 domains (Receptive 50, Expressive 49, Personal Independence 24, Gross Motor 15, Social 12, Cognition 11, Play 11, Fine Motor 10, Imitation 9) |
| Activity records | **468** (75 sourced + 393 ADG-created, incl. 1 caregiver reflection tool); all IDs unique after 23 collision repairs |
| Records with no primary skill mapping | **29** (28 activity candidates + 1 reflection tool) |
| Skill prerequisites filled in | **0 of 191**. `SKILL Skill Relationships` has 3 rows, all "To Validate", one with an empty target |
| Release status | **0 approved.** Every record is "Draft; not approved for caregiver release" |
| Review Queue | **1,672 open items** (P0: 64, P1: 1,520, P2: 88). Top issue types: PROGRESSION 445, MEASUREMENT 385, TEMPLATE 191, ENGAGEMENT 164, SOURCE 164, SKILL SOURCE 102, **PHYSICAL PROMPT 56**, SKILL LOCATOR 54 |
| Columns the engine needs but the library lacks | `L_in` (designed-for mastery level), `effort`, `duration`, per-modality `sensory_load`, `theme_tags`, `materials` as a structured list, `normative_age` per skill |
| Workbook's own status line | "Not a clinically validated curriculum" |

**Consequences for the build (non-negotiable):**

- The product cannot show caregivers any activity unless a **clinician-approved release flag** is true. In production that flag is the only path to content. A `ALLOW_DRAFT_CONTENT` dev/demo switch may exist but defaults to **false** and shows a visible "Draft — not clinically reviewed" banner when on.
- **Clinician review throughput is the critical path**, not engineering. The plan therefore includes a Clinician Review Portal (M4) so the 1,672-row spreadsheet queue becomes a usable workflow, and a **Pilot Starter Set** (§6) so the pilot needs ~100 approved activities, not 468.

### 1.3 Deck → product traceability

| Deck promise | Where it lives in this plan | Status today |
|---|---|---|
| Assess (baseline skills, sensory, interests) | M3 onboarding + adaptive baseline check | Partial (intake only, 12 skills) |
| Map: Domain → Subdomain → Skill → Activity | M1 data import | Data exists; DB holds placeholders |
| Safety filter (sensory, instant, rule-based) | M2 engine hard filters | Prototype-level only |
| Personalised ranking (clinical priority + interests) | M2 engine scoring | Placeholder weights |
| Recommend: daily / weekly plan | M2 plan generator, M3 Today screen | `daily-plan` expected by tests, route missing |
| Practise: video + written steps | M3 written steps; video in M6 | Written steps exist in library; no video |
| Observe: prompting, engagement, what worked | M2 attempt log, M3 logging UI | Not built |
| Adapt: feedback loop reshapes plan | M2 state update + weekly regeneration | Not built |
| Therapist ties / shareable tool | M4 clinician portal, invite codes | Not built |
| Built for India (home context, languages) | i18n scaffolding M3; translated content M6 | Not built |
| Offline-first mobile sync | M5 PWA offline queue | Not built |
| Freemium + Razorpay | M6 (after pilot) | Not built |
| Neo4j / Redis / PyTorch | **Deferred (see §2)** | Not needed for v1 |

---

## 2. Decisions (override any of these deliberately, not accidentally)

| # | Decision | Why |
|---|---|---|
| D1 | **PostgreSQL only (managed by Supabase).** No Neo4j, Redis or PyTorch in v1. | 191 skills and ~500 activities; prerequisite traversal is trivial with recursive CTEs or in-memory graph. The engine spec itself says there is no trained model in v1 because there is no usage data. Revisit after a few thousand logged attempts. |
| D2 | **Mobile-first PWA (React + TypeScript + Vite)** for the pilot; Flutter later if pilot demand justifies it. | Deck lists Flutter, but a PWA ships faster, avoids app-store review, matches the existing HTML prototype, and suits the pilot (therapist-referred families). Service worker covers the "offline-first" need for the plan and attempt logging. Served as static files from Cloudflare Pages. |
| D3 | **FastAPI + SQLAlchemy 2 + Alembic + pydantic v2** (keep the current stack). | Already in the repo; low migration cost. |
| D4 | **Rules + weighted scoring engine**, config-driven and versioned. Every weight/threshold is a **placeholder** until therapists calibrate (§8). | Matches the engine spec; makes outputs explainable and auditable. |
| D5 | **Auth: Supabase Auth with an emailed one-time code (OTP)**; roles `caregiver`, `clinician`, `admin` stored only in `app_users.role`. | The MVP removed auth; a product handling child data cannot be anonymous. Supabase Auth replaces the OTP storage, hashing, expiry and rate-limit code we would otherwise write. Use the **code** flow, not magic links, so sign-in does not bounce out of the installed PWA. Supabase's built-in email sender is for demos only (very low hourly limit), so **custom SMTP is mandatory from staging onward**. Phone/WhatsApp OTP is an M6 option. |
| D6 | **Hosting split:** Supabase (Postgres + Auth + Storage, region **South Asia (Mumbai) `ap-south-1`**) · FastAPI container on **Google Cloud Run `asia-south1` (Mumbai)** · PWA static files on **Cloudflare Pages** · secrets in **Google Secret Manager**. | Supabase does not run long-lived Python services, and the engine and spec are Python, so the API needs a container host; rewriting it as Supabase Edge Functions (TypeScript) would throw away the tested spec. Cloud Run is documented by Google in Mumbai, so API and database sit in the same city. Not confirmed: AWS App Runner (sources conflict; one reports it closed to new customers) and Fly.io Mumbai. Render and Railway are reported to have no India region. Re-check before launch if you prefer another host. |
| D7 | **Content is data, not code.** The xlsx is imported into Postgres by an idempotent script. The API never reads the workbook at runtime. | Removes the `lru_cache` + file-path coupling in the current `main.py`; enables versioning and review state. |
| D8 | **Clinical release gate is a first-class database concept** (§4). | See §1.2. |
| D9 | **No child-data third-party trackers.** First-party, minimal event logging only. | Child health-adjacent data; consent and legal exposure (§9). |
| D10 | **The browser never talks to Postgres.** All child data goes through FastAPI. Tables live in a private schema `sprout`, RLS is enabled on every table, and only the `sprout_app` role has policies. `supabase-js` is used for sign-in and public media reads only. | Supabase exposes the `public` schema through its Data API by default. Keeping child data in an unexposed schema with RLS makes accidental exposure fail closed, and keeps authorisation (caregiver↔child, clinician↔linked child) in one tested place. |
| D11 | **Connection modes:** API runtime → shared pooler, **transaction mode** (port 6543), prepared statements off. Migrations, import and backups → **session mode** (port 5432) or a direct connection. | Supabase documents that transaction mode does not support prepared statements or session state, and that direct connections are IPv6-only unless the IPv4 add-on is bought. Assume CI runners and default Cloud Run egress are IPv4-only unless you verify otherwise. |
| D12 | **Plans:** staging and prod both on **Supabase Pro**; never the Free plan for anything holding real data. Decide on the **PITR** add-on before the first real family. | Free projects pause after a week of inactivity and have no automatic backups. Pro never pauses and keeps daily backups for 7 days. PITR is an add-on (about $100/month per 7 days of retention when checked; verify) and the only way to recover to a point inside the last day. |

---

## 3. Target architecture

```
 Caregiver PWA + Clinician portal (React/TS) ── static files on Cloudflare Pages
   │ 1. sign in: supabase-js, emailed code ───────► Supabase Auth ── issues a JWT
   │
   │ 2. every data call: HTTPS + Authorization: Bearer <JWT>
   └──────────────────────────────► FastAPI on Cloud Run (asia-south1)
                                       ├─ verifies the JWT against Supabase's JWKS; role and consent read from DB
                                       ├─ engine/ (pure Python, no I/O)
                                       └─ SQL via Supabase pooler ─► Supabase Postgres (ap-south-1)
                                                                      schema `sprout`: RLS on, not exposed
 Media (non-personal only): Supabase Storage bucket `activity-media` ─► read by the PWA
 Delivery:  GitHub Actions ─► Artifact Registry ─► Cloud Run;   Alembic ─► Supabase (session pooler)
 Scheduled: Cloud Scheduler ─► Cloud Run Job (30-day hard delete, nightly pg_dump to a GCS bucket)
```

Supabase is the managed database, identity and media store. It does **not** run the Python API, and the browser never queries Postgres directly (D10).

### 3.1 Repository layout (create this)

```
sprout/
  AGENTS.md                      # conventions for coding agents
  Makefile                       # dev, test, migrate, db-reset, lint, import-library
  docs/
    BUILD_PLAN.md                # this file
    ENGINE_SPEC.md               # engine spec (source of truth for formulas)
    DECISIONS.md                 # append-only ADR log
    SUPABASE_SETUP.md            # one-time dashboard checklist (§3.5)
    RUNBOOK.md                   # deploy, rollback, restore, incident, auth-user deletion
  supabase/
    config.toml                  # local stack + local Auth settings only; NO migrations here
  backend/
    pyproject.toml  Dockerfile  alembic.ini  alembic/versions/
    app/
      main.py                    # app factory, routers, CORS, /healthz, /readyz
      config.py                  # pydantic-settings; all env vars
      db.py  deps.py             # session, JWT verification, role guards
      models/  schemas/  routers/  services/
      engine/                    # pure functions: encode, state, priority, filters, score, assemble, explain, update
      engine/config/weights_v0.1.yaml
    tools/                       # import_library.py, import_review_queue.py, grant_role.py, hard_delete.py, backup_dump.py
    tests/                       # pytest; bootstrap.sql; JWKS fixture; golden engine tests; import, API and isolation tests
  frontend/                      # Vite + React + TS + Tailwind PWA
    src/{app,auth,features,components,i18n,api}/
    public/{manifest.webmanifest,_headers}
  data/library/                  # SPROUT_ACTIVITY_LIBRARY.xlsx (private; see licence note §9)
  infra/gcp/                     # Terraform: Artifact Registry, Cloud Run, Secret Manager, Scheduler, monitoring
  .github/workflows/{ci.yml,deploy.yml}
```

### 3.2 Environments

| | Local | Staging | Production |
|---|---|---|---|
| Supabase | `supabase start` (Docker) | project `sprout-staging`, **Pro**, Mumbai | project `sprout-prod`, **Pro**, Mumbai |
| API | `uvicorn` | Cloud Run `sprout-api-staging` | Cloud Run `sprout-api` |
| PWA | Vite dev server | Cloudflare Pages (staging branch) | Cloudflare Pages (production) |
| `ALLOW_DRAFT_CONTENT` | `true` | `true` (draft banner on) | **`false`**, checked by the deploy pipeline |
| Auth email | local inbox from the Supabase stack | custom SMTP, allow-listed testers | custom SMTP |

- **Region:** create each Supabase project with the **specific** region "South Asia (Mumbai) `ap-south-1`", not the general "Southeast Asia" option, which may land elsewhere. The region cannot be changed after creation; moving means migrating to a new project. Database, Auth and Storage origin stay in the chosen region; the Storage CDN cache and Edge Functions are global, which is why only non-personal media goes in Storage.
- **Cost (verify before committing):** Supabase's billing docs give a Pro organisation with two Micro-compute projects as about $35/month. PITR is extra. Cloud Run and Cloudflare Pages charge by usage and may fit free tiers at pilot scale; confirm current limits.
- Staging and prod can share one Pro organisation. Supabase does not allow mixing Free and Pro projects in one organisation.

### 3.3 Configuration (names are fixed; values live in Secret Manager or the host's env, never in git)

| Variable | Used by | Value / rule |
|---|---|---|
| `DATABASE_URL` | API runtime | Shared pooler, **transaction mode**, port 6543, user `sprout_app.<project-ref>`, `sslmode=require` |
| `DATABASE_URL_MIGRATIONS` | CI, `tools/*`, Alembic | Shared pooler, **session mode**, port 5432 (IPv4), or direct connection if IPv6 is available |
| `SUPABASE_URL` | API, PWA | `https://<project-ref>.supabase.co` |
| `SUPABASE_JWKS_URL` | API | The project's JWKS endpoint under `/auth/v1/`; confirm in the dashboard which JWT signing mode the project uses |
| `SUPABASE_JWT_AUDIENCE` | API | `authenticated` |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | PWA build | The public anon/publishable key only |
| `CORS_ORIGINS` | API | Exact PWA origins, no wildcards |
| `ALLOW_DRAFT_CONTENT` | API | Default `false` |

The Supabase **service-role / secret key must not exist in the API runtime or the PWA in v1.** Clinician onboarding and auth-user deletion are designed to work without it (M4, M2 task 10).

### 3.4 Connection and driver rules

- Use `psycopg` 3 with `prepare_threshold=None` (or `asyncpg` with `statement_cache_size=0`) on the transaction pooler.
- No session state in request code paths: no `SET`/`RESET`, session-level advisory locks, `LISTEN/NOTIFY` or temp tables. Use `SET LOCAL` inside a transaction if needed.
- SQLAlchemy pool: `pool_size=5`, `max_overflow=0`, `pool_pre_ping=True`. Keep `Cloud Run max-instances × pool_size` below the connection limit of the chosen Supabase compute size (check the dashboard).
- Alembic, the importer and `pg_dump` always use `DATABASE_URL_MIGRATIONS`.

### 3.5 Supabase one-time setup checklist (record the result in `docs/SUPABASE_SETUP.md`)

1. Organisation: enforce MFA, at least two owners.
2. Create `sprout-staging` and `sprout-prod` on Pro in Mumbai (§3.2).
3. **Auth:** email provider only; anonymous sign-ins off; other providers off. Configure **custom SMTP** (SES, or another provider; verify the sender domain with SPF/DKIM/DMARC; SES needs production access). Edit the email template so the message shows the one-time code (`{{ .Token }}`). OTP length 6; expiry 10 minutes or less (Supabase recommends 1 hour or less). Raise the email rate limit above the default 30/hour that applies once custom SMTP is on, sized for pilot volume. Turn on CAPTCHA for sign-in. Set Site URL and the redirect allow-list to the PWA origins only.
4. **Data API:** exposed schemas = `public` only, and `public` contains no tables. `sprout` is never exposed. Run the Security Advisor and clear every finding.
5. **Database:** run the Alembic bootstrap migration (M1) to create schema `sprout`, role `sprout_app` and RLS. Store the `sprout_app` password in Secret Manager.
6. **Storage:** bucket `activity-media`, public read, for approved non-personal media only (see M1 and M4). Never store child photos, videos, notes or exports.
7. **Backups:** Pro daily backups on (7-day retention). Add a nightly `pg_dump` to a GCS bucket in `asia-south1` under a different account. Record the PITR decision in `docs/DECISIONS.md`.
8. Write project refs and URLs (not secrets) into `docs/SUPABASE_SETUP.md`.

---

## 4. Data model (PostgreSQL; evolve the existing `models.py`)

Use Alembic migrations from the first commit (Alembic is the only schema migration tool; do not add `supabase/migrations`). Use native `ARRAY`/`JSONB` on Postgres; SQLite is **not** a supported target any more (tests use a Postgres container). **All tables live in schema `sprout`, never `public`.** Child-scoped tables use UUID primary keys, not sequential integers. Every table has RLS enabled with policies only for the `sprout_app` role (D10).

**Library (content)**
- `domains(id, code, name)`; `subdomains(id, domain_id, code, name, catalog_status)`; `skill_families(id, subdomain_id, name)`.
- `skills(id, external_id UNIQUE, domain_id, subdomain_id, family_id, canonical_text, esdm_level_raw, esdm_level_min, status, normative_age_months NULL, is_anchor bool DEFAULT false, pilot_scope bool DEFAULT false)`.
- `skill_edges(id, from_skill_id, to_skill_id NULL-forbidden, type ENUM(prerequisite, builds_on, supports, generalizes_to), status ENUM(provisional, to_validate, validated), rationale, validated_by, validated_at)`. Engine uses `validated` and, in pilot, `provisional`; never `to_validate` edges with missing endpoints.
- `activities(id, external_id UNIQUE, library_type ENUM(sourced, adg_created), name, objective, steps JSONB, materials_text, materials JSONB, outcome_text, progression_text, safety_text, duration_min NULL, effort SMALLINT NULL, l_in SMALLINT NULL, sensory_load JSONB NULL, theme_tags TEXT[] , setting_tags TEXT[], source_citation, provenance_class, evidence_status, library_version_id)`.
- `activity_skills(activity_id, skill_id, role ENUM(primary, secondary))`.
- `activity_media(id, activity_id, kind ENUM(video, image, audio), url, lang, review_status)`.
- `sources(id, citation, licence_note, verification_status)`.
- `library_versions(id, label, imported_at, source_filename, source_sha256, record_counts JSONB)`.

**Review & release (clinical gate)**
- `activity_review(activity_id PK, state ENUM(draft, in_review, approved, rejected, retired) DEFAULT draft, reviewer_id, reviewed_at, notes, released bool GENERATED/derived = (state='approved'))`.
- `review_issues(id, external_review_id, activity_id NULL, skill_id NULL, priority ENUM(P0,P1,P2), issue_type, finding, required_action, status ENUM(open, resolved, wont_fix), resolved_by, resolved_at)`.
- **Rule enforced in the service layer and by a DB trigger/check:** an activity cannot move to `approved` while any `P0` issue on it is `open`; any `PHYSICAL PROMPT` issue must be resolved by a clinician (not an admin).
- `activity_revisions(id, activity_id, changed_by, changed_at, diff JSONB)`. Every clinician edit writes a revision.

**People & consent**
- `app_users(id UUID PK = Supabase Auth user id (the JWT `sub`; no foreign key into the `auth` schema), email UNIQUE, role ENUM(caregiver, clinician, admin) DEFAULT caregiver, display_name, locale, qualification NULL, created_at, last_login_at)`; `clinician_invites(id, email UNIQUE, invited_by, qualification, status ENUM(pending, accepted, revoked), created_at, accepted_at)`. There is no OTP table: Supabase Auth owns credentials and sessions. Role and consent are read from these tables on every request, never from the token.
- `consents(id, user_id, child_id NULL, kind ENUM(terms, privacy, child_data_processing), version, granted_at, withdrawn_at NULL)`.
- `children(id, caregiver_id → app_users, nickname, birth_year_month, comorbid TEXT[], home_language, dx_status, created_at, deleted_at NULL)`.
- `child_clinicians(child_id, clinician_id, invited_via, linked_at, revoked_at)`.
- `child_profile(child_id PK, aversion JSONB {auditory, visual, tactile, taste_smell: 0..1}, seeking JSONB, safety_flags TEXT[], sameness REAL, attention REAL, comm_mode, interests TEXT[], goals TEXT[] (max 3), materials TEXT[], min_per_day, days_per_week, caregiver_conf SMALLINT, caregiver_stress SMALLINT, updated_at)`.

**Skill state, plans, observations**
- `child_skill_state(child_id, skill_id, r SMALLINT NULL, p SMALLINT NULL, L SMALLINT, u REAL, reg bool, Q REAL, source ENUM(parent, clinician, inferred, observed), last_practiced DATE, updated_at, PK(child_id, skill_id))`.
- `plans(id, child_id, week_start, weights_version, library_version_id, created_by ENUM(engine, clinician), flags JSONB, created_at)`; `plan_items(id, plan_id, activity_id, skill_id, freq_per_week, minutes, score, reasons TEXT[], features JSONB, scheduled_days SMALLINT[], status ENUM(planned, done, skipped, swapped))`.
- `attempts(id, child_id, plan_item_id NULL, activity_id, performed_at, duration_min, delivered_by, setting, success bool, p_obs SMALLINT, engagement SMALLINT, distress SMALLINT, notes TEXT, client_uuid UNIQUE)`  (`client_uuid` makes offline sync idempotent).
- `flags(id, child_id, kind ENUM(regression, safety, distress, stalled, recheck_due), raised_at, resolved_at, resolved_by)`.
- `audit_log(id, actor_id, action, entity, entity_id, at, meta JSONB)` — written on every clinician action, consent change, data export/delete.

---

## 5. Recommendation engine (v1)

Implement in `backend/app/engine/` as **pure functions with no database access**; services load data, call the engine, persist results. Formulas below mirror `ENGINE_SPEC.md`; **if they disagree, ENGINE_SPEC.md wins and this plan gets corrected.** All numeric constants load from `config/weights_v0.1.yaml` and are stored on each plan as `weights_version`.

### 5.1 Pipeline

`validate → encode → estimate state → rank skills → candidate activities → hard filters → score → assemble weekly plan → explain` and, after each attempt, `update state`.

### 5.2 Key rules (condensed)

- **Mastery level L (0–4)** from consistency `r` (0–3) and prompt level `p` (0 full help … 4 independent): r=0→0; r=1→1 and `reg=true`; r=2,p0–1→1; r=2,p2–3→2; r=2,p4→3; r=3→4.
- **Uncertainty `u`:** clinician 0.2, parent 0.5, inferred-from-prereq 0.6, unobserved 1.0. If `u>0.7` on a skill the engine wants, queue a one-question re-check.
- **Eligible skill:** `L ≤ 3` and all prerequisites `L ≥ 3`.
- **Skill priority:** `Need · Ready · (1+Goal) · (1+0.3·Momentum) · Stale`, ×1.5 if `reg`. Need = `0.5·(1−L/4) + 0.5·clip((age_m − a_s)/12, 0, 1)`. Goal weights 1.0/0.7/0.4 for the parent's top-3 domains; blocked skills pass 0.7× goal weight to their prerequisites. Keep top 6.
- **Hard filters (never relaxed):** activity is `approved` (or draft allowed by env flag in dev); age fits; prerequisites met; no safety-flag conflict; **sensory exclusion** if any modality has `load ≥ 2` and `aversion ≥ 0.75`; duration ≤ session cap; effort ≤ `E_max`. Relax only interest → effort → duration, and only if fewer than 6 candidates survive.
- **Score:** `0.30·f1 + 0.20·f2 + 0.15·f3 + 0.10·f4 + 0.10·f5 + 0.10·f6 − 0.15·rep` with f1 skill priority, f2 difficulty match (`l_in` vs L), f3 feasibility, f4 sensory compatibility, f5 interest, f6 history, rep = repetition penalty.
- **Assemble:** 3–5 activities, one per skill, ≥2 domains where possible, total `duration × frequency ≤ weekly budget (min × days × 0.7)`, at most one stretch item and at least one "easy win", diversity penalty 0.2 within a domain, regulation activity first if last week's mean distress ≥ 1, keep ~60% of last week's items if `sameness` is high.
- **State update after each attempt:** `q` from success × prompt level (1.0 / 0.7 / 0.4 / 0.2 / 0), `Q ← 0.7Q + 0.3q`; promotion after 3-of-4 successes on ≥2 days; mastery (L→4) additionally needs ≥2 settings/people; 3 failures in a row or `Q ≤ 0.2` → easier variant; stalled 3 weeks → flag therapist; distress=2 twice → pause + "talk to your clinician"; regression or safety flag → immediate escalation.

### 5.3 Handling the data gaps (explicit behaviour so Codex does not improvise)

| Missing in library | v1 behaviour |
|---|---|
| Prerequisites (0/191) | Use `skill_edges` where present. For skills with none, treat as roots **but** order by `esdm_level_min`, then by clinician-set `is_anchor`. Pilot-scope skills get **provisional** edges entered via the clinician portal (M4). Never invent edges in code or seed files. |
| `normative_age_months` | Config table `esdm_level_to_months` in `weights_v0.1.yaml`, marked `PLACEHOLDER — clinician must set`. Parse the **minimum** level from strings like "Level 2–4". |
| `sensory_load`, `effort`, `duration_min`, `l_in`, `theme_tags` | Nullable columns populated in the clinician portal. Unknown sensory load is treated as **2** (conservative) and a `sensory_unknown` reason is recorded. Unknown effort = 2, duration = 10 min, `l_in` = skill's lower ESDM level. |
| Materials | Treat a configurable list of common household items as always available; hard-filter only on items outside that list. (The spec's strict `materials ⊆ home materials` would empty most plans.) |

### 5.4 Golden tests (must pass before M2 is "done")

The spec's worked example is a ready-made test. Child: 36 months, aversion auditory 0.5 / tactile 0.75 / visual 0 / taste-smell 0.25, interests trains + bubbles, 20 min × 5 days, E_max = 2, session cap 12. Expected: A3 (messy paint) **excluded** by the tactile filter; scores A1 = **0.875**, A2 ≈ **0.846**, A4 ≈ **0.597**; plan = A1 + A4 (A2 dropped: one per skill); total (8 + 6) × 3 = 42 min ≤ 70 min budget. Use tolerances of ±0.005.

---

## 6. Pilot scope and the Starter Set

Shipping all 9 domains at once makes the review burden impossible. **Recommended pilot scope** (confirm with your therapists): **Social Skills, Imitation, Play, Expressive Communication, Receptive Communication.** These are the early-intervention core for ages 2–6 and hold most of the sourced activity records.

**Starter Set definition (acceptance for M4):**
- ≥ 25 pilot-scope skills flagged `pilot_scope` with validated or provisional prerequisite edges.
- ≥ 100 activities in `approved` state covering those skills, each with `l_in`, `effort`, `duration_min`, `sensory_load` and `theme_tags` filled by a clinician.
- Zero open `P0` issues on any approved activity; every `PHYSICAL PROMPT` issue resolved by a clinician.
- ≥ 1 approved activity (preferably 2–3 variants at different `l_in`) for every pilot skill, so "swap to easier variant" always has somewhere to go.

---

## 7. Milestones and work packages

Each work package lists **tasks** and **acceptance criteria (AC)**. Do them in order; don't start a milestone until the previous one's AC pass. Durations assume two part-time engineers using Codex; **M4 duration depends on therapist availability, not coding speed.**

### M0 — Repo hygiene and decisions (≈ 2–3 days)
Tasks
1. Create the layout in §3.1. Move existing files into `backend/app/` as a starting point; fix the inconsistencies in §1.1 (complete `pyproject.toml` dependencies; pydantic v2 config; remove runtime xlsx reading from `main.py`).
2. **Supabase local stack:** `supabase init` and commit `supabase/config.toml` (local Auth settings: email OTP on, anonymous sign-ins off, OTP emails land in the local inbox). Add `.env.example` (no real values) and Makefile targets `dev` (= `supabase start` + API + web), `test`, `migrate`, `db-reset`, `lint`, `import-library`. Alembic is the only schema migration tool; do not use `supabase/migrations/`.
3. CI (`.github/workflows/ci.yml`): ruff, mypy, pytest against a **plain Postgres service container** plus `backend/tests/bootstrap.sql`, which creates stub `anon`, `authenticated` and `sprout_app` roles so tests do not need the Supabase stack; JWT tests use a generated key pair and a JWKS fixture; frontend `tsc` + eslint + vitest; Docker build. A separate nightly job runs Playwright against `supabase start`.
4. Add `AGENTS.md`, `docs/BUILD_PLAN.md`, `docs/ENGINE_SPEC.md`, `docs/DECISIONS.md`, `docs/SUPABASE_SETUP.md`, `docs/RUNBOOK.md`.

AC: `make dev` brings up a healthy API (`GET /healthz` → 200), the local Supabase stack (an OTP email appears in the local inbox) and the web app; CI is green on an empty-feature branch.

### M1 — Library import and data foundation (≈ 1 week)
Tasks
1. Alembic migrations. `0001_bootstrap`: schema `sprout`; role `sprout_app` with least privilege; `REVOKE ALL` on schema `sprout` from `anon`, `authenticated` and `public`. Then the library and review tables (§4). Every `CREATE TABLE` is followed by `ENABLE ROW LEVEL SECURITY` and a policy `TO sprout_app`. Add a migration test that fails if any `sprout` table has RLS disabled.
2. `tools/import_library.py`: idempotent upsert keyed on `external_id` from the sheets `SKILL Skill Library`, `SKILL Domains & Subdomains`, `SKILL Skill Relationships`, `ACT Sourced Activity Library`, `ACT ADG-Created Activity Librar` (note the truncated sheet name), `ACT Source Register`. Record `library_versions` with the file's SHA-256 and counts.
3. **Quarantine, don't drop:** records with no primary skill mapping (29) import with `skill_id` NULL into a `quarantined` state and are excluded from every API response except the clinician portal.
4. Parse `Caregiver Instructions / Steps` (numbered "1) Opening: …" text) into `steps JSONB` best-effort; keep the raw text too.
5. `tools/import_review_queue.py`: load the `Review Queue` sheet into `review_issues`, linking by record ID.
6. Import `activity_review` rows with `state = draft` for everything.
7. Delete `seed.py`'s placeholder logic. Keep only the sensory modality list and interest-tag vocabulary (as reference tables, versioned).
8. Run the import against staging, then prod, from a developer machine or CI using `DATABASE_URL_MIGRATIONS` (session mode). `--dry-run` prints counts without writing. The workbook is never uploaded to the server or to Storage.

AC (assert in tests against the real workbook):
- 191 skills, 468 activity records, 9 domains imported; 29 quarantined; 1,672 review issues with 64 P0.
- Re-running the import changes nothing (row counts and checksums equal).
- No activity is `approved` after import. A test fails the build if any is.
- No `skill_edges` row exists with a NULL endpoint.
- Isolation test: connected as `anon` and as `authenticated`, every `sprout.*` table returns permission denied. In staging, `GET {SUPABASE_URL}/rest/v1/` with the anon key lists no `sprout` tables.

### M2 — Core API and engine v1 (≈ 2 weeks)
Tasks
1. Auth via **Supabase Auth**; the API issues no tokens. The PWA signs in with `supabase-js` (`signInWithOtp` → emailed code → `verifyOtp`). The API validates every request's `Authorization: Bearer` JWT: signature against the project JWKS (cache the keys), `exp`, `aud=authenticated`, and `iss`. `GET /api/v1/me` upserts `app_users` on first call (id = JWT `sub`, role `caregiver`, email from the token). **Roles come only from `app_users.role`**; never trust `user_metadata`, which users can edit. Tests use a generated key pair and JWKS fixture.
2. Consent: `POST /api/v1/consents` (versioned). Creating a child requires a current `child_data_processing` consent.
3. Children and profile: `POST/GET/PATCH /children`, `PUT /children/{id}/profile` (sensory checklist, interests, goals, family context).
4. Assessment: `GET /children/{id}/assessment/next` returns the next batch of **anchor** skills (≤ 8 per domain, pilot scope first); `POST /children/{id}/skill-ratings` stores `r`/`p`, derives `L`, infers prerequisite skills with `u=0.6`.
5. Engine package per §5 with unit tests for every function and the golden test in §5.4.
6. Plans: `POST /children/{id}/plans/generate`, `GET /children/{id}/plans/current`, `GET /children/{id}/today` (assigns plan items to days, max 2 per day, honouring `routine_windows` if provided).
7. Attempts: `POST /children/{id}/attempts` (idempotent on `client_uuid`), `GET /children/{id}/attempts`; synchronous state update and flag raising per §5.2.
8. Progress: `GET /children/{id}/progress` (per-skill L over time, Q, attempts count, flags).
9. Library read APIs: `/library/domains`, `/library/skills`, `/library/activities/{id}` — **return only approved content** unless `ALLOW_DRAFT_CONTENT=true`.
10. Privacy endpoints: `GET /children/{id}/export` (JSON, generated on the fly, never stored), `DELETE /children/{id}` (soft-delete now; hard-delete by `tools/hard_delete.py` as a daily Cloud Run Job after 30 days), `POST /consents/{id}/withdraw`. Deleting the caregiver's Supabase Auth account is a documented manual step in `docs/RUNBOOK.md` for the pilot, so the API never needs the service-role key; automate it only if you accept that key in a separate admin service.
11. Convert `test_manual.py` into `pytest` + `TestClient` suites; keep all its original scenarios (consent missing → 422, bad skill id → 422, unknown sensory bit → 422, nonexistent child → 404, `n` limits count, frontier widens after mastery).

AC:
- All previous `test_manual.py` scenarios pass in their new form; golden engine test passes.
- With zero approved activities, `plans/generate` returns an empty plan with a `note` explaining content is pending clinical approval (never draft content).
- Another caregiver's `child_id` returns 404/403 in every endpoint (authorisation tests included).
- A missing, expired, wrong-audience or wrongly-signed JWT returns 401; a token whose `user_metadata` claims `role=admin` gets no extra rights.
- p95 `plans/generate` < 500 ms on the full library locally.

### M3 — Caregiver PWA (≈ 2–3 weeks, overlaps M2 after API contracts freeze)
Data rule: `supabase-js` is used only for the auth session and public media URLs. Every child-data call goes to the FastAPI API with the access token. Tokens live in browser storage, so the PWA ships a strict CSP and no third-party scripts.

Screens (mobile-first, one-handed, large tap targets, plain language, ≤ Grade 6 reading level):
1. **Welcome + OTP login** (`supabase-js`, six-digit emailed code; resend after a delay; clear errors), language chooser (English now; i18n keys for Hindi and Telugu wired from day one, `react-i18next`).
2. **Consent** (plain-language, versioned, separate from terms).
3. **Child setup:** nickname, birth month/year, sensory checklist (parent wording, 0–3 per modality), interests (multi-select with icons), top-3 goals, home context (minutes/day, days/week, materials checklist), confidence/stress (optional, 1–5).
4. **Baseline check:** adaptive, domain by domain, ≤ 8 questions per domain, "not sure" allowed, progress indicator, can stop and resume.
5. **Today:** 1–3 items with minutes, "why this" reason line, big Start button.
6. **Activity detail:** objective in one line, materials, numbered steps, safety/individualisation note, "stop if distressed" banner, optional video slot (hidden if none).
7. **Log (≤ 30 s):** did it work? help needed (full/model/gesture/verbal/none), engagement (3 faces), distress (none/mild/high), optional note.
8. **Progress:** per-skill timeline; plain-language "what changed this week"; flag cards ("talk to your therapist about…").
9. **Settings:** language, export data, delete child, withdraw consent, link therapist (enter invite code).

Cross-cutting: no raw clinical jargon without a tooltip; no scores shown that could read as a diagnosis; never display ISAA/CDDC items (parents must not self-score ISAA; those instruments are copyrighted — see §9). Accessibility: WCAG 2.2 AA, supports system dark mode, Dynamic type. Respect the existing prototype's visual language; reuse its workflow step names.

AC: Playwright e2e: sign up → consent → child setup → baseline → generate plan → complete an activity → log attempt → see progress update. Lighthouse PWA + accessibility ≥ 90 on Today and Log screens.

### M4 — Clinician portal and the release gate (≈ 2–3 weeks of engineering, running in parallel with therapist review)
Tasks
1. Role-gated routes under `/clinician/*`. An admin adds a clinician's email, name and qualification to `clinician_invites`. On that email's first verified login the API sets `role='clinician'`, marks the invite accepted and writes `audit_log`. Admins are created only with `tools/grant_role.py`, run by a founder with database access. Media for an activity is uploaded to the public `activity-media` bucket only after that activity is approved.
2. **Review queue UI** replacing the spreadsheet: filter by domain, priority, issue type, pilot scope; open an activity to see content side by side with its issues; edit fields (steps, materials, duration, effort, `l_in`, `sensory_load`, `theme_tags`, safety text); resolve/wont-fix issues with notes; **Approve / Reject / Retire** with reviewer name and timestamp. Every edit writes `activity_revisions` and `audit_log`.
3. **Skill graph editor** for pilot-scope skills: add/validate prerequisite edges with rationale; flag `is_anchor`; set `normative_age_months`.
4. **Child view (linked clinicians only):** profile, skill state, attempts, flags, current plan; **override**: swap an activity, pin a skill, add a note shown to the caregiver.
5. Export approved library as a versioned JSON/CSV for NIEPID/ESDM-method reviewers.
6. Dashboard: % of Starter Set complete (§6), open P0 count, activities approved this week.

AC: Starter Set criteria in §6 met in staging; approval of an activity with an open P0 is rejected by API and DB; audit log shows who approved every released activity.

### M5 — Deploy, harden and launch the pilot (≈ 1 week)
Tasks
1. **Infra as code** (`infra/gcp/`, Terraform): Artifact Registry repo and Cloud Run services in `asia-south1` (staging and prod; non-root container; listens on `$PORT`; `max-instances` set from the pool rule in §3.4; decide prod `min-instances` after measuring cold start), Secret Manager secrets, least-privilege service accounts, Cloud Scheduler + Cloud Run Jobs (30-day hard delete, nightly `pg_dump` to a GCS bucket), Cloud Monitoring uptime checks on `/readyz` with alerts to a human (5xx rate, p95 latency, restarts), and a billing budget alert. Supabase and Cloudflare Pages are configured from the checklist in §3.5 and `docs/RUNBOOK.md`.
2. **`deploy.yml`:** on a `v*` tag → build image → push → deploy to staging → run `alembic upgrade head` through the session pooler → smoke tests (`/healthz`, `/readyz`, unauthenticated library call returns 401, OTP flow with a test mailbox) → **manual approval** → promote the same image digest to prod. GitHub authenticates to Google Cloud with OIDC (Workload Identity Federation), with no long-lived keys. The PWA is built per environment and deployed to Cloudflare Pages. The prod job fails if `ALLOW_DRAFT_CONTENT` is not `false`.
3. **Migration policy:** forward-only and expand/contract (add nullable → backfill → enforce) so the previous Cloud Run revision keeps working during a rollout. Never edit an applied migration. Take an on-demand Supabase backup before each prod migration. Rollback = send Cloud Run traffic back to the previous revision; database restore is the last resort.
4. **Security hardening:** exact-origin CORS; CSP and security headers on Pages (`public/_headers`) and on the API; API rate limiting and request-size limits; `pip-audit` and `npm audit` in CI; JSON logs with emails and notes redacted; Supabase Security Advisor clean; the RLS isolation test from M1 runs in CI and weekly against staging.
5. **Offline:** service worker caches the app shell, current plan and activity content; attempts queue in IndexedDB and sync idempotently (`client_uuid`) on reconnect.
6. **Observability:** first-party event table (screen views, plan generated, attempt logged, flag raised); no third-party SDKs. Pilot metrics view: weekly active families, attempts per family per week, plan completion rate, distress rate, clinician override rate, caregiver confidence pre/post (the optional 1–5 question at onboarding and week 4).
7. **Backup and restore drill:** restore a `pg_dump` into a scratch database and run the test suite against it, and practise the Supabase dashboard restore once on staging.
8. **Pilot operations pack:** caregiver onboarding one-pager, clinician guide, incident and escalation runbook, in-app "Report a problem" that reaches a human, and an account-recovery plan for the Supabase, Google Cloud and Cloudflare logins.

AC: a clean prod deploy from a tag needs no manual step except the approval gate; a rollback to the previous revision takes under 5 minutes in a rehearsal; restore drill completed once; a 50-concurrent-user load test meets the latency budget without exhausting database connections; security headers score A on a standard scanner; privacy export and delete verified end to end, including the manual auth-user deletion; OTP emails reach the inbox (not spam) at Gmail, Outlook and at least one Indian provider.

### M6 — After the pilot (not part of the deployable MVP; sequence by evidence)
- **Payments:** Razorpay subscriptions for families and seat-based plans for centres; free one-month premium trial per the deck. Fix the pricing inconsistency first (§9).
- **Content:** record short videos for the most-used 15–25 activities; add Hindi and Telugu translations reviewed by clinicians; widen to remaining domains (Cognition, Fine/Gross Motor, Personal Independence).
- **Platform:** Flutter app or Capacitor wrapper if PWA install friction shows in pilot data; WhatsApp/phone OTP.
- **Engine:** learn weights from logged attempts only after a few thousand attempts and therapist-agreement testing (§8); consider a graph database only if the skill graph grows beyond what Postgres handles comfortably.
- **Centre dashboards:** caseload view, shareable progress reports, multi-clinician teams.

---

## 8. Calibration and validation (this is how "AI in the loop" becomes defensible)

1. Before launch, have the five validation therapists rank the plans for ~20 synthetic child profiles; tune `weights_v0.1.yaml` until the engine matches their top-3 choices about 80% of the time (target from the engine spec). Store each round as a new `weights_version`.
2. During the pilot, compare predicted success (f6/Q) with actual attempt outcomes; track therapist override rate as a leading indicator.
3. Log features and `weights_version` on every plan item (already in the schema) so changes are auditable.
4. Never describe the engine as "AI-generated clinical advice". It is a rule-based planner whose content and weights are clinician-reviewed.

---

## 9. Risks and open items (resolve before or during the pilot)

| # | Risk / question | Action |
|---|---|---|
| R1 | **Licensing of source content.** The Source Register notes the WHO caregiver skills training material is **CC BY-NC-SA 3.0 IGO (non-commercial)**. Sprout plans paid subscriptions. | Get legal advice; either obtain permission, restrict commercial use of WHO-adapted activities, or replace them with original/ADG-created content before charging. |
| R2 | **Copyrighted instruments.** CDDC and ISAA are copyrighted; the engine spec warns parents must not score ISAA. | Don't ship their items. Use your own parent-friendly checklist wording; seek permission before any adaptation. |
| R3 | **Child data and consent in India.** Children's personal data and health-adjacent information need verifiable parental consent, minimal collection and deletion rights under the DPDP Act and its Rules, whose phased timelines should be checked now. | Have counsel review §4 consent/data flows before the pilot; keep the Supabase project in `ap-south-1` and the API in `asia-south1`; confirm with Supabase (DPA, sub-processor list) where backups are stored; DPIA-style note in `docs/`. |
| R4 | **Claims vs state of content.** The deck says "expert-validated" and "recommended by 15+ therapists", while the library has **0 approved** activities and states it is not clinically validated. | Align public wording with the actual review status until M4's Starter Set is signed off. |
| R5 | **Pricing inconsistency in the deck:** families ₹499 vs ₹500/month; centres ₹4,000/month in one place and ₹4,000/yr in the formula. The earlier slide's projections (₹4.8 L Year 1) differ in scale from the later revenue chart. | Decide one pricing model before building Razorpay. |
| R6 | **Clinical review capacity.** 1,672 open issues; 56 are physical-prompt issues. | Gate the pilot on the Starter Set only (§6); schedule recurring review sessions; track burn-down in the portal dashboard. |
| R7 | **Single point of clinical authority.** | Name the accountable clinician (and a backup) who may press "Approve". Record their qualification in `users`. |
| R8 | **Medical-device / claims boundary.** Stay a parent-guidance and skill-practice tool: no diagnosis, no treatment claims, clear "not a substitute for professional care" copy, escalation copy for regression/safety flags. | Legal review of in-app copy. |
| R9 | **Materials realism.** Strict home-materials filter empties plans. | Use the household-items default list (§5.3). |
| R10 | **Files not seen:** `frontend/intake.html`, `seed_data/*.csv`, `db/schema.sql`. | If these contain logic not captured here, tell Codex before M1. |
| R11 | **Supabase region is permanent.** A wrong region means migrating to a new project. | Choose the specific Mumbai region at creation (§3.2). |
| R12 | **Free tier used by mistake.** Free projects pause after a week of inactivity and have no automatic backups. | Staging and prod on Pro (D12); the deploy checklist verifies the plan. |
| R13 | **Auth email deliverability and limits.** Built-in email is demo-only; custom SMTP starts at 30 emails/hour; Indian mailbox providers may spam-fold OTP mail. | Custom SMTP with SPF/DKIM/DMARC from day one, rate limits raised for pilot size, inbox tests (M5 AC). Consider WhatsApp/phone OTP in M6. |
| R14 | **Accidental Data API exposure.** Supabase exposes `public` by default; a table created there without RLS would be readable. | All tables in `sprout`, RLS everywhere, isolation test in CI, Security Advisor in the checklist (D10). |
| R15 | **Database connection exhaustion** from Cloud Run scaling against the pooler. | Pool rules in §3.4, low `max-instances`, load test in M5. |
| R16 | **Three vendors** (Supabase, Google Cloud, Cloudflare) means three logins, bills and outage surfaces. | Runbook with recovery contacts; revisit consolidation after the pilot (for example serving the PWA from the API container). |

---

## 10. Definition of "deployable pilot" (final checklist)

- [ ] Production stack (Supabase Pro in `ap-south-1`, Cloud Run in `asia-south1`, Cloudflare Pages) running from a tagged release, deployed with no manual step beyond the approval gate.
- [ ] Only clinician-approved activities are reachable in prod; an automated test enforces it.
- [ ] Starter Set (§6) approved; zero open P0 on released content.
- [ ] Engine golden tests, API authorisation tests and e2e flow green in CI.
- [ ] Consent, export and delete flows work and are counsel-reviewed.
- [ ] Offline plan + attempt logging works on a mid-range Android phone on 3G throttling.
- [ ] Backups restored successfully once; PITR decision recorded; uptime and 5xx alarms reach a human; Supabase organisation has MFA and at least two owners.
- [ ] Supabase Security Advisor clean; RLS isolation test green; the Data API exposes no `sprout` tables.
- [ ] Pilot metrics view live; a named clinician owns approvals; escalation runbook published.
- [ ] Licensing (R1) and public-claims wording (R4) resolved.
