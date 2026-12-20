# ENGINE_SPEC.md — Sprout recommendation engine v1

**Spec version:** `spec-0.1` · **Config:** `backend/app/engine/config/weights_v0.1.yaml`
**Status:** source of truth for engine formulas. It wins over `BUILD_PLAN.md` §5 if the two disagree; fix the plan, not the spec.

> **Every number in this document is a PLACEHOLDER** until the validation therapists calibrate it (§12). No numeric value here comes from a published instrument or from clinical evidence. The engine is a rule-based planner. It never generates clinical content and is never described as "AI-generated clinical advice".

---

## 1. Principles

1. **Pure and deterministic.** `app/engine/` takes plain data in and returns plain data out. No database, network, clock or random access. "Today" is passed in.
2. **Explainable.** Every recommendation carries its top two score contributors and a reason code.
3. **Fail closed.** Missing safety-relevant data makes an activity less available, never more.
4. **Content gate first.** Only clinician-approved activities are candidates (unless `ALLOW_DRAFT_CONTENT=true` outside prod).
5. **No ML in v1.** There is no usage data to learn from. Learning is considered only after a few thousand logged attempts and therapist-agreement testing (§12).

## 2. Notation

| Symbol | Meaning |
|---|---|
| `s` | a skill; `a` an activity or variant |
| `r` | consistency rating, 0–3 (§3.2) |
| `p` | prompt level, 0–4 (§3.2) |
| `L` | mastery level, 0–4 (derived) |
| `u` | uncertainty of `L`, 0–1 |
| `Q` | recent success score, 0–1 |
| `age_m` | child age in months |
| `a_s` | normative age of skill `s` in months |
| `B` | weekly minutes budget |
| `E_max` | maximum parent effort level the family can take, 1–3 |
| `cap` | session length cap in minutes |

## 3. Inputs and encoding

Fields marked **(NEW)** are not yet in `BUILD_PLAN.md` §4 and need a nullable migration.

### 3.1 Child context

| Field | Type | Encoding / use |
|---|---|---|
| `age_m` | int | Derived from birth year-month and today's date |
| `dx_status` | enum | Selects the "newly diagnosed" content path only |
| `severity_band` | enum, optional | **Clinician-entered only.** Default pacing and escalation sensitivity. Parents never score or see a diagnostic instrument |
| `comorbid[]` | tags | Feeds the safety filter |
| `lang` | enum | Content language |

### 3.2 Skill state (one record per skill)

| Field | Range | Notes |
|---|---|---|
| `r` | 0 not acquired · 1 acquired but lost · 2 inconsistent · 3 consistent across situations · `NR` no response | `TODO(legal)`: this scale follows the scoring approach of the CDDC checklist. Confirm permission or replace with Sprout's own wording before release |
| `p` | 0 full help · 1 model · 2 gesture · 3 verbal · 4 independent | Separate from `r` |
| `u` | 0–1 | §4.2 |
| `reg` | bool | Set when `r = 1` |
| `Q` | 0–1 | §6 |
| `source` | parent · clinician · inferred · observed | |
| `last_practiced` | date or null | |

### 3.3 Behaviour and sensory profile

Collected with Sprout's own parent-friendly checklist (never an ISAA or CDDC item). Each intensity is stored 0–1.

| Field | Meaning | Used in |
|---|---|---|
| `aversion[auditory, visual, tactile, taste_smell]` | 0–1 each | Sensory filter, `f4` |
| `seeking[vestibular, proprioceptive]` | bool | Activity choice (future) |
| `safety_flags[]` | e.g. elopement risk, self-injury, mouthing small objects, aggression | Hard filter, escalation |
| `sameness` | 0–1 | Novelty limit (§5.7) |
| `attention` | 0–1 inconsistency | Session cap |
| `comm_mode` | verbal · gestural · echolalic · minimal | Instruction style |
| `tantrum`, `activity_level` | 0–1 | Calming activity trigger |

### 3.4 Interests and goals

| Field | Encoding |
|---|---|
| `interests[]` | Ranked tags, matched to activity `theme_tags` |
| `goals[]` | Up to 3 domain codes, weights 1.0 / 0.7 / 0.4 by rank, all other domains 0 |
| `routine_windows[]` | Used by the Today scheduler, not by scoring |

### 3.5 Family context

