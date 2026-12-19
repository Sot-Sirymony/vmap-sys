# BRD detail – V38: Obstacle helpers

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V38 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Executive summary | The obstacle form already shows **"Who could help"** for six of the nine types (for example Knowledge → Mentor or expert). Partner, System and Other show nothing.<br>V38 makes help a first-class part of the plan:<br>1. **Helpers.** A new record: a person or a resource that can help remove an obstacle. Each helper has one **category** matching an obstacle type.<br>2. **Many helpers per obstacle.** An obstacle links to zero or more helpers. Each link has its own help status (To ask, Asked, Helping, Done).<br>4. **Every obstacle type has a "Who could help" label**, including Partner, System and Other.<br>**Category (sidebar label):** Mentor / Expert / Book / Course · **Obstacle type:** Knowledge · **Typical helpers:** A mentor, a subject expert, a book, a course, a guide<br>**Category (sidebar label):** Technical expert or trainer · **Obstacle type:** Skill · **Typical helpers:** A trainer, a technical expert, a practice course<br>**Category (sidebar label):** Delegate / Assistant · **Obstacle type:** Time · **Typical helpers:** An assistant, a colleague who takes a task, a paid service<br>**Category (sidebar label):** Financial partner or sponsor · **Obstacle type:** Money · **Typical helpers:** A sponsor, a grant, a lender, a donor<br>**Category (sidebar label):** Accountability partner · **Obstacle type:** Motivation · **Typical helpers:** A friend who checks in, a study group, a coach<br>**Category (sidebar label):** Partner · **Obstacle type:** Partner · **Typical helpers:** The partner the obstacle is about, a mediator, a shared contact<br>**Category (sidebar label):** Tool / Process / Rule / Access · **Obstacle type:** System · **Typical helpers:** Software, a checklist, a policy, a login or permission<br>**Category (sidebar label):** Advisor · **Obstacle type:** Decision · **Typical helpers:** An advisor, a decision-maker, a trusted peer<br>**Category (sidebar label):** Other · **Obstacle type:** Other · **Typical helpers:** Anything that fits no category above |

## 2. Project Background

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 1. Fit analysis | **Need:** Record books, courses, tools, access · **Today:** Free-text Solution field · **Gap:** Not listed, not reusable, not counted<br>**Need:** Right help for each obstacle type · **Today:** "Who could help" for 6 types · **Gap:** No label for Partner, System, Other; not stored<br>**Need:** See all help in one place · **Today:** Partners page (people only) · **Gap:** No view of help by category<br>**Need:** Know who still needs asking · **Today:** Partner status, per partner · **Gap:** No status per obstacle |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

