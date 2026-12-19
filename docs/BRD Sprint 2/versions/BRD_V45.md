# BRD detail – V45: Streamline: prove the impact, follow the method more closely

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V45 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | Streamline is fully built: five ordered stages, AI help, undo, reminders and nudges (BRD 27, 30, 32). What it cannot do is **show that it works**. A review records before and after counts, but nothing sums them up across reviews, nothing records where a review was started from, and no one can see whether reviews actually make work faster.<br>The method itself is also followed more loosely than it should be in three places:<br>- **Stage 1** accepts a role or an organisation as the requirement owner ("Funding body"). The method asks for a named person.<br>- **Stage 2** shows the add-back hint only when *nothing* was brought back. The method's warning applies whenever fewer than about 1 in 10 cut items come back.<br>V45 fixes these with seven requirements, most of them small. It adds **no new AI and no new automation**. Following the method, V45 measures and simplifies before it automates anything else. |

## 2. Project Background

### Register of problem statements from the source BRDs

6 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | Impact cannot be shown to users or to the product owner · **Evidence:** No report sums reviews. `streamline_reviews` has no "started from" field, so SFM-05 (BRD 32) cannot be measured. SFM-01 to SFM-06 were defined but never computed | 3.1 Problems | Addressed by V45 |
| `P-02` | "Time saved" is not measured · **Evidence:** A review keeps estimated hours before and after, and the summary updates actual cycle time, but no fixed 90-day result is kept | 3.1 Problems | Addressed by V45 |
| `P-03` | Stage 1 allows unnamed owners · **Evidence:** Sources `ORGANISATION`, `MENTOR` and `PARTNER` accept any text, and AI drafts owners as roles by design (D-30-7) | 3.1 Problems | Addressed by V45 |
| `P-04` | The add-back warning almost never shows · **Evidence:** It shows only when zero items were brought back (D-27-5) | 3.1 Problems | Addressed by V45 |
| `P-05` | Automation can skip stages 1 to 4 · **Evidence:** `POST /task-repeat-rules` creates a rule outside a review. Only tests call it | 3.1 Problems | Addressed by V45 |
| `P-06` | Release work open for 2 to 3 weeks · **Evidence:** UAT for V27 and V32 has no results; no UAT for V30; Khmer files for V27, V30 and V32 are missing; Q-32-2 to Q-32-5 are built but not formally answered | 3.1 Problems | Addressed by V45 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state process | **Step:** Start a review · **Current state (V44):** From 6 entry points; the entry point is not recorded · **Future state (V45):** Same entry points; the entry point is saved as the review's **origin**<br>**Step:** 1. Question · **Current state (V44):** Owner can be a person, a role or an organisation · **Future state (V45):** For Partner, Mentor, Coach and Organisation sources, the owner must be a **named person**. A role-only owner is marked "Unnamed" and listed first in stage 2, with "Not sure" items<br>**Step:** 2. Delete · **Current state (V44):** Hint only when nothing was brought back · **Future state (V45):** Hint when fewer than 1 in 10 cut items came back, shown as counts<br>**Step:** 3. Simplify · **Current state (V44):** No change · **Future state (V45):** No change<br>**Step:** 4. Speed up · **Current state (V44):** Baseline and target cycle time · **Future state (V45):** No change. The 90-day result records the actual figure<br>**Step:** After completion · **Current state (V44):** Summary updates for 90 days, then nothing is kept · **Future state (V45):** At day 90, a **result snapshot** is saved and counted in the user's results and the aggregate report |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidate requirements that were questioned and **deleted** before drafting:<br>**Candidate:** Approval workflow for deletions · **Why it was deleted:** No named requester. VMS is personal; a coach is read-only by design (D-6), so there is no approver · **Can come back if:** A named sponsor asks for coach approval in cohorts<br>**Candidate:** Team or department Streamline · **Why it was deleted:** VMS has no shared team plans · **Can come back if:** Team plans are added to VMS<br>**Candidate:** Adoption features (onboarding tour, prompts) · **Why it was deleted:** No data shows where users drop off. Building them now would be automating before measuring · **Can come back if:** KPI-02 shows a drop-off stage after 30 days<br>**Candidate:** Link habits to stage 5 (gap G-01) · **Why it was deleted:** No user or owner asked for it · **Can come back if:** A user asks<br>**Candidate:** New AI features · **Why it was deleted:** AI help is already broad (BRD 30, 32); its value is not measured yet · **Can come back if:** KPI-01 to KPI-04 show reviews pay off<br>**Candidate:** Push notifications · **Why it was deleted:** VMS has no push channel · **Can come back if:** A mobile app exists<br>**Candidate:** Clear the Dashboard nudge cache sooner (G-04) · **Why it was deleted:** 10-minute lag on a weekly nudge has no user cost · **Can come back if:** –<br>Kept, but **simplified**: the aggregate report shows counts only, with no charts and no drill-down (§8, FR-45-05). |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

