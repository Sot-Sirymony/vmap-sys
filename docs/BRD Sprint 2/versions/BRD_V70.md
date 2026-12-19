# BRD detail – V70: Obstacles, Helpers and Partners made easy to use (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V70 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | BRD 48 joined the four pages into one journey. Using them today still costs too much attention for very little data.<br>With one obstacle on the page, Obstacles shows:<br>- three help controls (Help, Get help, Help with this);<br>- seven filter controls;<br>- two different forms for the same record.<br>The three pages also use three vocabularies for the same nine obstacle types:<br>- an obstacle's kind is "Money";<br>- the helper's category is "Financial partner or sponsor";<br>- the partner's support type is "Financial".<br>A partner's progress shows three ways that disagree ("AGREED", "Stage: Agreed", and "Recruit" highlighted). The record drawer for obstacles and helpers has no padding and its label/value grid is broken.<br>V70 makes each page show one clear main action, the records' own content, and the same words everywhere. |

## 2. Project Background

### Register of problem statements from the source BRDs

13 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-70-01` | **Where:** Obstacle and helper drawer · **Problem:** The content sits against the drawer's left edge with no padding. Each label sits above its value instead of beside it. The title is body size. · **Evidence:** `SupportRecordView.tsx` places the title, facts and buttons straight in the drawer with no padded wrapper. Each fact row is a `<div>` inside a two-column grid, so a row fills one cell. | 3. Problems found (walk-through, 18 Dec 2026) | Addressed by V70 |
| `P-70-02` | **Where:** Helper drawer · **Problem:** The helper's own story says "No one is lined up to help yet. Use Get help." and lists the helper under "Who can help". · **Evidence:** Story text shared with obstacles. | 3. Problems found (walk-through, 18 Dec 2026) | Addressed by V70 |
| `P-70-03` | **Where:** Obstacles header · **Problem:** Help, Get help, Help with this (twice), and "Add without help" as a text link. · **Evidence:** Screenshot 01 | 3. Problems found (walk-through, 18 Dec 2026) | Addressed by V70 |
| `P-70-04` | **Where:** Obstacles · **Problem:** Two forms create an obstacle with different words. The add form says Title, Kind, Severity and "Where is this blocker?". Get help step 1 says "What is blocking you?", "What kind of blocker is it?", "How serious is it?" and "Which step does it block?". · **Evidence:** Screenshots 02, 03 | 3. Problems found (walk-through, 18 Dec 2026) | Addressed by V70 |
| `P-70-05` | **Where:** All three lists · **Problem:** The filter card shows every control (Obstacles 7, Helpers 5, Partners 4) even for one record. · **Evidence:** Screenshots 01, 04, 07 | 3. Problems found (walk-through, 18 Dec 2026) | Addressed by V70 |
| `P-70-06` | **Where:** Helpers · **Problem:** The type has a different name on each page: the obstacle says "Money", the helper's category says "Financial partner or sponsor". The Category filter shows "All (1)". · **Evidence:** Screenshot 04 | 3. Problems found (walk-through, 18 Dec 2026) | Addressed by V70 |
| `P-70-07` | **Where:** Add forms · **Problem:** Different verbs and titles: "Add obstacle" opens "Create obstacle"; "Create partner" opens "New partner"; "Add helper" opens "Add helper". · **Evidence:** Screenshots 02, 05, 08 | 3. Problems found (walk-through, 18 Dec 2026) | Addressed by V70 |
| `P-70-08` | **Where:** Add helper · **Problem:** The optional Code field comes first and is filled with "P01" before the name. Partner has a picker and also an "Also add as a partner" box, two controls for one choice. · **Evidence:** Screenshot 05 | 3. Problems found (walk-through, 18 Dec 2026) | Addressed by V70 |
| `P-70-09` | **Where:** Obstacles · **Problem:** An open Money obstacle shows "Helpers: None yet" while a Money helper exists. Nothing points to it. · **Evidence:** Screenshots 01, 04 | 3. Problems found (walk-through, 18 Dec 2026) | Addressed by V70 |
| `P-70-10` | **Where:** Obstacles list · **Problem:** The row's only visible action is an unlabelled icon. It is the AI "Help with this". Get help itself is hidden in the ⋮ menu. · **Evidence:** Screenshot 01 | 3. Problems found (walk-through, 18 Dec 2026) | Addressed by V70 |
| `P-70-11` | **Where:** Partners · **Problem:** The list shows both Status and Stage (AGREED / Agreed). The partner page shows a status badge, "Stage: Agreed", and an older Recruitment stepper with "Recruit" highlighted. · **Evidence:** Screenshots 07, 09; `PartnerDetailPage.tsx` keeps its own five-step Recruitment model next to D-66-5 | 3. Problems found (walk-through, 18 Dec 2026) | Addressed by V70 |
| `P-70-12` | **Where:** Partners list · **Problem:** The internal code (P-001) is the first column. · **Evidence:** Screenshot 07 | 3. Problems found (walk-through, 18 Dec 2026) | Addressed by V70 |
| `P-70-13` | **Where:** Partner page · **Problem:** The Profile card lists ten fields, nine of them "-". There is no Write a message action at the top. · **Evidence:** Screenshot 09 | 3. Problems found (walk-through, 18 Dec 2026) | Addressed by V70 |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | The Obstacles, Helpers and Partners pages, their add forms, the obstacle and helper drawer, and the partner page. |
| 4. Scope › 4.2 Out of scope | - A merged People page. BRD 48 removed it on purpose, and helpers and partners stay separate records.<br>- Any change to statuses, stored data, business rules or the Get help steps after step 1.<br>- Messages (Communication Builder) and follow-ups. |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

13 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-70-01` | The obstacle, helper, partner and message drawer has a padded body. Facts show as label and value side by side, and the title uses the heading size. · **Fixes:** P-70-01 | 6. Functional requirements | Built |
| `FR-70-02` | A helper's story reads as the helper's: "Not on any obstacle yet." when it has no links. It does not list itself under "Who can help". · **Fixes:** P-70-02 | 6. Functional requirements | Built |
| `FR-70-03` | Obstacles shows one primary "Add obstacle" button in the header. "Add without help" and the header Help button are removed. · **Fixes:** P-70-03, D-70-1 | 6. Functional requirements | Built |
| `FR-70-04` | After an obstacle is added, the page offers "Find who can help" (with "Not now"). It opens Get help at "Who or what can help?" for that obstacle. "Save & add another" does not offer it. · **Fixes:** D-70-1 | 6. Functional requirements | Built |
| `FR-70-05` | The add/edit obstacle form uses the Get help words: "What is blocking you?", "What kind of blocker is it?", "Which step does it block?", "How serious is it?". · **Fixes:** P-70-04 | 6. Functional requirements | Built |
| `FR-70-06` | Obstacles, Helpers and Partners show search and a "Filters" button on every screen size. The button shows the number of filters in use, and the other controls open below it. The panel starts open when a filter is set. · **Fixes:** P-70-05, D-70-4 | 6. Functional requirements | Built |
| `FR-70-07` | Helpers show the obstacle kind name. The list column and filter are called "Helps with" and show the kind label, with the support suggestion as a hint in the form. The filter's first option is "All". · **Fixes:** P-70-06, D-70-3 | 6. Functional requirements | Built |
| `FR-70-08` | One verb on all three pages: buttons and dialog titles say "Add obstacle", "Add helper", "Add partner"; edit dialogs say "Edit …". · **Fixes:** P-70-07 | 6. Functional requirements | Built |
| `FR-70-09` | Add helper asks for Name first. Code moves to the end and is suggested only once Details names a provider (V38.2 keeps working); Suggest still fills it. The "Also add as a partner" box becomes a choice in the Partner picker: "Add as a new partner". · **Fixes:** P-70-08 | 6. Functional requirements | Built |
| `FR-70-10` | An open obstacle with no helpers shows "1 helper fits" (or "n helpers fit") in its Helpers cell when unarchived helpers of the same kind exist. The link opens Get help at its second step. · **Fixes:** P-70-09 | 6. Functional requirements | Built |
| `FR-70-11` | An open obstacle's row shows a "Get help" button in words, and Get help leaves the ⋮ menu. · **Fixes:** P-70-10 | 6. Functional requirements | Built |
| `FR-70-12` | Partners list: one Stage column (D-66-5). The code moves under the name in small text. · **Fixes:** P-70-11, P-70-12, D-70-2 | 6. Functional requirements | Built |
| `FR-70-13` | Partner page: one stage stepper (D-66-5), and no separate status badge or "Stage:" text. Write a message and Edit sit at the top (Log contact stays on the Contacts card). The Profile shows only the fields that have a value, plus "Add details" when most are empty. · **Fixes:** P-70-11, P-70-13, D-70-2 | 6. Functional requirements | Built |

