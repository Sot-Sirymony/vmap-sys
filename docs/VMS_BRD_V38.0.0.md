# BRD – Obstacle helpers

Nov 29, 2026

## Document control

This is draft 38.0.0. It keeps every requirement in BRD 37.0.0 and the earlier BRDs, except that the obstacle's single
**Required Partner** is replaced by a list of **helpers** (D-38-3). It lets one obstacle connect to several helpers.
Each helper sits in a category that matches one of the nine obstacle types. The sidebar gets a **Helpers** group with
one page per category.

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Obstacle helpers addendum |
| Version | 38.0.0 – Draft |
| Parent documents | CLAUDE.md data model (Obstacle.requiredPartnerId, Partner) and partner rule "Suggest partner type based on obstacle", V17 (D-17-1 obstacles anchored to a step or task), BRD 28 (blocker analysis), BRD 34 and 36 (inner blockers), BRD 37 (sidebar groups, folding, D-37-1), V9 D-6 (coach read-only), V23 D-23-3 (admin never sees plan data) |
| Business owner | To be confirmed |
| Product owner | To be confirmed |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 38.0.0 | First draft, from the product owner's request of 29 Nov 2026: an obstacle should connect to several "Obstacle helpers" grouped by obstacle type, with a Helpers group in the sidebar | BA |
| 38.0.0 (all phases built) | All five phases implemented, 29 Nov 2026; Q-38-1 to Q-38-6 taken as proposed. Migration `V105__obstacle_helpers.sql`. Clarified during build: (1) **D-38-1:** a helper's Active/Archived status is the `archived` flag, with the usual Archive, Restore and Delete permanently (archived only) actions; there is no `PATCH /helpers/{id}/status`. (2) **D-38-3:** an obstacle request without `helpers` keeps the links as they are (block marking and the Excel obstacle rows rely on this); an empty list removes them all. (3) **D-38-5:** a partner with status Agreed also counts as Asked. (4) **D-38-9:** the coach sees each helper with its counts but not which obstacles it is on, because coaches do not see obstacles today. Helpers are also in the account export and are deleted with the account. (5) **D-38-10:** `/obstacles/helper-matches` is added; `/obstacles/partner-matches` is kept unchanged. Helpers already on the obstacle are left out of the matches. (6) **D-38-6:** in the AI Plan Builder, Partner and System risks keep a person's label (Advisor; Technical expert or trainer), because that suggestion creates a partner; Knowledge and Time use the new labels. (7) **OH-FR-12:** import ignores the Helpers sheet's Partner ID, because partners are not imported. (8) **OH-FR-13:** helper counts show on the obstacle list (new Helpers column) and the obstacle board. They are not on the Vision Map, which shows blocker counts rather than obstacle chips. (9) A Helpers page opens an obstacle with `/obstacles?edit={id}`. (10) 63 Khmer drafts are in `km-review-v38.csv` | Dev |

---

## Executive summary

Today an obstacle has one optional **Required Partner**, and that partner must be a person on the Partners page. Real
obstacles often need more than one kind of help. For example, "I can't analyse my survey data" may need a statistics
course, a trainer and two free evenings. Many of these helps are not people at all: a book, a course, a tool, a process,
a rule or an access right.

The obstacle form already shows **"Who could help"** for six of the nine types (for example Knowledge → Mentor or
expert). Partner, System and Other show nothing.

V38 makes help a first-class part of the plan:

1. **Helpers.** A new record: a person or a resource that can help remove an obstacle. Each helper has one **category**
   matching an obstacle type.
2. **Many helpers per obstacle.** An obstacle links to zero or more helpers. Each link has its own help status (To ask,
   Asked, Helping, Done).
3. **Helpers group in the sidebar** with nine pages, one per category.
4. **Every obstacle type has a "Who could help" label**, including Partner, System and Other.

| Category (sidebar label) | Obstacle type | Typical helpers |
| --- | --- | --- |
| Mentor / Expert / Book / Course | Knowledge | A mentor, a subject expert, a book, a course, a guide |
| Technical expert or trainer | Skill | A trainer, a technical expert, a practice course |
| Delegate / Assistant | Time | An assistant, a colleague who takes a task, a paid service |
| Financial partner or sponsor | Money | A sponsor, a grant, a lender, a donor |
| Accountability partner | Motivation | A friend who checks in, a study group, a coach |
| Partner | Partner | The partner the obstacle is about, a mediator, a shared contact |
| Tool / Process / Rule / Access | System | Software, a checklist, a policy, a login or permission |
| Advisor | Decision | An advisor, a decision-maker, a trusted peer |
| Other | Other | Anything that fits no category above |

### Expected benefits

