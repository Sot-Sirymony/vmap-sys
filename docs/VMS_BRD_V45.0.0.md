# BRD – Streamline: prove the impact, follow the method more closely

Dec 12, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Streamline improvements |
| Version | 45.0.0 – Built (awaiting UAT, Khmer review and sign-off) |
| Date | 12 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (see Q-45-1) |
| Parent documents | [Streamline consolidated BRD](VMS_BRD_Streamline_Consolidated.md) (BRD 27, 30 and 32 as built), BRD 9 (AI consent and limits; D-6 coach access), BRD 23 (D-23-3 admins never see plan data), BRD 44 (current release) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 45.0.0 | First draft. Changes from V44: V44 did not touch Streamline (its last change was V32, 25 Nov 2026). V45 adds impact measurement, a stricter "named owner" in stage 1, a clearer add-back hint, closes the one path that lets automation skip the stage order, and closes the release work left open since V27 to V32 | BA |
| 45.0.0 (built) | All three phases built, frontend and backend, 12 Dec 2026, taking the proposed answers to Q-45-2, Q-45-3, Q-45-5 and Q-45-6. Q-45-1 (named product owner), Q-45-4 (KPI targets) and Q-45-7 (Haiku default) stay open. See Build notes | Claude Code |

### 1.1 Assumptions about the brief

The brief had placeholders that were not filled in. Each gap is listed here with the assumption used. Please correct
any that are wrong.

| Gap in the brief | Assumption used |
| --- | --- |
| What Streamline does today | Taken from the code at `f5f3d12` and the consolidated BRD: a five-stage review on one goal or one step of a user's own plan |
| Main users | Not team leads, operations or HR. VMS is a **personal** planning tool. Users are individual planners. Coaches read their participants' reviews (read-only). Admins manage AI settings but never see plan data |
| Known problems / user feedback | **No user feedback was provided.** The problems in §3 come from the code, the open items in the source BRDs and the repository, not from users |
| Current metrics | **Unknown.** No report computes Streamline usage or impact today, and the repository has no production data. BR-45-01 makes measurement the first deliverable |
| Focus | Chosen from the evidence: (1) measure impact, (2) follow the method more closely (named owner, add-back, automation last), (3) finish open release work. Adoption is measured first and improved later (§7.6). An approval workflow was considered and removed (§7.6) |
| "Bureaucracy" framing | In VMS, the "process" being streamlined is a user's own goal or step. "Department" maps to the requirement source `ORGANISATION` |

The method credit stays in BRDs and the user guide only. The app does not show Elon Musk's name (D-27-11, unchanged).

---

## 2. Executive summary

Streamline is fully built: five ordered stages, AI help, undo, reminders and nudges (BRD 27, 30, 32). What it cannot
do is **show that it works**. A review records before and after counts, but nothing sums them up across reviews,
nothing records where a review was started from, and no one can see whether reviews actually make work faster.

The method itself is also followed more loosely than it should be in three places:

- **Stage 1** accepts a role or an organisation as the requirement owner ("Funding body"). The method asks for a
  named person.
- **Stage 2** shows the add-back hint only when *nothing* was brought back. The method's warning applies whenever
  fewer than about 1 in 10 cut items come back.
- **Stage 5** can be skipped: the `POST /task-repeat-rules` endpoint creates a repeat rule without any review.
  The app's screens never call it.

V45 fixes these with seven requirements, most of them small. It adds **no new AI and no new automation**. Following
the method, V45 measures and simplifies before it automates anything else.

---

## 3. Problem statement and business objectives

### 3.1 Problems

