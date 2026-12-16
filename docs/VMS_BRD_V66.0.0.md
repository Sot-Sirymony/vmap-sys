# BRD – Personal growth system: fill the gaps, keep everything (V66)

Dec 16, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Personal growth system gaps** |
| Version | 66.0.0 – Draft |
| Date | 16 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – Sirymony Sot |
| Parent documents | [Personal growth system – combined BRD](Personal%20growth%20system%20–%20combined%20BRD.md) (FR-01 to FR-28, BR-01 to BR-16, NFR-01 to NFR-10), [Gap analysis](VMS_BRD_V66_GAP_ANALYSIS.md), BRD 8.1 (Strengths and Gaps), BRD 17 (chains, BL-FR-30), BRD 34 (inner blockers, D-34-11, D-34-12), BRD 37 (sidebar groups), BRD 23 (D-23-3) |
| Prototype | [docs/prototype-v66/index.html](prototype-v66/index.html) – clickable mock-up of every screen in this BRD |
| Approvers | Sponsor, Product owner, Content and legal advisor, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 66.0.0 | First draft. Makes the system meet the combined personal growth BRD **by adding what is missing only** (D-66-1). Every current page, table, menu item, rule and record stays. Adds the Daily Log with Proverbs by date, Verse Library, task diligence scoring, Character and Relationship logs, Profile Assessment, Setbacks and Attempts, Criticism Log, Passion Check, Chain Plans, the full 18-statement chain check, backup paths on steps, a current dream, launch stages, generated weekly and monthly summaries, and the new sidebar layout | BA |

### 1.1 How this BRD differs from the gap analysis

The gap analysis (16 Dec) proposed merging and removing pages. The product owner chose instead to **keep the current
system and fill the gaps** (D-66-1). So in this BRD:

- No page, menu item, table, column, enum value or record is removed or merged.
- Where the combined BRD describes something the system already has, the existing page is **extended** with the missing
  fields or views.
- Where the combined BRD describes something new, a **new page** is added.
- Where the combined BRD conflicts with a current rule, the current rule stays and the BRD rule is **added beside it**
  (for example two diligence measures, D-66-6), or the BRD rule is met **without changing existing data** (for example
  the current dream, D-66-3).

## 2. Executive summary

The system already covers most of the dream-conversion and mentoring side of the combined BRD: dreams, goals, ordered
steps, tasks, partners, a communication builder, a six-chain check, 15 locked modules, reviews and a dashboard. It has
**nothing** of the wisdom side (Proverbs, verses, character, relationships) and lacks several tools and rules
(profile assessment, setbacks, criticism, passion, chain plans, backup paths, launch stage, task diligence).

V66 adds these as **9 new pages and 10 extended pages**, 15 database migrations that only add tables and columns, and a
regrouped sidebar. Users keep every record and every tool they use today.

## 3. Business objectives

The objectives are BO-1 to BO-8 of the combined BRD, unchanged. V66 adds one of its own:

| ID | Objective | Target | Measured by |
| --- | --- | --- | --- |
| BO-66-1 | No loss of data or features | 0 records removed or changed by the V66 migrations; 0 current pages removed | Migration review; route test |

## 4. Scope

### 4.1 In scope

- Every combined-BRD requirement marked Missing, Partly done or Conflicts in the gap analysis (section 8).
- The sidebar layout requested by the product owner (D-66-9).
- Khmer text for every new string (the system is already bilingual; the combined BRD's "English only" is a floor, not a
  limit).

### 4.2 Out of scope

- Removing or merging any current page or feature (D-66-1).
- Turning off AI, coaching, cohorts or share links. The combined BRD puts these out of scope for *its* release 1; this
  system already has them, so they stay as they are (D-66-10).
- Writing the final 15-session outline and 18 chain statements: placeholders in original wording ship, marked
  "pending content review" (D-66-4, D-66-8).
- Hosting changes for NFR-04 (uptime) and NFR-09 (backups).

## 5. Decisions