| # | Change | Benefit to users | Benefit to the project |
| --- | --- | --- | --- |
| 1 | Many helpers per obstacle | The plan shows every help an obstacle needs, not only one person | Truer picture of what blocks progress |
| 2 | Resources as helpers | Books, courses, tools and access rights are recorded, not lost in notes | Matches the method's "partner/resource" step |
| 3 | Categories by obstacle type | The right kind of help is suggested for each obstacle | One mapping used by the form, AI help and reports |
| 4 | Helpers pages | See all your helpers in one place, and which obstacles each one helps | Shows which help is used most |
| 5 | Help status per link | Know who still needs asking and who is already helping | Follow-up becomes visible in reviews |

---

## Decisions recorded by this BRD

| ID | Decision |
| --- | --- |
| D-38-1 | **Helper record.** A helper belongs to one user and has: code (`H-001`), **category** (one of the nine obstacle types), **kind** (Person, Organization, Book, Course, Tool, Process, Rule, Access, Funding, Other), name, details, optional web link, optional linked **Partner**, status (Active, Archived), createdAt and updatedAt. Helpers are archived, never deleted (CLAUDE.md rule 12) |
| D-38-2 | **People helpers and Partners.** A helper of kind Person or Organization may link to an existing Partner. When linked, the helper page offers **Write a message**, which opens the Communication Builder with that partner, so messages still belong to partners (CLAUDE.md). The Partners page and partner records do not change. The helper form can create the partner in the same step ("Also add as a partner") |
| D-38-3 | **Many helpers per obstacle.** An obstacle links to 0 to 10 helpers. Each link stores a **help status** (To ask, Asked, Helping, Done; default To ask) and an optional short note (max 500 characters). The same helper may help many obstacles. The single **Required Partner** field is removed from the form and the API and replaced by this list |
| D-38-4 | **Matching category first, any category allowed.** In the obstacle form, helpers whose category matches the obstacle's type are listed first, under "Suggested for <type>". Helpers of other categories can still be chosen, under "Other helpers". The category is guidance, never a gate. Changing the obstacle's type keeps the links that are already chosen |
| D-38-5 | **Existing data is kept.** A migration turns each obstacle's required partner into a link. For each user and each partner used as a required partner, one helper is created (kind Person, linked to that partner, name copied from the partner). Its category is the type of that partner's most recently updated obstacle. Each link is created with help status **Asked** if the partner's status is Contacted, Active, Waiting or Completed, otherwise To ask. The old `required_partner_id` column stays in the database, unused, until a later BRD removes it, so the change can be rolled back |
| D-38-6 | **"Who could help" for all nine types.** The labels in the table above replace the six current labels in the form, AI helpers and reports. Partner, System and Other get labels for the first time. The Partner support type suggested when adding a partner from an obstacle stays as today for the six types that have one |
| D-38-7 | **Helpers sidebar group.** A new group **Helpers** sits after **Do** (Home, Plan, Do, Helpers, Review, Know yourself, Admin). It holds the nine category pages in the order of the table above. It folds like every other group (D-37-2) and starts folded unless a helpers page is open. In the collapsed icon sidebar each category has its own icon |
| D-38-8 | **Helpers pages.** All nine pages share one page at `/helpers/{category}` (for example `/helpers/knowledge`). Each lists that category's active helpers: name, kind, linked partner, number of open obstacles they help, and help status counts. It offers Add, Edit, Archive, a filter for archived helpers, and a click-through to each linked obstacle. `/helpers` opens the first category |
| D-38-9 | **Who sees helpers.** Helpers are plan data. They are scoped to their owner (CLAUDE.md rule 13). A coach reads the helpers and obstacle links of the participants they coach, never changes them (V9 D-6). An admin never sees them (V23 D-23-3) |
| D-38-10 | **Match my helpers.** The "Match my partners" button becomes **Match my helpers**. It ranks the user's active helpers by category match first, then by those already helping other open obstacles, then by name. A partner that is not yet a helper is still offered, with "Add as helper" |

---

## 1. Fit analysis

| Need | Today | Gap |
| --- | --- | --- |
| Several kinds of help for one obstacle | One Required Partner | Only one, and only a person |
| Record books, courses, tools, access | Free-text Solution field | Not listed, not reusable, not counted |
| Right help for each obstacle type | "Who could help" for 6 types | No label for Partner, System, Other; not stored |
| See all help in one place | Partners page (people only) | No view of help by category |
| Know who still needs asking | Partner status, per partner | No status per obstacle |

---

## 2. Data model

New migration `V105__obstacle_helpers.sql`.