| ID | Problem | Evidence |
| --- | --- | --- |
| P-01 | Impact cannot be shown to users or to the product owner | No report sums reviews. `streamline_reviews` has no "started from" field, so SFM-05 (BRD 32) cannot be measured. SFM-01 to SFM-06 were defined but never computed |
| P-02 | "Time saved" is not measured | A review keeps estimated hours before and after, and the summary updates actual cycle time, but no fixed 90-day result is kept |
| P-03 | Stage 1 allows unnamed owners | Sources `ORGANISATION`, `MENTOR` and `PARTNER` accept any text, and AI drafts owners as roles by design (D-30-7) |
| P-04 | The add-back warning almost never shows | It shows only when zero items were brought back (D-27-5) |
| P-05 | Automation can skip stages 1 to 4 | `POST /task-repeat-rules` creates a rule outside a review. Only tests call it |
| P-06 | Release work open for 2 to 3 weeks | UAT for V27 and V32 has no results; no UAT for V30; Khmer files for V27, V30 and V32 are missing; Q-32-2 to Q-32-5 are built but not formally answered |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | Show each user, and the product owner, what Streamline removed and whether work got faster | KPI-01 to KPI-04 available within 30 days of release |
| OBJ-02 | Make every kept requirement traceable to a named person | KPI-05 |
| OBJ-03 | Make sure automation happens only after stages 1 to 4 | Zero repeat rules created outside a review (KPI-06) |
| OBJ-04 | Close all Streamline release work so it can be signed off | UAT signed, Khmer review done (KPI-07) |

---

## 4. Scope

### 4.1 In scope

- Record where each review was started from.
- A 90-day result snapshot for each completed review.
- A "Your Streamline results" card for the user.
- An aggregate Streamline report for the product owner, counts only.
- Named owner rule in stage 1.
- Add-back hint based on a 1-in-10 count.
- Remove the repeat rule create endpoint that skips the review.
- One Streamline UAT script, Khmer review files, formal answers to open questions.

### 4.2 Out of scope (removed under step 2, see §7.6)

- Approval workflow for deletions.
- Team or department-level Streamline.
- New AI features, or a change to the default AI model (Q-32-1 stays open).
- New automation types, push notifications, linking habits.
- Adoption features (onboarding, prompts) until the funnel data from BR-45-01 exists.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the feature | To be named |
| Product owner | Decides scope; reads the aggregate report | To be named (Q-45-1) |
| Design reviewer | Screens, accessibility | To be named |
| Khmer reviewer | Khmer wording | To be named |
| Developer | Builds and tests | Dev |

Under this BRD's own rule (BR-45-03), a requirement without a named requester is not approved. The names above must
be filled in before sign-off.

### 5.2 Personas

| Persona | Goal | What V45 gives them |
| --- | --- | --- |
| **Planner** (main user) – an individual with a few active goals, some with many steps | Spend less time on work that does not matter | Results card: what was cut, hours removed, faster or not |
| **Coach** – reads participants' plans (read-only, D-6) | See whether a participant's reviews helped | The same results card, read-only, on the participant page |
| **Product owner** | Decide whether to invest more in Streamline | Aggregate report: reviews started, finished, where from, results. No plan data (D-23-3) |
| **Admin** | Manage AI settings | No change |

---

## 6. Current-state vs future-state process

| Step | Current state (V44) | Future state (V45) |
| --- | --- | --- |
| Start a review | From 6 entry points; the entry point is not recorded | Same entry points; the entry point is saved as the review's **origin** |
| 1. Question | Owner can be a person, a role or an organisation | For Partner, Mentor, Coach and Organisation sources, the owner must be a **named person**. A role-only owner is marked "Unnamed" and listed first in stage 2, with "Not sure" items |
| 2. Delete | Hint only when nothing was brought back | Hint when fewer than 1 in 10 cut items came back, shown as counts |
| 3. Simplify | No change | No change |
| 4. Speed up | Baseline and target cycle time | No change. The 90-day result records the actual figure |
| 5. Automate | Inside the review, or directly through `POST /task-repeat-rules` | **Only** inside the review |
| After completion | Summary updates for 90 days, then nothing is kept | At day 90, a **result snapshot** is saved and counted in the user's results and the aggregate report |

```text
Today:   start ─► 1 ─► 2 ─► 3 ─► 4 ─► 5 ─► summary (live 90 days) ─► (nothing kept)
                                          ▲
         POST /task-repeat-rules ─────────┘  (skips 1–4)

V45:     start (origin saved) ─► 1 (named owner) ─► 2 (1-in-10 hint) ─► 3 ─► 4 ─► 5
              ─► summary (live 90 days) ─► 90-day result snapshot ─► results card + aggregate report
```