### 6.39 Decision register, V1 to V70 (current system only)

4 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-70-1` | How is an obstacle added? · **Answer:** **One form, then offer help.** One primary "Add obstacle" button opens the short form. After saving, a prompt offers "Find who can help", which opens Get help at its second step for that obstacle. Get help in the journey header stays for people who start stuck. The form and Get help step 1 use the same words. "Add without help" and the header Help button are removed; page help stays under "Help with this". (PO, 18 Dec 2026) | 5. Decisions | In force |
| `D-70-2` | How is a partner's progress shown? · **Answer:** **The D-66-5 stages everywhere:** Identified → Contacted → In talks → Agreed, or Declined. The partner page shows one stepper, and the list has one Stage column. The old Recruitment stepper, the duplicate badge and the list's Status column are removed. The stored status does not change and is still edited in the form. (PO, 18 Dec 2026) | 5. Decisions | In force |
| `D-70-3` | What is a type called? · **Answer:** The obstacle kind's own name (Knowledge, Skill, Time, Money, Motivation, Partner, System, Decision, Other) on all three pages. The support suggestion ("Financial partner or sponsor") becomes the hint under it. (BA, follows D-70-1) | 5. Decisions | In force |
| `D-70-4` | How much filter is shown? · **Answer:** Search and a "Filters" button with a count of active filters. The other controls open from the button, and they start open when a filter is already set. (BA) | 5. Decisions | In force |

## 7. Non-Functional Requirements

### Source text: non-functional, security and privacy notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 7. Non-functional requirements | - No new API, migration or stored field.<br>- Every new string is in `km.ts`, and the Khmer reviewer checks them in [km-review-v70.csv](km-review-v70.csv).<br>- Existing accessibility checks still pass: labelled buttons, keyboard-reachable filters, and no horizontal scroll at 390 px.<br>- Frontend tests are updated for every changed label; `npm run build` and the test suite pass. |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-70-01` | Opening "Need funding" from the list shows a padded drawer with "Status OPEN", "Kind Money" and "Severity High" as side-by-side pairs. | 8. Acceptance criteria | Built; UAT result not recorded |
| `AC-70-02` | Adding an obstacle shows "Find who can help". Choosing it opens Get help at "Who or what can help?" with that obstacle. | 8. Acceptance criteria | Built; UAT result not recorded |
| `AC-70-03` | With one obstacle, the Obstacles page shows one primary add button, the journey header's Get help, search and a Filters button. It shows no Help button and no "Add without help". | 8. Acceptance criteria | Built; UAT result not recorded |
| `AC-70-04` | With a Money helper on file, the open Money obstacle's Helpers cell says "1 helper fits". | 8. Acceptance criteria | Built; UAT result not recorded |
| `AC-70-05` | The Helpers list shows "Money" under "Helps with" for Bank adviser, and the filter's first option reads "All". | 8. Acceptance criteria | Built; UAT result not recorded |
| `AC-70-06` | An Agreed partner shows "Agreed" once in the list and one stepper on its page, with Agreed current. | 8. Acceptance criteria | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 18, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – ease of use of Obstacles, Helpers and Partners<br>**Item:** Version · **Value:** 70.0.0 – Built (18 Dec 2026); UAT and Khmer review pending<br>**Item:** Date · **Value:** 18 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner ("make feature obstacle, helper, partner easy to use")<br>**Item:** Parent documents · **Value:** BRD 38 (helpers), BRD 39 and 40 (Get help), BRD 41 (record drawer), BRD 44 (next actions), [BRD 48](VMS_BRD_V48.0.0.md) (getting-unstuck journey), BRD 66 (partner stages, D-66-5)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 70.0.0 · **Change:** First draft, from a walk-through of the running app on 18 Dec 2026. It removes duplicate controls, gives the nine obstacle types one name everywhere, fixes the record drawer, and shows partner progress one way. It changes no business rule and no stored data · **Author:** BA |
| 1. Document control › 1.1 Evidence | - A fresh account with one obstacle ("Need funding", Money, on step "Compare loans"), one helper ("Bank adviser", Money, Person) and one partner ("A Mentor", Agreed) was opened in the running app at 1440×900.<br>- Screenshots: Obstacles, Add obstacle, Get help steps 1 and 2, the obstacle drawer, Helpers, Add helper, the helper drawer, Partners, Add partner and the partner page.<br>- The code behind each finding was read to confirm the cause. |
| 9. Implementation phases | 1. **Drawer and words:** FR-70-01, 02, 07, 08, 09.<br>2. **Obstacles page:** FR-70-03, 04, 05, 06, 10, 11.<br>3. **Partners:** FR-70-12, 13. |
| 11. Build record (18 Dec 2026) | - **Frontend only.** No API, migration or stored-data change.<br>- **Shared components:** `FilterPanel` gains a `lead` control (compact mode). `CrudModalForm` gains `onCreated`.<br>- **Tests:**<br>- New tests: FR-70-02 and FR-70-03/04/06/09/10/11/12/13.<br>- Existing tests updated to the new words.<br>- Full suite: 2233 tests pass, and `npm run build` passes.<br>- **Visual check:** the running app at 1440×900 shows AC-70-01 to AC-70-06. |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

1 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-70-1` | Should the D-66-5 stage stepper on the partner page also let you change the stage by clicking? Proposed: no; status is changed in the form, as today. | 10. Open questions | Open |