12 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | Show each user, and the product owner, what Streamline removed and whether work got faster · **Measured by:** KPI-01 to KPI-04 available within 30 days of release | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | Make every kept requirement traceable to a named person · **Measured by:** KPI-05 | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | Make sure automation happens only after stages 1 to 4 · **Measured by:** Zero repeat rules created outside a review (KPI-06) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | Close all Streamline release work so it can be signed off · **Measured by:** UAT signed, Khmer review done (KPI-07) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Reviews completed per active user per month · **Source:** `streamline_reviews` · **Proposed target (90 days after phase 1):** Baseline set; no target until known | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Share of started reviews reaching each stage (funnel) · **Source:** `current_stage`, status · **Proposed target (90 days after phase 1):** Stage 5 reach up 10 points vs baseline (SFM-04) | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | Net items removed per completed review (cut − brought back) · **Source:** Result snapshots · **Proposed target (90 days after phase 1):** Reported; no target | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | Share of reviews with data where actual median cycle time is below baseline · **Source:** Result snapshots · **Proposed target (90 days after phase 1):** At least 50% | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | Share of stage 1 items with a named owner (not Unnamed, not Not sure) · **Source:** `streamline_items` · **Proposed target (90 days after phase 1):** At least 80% | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | Repeat rules created outside a review · **Source:** Rule records with no review link · **Proposed target (90 days after phase 1):** 0 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | Streamline UAT cases with a recorded result; Khmer strings reviewed · **Source:** UAT script, km-review files · **Proposed target (90 days after phase 1):** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-08` | Share of completed reviews showing the add-back hint · **Source:** Summary · **Proposed target (90 days after phase 1):** Watched; above 70% may mean the 1-in-10 threshold is too strict | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | The baseline is unknown today. Phase 1 captures it over the first 30 days after release. Targets are relative to that baseline and are proposed for the product owner to confirm (Q-45-4). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - Record where each review was started from.<br>- A 90-day result snapshot for each completed review.<br>- A "Your Streamline results" card for the user.<br>- An aggregate Streamline report for the product owner, counts only.<br>- Named owner rule in stage 1.<br>- Add-back hint based on a 1-in-10 count.<br>- Remove the repeat rule create endpoint that skips the review.<br>- One Streamline UAT script, Khmer review files, formal answers to open questions. |
| 4. Scope › 4.2 Out of scope (removed under step 2, see §7.6) | - Approval workflow for deletions.<br>- Team or department-level Streamline.<br>- New AI features, or a change to the default AI model (Q-32-1 stays open).<br>- New automation types, push notifications, linking habits.<br>- Adoption features (onboarding, prompts) until the funnel data from BR-45-01 exists. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

8 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | All the assumptions in §1.1 | 12.1 Assumptions | Assumption recorded |
| `A-02` | Users can name a person for most requirements; organisations usually have a contact | 12.1 Assumptions | Assumption recorded |
| `A-03` | Estimated hours removed are an acceptable stand-in for time saved, if labelled honestly | 12.1 Assumptions | Assumption recorded |
| `A-04` | Counts with a minimum group size of 5 satisfy D-23-3 (admins never see plan data). Needs the product owner's confirmation (Q-45-3) | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | Migration V117 (next free number after V116) | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | A new permission for the Streamline report, under the BRD 23 permission model | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | A Khmer reviewer available for the V27 to V45 strings | 12.3 Dependencies | Dependency recorded |
| `DEP-04` | Enough tasks with start times. Tasks finished before V27 have none, so KPI-04 grows slowly | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

19 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-45-01` | Save `origin` (and `origin_rule` for rule candidates) when a review starts. Older reviews show "Not recorded" · **Maps to:** BR-45-01 · **MoSCoW:** Must | 8. Functional requirements | Built |
| `FR-45-02` | A daily job saves the 90-day result snapshot for each review completed 90 days earlier. Safe to run twice · **Maps to:** BR-45-02 · **MoSCoW:** Must | 8. Functional requirements | Built |
| `FR-45-03` | **Your Streamline results** card on the Streamline page: reviews completed, items cut (net of brought back), estimated hours removed, how many reviews got faster / slower / not enough data. Labelled "estimated hours removed", never "time saved" · **Maps to:** BR-45-02 · **MoSCoW:** Must | 8. Functional requirements | Built |
| `FR-45-04` | The same card, read-only, on the coach's participant page · **Maps to:** BR-45-02 · **MoSCoW:** Should | 8. Functional requirements | Built |
| `FR-45-05` | **Streamline report** for the product owner (a new permission, Q-45-3): reviews started by origin, share reaching each stage, share completed, totals from snapshots. Counts only, no titles, no user names; any group with fewer than 5 users is hidden · **Maps to:** BR-45-01, 02 · **MoSCoW:** Must | 8. Functional requirements | Built |
| `FR-45-06` | Stage 1: for sources Partner, Mentor, Coach and Organisation, the owner field asks for a person's name (partners can be picked). A box "This is a role, not a person" saves the owner as **Unnamed** · **Maps to:** BR-45-03 · **MoSCoW:** Must | 8. Functional requirements | Built |
| `FR-45-07` | Stage 2 lists Unnamed items first, together with Not sure items · **Maps to:** BR-45-03 · **MoSCoW:** Must | 8. Functional requirements | Built |
| `FR-45-08` | AI ANSWER drafts set the owner as a role marked **Name needed**; applying such a draft saves the item as Unnamed until the user enters a name · **Maps to:** BR-45-04 · **MoSCoW:** Must | 8. Functional requirements | Built |
| `FR-45-09` | Add-back hint when `brought back × 10 < cut`, worded with counts: "You cut 14 and brought back 0. If fewer than about 1 in 10 come back, you may be able to cut more." · **Maps to:** BR-45-05 · **MoSCoW:** Should | 8. Functional requirements | Built |
| `FR-45-10` | Remove `POST /api/v1/task-repeat-rules` (and its forwarded old path). Update the access sweep and flow tests to create rules through stage 5 · **Maps to:** BR-45-06 · **MoSCoW:** Must | 8. Functional requirements | Built |
| `FR-45-11` | `docs/UAT_STREAMLINE.md`: one script covering SRC, SAC, SFC and the V45 criteria · **Maps to:** BR-45-07 · **MoSCoW:** Must | 8. Functional requirements | Built |
| `FR-45-12` | Khmer review files for V27, V30, V32 and V45 strings (`km-review-v45.csv` includes the missing older strings) · **Maps to:** OBJ-04 · **MoSCoW:** Must | 8. Functional requirements | Built |
| `FR-45-13` | Excel export: Streamline sheet gains Origin and the 90-day result columns · **Maps to:** BR-45-01, 02 · **MoSCoW:** Could | 8. Functional requirements | Built |
| `US-45-01` | See my results (Planner). As a planner, I want to see what my Streamline reviews removed, so I know they are worth my time. | 10. User stories and acceptance criteria | Built |
| `US-45-02` | Know where reviews come from (Product owner). As the product owner, I want to see which entry points start reviews that get finished, so I know what to improve. | US-45-01 – See my results | Built |
| `US-45-03` | Name who asked (Planner). As a planner, I want each requirement tied to a real person, so I know whom to ask before I cut it. | US-45-02 – Know where reviews come from | Built |
| `US-45-04` | Know when I did not cut enough (Planner) | US-45-03 – Name who asked | Built |
| `US-45-05` | Automate only after review (Product owner) | US-45-04 – Know when I did not cut enough | Built |
| `US-45-06` | Sign off Streamline (Design reviewer) | US-45-05 – Automate only after review | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