---

## 7. Business requirements

Requirement IDs use the `BR-45-nn` form, because `BR-1` to `BR-14` are already the core rules in CLAUDE.md.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Owner (requested by) | Value |
| --- | --- | --- | --- |
| BR-45-03 | Every item kept after stage 1 has a **named person** as its requirement owner, or "Me". Roles and organisations alone are not enough. A role-only owner is allowed but marked **Unnamed** and treated like "Not sure" in stage 2 | Product owner | Matches the method; makes "who asked?" answerable |
| BR-45-04 | The AI still never sees or proposes names of people (D-30-3). An AI-drafted owner is a role marked **Name needed**, which the user replaces | Product owner (privacy rule, BRD 9) | Keeps the privacy rule while meeting BR-45-03 |

### 7.2 Step 2 – Delete

| ID | Requirement | Owner | Value |
| --- | --- | --- | --- |
| BR-45-05 | When a completed review cut items and fewer than 1 in 10 came back, the summary shows the add-back hint. It is still a **hint, not a rule**, and still a count, never a percentage (D-27-5, Q-27-7 kept) | Product owner (reopens D-27-5, Q-45-2) | Makes the method's warning visible when it applies |

### 7.3 Step 3 – Simplify (applied to Streamline itself)

| ID | Requirement | Owner | Value |
| --- | --- | --- | --- |
| BR-45-06 | Remove `POST /task-repeat-rules`. Repeat rules are created only by a stage 5 decision. Listing, editing and stopping rules stay | Dev (found in code check) | One less path to maintain; enforces "automate last" |
| BR-45-07 | One UAT script for all of Streamline (V27, V30, V32, V45) instead of three partial ones | Design reviewer | Lets the feature be signed off once |

### 7.4 Step 4 – Accelerate cycle time (measure it)

| ID | Requirement | Owner | Value |
| --- | --- | --- | --- |
| BR-45-01 | Record each review's **origin**: plan menu (goal, step, Vision Map), rule candidate (with rule), AI pick, nudge, monthly review | Product owner | Shows which entry points work (fixes SFM-05) |
| BR-45-02 | At 90 days after completion, save a **result snapshot**: items cut, brought back, net removed; estimated hours removed; baseline vs actual median cycle time (only with at least 3 finished tasks); automations still active | Product owner | Turns "faster" into a fixed, comparable number |

### 7.5 Step 5 – Automate

No new automation in V45. BR-45-06 is a *restriction* on automation. The 90-day snapshot is a scheduled job that
records figures. It does not act on the plan.

### 7.6 The method applied to this BRD

Candidate requirements that were questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Approval workflow for deletions | No named requester. VMS is personal; a coach is read-only by design (D-6), so there is no approver | A named sponsor asks for coach approval in cohorts |
| Team or department Streamline | VMS has no shared team plans | Team plans are added to VMS |
| Adoption features (onboarding tour, prompts) | No data shows where users drop off. Building them now would be automating before measuring | KPI-02 shows a drop-off stage after 30 days |
| Link habits to stage 5 (gap G-01) | No user or owner asked for it | A user asks |
| New AI features | AI help is already broad (BRD 30, 32); its value is not measured yet | KPI-01 to KPI-04 show reviews pay off |
| Push notifications | VMS has no push channel | A mobile app exists |
| Clear the Dashboard nudge cache sooner (G-04) | 10-minute lag on a weekly nudge has no user cost | – |

Kept, but **simplified**: the aggregate report shows counts only, with no charts and no drill-down (§8, FR-45-05).

---

## 8. Functional requirements