3 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OHM-01` | Open obstacles with at least one helper · **Target:** Up from today's share with a Required Partner | Measuring the benefits | Target defined; result not recorded |
| `OHM-02` | Helpers that are not people (book, course, tool, process, rule, access) · **Target:** Above zero within a month | Measuring the benefits | Target defined; result not recorded |
| `OHM-03` | Obstacles resolved where a helper reached Helping or Done · **Target:** Watched; compared with obstacles with no helper | Measuring the benefits | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| Executive summary › Expected benefits | **#:** 1 · **Change:** Many helpers per obstacle · **Benefit to users:** The plan shows every help an obstacle needs, not only one person · **Benefit to the project:** Truer picture of what blocks progress<br>**#:** 2 · **Change:** Resources as helpers · **Benefit to users:** Books, courses, tools and access rights are recorded, not lost in notes · **Benefit to the project:** Matches the method's "partner/resource" step<br>**#:** 3 · **Change:** Categories by obstacle type · **Benefit to users:** The right kind of help is suggested for each obstacle · **Benefit to the project:** One mapping used by the form, AI help and reports<br>**#:** 4 · **Change:** Helpers pages · **Benefit to users:** See all your helpers in one place, and which obstacles each one helps · **Benefit to the project:** Shows which help is used most<br>**#:** 5 · **Change:** Help status per link · **Benefit to users:** Know who still needs asking and who is already helping · **Benefit to the project:** Follow-up becomes visible in reviews |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

12 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OH-FR-01` | Helper record with category, kind, name, details, link, optional partner, status (D-38-1) · **Priority:** Must | Functional requirements | Built |
| `OH-FR-02` | Helper CRUD API with archive, paging and per-category summary (§3) · **Priority:** Must | Functional requirements | Built |
| `OH-FR-03` | An obstacle links to 0 to 10 helpers with help status and note (D-38-3, BR-38-1, BR-38-2) · **Priority:** Must | Functional requirements | Built |
| `OH-FR-04` | Migration of existing required partners to helpers and links (D-38-5, BR-38-7) · **Priority:** Must | Functional requirements | Built |
| `OH-FR-05` | Obstacle form Helpers picker: suggested first, other helpers allowed, add inline (D-38-4) · **Priority:** Must | Functional requirements | Built |
| `OH-FR-06` | "Who could help" labels for all nine types, shared by form, AI helpers and reports (D-38-6) · **Priority:** Must | Functional requirements | Built |
| `OH-FR-08` | Helpers page per category with list, add, edit, archive, linked obstacles (D-38-8) · **Priority:** Must | Functional requirements | Built |
| `OH-FR-09` | People helpers link to partners; Write a message opens the Communication Builder (D-38-2) · **Priority:** Must | Functional requirements | Built |
| `OH-FR-10` | Match my helpers (D-38-10) · **Priority:** Should | Functional requirements | Built |
| `OH-FR-11` | Coach read-only view of helpers; admin never sees them (D-38-9) · **Priority:** Must | Functional requirements | Built |
| `OH-FR-12` | Excel Helpers and Obstacle Helpers sheets, export and import (§5) · **Priority:** Should | Functional requirements | Built |
| `OH-FR-13` | Helper counts on the obstacle list and Vision Map obstacle chips (§5) · **Priority:** Should | Functional requirements | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