| Field | Encoding |
|---|---|
| `min_per_day`, `days_per_week` | `B = min_per_day × days_per_week × adherence_factor` |
| `materials[]` | Set; compared against the activity's materials outside the always-available list (§8) |
| `caregiver_conf`, `caregiver_stress` | 1–5. `E_max = 3` if conf ≥ 4 and stress ≤ 3; `1` if conf ≤ 2 or stress ≥ 4; else `2` |
| `literacy`, `device` | Presentation only (voice or video first) |

### 3.6 Library fields the engine reads

| Entity | Field | Status |
|---|---|---|
| Skill | domain, `normative_age_months`, `is_anchor`, `pilot_scope`, `esdm_level_min` | In plan §4 |
| Skill edge | `from → to`, type, status (`validated`; `provisional` allowed in pilot) | In plan §4 |
| Activity | `l_in`, `effort`, `duration_min`, `sensory_load{modality: 0–3}`, `theme_tags`, `materials`, `setting_tags`, review state | In plan §4 |
| Activity | `min_age_months`, `max_age_months` (nullable) | **NEW** |
| Activity | `hazard_tags[]` (nullable; set by a clinician, an empty array means "reviewed, none") | **NEW** |
| Activity link | `activity_skills(role = primary \| secondary)` | In plan §4 |

### 3.7 Attempt log

`activity_id`, `variant_id`, `performed_at`, `duration_min`, `delivered_by`, `setting`, `success`, `p_obs` (0–4), `engagement` (1–3), `distress` (0 none, 1 mild, 2 high), `notes`, `client_uuid`.

## 4. Derived values

### 4.1 Mastery level `L`

| `r` | `p` | `L` |
|---|---|---|
| 0 | any | 0 |
| 1 | any | 1, and `reg = true` |
| 2 | 0–1 | 1 |
| 2 | 2–3 | 2 |
| 2 | 4 | 3 |
| 3 | any | 4 |

### 4.2 Uncertainty `u`

Clinician-confirmed 0.2 · parent-reported 0.5 · inferred from a dependent skill 0.6 · unobserved 1.0. If `u > 0.7` on a skill the engine wants to use, queue a one-question re-check.

### 4.3 Session cap

`cap = 12` minutes if `attention ≥ 0.5`, else `20`.

### 4.4 Weekly budget

`B = min_per_day × days_per_week × 0.7`.

## 5. Pipeline

`validate → encode → estimate state → rank skills → candidate activities → hard filters → score → assemble → explain`

### Step 0. Validate
Reject or flag: `age_m` outside 0–72; ratings outside the scale; skill ids missing from the library; an activity attempt that references an unknown activity. `r = 1` sets `reg = true`.

### Step 1. Encode
Apply §3 and §4. Output a frozen `EncodedChild`.

### Step 2. Estimate state
- Compute `L` from `r` and `p`.
- For a skill never rated: if a skill that depends on it has `L ≥ 3`, infer `L = 3` with `u = 0.6` and `source = inferred`. Otherwise `L = 0`, `u = 1.0`.

### Step 3. Rank skills

```
eligible(s)  =  L_s ≤ 3  AND  every prerequisite p of s has L_p ≥ 3
Need(s)      =  0.5·(1 − L_s/4) + 0.5·clip((age_m − a_s)/12, 0, 1)
Ready(s)     =  mean over prerequisites of min(L_p/3, 1)        (1 if none)
Goal(s)      =  weight of s's domain in goals[], then propagation below
Momentum(s)  =  Q_s if s had ≥ 2 attempts in the last 14 days, else 0
Stale(s)     =  1 + 0.5·min(days_since_practiced/14, 1)   if L_s in {1,2,3} and practiced before, else 1
priority(s)  =  Need · Ready · (1 + Goal) · (1 + 0.3·Momentum) · Stale  ·  (1.5 if reg)
```

**Goal propagation.** If a skill with `Goal g` is not eligible because a prerequisite is unmet, each unmet prerequisite gets `Goal = max(Goal, 0.7·g)`. Repeat up the chain to a maximum depth of 3.

**Ordering for ties and for skills with no edges.** Treat skills without edges as roots, ordered by `esdm_level_min`, then `is_anchor` first. Never invent edges.

Keep the top **6** eligible skills by `priority`.

### Step 4. Candidates
All activities and variants whose primary or secondary skill is in the top 6.

### Step 5. Hard filters (booleans, never relaxed)

An activity is removed if any of these is true:

1. Review state is not `approved` (draft is allowed only when `ALLOW_DRAFT_CONTENT=true`, outside prod).
2. `min_age_months`/`max_age_months` are set and `age_m` is outside them. If they are unset, pass with reason `age_range_unset`.
3. Its `hazard_tags` intersect the child's `safety_flags`. If the child has any safety flag and the activity's `hazard_tags` is null (never reviewed), remove it.
4. **Sensory exclusion:** for any modality, `load ≥ 2` and `aversion ≥ 0.75`. Unknown load counts as 2.
5. Duration is above `cap` (unknown duration counts as 10 minutes).
6. Effort is above `E_max` (unknown effort counts as 2).
7. It needs materials that are neither in the always-available list (§8) nor in `materials[]`.

**Relaxation.** If fewer than 6 candidates survive, relax in this order and stop as soon as there are 6: (1) interest, which is not a filter in v1 so this step changes nothing; (2) effort, allowing `E_max + 1` up to 3; (3) duration, allowing `cap × 1.5`. Rules 1–4 and the safety side of rule 3 are never relaxed.

### Step 6. Score

All features are scaled to 0–1.

| Feature | Definition |
|---|---|
| `f1` skill priority | priority of the primary skill ÷ highest priority among candidates; a secondary skill counts at 0.4 of its own ratio; take the maximum |
| `f2` difficulty match | `l_in = L` → 1.0 · one level easier → 0.6 · one level harder → 0.4 · otherwise 0 |
| `f3` feasibility | `0.5·time_fit + 0.5·effort_fit`; `time_fit = 1` if duration ≤ `cap`, falling linearly to 0 at `1.5·cap`; `effort_fit = 1 − (effort − 1)/E_max` |
| `f4` sensory compatibility | `1 − max over modalities of (load_m/3 × aversion_m)` |
| `f5` interest | 1 if any `theme_tag` matches `interests[]`, else 0 |
| `f6` history | mean `Q` for the skill family, 0.5 if no history |
| `rep` | uses of this activity in the last 14 days ÷ 3, capped at 1 |

```
score = 0.30·f1 + 0.20·f2 + 0.15·f3 + 0.10·f4 + 0.10·f5 + 0.10·f6 − 0.15·rep
```

### Step 7. Assemble the weekly plan

Greedy selection by descending `score`, subject to:

- 3–5 activities; one per skill; at least 2 domains where possible.
- Total `minutes × frequency ≤ B`. Default frequency 3 per week.
- At most one stretch item (`f2 = 0.4`) and at least one easy win (`f2 ≥ 0.6` and `f6 ≥ 0.7`) when one exists.
- After each pick, subtract 0.2 from the score of every remaining candidate in the same domain.
- If last week's mean `distress ≥ 1`, add a regulation activity first.
- If `sameness ≥ 0.5`, keep about 60% of last week's items and add at most one new one.

### Step 8. Explain
For each item store the two largest score contributors and render a template, for example: "Chosen because *[skill]* comes next after *[prerequisite]*, which *[child]* has mastered. Uses *[interest]*. Takes *[n]* minutes with items you have at home." Reason codes include `prereq_met`, `interest_match`, `easy_win`, `stretch`, `regulation`, `sensory_unknown`, `age_range_unset`.

## 6. State update after each attempt

```
q = 1.0 if success and p_obs = 4
    0.7 if success and p_obs = 3
    0.4 if success and p_obs = 2
    0.2 if success and p_obs ≤ 1
    0   if not success
Q ← 0.7·Q + 0.3·q
```

| Trigger | Action |
|---|---|
| Success at the target prompt level in 3 of the last 4 attempts on ≥ 2 different days | `L += 1`; lower `u` |
| `L → 4` | additionally needs success in ≥ 2 settings or with ≥ 2 people |
| 3 failures in a row, or `Q ≤ 0.2` | swap to an easier variant (lower `l_in`) |
| No promotion and `Q < 0.5` for 3 weeks | raise `stalled` flag for the therapist |
| `distress = 2` on 2 attempts | pause the activity; show "talk to your clinician" |
| `reg = true`, or any safety flag raised | raise `regression` or `safety` flag immediately |
| 12 weeks since the last full check, or `u > 0.7` | prompt a re-assessment |

## 7. Flags and escalation copy

Flags (`regression`, `safety`, `distress`, `stalled`, `recheck_due`) are stored and shown to the linked clinician. Parent-facing copy is plain language, never diagnostic, and always includes "talk to your therapist or doctor". `TODO(clinician)`: final wording for each flag.