| ID | Decision | Why |
| --- | --- | --- |
| D-66-1 | **Keep everything; add only what is missing.** No removal, no merge, no data change by migration other than adding rows of reference data and filling new columns with defaults | Product owner, 16 Dec 2026 |
| D-66-2 | Scripture is the **World English Bible** (public domain). Proverbs 1–31 load from a seed migration | No licence; modern English; R-03 |
| D-66-3 | **Current dream.** A user marks one dream as their *current dream* (new flag). The wisdom and dream-conversion tools (Daily Log, launch stage, weekly summary) read the current dream. Other dreams keep their status and stay fully usable. Migration sets the flag on each user's most recently updated active dream | Meets BR-06 without pausing anyone's dreams |
| D-66-4 | **Full chain check beside the quick check.** The Assessment page keeps today's 6-question quick check (1–5). A new *full check* adds 18 statements (3 per current chain, 1–10, high = holds you back) in a new table. The focus chain comes from the latest full check. Statements are original placeholders pending content review | FR-18, BR-11 without changing old takes |
| D-66-5 | **Partner stages.** Add one status, `IN_TALKS`. Show the combined BRD's five stages as a view over the statuses: To contact → *Identified*; Contacted → *Contacted*; In talks, Waiting → *In talks*; Agreed, Active, Completed → *Agreed*; Declined → *Declined*. No stored status changes | BR-13 without changing data |
| D-66-6 | **Two diligence measures.** The new *task diligence %* (BR-05) is the number on the Dashboard and weekly summary. The 10-question checklist on review forms stays, labelled *Diligence checklist* | Keeps BRD 6 history |
| D-66-7 | **Life areas are the user's Vision Areas.** Goals get an optional Vision Area of their own, filled at migration from the dream's area. Verses use the same list | FR-04, FR-07 with no new list |
| D-66-8 | **Session Path is the Modules page.** Each module gets one action step (new text field). A module counts as done when its current completion rule is met **or** its action step is ticked; the next module unlocks then (BR-12). Existing completions stay done | Nobody is locked out of modules they already opened |
| D-66-9 | **Sidebar.** Dashboard, Weekly Review and Monthly Review at the top; then three collapsible groups (Wisdom-based management, Super-achiever management, Dream conversion system) as the product owner listed; then a fourth collapsible group, **More tools**, with every current page not named in those groups; then Admin, unchanged. The group of the current page stays open | Keeps every page one click away |
| D-66-10 | AI, coaching, cohorts and share links stay as they are | D-66-1 |
| D-66-11 | **Top-3 tasks** are the existing daily focus list (already max 3). Scores (right thing, quality, finished) are new columns on that list | FR-12 on what exists |
| D-66-12 | **Weekly and monthly summaries** are generated and shown on the existing Reviews page above the current Weekly and Monthly forms. The weekly review gets week start, top verse and next week's focus. For the current week the summary completes and the two new fields open on Sunday; the existing form fields stay editable any day, as today | FR-24, FR-25, BR-16 |
| D-66-13 | **Passion Check is weekly and new;** the daily attitude check stays | FR-23 |
| D-66-14 | **Chain Plans is a new page,** one plan per chain. Inner blockers stay on their own page and private (D-34-11); the plan page lists the user's inner blockers linked to that chain | FR-19 |
| D-66-15 | **Requests extend the Communication builder.** It already has who, request and benefit to partner; it gains *what they miss if they say no*, *my proof*, and *result* | FR-16 |
| D-66-16 | V58 (Build my plan Goals step) is committed and pushed on its own before V66 work starts | Keeps releases separate |

## 6. Current-state vs future-state