7 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-38-1` | An obstacle has at most 10 helper links, and a helper is linked to the same obstacle only once (D-38-3) | 4. Business rules | Built |
| `BR-38-2` | A helper can only be linked to obstacles of the same user (CLAUDE.md rule 13) | 4. Business rules | Built |
| `BR-38-3` | Category never blocks a link; it only orders the choices (D-38-4) | 4. Business rules | Built |
| `BR-38-4` | An archived helper can't be newly linked. Existing links stay and show "(archived)" | 4. Business rules | Built |
| `BR-38-5` | Help status never gates the obstacle's status. Resolved and Accepted keep their V17 and FR-32 rules | 4. Business rules | Built |
| `BR-38-6` | Archiving a partner does not archive its helper; the helper shows the partner as archived | 4. Business rules | Built |
| `BR-38-7` | The migration keeps every existing obstacle–partner pairing as a helper link (D-38-5) | 4. Business rules | Built |

### 6.39 Decision register, V1 to V70 (current system only)

9 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-38-1` | **Helper record.** A helper belongs to one user and has: code (`H-001`), **category** (one of the nine obstacle types), **kind** (Person, Organization, Book, Course, Tool, Process, Rule, Access, Funding, Other), name, details, optional web link, optional linked **Partner**, status (Active, Archived), createdAt and updatedAt. Helpers are archived, never deleted (CLAUDE.md rule 12) | Decisions recorded by this BRD | In force |
| `D-38-2` | **People helpers and Partners.** A helper of kind Person or Organization may link to an existing Partner. When linked, the helper page offers **Write a message**, which opens the Communication Builder with that partner, so messages still belong to partners (CLAUDE.md). The Partners page and partner records do not change. The helper form can create the partner in the same step ("Also add as a partner") | Decisions recorded by this BRD | In force |
| `D-38-3` | **Many helpers per obstacle.** An obstacle links to 0 to 10 helpers. Each link stores a **help status** (To ask, Asked, Helping, Done; default To ask) and an optional short note (max 500 characters). The same helper may help many obstacles. The single **Required Partner** field is removed from the form and the API and replaced by this list | Decisions recorded by this BRD | In force |
| `D-38-4` | **Matching category first, any category allowed.** In the obstacle form, helpers whose category matches the obstacle's type are listed first, under "Suggested for &lt;type>". Helpers of other categories can still be chosen, under "Other helpers". The category is guidance, never a gate. Changing the obstacle's type keeps the links that are already chosen | Decisions recorded by this BRD | In force |
| `D-38-5` | **Existing data is kept.** A migration turns each obstacle's required partner into a link. For each user and each partner used as a required partner, one helper is created (kind Person, linked to that partner, name copied from the partner). Its category is the type of that partner's most recently updated obstacle. Each link is created with help status **Asked** if the partner's status is Contacted, Active, Waiting or Completed, otherwise To ask. The old `required_partner_id` column stays in the database, unused, until a later BRD removes it, so the change can be rolled back | Decisions recorded by this BRD | In force |
| `D-38-6` | **"Who could help" for all nine types.** The labels in the table above replace the six current labels in the form, AI helpers and reports. Partner, System and Other get labels for the first time. The Partner support type suggested when adding a partner from an obstacle stays as today for the six types that have one | Decisions recorded by this BRD | In force |
| `D-38-8` | **Helpers pages.** All nine pages share one page at `/helpers/{category}` (for example `/helpers/knowledge`). Each lists that category's active helpers: name, kind, linked partner, number of open obstacles they help, and help status counts. It offers Add, Edit, Archive, a filter for archived helpers, and a click-through to each linked obstacle. `/helpers` opens the first category | Decisions recorded by this BRD | In force |
| `D-38-9` | **Who sees helpers.** Helpers are plan data. They are scoped to their owner (CLAUDE.md rule 13). A coach reads the helpers and obstacle links of the participants they coach, never changes them (V9 D-6). An admin never sees them (V23 D-23-3) | Decisions recorded by this BRD | In force |
| `D-38-10` | **Match my helpers.** The "Match my partners" button becomes **Match my helpers**. It ranks the user's active helpers by category match first, then by those already helping other open obstacles, then by name. A partner that is not yet a helper is still offered, with "Add as helper" | Decisions recorded by this BRD | In force |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 2. Data model | New migration `V105__obstacle_helpers.sql`.<br>**Table:** `helpers` · **Columns:** id, code, user_id, category (obstacle type values), kind, name (220), details (2000), link_url (500), partner_id (nullable, FK partners), status, created_at, updated_at<br>**Table:** `obstacle_helpers` · **Columns:** id, obstacle_id (FK), helper_id (FK), help_status, note (500), created_at, updated_at; unique (obstacle_id, helper_id)<br>The data migration of D-38-5 runs in the same file. `obstacles.required_partner_id` is kept but no longer read or written. CLAUDE.md's Obstacle model and relationship lines are updated when the BRD is built. |
| 3. API | All under `/api/v1`, following the controller standard of BRD 33.<br>**Method and path:** `GET /helpers?category=&status=&page=` · **Purpose:** List the user's helpers (paged)<br>**Method and path:** `POST /helpers` · **Purpose:** Create a helper (optionally also a partner, D-38-2)<br>**Method and path:** `GET /helpers/{id}` · **Purpose:** One helper, with its linked obstacles<br>**Method and path:** `PUT /helpers/{id}` · **Purpose:** Edit<br>**Method and path:** `PATCH /helpers/{id}/status` · **Purpose:** Archive or restore<br>**Method and path:** `DELETE /helpers/{id}` · **Purpose:** Archive (soft delete)<br>**Method and path:** `GET /helpers/summary` · **Purpose:** Count of active helpers per category, for the sidebar and pages<br>**Method and path:** `GET /obstacles/helper-matches?obstacleId=&type=` · **Purpose:** Match my helpers (D-38-10); replaces `/obstacles/partner-matches`<br>**Method and path:** Obstacle create and update · **Purpose:** Request takes `helpers: [{ helperId, helpStatus, note }]`; response returns `helpers` with id, code, name, kind, category, helpStatus, note. `requiredPartnerId` is removed<br>Coach endpoints that already return a participant's obstacles also return their helper links (read-only). |
| 5. Pages and components | - **Obstacle list and the Vision Map obstacle chips**: show the number of helpers and how many are Helping or Done.<br>- **`HelpersPage`** (new, `/helpers/:category`) with **`HelperForm`** (new, `components/forms`).<br>- **`partnerSuggestion.ts`**, `HelpersStage`, `AiHelpersService`, `ReportText`: one shared category label list for all nine types (D-38-6).<br>- **Excel export and import**: a new **Helpers** sheet (ID, Code, Category, Kind, Name, Details, Link, Partner ID, Status) and an **Obstacle Helpers** sheet (Obstacle ID, Helper ID, Help Status, Note). Both have dropdowns on fixed-list columns, like the other sheets. Import links rows by ID or Code, as other sheets do.<br>- Khmer drafts for all new text (`km-review-v38.csv`). |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