## 8. Missing library data (fail-closed defaults)

| Missing | Behaviour |
|---|---|
| `sensory_load` | Treat as 2 for every modality; add reason `sensory_unknown` |
| `effort` / `duration_min` | 2 / 10 minutes |
| `l_in` | The skill's lower ESDM level |
| `normative_age_months` | Look up `esdm_level_to_months` in the config. It ships empty and marked `PLACEHOLDER — clinician must set`; with no value, the age term of `Need` is 0 |
| Prerequisites | Use `skill_edges` where they exist; otherwise follow the ordering rule in Step 3 |
| Materials | A configurable list of common household items is always available; only items outside it are filtered on |
| Approved activities | If none exist, return an empty plan with a note that content is pending clinical approval. Never fall back to draft content |

## 9. Output contract

```json
{
  "plan_id": "uuid",
  "week_start": "2026-12-21",
  "weights_version": "w0.1",
  "library_version": "v2.1+import-1",
  "items": [
    {
      "activity_id": "ACT-...", "variant_id": null, "skill_id": "SKL-...",
      "freq_per_week": 3, "minutes": 8, "score": 0.875,
      "reasons": ["prereq_met", "interest_match"],
      "features": {"f1": 1.0, "f2": 1.0, "f3": 1.0, "f4": 0.75, "f5": 1, "f6": 0.5, "rep": 0}
    }
  ],
  "flags": [],
  "note": null
}
```

Log `features`, `weights_version` and `library_version` on every plan item. This is what makes tuning, clinician overrides and the pilot evidence auditable.

## 10. Config file (`weights_v0.1.yaml`)

Ship this file with every value marked as a placeholder. The engine reads all constants from it.

```yaml
version: "0.1"
status: PLACEHOLDER   # clinicians must calibrate; see ENGINE_SPEC §12

levels:
  uncertainty: {clinician: 0.2, parent: 0.5, inferred: 0.6, unobserved: 1.0}
  recheck_threshold: 0.7

need: {level_weight: 0.5, age_weight: 0.5, age_window_months: 12}

priority:
  top_k: 6
  momentum_weight: 0.3
  momentum_window_days: 14
  momentum_min_attempts: 2
  stale_weight: 0.5
  stale_days: 14
  regression_multiplier: 1.5
  goal_weights: [1.0, 0.7, 0.4]
  goal_propagation: 0.7
  goal_propagation_max_depth: 3

session:
  attention_threshold: 0.5
  cap_short_min: 12
  cap_long_min: 20
  adherence_factor: 0.7

effort:
  conf_high: 4
  stress_ok: 3
  conf_low: 2
  stress_high: 4

filters:
  sensory_load_min: 2
  aversion_min: 0.75
  unknown_sensory_load: 2
  unknown_effort: 2
  unknown_duration_min: 10
  relax_min_candidates: 6
  relax_order: [interest, effort, duration]
  duration_relax_factor: 1.5
  always_available_materials: []   # PLACEHOLDER — clinician must set

scoring:
  weights: {f1: 0.30, f2: 0.20, f3: 0.15, f4: 0.10, f5: 0.10, f6: 0.10, rep: -0.15}
  difficulty_match: {same: 1.0, easier_by_1: 0.6, harder_by_1: 0.4, other: 0.0}
  secondary_skill_factor: 0.4
  time_fit_zero_at: 1.5
  rep_window_days: 14
  rep_cap_uses: 3
  default_history: 0.5

plan:
  min_items: 3
  max_items: 5
  default_frequency: 3
  domain_diversity_penalty: 0.2
  max_stretch_items: 1
  easy_win_f2_min: 0.6
  easy_win_f6_min: 0.7
  sameness_high: 0.5
  keep_fraction_when_sameness_high: 0.6
  regulation_distress_threshold: 1.0

update:
  q_by_prompt: {4: 1.0, 3: 0.7, 2: 0.4, 1: 0.2, 0: 0.2}
  q_failure: 0.0
  ewma_old: 0.7
  ewma_new: 0.3
  promote_successes: 3
  promote_window_attempts: 4
  promote_min_days: 2
  mastery_min_settings: 2
  fail_streak: 3
  low_q: 0.2
  stall_weeks: 3
  stall_q: 0.5
  distress_pause_count: 2
  recheck_weeks: 12

esdm_level_to_months: {}   # PLACEHOLDER — clinician must set
```