| Area | Today | After V66 |
| --- | --- | --- |
| Daily wisdom | None | Daily Log: Proverbs chapter by date, verse of the day, action, top dream step, minutes, evening reflection, streak |
| Dream | Many active dreams | Same, plus one marked *current dream* |
| Goals | Measure and date | Plus a life area |
| Steps | Order, status, dates | Plus backup path, switch trigger, active path, planned week; "Add a backup path" flag |
| Tasks | Board; daily focus of 3 | Plus scores on the daily 3 and task diligence % |
| Know yourself | Chain quick check, Work Style, Strengths | Plus Profile Assessment and full chain check |
| Modules | 15, locked by completion rule | Plus an action step that also unlocks the next |
| Gaps and partners | Strengths and Gaps per dream; Partners | Plus gaps per goal with a source, "Source needed" flag, BRD partner stages |
| Requests | Communication builder | Plus their loss, my proof, result |
| Setbacks, criticism, character, relationships, passion | None (fears only) | Five new logs |
| Reviews | Free-text forms | Plus generated weekly and monthly summaries |
| Dashboard | Plan counts and progress | Plus launch stage and the three framework panels |

## 7. Pages

### 7.1 New pages (9)

| Page | Route | Menu group | Covers |
| --- | --- | --- | --- |
| Daily Log | `/daily-log` | Wisdom-based management | FR-06, FR-07, FR-09, FR-10, FR-11, BR-01, BR-02, BR-03 |
| Verse Library | `/verses` | Wisdom-based management | FR-08 |
| Character Log | `/character-log` | Wisdom-based management | FR-21 |
| Relationship Log | `/relationship-log` | Wisdom-based management | FR-22 |
| Profile Assessment | `/profile-assessment` | Super-achiever management | FR-13, BR-10 |
| Setbacks & Attempts | `/setbacks` | Super-achiever management | FR-17, BR-14 |
| Chain Plans | `/chain-plans` | Dream conversion system | FR-19 |
| Criticism Log | `/criticism-log` | Dream conversion system | FR-20 |
| Passion Check | `/passion-check` | Dream conversion system | FR-23, BR-15 |

### 7.2 Extended pages (10)

| Menu label | Existing page | What V66 adds |
| --- | --- | --- |
| Dashboard | `/` | Launch stage (BR-09), this week, three framework panels against targets, charts (FR-26) |
| Weekly Review | `/reviews?type=WEEKLY` | Generated Monday–Sunday summary, engines used, flags, top verse, next week's focus, Sunday unlock (FR-24, BR-16) |
| Monthly Review | `/reviews?type=MONTHLY` | Generated monthly summary, verses by life area, retake reminders, goal updates (FR-25) |
| Tasks (diligence) | `/tasks` | New tab *Today's top 3* with scores; task diligence % (FR-12, BR-04, BR-05) |
| Session Path | `/modules` | Action step per module; unlock by action step (FR-14, BR-12) |
| Gaps & Partners | `/strengths` | New *By goal* view: gaps per goal with type and source, "Source needed", partners with stages (FR-15, BR-13) |
| Requests | `/communication` | Their loss, my proof, result (FR-16) |
| Dream & Goals | `/dreams` | Current dream; goal life area; "0 of 0 steps" (FR-03, FR-04, BR-06) |
| Steps | `/steps` | Backup path, switch trigger, active path, planned week; flag (FR-05, BR-07, BR-08) |
| Chain Assessment | `/assessment` | Full 18-statement check, focus chain, 30-day retake (FR-18, BR-11) |

Plus small additions to pages in **More tools**: Today gets a Daily Log card; Partners gets the *In talks* status and a
stage badge; Goals gets a life area column; Build my plan gets the guided setup order as a checklist (FR-02).

### 7.3 Sidebar (D-66-9)

```text
Dashboard
Weekly Review
Monthly Review
▸ Wisdom-based management
    Daily Log · Tasks (diligence) · Verse Library · Character Log · Relationship Log
▸ Super-achiever management
    Profile Assessment · Session Path · Gaps & Partners · Requests · Setbacks & Attempts
▸ Dream conversion system
    Dream & Goals · Steps · Chain Assessment · Chain Plans · Criticism Log · Passion Check
▸ More tools
    Today · Vision Areas · Vision Map · Plan checklist · Build my plan · Goals · Obstacles · Helpers ·
    Partners · Streamline · Insights · Work Style · Journal
▸ Admin (by permission, unchanged)
Account menu, Dream Coach (unchanged)
```

Each group can be collapsed. The group that holds the current page is always open. Open groups are remembered per user
on this device, as today (V37).