7 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-45-03` | Every item kept after stage 1 has a **named person** as its requirement owner, or "Me". Roles and organisations alone are not enough. A role-only owner is allowed but marked **Unnamed** and treated like "Not sure" in stage 2 · **Owner (requested by):** Product owner · **Value:** Matches the method; makes "who asked?" answerable | 7.1 Step 1 – Question every requirement | Built |
| `BR-45-04` | The AI still never sees or proposes names of people (D-30-3). An AI-drafted owner is a role marked **Name needed**, which the user replaces · **Owner (requested by):** Product owner (privacy rule, BRD 9) · **Value:** Keeps the privacy rule while meeting BR-45-03 | 7.1 Step 1 – Question every requirement | Built |
| `BR-45-05` | When a completed review cut items and fewer than 1 in 10 came back, the summary shows the add-back hint. It is still a **hint, not a rule**, and still a count, never a percentage (D-27-5, Q-27-7 kept) · **Owner:** Product owner (reopens D-27-5, Q-45-2) · **Value:** Makes the method's warning visible when it applies | 7.2 Step 2 – Delete | Built |
| `BR-45-06` | Remove `POST /task-repeat-rules`. Repeat rules are created only by a stage 5 decision. Listing, editing and stopping rules stay · **Owner:** Dev (found in code check) · **Value:** One less path to maintain; enforces "automate last" | 7.3 Step 3 – Simplify (applied to Streamline itself) | Built |
| `BR-45-07` | One UAT script for all of Streamline (V27, V30, V32, V45) instead of three partial ones · **Owner:** Design reviewer · **Value:** Lets the feature be signed off once | 7.3 Step 3 – Simplify (applied to Streamline itself) | Built |
| `BR-45-01` | Record each review's **origin**: plan menu (goal, step, Vision Map), rule candidate (with rule), AI pick, nudge, monthly review · **Owner:** Product owner · **Value:** Shows which entry points work (fixes SFM-05) | 7.4 Step 4 – Accelerate cycle time (measure it) | Built |
| `BR-45-02` | At 90 days after completion, save a **result snapshot**: items cut, brought back, net removed; estimated hours removed; baseline vs actual median cycle time (only with at least 3 finished tasks); automations still active · **Owner:** Product owner · **Value:** Turns "faster" into a fixed, comparable number | 7.4 Step 4 – Accelerate cycle time (measure it) | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | Requirement IDs use the `BR-45-nn` form, because `BR-1` to `BR-14` are already the core rules in CLAUDE.md. |
| 7. Business requirements › 7.5 Step 5 – Automate | No new automation in V45. BR-45-06 is a *restriction* on automation. The 90-day snapshot is a scheduled job that records figures. It does not act on the plan. |
| 8. Functional requirements | **Data change:** migration `V117`: `streamline_reviews.origin`, `origin_rule`; new table `streamline_review_results` (review id, user id, snapshot date, cut, brought back, hours removed, baseline and actual median cycle days, finished task count, active automations). `streamline_items.owner_unnamed` (boolean). |
| Build notes | Built 12 Dec 2026, all three phases, backend and frontend together.<br>**Area:** Data (V117) · **What was built:** `streamline_reviews.origin` and `origin_rule`; `streamline_items.owner_unnamed`; `streamline_review_results` (one row per completed review, fixed at 90 days); `VIEW_STREAMLINE_REPORT` given to ADMIN<br>**Area:** Phase 1 · **What was built:** Every entry point sends its origin (goal or step menus and Vision Map: PLAN; suggestion cards: RULE with the rule; AI picks: AI_PICK; dashboard nudge: NUDGE; Reviews page: MONTHLY_REVIEW). `StreamlineResultJob` (daily, 03:17) snapshots results; `GET /api/v1/streamline-results`, the coach's `/api/v1/coach/participants/{id}/streamline-results`, and `GET /api/v1/admin/streamline-report` (minimum group 5). Results card on the Streamline page and the coach's participant page; report card for permission holders. Excel: Started From, Owner Unnamed, Result at 90 Days<br>**Area:** Phase 3 · **What was built:** [`UAT_STREAMLINE.md`](UAT_STREAMLINE.md), [`km-review-v45.csv`](km-review-v45.csv) (V45 plus older Streamline strings), user guide, API, CHANGELOG<br>Decisions taken as proposed: Q-45-2 (hint below 1 in 10, still counts), Q-45-3 (new permission, given to ADMIN; group minimum 5), Q-45-5 (flag, do not block), Q-45-6 (Q-32-2 to Q-32-5 confirmed as built). Still open: Q-45-1, Q-45-4, Q-45-7.<br>Tests: `StreamlineResultsFlowTests`, `StreamlineRulesV45Test`, `streamlineV45.test.tsx`, and updates to `StreamlineReviewFlowTests`, `AccessControlSweepTests`, `StreamlineListPage.test.tsx`, `streamlineStages.test.tsx` and `StreamlineReviewPage.test.tsx`. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-45-01` | **Area:** Performance · **Requirement:** The results card loads in under 1 s for a user with 100 completed reviews. The aggregate report loads in under 3 s for 10,000 reviews | 9. Non-functional requirements | Built |
| `NFR-45-02` | **Area:** Performance · **Requirement:** The snapshot job processes 1,000 reviews in under 1 minute and is idempotent | 9. Non-functional requirements | Built |
| `NFR-45-03` | **Area:** Security · **Requirement:** All new user endpoints are user-scoped; another user's data answers 404 and is logged (SR-NFR-01). The access sweep covers them | 9. Non-functional requirements | Built |
| `NFR-45-04` | **Area:** Privacy · **Requirement:** The aggregate report contains no plan text, codes or user identities, and hides groups under 5 users (D-23-3). Owner names are never sent to AI or stored in saved suggestions (D-30-3, D-32-2) | 9. Non-functional requirements | Built |
| `NFR-45-05` | **Area:** Usability · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer; no clipping at 360 px. The Unnamed marker is text, not colour only | 9. Non-functional requirements | Built |
| `NFR-45-06` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests and the SonarQube gate pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