| ID | Requirement | Maps to | MoSCoW |
| --- | --- | --- | --- |
| FR-45-01 | Save `origin` (and `origin_rule` for rule candidates) when a review starts. Older reviews show "Not recorded" | BR-45-01 | Must |
| FR-45-02 | A daily job saves the 90-day result snapshot for each review completed 90 days earlier. Safe to run twice | BR-45-02 | Must |
| FR-45-03 | **Your Streamline results** card on the Streamline page: reviews completed, items cut (net of brought back), estimated hours removed, how many reviews got faster / slower / not enough data. Labelled "estimated hours removed", never "time saved" | BR-45-02 | Must |
| FR-45-04 | The same card, read-only, on the coach's participant page | BR-45-02 | Should |
| FR-45-05 | **Streamline report** for the product owner (a new permission, Q-45-3): reviews started by origin, share reaching each stage, share completed, totals from snapshots. Counts only, no titles, no user names; any group with fewer than 5 users is hidden | BR-45-01, 02 | Must |
| FR-45-06 | Stage 1: for sources Partner, Mentor, Coach and Organisation, the owner field asks for a person's name (partners can be picked). A box "This is a role, not a person" saves the owner as **Unnamed** | BR-45-03 | Must |
| FR-45-07 | Stage 2 lists Unnamed items first, together with Not sure items | BR-45-03 | Must |
| FR-45-08 | AI ANSWER drafts set the owner as a role marked **Name needed**; applying such a draft saves the item as Unnamed until the user enters a name | BR-45-04 | Must |
| FR-45-09 | Add-back hint when `brought back × 10 < cut`, worded with counts: "You cut 14 and brought back 0. If fewer than about 1 in 10 come back, you may be able to cut more." | BR-45-05 | Should |
| FR-45-10 | Remove `POST /api/v1/task-repeat-rules` (and its forwarded old path). Update the access sweep and flow tests to create rules through stage 5 | BR-45-06 | Must |
| FR-45-11 | `docs/UAT_STREAMLINE.md`: one script covering SRC, SAC, SFC and the V45 criteria | BR-45-07 | Must |
| FR-45-12 | Khmer review files for V27, V30, V32 and V45 strings (`km-review-v45.csv` includes the missing older strings) | OBJ-04 | Must |
| FR-45-13 | Excel export: Streamline sheet gains Origin and the 90-day result columns | BR-45-01, 02 | Could |

**Data change:** migration `V117`: `streamline_reviews.origin`, `origin_rule`; new table `streamline_review_results`
(review id, user id, snapshot date, cut, brought back, hours removed, baseline and actual median cycle days, finished
task count, active automations). `streamline_items.owner_unnamed` (boolean).

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-45-01 | Performance | The results card loads in under 1 s for a user with 100 completed reviews. The aggregate report loads in under 3 s for 10,000 reviews |
| NFR-45-02 | Performance | The snapshot job processes 1,000 reviews in under 1 minute and is idempotent |
| NFR-45-03 | Security | All new user endpoints are user-scoped; another user's data answers 404 and is logged (SR-NFR-01). The access sweep covers them |
| NFR-45-04 | Privacy | The aggregate report contains no plan text, codes or user identities, and hides groups under 5 users (D-23-3). Owner names are never sent to AI or stored in saved suggestions (D-30-3, D-32-2) |
| NFR-45-05 | Usability | WCAG 2.2 AA in every interface style, light and dark, English and Khmer; no clipping at 360 px. The Unnamed marker is text, not colour only |
| NFR-45-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests and the SonarQube gate pass |

---

## 10. User stories and acceptance criteria

**US-45-01 – See my results** (Planner)
As a planner, I want to see what my Streamline reviews removed, so I know they are worth my time.

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-45-01 | I completed a review 90 days ago that cut 6 items and brought back 1 | The daily job runs | My results card shows 1 review completed and 5 items cut (net) |
| AC-45-02 | That review's step has fewer than 3 tasks finished with a start time | I open the results card | The review is counted under "Not enough data", not faster or slower |

**US-45-02 – Know where reviews come from** (Product owner)
As the product owner, I want to see which entry points start reviews that get finished, so I know what to improve.

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-45-03 | A user starts a review from the weekly nudge | The review is saved | Its origin is NUDGE |
| AC-45-04 | Only 3 users started reviews from AI picks this month | I open the Streamline report | The AI pick row is hidden as "Fewer than 5 users" |
| AC-45-05 | I hold the report permission but not plan access | I open the report | I see counts only, with no titles, codes or names |