5 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OH-NFR-01` | User scoping on every helper query and link; tests prove one user can't read or link another user's helper | Non-functional requirements | Built |
| `OH-NFR-02` | WCAG 2.2 AA: the helper picker is keyboard operable, chips have readable names, and help status is not shown by colour alone | Non-functional requirements | Built |
| `OH-NFR-04` | Khmer drafts for all new text in `km-review-v38.csv` | Non-functional requirements | Built |
| `OH-NFR-05` | Backend: `mvn verify` passes with coverage ≥ 94% and the SonarCloud new-code gate. Frontend: build and tests (`--testTimeout=20000`) pass | Non-functional requirements | Built |
| `OH-NFR-06` | The migration is tested on a copy of real-shaped data: same number of obstacle–partner pairings before and after | Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

10 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OHC-01` | On a Knowledge obstacle, I can link a mentor (person), a book and a course, each with its own help status | Acceptance criteria | Built; UAT result not recorded |
| `OHC-02` | Knowledge helpers are listed first under "Suggested for Knowledge"; I can still pick a System helper | Acceptance criteria | Built; UAT result not recorded |
| `OHC-03` | I can add a new helper from the obstacle form without leaving it; its category is preset to the obstacle's type | Acceptance criteria | Built; UAT result not recorded |
| `OHC-04` | Every obstacle that had a Required Partner before V38 shows that partner as a helper after the migration | Acceptance criteria | Built; UAT result not recorded |
| `OHC-06` | Each Helpers page lists only its category, shows open obstacle counts, and opens a linked obstacle | Acceptance criteria | Built; UAT result not recorded |
| `OHC-07` | A helper linked to a partner offers Write a message, which opens the Communication Builder with that partner | Acceptance criteria | Built; UAT result not recorded |
| `OHC-08` | Partner, System and Other obstacles show a "Who could help" label | Acceptance criteria | Built; UAT result not recorded |
| `OHC-09` | A coach sees a participant's helpers read-only; another participant and an admin can't | Acceptance criteria | Built; UAT result not recorded |
| `OHC-10` | Export has Helpers and Obstacle Helpers sheets; importing the export restores the links | Acceptance criteria | Built; UAT result not recorded |
| `OHC-11` | Builds, tests, coverage and the Sonar gate pass | Acceptance criteria | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Nov 29, 2026 |
| Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – Obstacle helpers addendum<br>**Item:** Version · **Value:** 38.0.0 – Draft<br>**Item:** Parent documents · **Value:** CLAUDE.md data model (Obstacle.requiredPartnerId, Partner) and partner rule "Suggest partner type based on obstacle", V17 (D-17-1 obstacles anchored to a step or task), BRD 28 (blocker analysis), BRD 34 and 36 (inner blockers), BRD 37 (sidebar groups, folding, D-37-1), V9 D-6 (coach read-only), V23 D-23-3 (admin never sees plan data)<br>**Item:** Business owner · **Value:** To be confirmed<br>**Item:** Product owner · **Value:** To be confirmed<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 38.0.0 (all phases built) · **Change:** All five phases implemented, 29 Nov 2026; Q-38-1 to Q-38-6 taken as proposed. Migration `V105__obstacle_helpers.sql`. Clarified during build: (1) **D-38-1:** a helper's Active/Archived status is the `archived` flag, with the usual Archive, Restore and Delete permanently (archived only) actions; there is no `PATCH /helpers/{id}/status`. (2) **D-38-3:** an obstacle request without `helpers` keeps the links as they are (block marking and the Excel obstacle rows rely on this); an empty list removes them all. (3) **D-38-5:** a partner with status Agreed also counts as Asked. (4) **D-38-9:** the coach sees each helper with its counts but not which obstacles it is on, because coaches do not see obstacles today. Helpers are also in the account export and are deleted with the account. (5) **D-38-10:** `/obstacles/helper-matches` is added; `/obstacles/partner-matches` is kept unchanged. Helpers already on the obstacle are left out of the matches. (6) **D-38-6:** in the AI Plan Builder, Partner and System risks keep a person's label (Advisor; Technical expert or trainer), because that suggestion creates a partner; Knowledge and Time use the new labels. (7) **OH-FR-12:** import ignores the Helpers sheet's Partner ID, because partners are not imported. (8) **OH-FR-13:** helper counts show on the obstacle list (new Helpers column) and the obstacle board. They are not on the Vision Map, which shows blocker counts rather than obstacle chips. (9) A Helpers page opens an obstacle with `/obstacles?edit={id}`. (10) 63 Khmer drafts are in `km-review-v38.csv` · **Author:** Dev |
| Implementation phases | Each phase is built in full, frontend and backend.<br>**Phase:** 1 · **Content:** Migration V105, `Helper` and `ObstacleHelper` entities, helper API, obstacle request and response change, data migration, coach read access (OH-FR-01 to 04, 11); tests<br>**Phase:** 2 · **Content:** Obstacle form Helpers picker, shared "Who could help" labels, Match my helpers, counts on the obstacle list and map (OH-FR-05, 06, 10, 13); tests<br>**Phase:** 4 · **Content:** Excel sheets (OH-FR-12); tests<br>**Phase:** 5 · **Content:** `km-review-v38.csv`, CHANGELOG, `UAT_V38.md`, user guide section "Getting help with obstacles (V38)", CLAUDE.md data model lines |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