## 8. Functional requirements

Priority follows the combined BRD (MoSCoW). "Ext." = extends an existing page; "New" = new page or table.

### 8.1 Shared core

| ID | Requirement | Source | Type | Priority |
| --- | --- | --- | --- | --- |
| GS-FR-01 | Every new table is scoped to its owner; another user's record returns 404 and nothing is shown | FR-01 | New (rule) | Must |
| GS-FR-02 | Guided setup checklist in Build my plan in the order: profile assessment, chain full check, dream, goals, steps, focus-chain plan; each item links to its page and shows done | FR-02 | Ext. | Should |
| GS-FR-03 | Saving a dream without "why it matters" is refused with a kind message | FR-03 | Ext. (check) | Must |
| GS-FR-04 | A user marks one dream as current dream; marking another moves the mark; other dreams keep their status | BR-06, D-66-3 | Ext. | Must |
| GS-FR-05 | Goals have an optional life area (one of the user's Vision Areas); a new goal shows "0 of 0 steps" | FR-04, D-66-7 | Ext. | Must |
| GS-FR-06 | Steps have backup path, switch trigger, active path (Main or Backup; Backup only when a backup path exists) and planned week (a Monday) | FR-05 | Ext. | Must |
| GS-FR-07 | A step without a backup path saves and is flagged "Add a backup path" on Steps and in the weekly summary | FR-05, BR-07 | Ext. | Must |
| GS-FR-08 | Daily Log shows the Proverbs chapter equal to today's day of the month in the user's time zone | FR-06, BR-01 | New | Must |
| GS-FR-09 | The user saves one verse of the day (reference, own words, life area, why it matters); more verses go to the library only | FR-07, BR-03 | New | Must |
| GS-FR-10 | Verse Library lists all saved verses, searchable, filtered by life area | FR-08 | New | Should |
| GS-FR-11 | The user writes one action for today from the verse; it shows on the Daily Log plan and in the evening reflection | FR-09 | New | Must |
| GS-FR-12 | Daily Log suggests the next open step planned for this week (current dream, goal order, step order) as the top dream step; the user may change it, mark it done (which marks the step done) and log minutes | FR-10 | New | Must |
| GS-FR-13 | Evening reflection shows the verse and action; the user picks Yes, Partly or No and writes a lesson | FR-11 | New | Must |
| GS-FR-14 | A day is complete when read, captured, planned and reflected are all done; the streak counts complete days in a row (an unfinished today does not break it) | BR-02 | New | Must |
| GS-FR-15 | Today's top 3 (daily focus) tasks can be scored: right thing (Y/N), quality (1–5), finished (Y/N) | FR-12 | Ext. | Must |
| GS-FR-16 | Adding a fourth top task opens a dialog that explains the 3-task limit and offers to replace one | FR-12, BR-04 | Ext. | Must |
| GS-FR-17 | Task diligence % = right-thing tasks finished ÷ right-thing tasks, Monday–Sunday | BR-05, D-66-6 | New (rule) | Must |

### 8.2 Mentoring tools

| ID | Requirement | Source | Type | Priority |
| --- | --- | --- | --- | --- |
| GS-FR-18 | Profile Assessment: 10 statements (1–5); total 40–50 Achiever, 25–39 Pursuer, 10–24 Drifter; retake opens 90 days after the last take; history kept | FR-13, BR-10 | New | Must |
| GS-FR-19 | Each module has one action step; ticking it completes the module and unlocks the next; a locked module points to the pending action step | FR-14, BR-12, D-66-8 | Ext. | Must |
| GS-FR-20 | Strengths and Gaps gains a *By goal* view: gaps per goal with type (Skill or Resource) and source; a gap with no source shows "Source needed" here and in the weekly summary | FR-15, BR-13 | Ext. | Must |
| GS-FR-21 | Partners show the BRD stage (D-66-5); the status list gains *In talks*; each partner shows what they bring and what I offer | FR-15, BR-13 | Ext. | Must |
| GS-FR-22 | Communication builder gains their loss, my proof and result | FR-16, D-66-15 | Ext. | Should |
| GS-FR-23 | Setbacks & Attempts per goal: what happened, result, causes, lesson, next try, status; Complete needs lesson and next try | FR-17, BR-14 | New | Should |

### 8.3 Dream-conversion tools

| ID | Requirement | Source | Type | Priority |
| --- | --- | --- | --- | --- |
| GS-FR-24 | Full chain check: 18 statements (1–10); chain score = rounded average of its 3; highest is the focus chain; tie goes to the lower chain number; retake opens after 30 days; quick check unchanged | FR-18, BR-11, D-66-4 | Ext. + New table | Must |
| GS-FR-25 | Chain Plans: one plan per chain (limiting belief, counter-statement, this week's action, status); the focus chain opens first; linked inner blockers listed | FR-19, D-66-14 | New | Must |
| GS-FR-26 | Criticism Log: source, what was said, useful part, change I will make | FR-20 | New | Should |
| GS-FR-27 | Passion Check weekly: energy (1–5), why the dream matters; two checks in a row at 2 or lower show a prompt to revisit why the dream matters | FR-23, BR-15 | New | Should |

### 8.4 Wisdom tools

| ID | Requirement | Source | Type | Priority |
| --- | --- | --- | --- | --- |
| GS-FR-28 | Character Log: quality practised, situation, what I did, result | FR-21 | New | Should |
| GS-FR-29 | Relationship Log: person, what happened, 4-step checklist (listened first, answered gently, admitted my part, did good to them), Open or Resolved | FR-22 | New | Should |

### 8.5 Reviews and account

| ID | Requirement | Source | Type | Priority |
| --- | --- | --- | --- | --- |
| GS-FR-30 | Weekly summary on the Weekly Review: days complete, verses, task diligence %, steps done % (BR-08), hours on the dream, sessions done, partner updates, requests, attempts, criticism and character entries, open conflicts and setbacks, engines used (0–5), passion; plus top verse and next week's focus, which open on Sunday for the current week (past weeks are open); the existing form fields are unchanged | FR-24, BR-08, BR-16 | Ext. | Must |
| GS-FR-31 | Monthly summary on the Monthly Review: verses by life area, task diligence %, steps done, complete days, retake reminders for both assessments, goal updates | FR-25 | Ext. | Should |
| GS-FR-32 | Dashboard gains launch stage (BR-09), this week, three framework panels against targets and charts | FR-26 | Ext. | Should |
| GS-FR-33 | Export adds the new tables to the Excel export, and a CSV zip and a PDF of all the user's records | FR-27, NFR-07 | Ext. | Could |
| GS-FR-34 | Reminders gain separate morning, evening and weekly review options, off by default | FR-28 | Ext. | Could |
| GS-FR-35 | Sidebar as in section 7.3 | D-66-9 | Ext. | Must |

## 9. Business rules

The combined BRD's BR-01 to BR-16 apply as written, with these notes:

| Rule | How V66 meets it |
| --- | --- |
| BR-01 | Time zone = new `app_users.time_zone`, filled at migration from `reminder_time_zone`, else the browser's zone on first sign-in |
| BR-05 | Task diligence % only; the Diligence checklist is a separate measure (D-66-6) |
| BR-06 | Current dream flag (D-66-3) |
| BR-09 | Over the current dream's goals; a goal with no steps is not done |
| BR-12 | Done by action step **or** existing completion rule (D-66-8) |
| BR-13 | Stages over statuses (D-66-5) |
| BR-16 | Engines: Productivity = a right-thing task finished; Partnering = a partner status changed; Persuasion = a request saved; Persistence = an attempt logged; Time = minutes on the dream logged. The combined BRD's "seven booster engines" remain an open question; these five are counted |

Plus one rule of V66's own:

| ID | Rule |
| --- | --- |
| BR-66-1 | V66 migrations only add tables, columns, enum values and reference rows. They never delete or overwrite a user's value |

## 10. Data changes (migrations)

All additive (BR-66-1). Numbers follow the last migration (V123).

| Migration | Change |
| --- | --- |
| V124__proverbs_web.sql | Table `proverbs_verses` (chapter, verse, text) + WEB text of Proverbs 1–31 |
| V125__user_time_zone.sql | `app_users.time_zone`, copied from `reminder_time_zone` |
| V126__dream_current.sql | `dreams.is_current` boolean; set on each user's most recently updated active dream; partial unique index (one per user) |
| V127__goal_life_area.sql | `goals.vision_area_id` (nullable FK), filled from the dream's vision area |
| V128__step_backup_path.sql | `vision_steps.backup_path`, `switch_trigger`, `active_path` (default MAIN), `planned_week` |
| V129__daily_entries.sql | Tables `daily_entries` (date, chapter, flags, action, top step, step done, minutes, applied, lesson, routine seconds) and `verses` (reference, own words, vision area, why, of the day, date) |
| V130__daily_focus_scores.sql | `daily_focus.right_thing`, `quality`, `finished` |
| V131__profile_assessments.sql | Table `profile_assessments` (date, answers JSON, total, band) |
| V132__chain_full_checks.sql | Table `chain_full_checks` (date, 18 answers, 6 scores, focus chain) |
| V133__chain_plans.sql | Table `chain_plans` (chain key, belief, counter, action, status), unique per user and chain |
| V134__module_action_steps.sql | `learning_module_content.action_step` (en, km placeholders); `module_completions.action_done_at` |
| V135__goal_gaps.sql | Table `goal_gaps` (goal, type, description, source); `partners.brings`; enum value `IN_TALKS` |
| V136__communication_request_fields.sql | `communication_messages.their_loss`, `my_proof`, `result` |
| V137__growth_logs.sql | Tables `setback_attempts`, `criticism_entries`, `character_entries`, `relationship_entries`, `passion_checks` |
| V138__review_week_fields.sql | `reviews.week_start`, `top_verse_id`, `next_week_focus`; reminder columns for GS-FR-34 |

## 11. Non-functional requirements

NFR-01 to NFR-10 of the combined BRD apply to every new and extended page. Specifically:

| ID | Requirement |
| --- | --- |
| GS-NFR-01 | New pages load in under 2 s on a 4G profile (Lighthouse check in CI for Daily Log and Dashboard) |
| GS-NFR-02 | Daily Log stores routine seconds so the median morning + evening time can be measured (NFR-02) |
| GS-NFR-03 | Reflections, beliefs, conflicts, setbacks and criticism are private (owner only); coaches never see them; no AI reads them (as D-34-12) |
| GS-NFR-04 | WCAG 2.1 AA: labelled controls, keyboard use, 1–10 and 1–5 scales as labelled button groups |
| GS-NFR-05 | Works from 360 px wide |
| GS-NFR-06 | Encouraging tone; all new prompts listed in `docs/km-review-v66.csv` for the content advisor and Khmer reviewer |
| GS-NFR-07 | Account deletion and export include every new table |

## 12. Acceptance criteria (automated tests)

The combined BRD's 16 Given/When/Then criteria become tests, plus V66's own:

| Test | Given | When | Then |
| --- | --- | --- | --- |
| AC-FR-01 | User B owns a verse, setback, chain plan … | User A opens it by id | 404; nothing returned (one test per new table) |
| AC-FR-03 | "Why it matters" is empty | Save the dream | Refused with the kind message |
| AC-FR-04 | A current dream exists | Add 3 goals with life area and date | Saved under the dream, each "0 of 0 steps" |
| AC-FR-05 | A step has no backup path | Save it | Saved and listed as "Add a backup path" in the weekly summary |
| AC-FR-06 | Today is 16 Dec in the user's time zone | Open Daily Log | Proverbs 16 shown in full |
| AC-FR-07 | Reading today's chapter | Save a verse with a life area | Verse of the day, and in the Verse Library |
| AC-FR-09 | Today's verse saved | Write an action | Action on today's plan and in the evening reflection |
| AC-FR-10 | Steps planned this week | Open Daily Log | Next open step suggested |
| AC-FR-11 | Verse and action saved | Open evening reflection | Both shown; Yes/Partly/No and lesson saved |
| AC-FR-12 | 3 top tasks today | Add a fourth | Limit explained; replace offered |
| AC-FR-13 | New user answers all 10 | Submit | Band shown; retake date +90 days |
| AC-FR-14 | Module 3 action step not done | Open module 4 | Locked; points to module 3's action step |
| AC-FR-15 | A gap has no source | Open the weekly summary | "Source needed" |
| AC-FR-18 | All 18 answered | Submit | 6 scores, focus chain named (tie → lower number), retake +30 days |
| AC-FR-19 | Focus chain is chain 2 | Open Chain Plans | Chain 2's plan first |
| AC-FR-24 | It is Sunday | Open Weekly Review | Mon–Sun figures, top verse and focus fields open |
| AC-66-1 | Database with V123 data | Run V124–V138 | Row counts of every existing table unchanged; no existing value changed except new columns |
| AC-66-2 | Any current route | Open it | Still renders (route smoke test) |
| AC-66-3 | On a Wisdom page | Try to collapse Wisdom | It stays open; other groups toggle |
| AC-66-4 | A partner with status Waiting | Open Gaps & Partners | Stage shows "In talks"; stored status still Waiting |
| AC-66-5 | A module completed by its old rule | Open the next module | Unlocked |
| AC-66-6 | Two passion checks at 2 then 1 | Open Passion Check | Prompt shown |
| AC-66-7 | A setback with no lesson | Mark Complete | Refused |
| AC-66-8 | Two dreams Active, B marked current | Mark A current | A current, B still Active |

## 13. Implementation phases

| Phase | Content | Requirements |
| --- | --- | --- |
| 0 | Commit and push V58 (D-66-16) | – |
| 1 – Must | Migrations V124–V133, V135; Daily Log, Verse of the day, top-3 scores, current dream, goal life area, step backup paths, profile assessment, full chain check, chain plans, module action steps, gaps by goal and partner stages, weekly summary, sidebar | GS-FR-01, 03–09, 11–21, 24, 25, 30, 35 |
| 2 – Should | V134 text, V136, V137; Verse Library, Setbacks, Criticism, Character, Relationship, Passion, monthly summary, dashboard panels, guided setup checklist, request fields | GS-FR-02, 10, 22, 23, 26–29, 31, 32 |
| 3 – Could | V138 reminders; CSV and PDF export | GS-FR-33, 34 |

Each phase ends with `mvn verify` (line ≥ 94%, branch ≥ 75%), the full frontend suite with `--testTimeout=20000`,
the build, and the Sonar new-code gate.

## 14. Risks

| ID | Risk | Mitigation |
| --- | --- | --- |
| R-66-1 | Keeping everything plus adding 9 pages makes the menu heavy (combined BRD R-02) | Collapsible groups; More tools closed by default; guided setup |
| R-66-2 | Two chain checks and two diligence measures confuse users | Clear names ("Quick check" / "Full check"; "Task diligence %" / "Diligence checklist"); help text |
| R-66-3 | Placeholder session and chain content ships before review | "Pending content review" label; content advisor sign-off before public launch |
| R-66-4 | Faith content does not fit every user | Wisdom group can be collapsed; open question Q-66-3 |

## 15. Open questions

| ID | Question |
| --- | --- |
| Q-66-1 | Who writes the final 15 action steps and 18 chain statements? (combined BRD open question 2) |
| Q-66-2 | Seven booster engines vs the five counted in BR-16 |
| Q-66-3 | Should a user be able to hide the Wisdom group entirely in settings? |
| Q-66-4 | Should experienced users skip a locked module? (combined BRD) – V66: no |
| Q-66-5 | Which professional-help links appear on the assessments ("not therapy" constraint)? |

## Sign-off

| Name | Role | Decision | Date |
| --- | --- | --- | --- |
| | Sponsor | | |
| | Product owner | | |
| | Content and legal advisor | | |
| | Khmer reviewer | | |