**US-45-03 – Name who asked** (Planner)
As a planner, I want each requirement tied to a real person, so I know whom to ask before I cut it.

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-45-06 | An item's source is Organisation | I tick "This is a role, not a person" | The item is saved as Unnamed and appears first in stage 2 |
| AC-45-07 | The AI drafts an owner "Funding body" | I apply the draft without changing it | The item is Unnamed and shows "Name needed"; no name was sent to the AI |

**US-45-04 – Know when I did not cut enough** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-45-08 | I cut 14 items and brought back 1 | I view the summary | The hint shows, with the counts 14 and 1 |
| AC-45-09 | I cut 10 items and brought back 1 | I view the summary | No hint shows |

**US-45-05 – Automate only after review** (Product owner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-45-10 | Any signed-in user | They send `POST /api/v1/task-repeat-rules` | The answer is 405 (method not allowed) and no rule is created |
| AC-45-11 | A review at stage 5 | I choose Repeat weekly for a task | A rule is created, as today |

**US-45-06 – Sign off Streamline** (Design reviewer)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-45-12 | `UAT_STREAMLINE.md` | Every case is run | Each case has a recorded result and the reviewer signs |

---

## 11. Success metrics / KPIs

The baseline is unknown today. Phase 1 captures it over the first 30 days after release. Targets are relative to that
baseline and are proposed for the product owner to confirm (Q-45-4).

| ID | KPI | Source | Proposed target (90 days after phase 1) |
| --- | --- | --- | --- |
| KPI-01 | Reviews completed per active user per month | `streamline_reviews` | Baseline set; no target until known |
| KPI-02 | Share of started reviews reaching each stage (funnel) | `current_stage`, status | Stage 5 reach up 10 points vs baseline (SFM-04) |
| KPI-03 | Net items removed per completed review (cut − brought back) | Result snapshots | Reported; no target |
| KPI-04 | Share of reviews with data where actual median cycle time is below baseline | Result snapshots | At least 50% |
| KPI-05 | Share of stage 1 items with a named owner (not Unnamed, not Not sure) | `streamline_items` | At least 80% |
| KPI-06 | Repeat rules created outside a review | Rule records with no review link | 0 |
| KPI-07 | Streamline UAT cases with a recorded result; Khmer strings reviewed | UAT script, km-review files | 100% |
| KPI-08 | Share of completed reviews showing the add-back hint | Summary | Watched; above 70% may mean the 1-in-10 threshold is too strict |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | All the assumptions in §1.1 |
| A-02 | Users can name a person for most requirements; organisations usually have a contact |
| A-03 | Estimated hours removed are an acceptable stand-in for time saved, if labelled honestly |
| A-04 | Counts with a minimum group size of 5 satisfy D-23-3 (admins never see plan data). Needs the product owner's confirmation (Q-45-3) |

### 12.2 Constraints

- Tech stack, archive-not-delete (BR-12) and user scoping (BR-13, BR-14) as in CLAUDE.md.
- AI rules from BRD 9 and D-30-3: consent, limits, no names to AI.
- No Elon Musk name in the app (D-27-11).
- Hard stage lock (D-27-3) stays.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | Migration V117 (next free number after V116) |
| DEP-02 | A new permission for the Streamline report, under the BRD 23 permission model |
| DEP-03 | A Khmer reviewer available for the V27 to V45 strings |
| DEP-04 | Enough tasks with start times. Tasks finished before V27 have none, so KPI-04 grows slowly |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | The named owner rule makes stage 1 slower, so fewer reviews finish | Medium | Medium | Unnamed is allowed (a flag, not a block); watch KPI-02 for a stage 1 drop |
| R-02 | Users type real names, raising privacy concerns | Low | Medium | Names stay in the user's own plan; never sent to AI, never in the aggregate report, deleted with the account |
| R-03 | The 1-in-10 hint feels like nagging | Medium | Low | Hint only; KPI-08 watched |
| R-04 | Removing `POST /task-repeat-rules` breaks an outside client | Low | Low | No screen uses it. Announce it in the CHANGELOG and API docs |
| R-05 | Small user numbers make the aggregate report mostly hidden | High (early) | Low | Show the total even when breakdowns are hidden |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-45-1 | Who is the named product owner and sponsor for V45? | Needed before sign-off (BR-45-03 applied to this BRD) |
| Q-45-2 | May V45 reopen D-27-5 so the hint shows below 1 in 10 brought back, not only at zero? | Yes, still a hint and still counts (Q-27-7 kept) |
| Q-45-3 | Who may see the aggregate report, and is a minimum group of 5 enough under D-23-3? | A new "View Streamline report" permission, given to the product owner role; group minimum 5 |
| Q-45-4 | Are the KPI targets in §11 acceptable? | Confirm after the 30-day baseline |
| Q-45-5 | Should stage 1 **block** completion while any item is Unnamed, instead of flagging it? | No. Flag first; reconsider if KPI-05 stays below 80% |
| Q-45-6 | Q-32-2 to Q-32-5 are built as proposed (24-hour undo, nudges on by default, Draft all from any stage, 90-day dismissal). Confirm formally? | Yes, as built |
| Q-45-7 | Q-32-1: default the Streamline model to Haiku? | Still pending the UAT comparison; not part of V45 |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Origin, result snapshot job, results card, coach card, aggregate report (FR-45-01 to 05, 13) | Measure first, so the baseline exists before the method changes |
| 2 | Named owner, Unnamed ordering, AI "Name needed", add-back hint, remove the create endpoint (FR-45-06 to 10) | Changes that the phase 1 data will show the effect of |
| 3 | `UAT_STREAMLINE.md`, Khmer files, user guide, CHANGELOG, API docs (FR-45-11, 12) | Release close-out |

## Build notes

Built 12 Dec 2026, all three phases, backend and frontend together.

| Area | What was built |
| --- | --- |
| Data (V117) | `streamline_reviews.origin` and `origin_rule`; `streamline_items.owner_unnamed`; `streamline_review_results` (one row per completed review, fixed at 90 days); `VIEW_STREAMLINE_REPORT` given to ADMIN |
| Phase 1 | Every entry point sends its origin (goal or step menus and Vision Map: PLAN; suggestion cards: RULE with the rule; AI picks: AI_PICK; dashboard nudge: NUDGE; Reviews page: MONTHLY_REVIEW). `StreamlineResultJob` (daily, 03:17) snapshots results; `GET /api/v1/streamline-results`, the coach's `/api/v1/coach/participants/{id}/streamline-results`, and `GET /api/v1/admin/streamline-report` (minimum group 5). Results card on the Streamline page and the coach's participant page; report card for permission holders. Excel: Started From, Owner Unnamed, Result at 90 Days |
| Phase 2 | Stage 1 "Person's name" and "This is a role, not a person"; Unnamed owner chip; Unnamed items ordered with Not sure in stage 2; an AI draft owner applied unchanged for a source that needs a person is saved as Unnamed (single and batch, undoable); `addBackHint` replaces `nothingBroughtBack`; `POST /api/task-repeat-rules` removed (405) |
| Phase 3 | [`UAT_STREAMLINE.md`](UAT_STREAMLINE.md), [`km-review-v45.csv`](km-review-v45.csv) (V45 plus older Streamline strings), user guide, API, CHANGELOG |

Decisions taken as proposed: Q-45-2 (hint below 1 in 10, still counts), Q-45-3 (new permission, given to ADMIN; group
minimum 5), Q-45-5 (flag, do not block), Q-45-6 (Q-32-2 to Q-32-5 confirmed as built). Still open: Q-45-1, Q-45-4,
Q-45-7.

Tests: `StreamlineResultsFlowTests`, `StreamlineRulesV45Test`, `streamlineV45.test.tsx`, and updates to
`StreamlineReviewFlowTests`, `AccessControlSweepTests`, `StreamlineListPage.test.tsx`, `streamlineStages.test.tsx` and
`StreamlineReviewPage.test.tsx`.

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