6 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-38-1` | The sidebar goes from 20 links to 29 with nine Helpers pages, which BRD 37 had just cut. Should Helpers be one page with nine tabs instead? · **Proposed answer:** Nine pages as requested; the group starts folded (D-38-7), so the visible list stays short. Revisit after SBM-01 of BRD 37. **Answered by BRD 38.1.0:** one Helpers link and one page with a category filter | Open questions | Answered (see text) |
| `Q-38-2` | "Partner" as a helper category sits next to the **Partners** page under Do. Will people confuse them? · **Proposed answer:** Keep "Partner" as asked; the page subtitle explains "help with an obstacle about a partner". The Khmer reviewer checks the wording | Open questions | Proposed answer; product owner to confirm |
| `Q-38-3` | Should the Partners page move into the Helpers group? · **Proposed answer:** No in V38; partners are also used for Communication and reviews. Decide with Q-37-2 | Open questions | Proposed answer; product owner to confirm |
| `Q-38-4` | Should a helper be able to sit in more than one category (for example a mentor who is also an advisor)? · **Proposed answer:** No; one category keeps the pages clear. Add the same person twice, or link one helper across categories (D-38-4) | Open questions | Proposed answer; product owner to confirm |
| `Q-38-5` | Should help status "Done" suggest resolving the obstacle when all its helpers are Done? · **Proposed answer:** Yes, as a suggestion only, like CLAUDE.md rule 11; never automatic (BR-38-5) | Open questions | Proposed answer; product owner to confirm |
| `Q-38-6` | When should `required_partner_id` be dropped? · **Proposed answer:** In the first BRD after V38 UAT is signed off | Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