## 11. Golden test (must pass before M2 is "done")

### 11.1 Fixture

**Child:** `age_m = 36`; aversion auditory 0.5, tactile 0.75, visual 0, taste-smell 0.25; `attention = 0.6` (so `cap = 12`); interests `trains`, `bubbles`; goals `[expressive, social]` (weights 1.0 and 0.7; no other domain has a goal); 20 minutes × 5 days (`B = 70`); `caregiver_conf = 3`, `caregiver_stress = 3` (so `E_max = 2`); no safety flags; `sameness = 0.5`; no attempt history.

**Skills:**

| Skill | Domain | `r` | `p` | `L` | `a_s` | Prerequisites |
|---|---|---|---|---|---|---|
| `SOC-SHARED-ATT` | social | 2 | 3 | 2 | 24 | responds to name (L = 4) |
| `IMI-ACTIONS` | imitation | 2 | 1 | 1 | 30 | none |
| `EXP-POINT-REQ` | expressive | 0 | n/a | 0 | n/a | `SOC-SHARED-ATT` |

**Candidate activities (all approved):**

| Id | Name | Skill | `l_in` | min | effort | Sensory load | Theme tags |
|---|---|---|---|---|---|---|---|
| A1 | Bubble point-and-pop | `SOC-SHARED-ATT` | 2 | 8 | 1 | tactile 1 | bubbles |
| A2 | Train point-and-look | `SOC-SHARED-ATT` | 2 | 8 | 2 | auditory 1 | trains |
| A3 | Messy-paint pointing | `SOC-SHARED-ATT` | 2 | 8 | 1 | tactile 3 | none |
| A4 | Copy-my-action drum | `IMI-ACTIONS` | 1 | 6 | 1 | auditory 3 | none |

### 11.2 Expected intermediate values

| Skill | Need | Ready | Goal | Priority |
|---|---|---|---|---|
| `SOC-SHARED-ATT` | `0.5·0.5 + 0.5·1.0 = 0.75` | 1.0 | 0.7 (own social 0.7; propagated 0.7×1.0 from `EXP-POINT-REQ`) | `0.75 × 1.7 = 1.275` |
| `IMI-ACTIONS` | `0.5·0.75 + 0.5·0.5 = 0.625` | 1.0 | 0 | `0.625` |
| `EXP-POINT-REQ` | n/a | n/a | 1.0 | not eligible (prerequisite L = 2 < 3) |

`f1(SOC-SHARED-ATT) = 1.0`; `f1(IMI-ACTIONS) = 0.625 / 1.275 ≈ 0.490`.

### 11.3 Expected filter and score results

| Activity | Result | `f1` | `f2` | `f3` | `f4` | `f5` | `f6` | Score |
|---|---|---|---|---|---|---|---|---|
| A3 | **Excluded**: tactile load 3 and tactile aversion 0.75 | | | | | | | none |
| A1 | candidate | 1.0 | 1.0 | 1.0 | 0.75 | 1 | 0.5 | **0.875** |
| A2 | candidate | 1.0 | 1.0 | 0.75 | 0.833 | 1 | 0.5 | **≈ 0.846** |
| A4 | candidate | 0.490 | 1.0 | 1.0 | 0.5 | 0 | 0.5 | **≈ 0.597** |

### 11.4 Expected plan

**A1 + A4.** A2 is dropped because only one activity per skill is allowed. Time is `(8 + 6) × 3 = 42` minutes, within `B = 70`. Tolerance for all scores: ±0.005.

> Note: this fixture lists two goals. If a third goal (imitation, weight 0.4) were added, `IMI-ACTIONS` would gain a goal term and A4's score would change. Keep the fixture as written.

## 12. Calibration and validation

1. Before launch, have the validation therapists rank the plans for about 20 synthetic child profiles. Tune the config until the engine's top-3 matches theirs about 80% of the time. Save each round as a new `weights_version`.
2. During the pilot, compare predicted success (`f6`, `Q`) with logged outcomes. Track the clinician override rate as a leading indicator.
3. Consider learning weights (for example a bandit over already-approved activities) only after a few thousand logged attempts and a therapist-agreement check. Learning may choose among approved content; it never creates content.

## 13. Out of scope for v1

Free-text generation of activities or advice, diagnosis, severity scoring by parents, automatic dose or intensity recommendations, and any use of the engine to make clinical claims.