| Table | Columns |
| --- | --- |
| `helpers` | id, code, user_id, category (obstacle type values), kind, name (220), details (2000), link_url (500), partner_id (nullable, FK partners), status, created_at, updated_at |
| `obstacle_helpers` | id, obstacle_id (FK), helper_id (FK), help_status, note (500), created_at, updated_at; unique (obstacle_id, helper_id) |

The data migration of D-38-5 runs in the same file. `obstacles.required_partner_id` is kept but no longer read or
written. CLAUDE.md's Obstacle model and relationship lines are updated when the BRD is built.

## 3. API

All under `/api/v1`, following the controller standard of BRD 33.

| Method and path | Purpose |
| --- | --- |
| `GET /helpers?category=&status=&page=` | List the user's helpers (paged) |
| `POST /helpers` | Create a helper (optionally also a partner, D-38-2) |
| `GET /helpers/{id}` | One helper, with its linked obstacles |
| `PUT /helpers/{id}` | Edit |
| `PATCH /helpers/{id}/status` | Archive or restore |
| `DELETE /helpers/{id}` | Archive (soft delete) |
| `GET /helpers/summary` | Count of active helpers per category, for the sidebar and pages |
| `GET /obstacles/helper-matches?obstacleId=&type=` | Match my helpers (D-38-10); replaces `/obstacles/partner-matches` |
| Obstacle create and update | Request takes `helpers: [{ helperId, helpStatus, note }]`; response returns `helpers` with id, code, name, kind, category, helpStatus, note. `requiredPartnerId` is removed |

Coach endpoints that already return a participant's obstacles also return their helper links (read-only).

## 4. Business rules

| ID | Rule |
| --- | --- |
| BR-38-1 | An obstacle has at most 10 helper links, and a helper is linked to the same obstacle only once (D-38-3) |
| BR-38-2 | A helper can only be linked to obstacles of the same user (CLAUDE.md rule 13) |
| BR-38-3 | Category never blocks a link; it only orders the choices (D-38-4) |
| BR-38-4 | An archived helper can't be newly linked. Existing links stay and show "(archived)" |
| BR-38-5 | Help status never gates the obstacle's status. Resolved and Accepted keep their V17 and FR-32 rules |
| BR-38-6 | Archiving a partner does not archive its helper; the helper shows the partner as archived |
| BR-38-7 | The migration keeps every existing obstacle–partner pairing as a helper link (D-38-5) |

## 5. Pages and components

- **Obstacle form** (`ObstaclesPage`, `ObstacleHelpers`): the **Required Partner** select becomes a **Helpers**
  picker. It shows chips with help status, groups "Suggested for <type>" and "Other helpers", and has **Add a new
  helper** inline, with the category preset to the obstacle's type. "Who could help" uses the new labels.
- **Obstacle list and the Vision Map obstacle chips**: show the number of helpers and how many are Helping or Done.
- **`HelpersPage`** (new, `/helpers/:category`) with **`HelperForm`** (new, `components/forms`).
- **`nav-items.ts`**: the Helpers group (D-38-7); every category page in the full destination list, so header titles
  and the command palette find them.
- **`partnerSuggestion.ts`**, `HelpersStage`, `AiHelpersService`, `ReportText`: one shared category label list for all
  nine types (D-38-6).
- **Excel export and import**: a new **Helpers** sheet (ID, Code, Category, Kind, Name, Details, Link, Partner ID,
  Status) and an **Obstacle Helpers** sheet (Obstacle ID, Helper ID, Help Status, Note). Both have dropdowns on fixed-list
  columns, like the other sheets. Import links rows by ID or Code, as other sheets do.
- Khmer drafts for all new text (`km-review-v38.csv`).

---

## Functional requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| OH-FR-01 | Helper record with category, kind, name, details, link, optional partner, status (D-38-1) | Must |
| OH-FR-02 | Helper CRUD API with archive, paging and per-category summary (§3) | Must |
| OH-FR-03 | An obstacle links to 0 to 10 helpers with help status and note (D-38-3, BR-38-1, BR-38-2) | Must |
| OH-FR-04 | Migration of existing required partners to helpers and links (D-38-5, BR-38-7) | Must |
| OH-FR-05 | Obstacle form Helpers picker: suggested first, other helpers allowed, add inline (D-38-4) | Must |
| OH-FR-06 | "Who could help" labels for all nine types, shared by form, AI helpers and reports (D-38-6) | Must |
| OH-FR-07 | Helpers sidebar group with nine category pages, folding, icons (D-38-7) | Must |
| OH-FR-08 | Helpers page per category with list, add, edit, archive, linked obstacles (D-38-8) | Must |
| OH-FR-09 | People helpers link to partners; Write a message opens the Communication Builder (D-38-2) | Must |
| OH-FR-10 | Match my helpers (D-38-10) | Should |
| OH-FR-11 | Coach read-only view of helpers; admin never sees them (D-38-9) | Must |
| OH-FR-12 | Excel Helpers and Obstacle Helpers sheets, export and import (§5) | Should |
| OH-FR-13 | Helper counts on the obstacle list and Vision Map obstacle chips (§5) | Should |