12 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-45-01` | **Given:** I completed a review 90 days ago that cut 6 items and brought back 1 · **When:** The daily job runs · **Then:** My results card shows 1 review completed and 5 items cut (net) | US-45-01 – See my results | Built; UAT result not recorded |
| `AC-45-02` | **Given:** That review's step has fewer than 3 tasks finished with a start time · **When:** I open the results card · **Then:** The review is counted under "Not enough data", not faster or slower | US-45-01 – See my results | Built; UAT result not recorded |
| `AC-45-03` | **Given:** A user starts a review from the weekly nudge · **When:** The review is saved · **Then:** Its origin is NUDGE | US-45-02 – Know where reviews come from | Built; UAT result not recorded |
| `AC-45-04` | **Given:** Only 3 users started reviews from AI picks this month · **When:** I open the Streamline report · **Then:** The AI pick row is hidden as "Fewer than 5 users" | US-45-02 – Know where reviews come from | Built; UAT result not recorded |
| `AC-45-05` | **Given:** I hold the report permission but not plan access · **When:** I open the report · **Then:** I see counts only, with no titles, codes or names | US-45-02 – Know where reviews come from | Built; UAT result not recorded |
| `AC-45-06` | **Given:** An item's source is Organisation · **When:** I tick "This is a role, not a person" · **Then:** The item is saved as Unnamed and appears first in stage 2 | US-45-03 – Name who asked | Built; UAT result not recorded |
| `AC-45-07` | **Given:** The AI drafts an owner "Funding body" · **When:** I apply the draft without changing it · **Then:** The item is Unnamed and shows "Name needed"; no name was sent to the AI | US-45-03 – Name who asked | Built; UAT result not recorded |
| `AC-45-08` | **Given:** I cut 14 items and brought back 1 · **When:** I view the summary · **Then:** The hint shows, with the counts 14 and 1 | US-45-04 – Know when I did not cut enough | Built; UAT result not recorded |
| `AC-45-09` | **Given:** I cut 10 items and brought back 1 · **When:** I view the summary · **Then:** No hint shows | US-45-04 – Know when I did not cut enough | Built; UAT result not recorded |
| `AC-45-10` | **Given:** Any signed-in user · **When:** They send `POST /api/v1/task-repeat-rules` · **Then:** The answer is 405 (method not allowed) and no rule is created | US-45-05 – Automate only after review | Built; UAT result not recorded |
| `AC-45-11` | **Given:** A review at stage 5 · **When:** I choose Repeat weekly for a task · **Then:** A rule is created, as today | US-45-05 – Automate only after review | Built; UAT result not recorded |
| `AC-45-12` | **Given:** `UAT_STREAMLINE.md` · **When:** Every case is run · **Then:** Each case has a recorded result and the reviewer signs | US-45-06 – Sign off Streamline | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 12, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – Streamline improvements<br>**Item:** Version · **Value:** 45.0.0 – Built (awaiting UAT, Khmer review and sign-off)<br>**Item:** Date · **Value:** 12 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (see Q-45-1)<br>**Item:** Parent documents · **Value:** [Streamline consolidated BRD](VMS_BRD_Streamline_Consolidated.md) (BRD 27, 30 and 32 as built), BRD 9 (AI consent and limits; D-6 coach access), BRD 23 (D-23-3 admins never see plan data), BRD 44 (current release)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 45.0.0 · **Change:** First draft. Changes from V44: V44 did not touch Streamline (its last change was V32, 25 Nov 2026). V45 adds impact measurement, a stricter "named owner" in stage 1, a clearer add-back hint, closes the one path that lets automation skip the stage order, and closes the release work left open since V27 to V32 · **Author:** BA<br>**Version:** 45.0.0 (built) · **Change:** All three phases built, frontend and backend, 12 Dec 2026, taking the proposed answers to Q-45-2, Q-45-3, Q-45-5 and Q-45-6. Q-45-1 (named product owner), Q-45-4 (KPI targets) and Q-45-7 (Haiku default) stay open. See Build notes · **Author:** Claude Code |
| 1. Document control › 1.1 Assumptions about the brief | The brief had placeholders that were not filled in. Each gap is listed here with the assumption used. Please correct any that are wrong.<br>**Gap in the brief:** What Streamline does today · **Assumption used:** Taken from the code at `f5f3d12` and the consolidated BRD: a five-stage review on one goal or one step of a user's own plan<br>**Gap in the brief:** Main users · **Assumption used:** Not team leads, operations or HR. VMS is a **personal** planning tool. Users are individual planners. Coaches read their participants' reviews (read-only). Admins manage AI settings but never see plan data<br>**Gap in the brief:** Known problems / user feedback · **Assumption used:** **No user feedback was provided.** The problems in §3 come from the code, the open items in the source BRDs and the repository, not from users<br>**Gap in the brief:** Current metrics · **Assumption used:** **Unknown.** No report computes Streamline usage or impact today, and the repository has no production data. BR-45-01 makes measurement the first deliverable<br>**Gap in the brief:** Focus · **Assumption used:** Chosen from the evidence: (1) measure impact, (2) follow the method more closely (named owner, add-back, automation last), (3) finish open release work. Adoption is measured first and improved later (§7.6). An approval workflow was considered and removed (§7.6)<br>**Gap in the brief:** "Bureaucracy" framing · **Assumption used:** In VMS, the "process" being streamlined is a user's own goal or step. "Department" maps to the requirement source `ORGANISATION`<br>The method credit stays in BRDs and the user guide only. The app does not show Elon Musk's name (D-27-11, unchanged). |
| Implementation phases | Each phase builds backend and frontend together.<br>**Phase:** 1 · **Content:** Origin, result snapshot job, results card, coach card, aggregate report (FR-45-01 to 05, 13) · **Why this order:** Measure first, so the baseline exists before the method changes<br>**Phase:** 2 · **Content:** Named owner, Unnamed ordering, AI "Name needed", add-back hint, remove the create endpoint (FR-45-06 to 10) · **Why this order:** Changes that the phase 1 data will show the effect of<br>**Phase:** 3 · **Content:** `UAT_STREAMLINE.md`, Khmer files, user guide, CHANGELOG, API docs (FR-45-11, 12) · **Why this order:** Release close-out |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

5 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | The named owner rule makes stage 1 slower, so fewer reviews finish · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** Unnamed is allowed (a flag, not a block); watch KPI-02 for a stage 1 drop | 12.4 Risks | Risk recorded in V45 |
| `R-02` | Users type real names, raising privacy concerns · **Likelihood:** Low · **Impact:** Medium · **Mitigation:** Names stay in the user's own plan; never sent to AI, never in the aggregate report, deleted with the account | 12.4 Risks | Risk recorded in V45 |
| `R-03` | The 1-in-10 hint feels like nagging · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Hint only; KPI-08 watched | 12.4 Risks | Risk recorded in V45 |
| `R-04` | Removing `POST /task-repeat-rules` breaks an outside client · **Likelihood:** Low · **Impact:** Low · **Mitigation:** No screen uses it. Announce it in the CHANGELOG and API docs | 12.4 Risks | Risk recorded in V45 |
| `R-05` | Small user numbers make the aggregate report mostly hidden · **Likelihood:** High (early) · **Impact:** Low · **Mitigation:** Show the total even when breakdowns are hidden | 12.4 Risks | Risk recorded in V45 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - Tech stack, archive-not-delete (BR-12) and user scoping (BR-13, BR-14) as in CLAUDE.md.<br>- AI rules from BRD 9 and D-30-3: consent, limits, no names to AI.<br>- No Elon Musk name in the app (D-27-11).<br>- Hard stage lock (D-27-3) stays. |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the feature · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope; reads the aggregate report · **Named person:** To be named (Q-45-1)<br>**Role:** Design reviewer · **Interest:** Screens, accessibility · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev<br>Under this BRD's own rule (BR-45-03), a requirement without a named requester is not approved. The names above must be filled in before sign-off. |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **Planner** (main user) – an individual with a few active goals, some with many steps · **Goal:** Spend less time on work that does not matter · **What V45 gives them:** Results card: what was cut, hours removed, faster or not<br>**Persona:** **Coach** – reads participants' plans (read-only, D-6) · **Goal:** See whether a participant's reviews helped · **What V45 gives them:** The same results card, read-only, on the participant page<br>**Persona:** **Product owner** · **Goal:** Decide whether to invest more in Streamline · **What V45 gives them:** Aggregate report: reviews started, finished, where from, results. No plan data (D-23-3)<br>**Persona:** **Admin** · **Goal:** Manage AI settings · **What V45 gives them:** No change |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

7 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-45-1` | Who is the named product owner and sponsor for V45? · **Proposed answer:** Needed before sign-off (BR-45-03 applied to this BRD) | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-45-2` | May V45 reopen D-27-5 so the hint shows below 1 in 10 brought back, not only at zero? · **Proposed answer:** Yes, still a hint and still counts (Q-27-7 kept) | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-45-3` | Who may see the aggregate report, and is a minimum group of 5 enough under D-23-3? · **Proposed answer:** A new "View Streamline report" permission, given to the product owner role; group minimum 5 | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-45-4` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the 30-day baseline | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-45-5` | Should stage 1 **block** completion while any item is Unnamed, instead of flagging it? · **Proposed answer:** No. Flag first; reconsider if KPI-05 stays below 80% | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-45-6` | Q-32-2 to Q-32-5 are built as proposed (24-hour undo, nudges on by default, Draft all from any stage, 90-day dismissal). Confirm formally? · **Proposed answer:** Yes, as built | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-45-7` | Q-32-1: default the Streamline model to Haiku? · **Proposed answer:** Still pending the UAT comparison; not part of V45 | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