## Non-functional requirements

| ID | Requirement |
| --- | --- |
| OH-NFR-01 | User scoping on every helper query and link; tests prove one user can't read or link another user's helper |
| OH-NFR-02 | WCAG 2.2 AA: the helper picker is keyboard operable, chips have readable names, and help status is not shown by colour alone |
| OH-NFR-03 | Works at 360px: long category names wrap in the sidebar and the mobile drawer; the picker fits the form |
| OH-NFR-04 | Khmer drafts for all new text in `km-review-v38.csv` |
| OH-NFR-05 | Backend: `mvn verify` passes with coverage ≥ 94% and the SonarCloud new-code gate. Frontend: build and tests (`--testTimeout=20000`) pass |
| OH-NFR-06 | The migration is tested on a copy of real-shaped data: same number of obstacle–partner pairings before and after |

## Implementation phases

Each phase is built in full, frontend and backend.

| Phase | Content |
| --- | --- |
| 1 | Migration V105, `Helper` and `ObstacleHelper` entities, helper API, obstacle request and response change, data migration, coach read access (OH-FR-01 to 04, 11); tests |
| 2 | Obstacle form Helpers picker, shared "Who could help" labels, Match my helpers, counts on the obstacle list and map (OH-FR-05, 06, 10, 13); tests |
| 3 | Helpers sidebar group and Helpers pages, Write a message (OH-FR-07 to 09); tests |
| 4 | Excel sheets (OH-FR-12); tests |
| 5 | `km-review-v38.csv`, CHANGELOG, `UAT_V38.md`, user guide section "Getting help with obstacles (V38)", CLAUDE.md data model lines |

## Acceptance criteria

| ID | Criterion |
| --- | --- |
| OHC-01 | On a Knowledge obstacle, I can link a mentor (person), a book and a course, each with its own help status |
| OHC-02 | Knowledge helpers are listed first under "Suggested for Knowledge"; I can still pick a System helper |
| OHC-03 | I can add a new helper from the obstacle form without leaving it; its category is preset to the obstacle's type |
| OHC-04 | Every obstacle that had a Required Partner before V38 shows that partner as a helper after the migration |
| OHC-05 | The sidebar shows Helpers after Do with the nine pages in order; opening one unfolds the group |
| OHC-06 | Each Helpers page lists only its category, shows open obstacle counts, and opens a linked obstacle |
| OHC-07 | A helper linked to a partner offers Write a message, which opens the Communication Builder with that partner |
| OHC-08 | Partner, System and Other obstacles show a "Who could help" label |
| OHC-09 | A coach sees a participant's helpers read-only; another participant and an admin can't |
| OHC-10 | Export has Helpers and Obstacle Helpers sheets; importing the export restores the links |
| OHC-11 | Builds, tests, coverage and the Sonar gate pass |

## Measuring the benefits

| ID | Measure | Target |
| --- | --- | --- |
| OHM-01 | Open obstacles with at least one helper | Up from today's share with a Required Partner |
| OHM-02 | Helpers that are not people (book, course, tool, process, rule, access) | Above zero within a month |
| OHM-03 | Obstacles resolved where a helper reached Helping or Done | Watched; compared with obstacles with no helper |

## Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-38-1 | The sidebar goes from 20 links to 29 with nine Helpers pages, which BRD 37 had just cut. Should Helpers be one page with nine tabs instead? | Nine pages as requested; the group starts folded (D-38-7), so the visible list stays short. Revisit after SBM-01 of BRD 37. **Answered by BRD 38.1.0:** one Helpers link and one page with a category filter |
| Q-38-2 | "Partner" as a helper category sits next to the **Partners** page under Do. Will people confuse them? | Keep "Partner" as asked; the page subtitle explains "help with an obstacle about a partner". The Khmer reviewer checks the wording |
| Q-38-3 | Should the Partners page move into the Helpers group? | No in V38; partners are also used for Communication and reviews. Decide with Q-37-2 |
| Q-38-4 | Should a helper be able to sit in more than one category (for example a mentor who is also an advisor)? | No; one category keeps the pages clear. Add the same person twice, or link one helper across categories (D-38-4) |
| Q-38-5 | Should help status "Done" suggest resolving the obstacle when all its helpers are Done? | Yes, as a suggestion only, like CLAUDE.md rule 11; never automatic (BR-38-5) |
| Q-38-6 | When should `required_partner_id` be dropped? | In the first BRD after V38 UAT is signed off |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
