# BRD – Obstacles, Helpers and Partners made easy to use (user experience)

Dec 18, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – ease of use of Obstacles, Helpers and Partners |
| Version | 70.0.0 – Built (18 Dec 2026); UAT and Khmer review pending |
| Date | 18 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner ("make feature obstacle, helper, partner easy to use") |
| Parent documents | BRD 38 (helpers), BRD 39 and 40 (Get help), BRD 41 (record drawer), BRD 44 (next actions), [BRD 48](VMS_BRD_V48.0.0.md) (getting-unstuck journey), BRD 66 (partner stages, D-66-5) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 70.0.0 | First draft, from a walk-through of the running app on 18 Dec 2026. It removes duplicate controls, gives the nine obstacle types one name everywhere, fixes the record drawer, and shows partner progress one way. It changes no business rule and no stored data | BA |

### 1.1 Evidence

- A fresh account with one obstacle ("Need funding", Money, on step "Compare loans"), one helper ("Bank adviser", Money, Person) and one partner ("A Mentor", Agreed) was opened in the running app at 1440×900.
- Screenshots: Obstacles, Add obstacle, Get help steps 1 and 2, the obstacle drawer, Helpers, Add helper, the helper drawer, Partners, Add partner and the partner page.
- The code behind each finding was read to confirm the cause.

## 2. Executive summary

BRD 48 joined the four pages into one journey. Using them today still costs too much attention for very little data.

With one obstacle on the page, Obstacles shows:
- three help controls (Help, Get help, Help with this);
- the add action as a small link called "Add without help";
- seven filter controls;
- two different forms for the same record.

The three pages also use three vocabularies for the same nine obstacle types:
- an obstacle's kind is "Money";
- the helper's category is "Financial partner or sponsor";
- the partner's support type is "Financial".

A partner's progress shows three ways that disagree ("AGREED", "Stage: Agreed", and "Recruit" highlighted). The record drawer for obstacles and helpers has no padding and its label/value grid is broken.

V70 makes each page show one clear main action, the records' own content, and the same words everywhere.

## 3. Problems found (walk-through, 18 Dec 2026)

| ID | Where | Problem | Evidence |
| --- | --- | --- | --- |
| P-70-01 | Obstacle and helper drawer | The content sits against the drawer's left edge with no padding. Each label sits above its value instead of beside it. The title is body size. | `SupportRecordView.tsx` places the title, facts and buttons straight in the drawer with no padded wrapper. Each fact row is a `<div>` inside a two-column grid, so a row fills one cell. |
| P-70-02 | Helper drawer | The helper's own story says "No one is lined up to help yet. Use Get help." and lists the helper under "Who can help". | Story text shared with obstacles. |
| P-70-03 | Obstacles header | Help, Get help, Help with this (twice), and "Add without help" as a text link. | Screenshot 01 |
| P-70-04 | Obstacles | Two forms create an obstacle with different words. The add form says Title, Kind, Severity and "Where is this blocker?". Get help step 1 says "What is blocking you?", "What kind of blocker is it?", "How serious is it?" and "Which step does it block?". | Screenshots 02, 03 |
| P-70-05 | All three lists | The filter card shows every control (Obstacles 7, Helpers 5, Partners 4) even for one record. | Screenshots 01, 04, 07 |
| P-70-06 | Helpers | The type has a different name on each page: the obstacle says "Money", the helper's category says "Financial partner or sponsor". The Category filter shows "All (1)". | Screenshot 04 |
| P-70-07 | Add forms | Different verbs and titles: "Add obstacle" opens "Create obstacle"; "Create partner" opens "New partner"; "Add helper" opens "Add helper". | Screenshots 02, 05, 08 |
| P-70-08 | Add helper | The optional Code field comes first and is filled with "P01" before the name. Partner has a picker and also an "Also add as a partner" box, two controls for one choice. | Screenshot 05 |
| P-70-09 | Obstacles | An open Money obstacle shows "Helpers: None yet" while a Money helper exists. Nothing points to it. | Screenshots 01, 04 |
| P-70-10 | Obstacles list | The row's only visible action is an unlabelled icon. It is the AI "Help with this". Get help itself is hidden in the ⋮ menu. | Screenshot 01 |
| P-70-11 | Partners | The list shows both Status and Stage (AGREED / Agreed). The partner page shows a status badge, "Stage: Agreed", and an older Recruitment stepper with "Recruit" highlighted. | Screenshots 07, 09; `PartnerDetailPage.tsx` keeps its own five-step Recruitment model next to D-66-5 |
| P-70-12 | Partners list | The internal code (P-001) is the first column. | Screenshot 07 |
| P-70-13 | Partner page | The Profile card lists ten fields, nine of them "-". There is no Write a message action at the top. | Screenshot 09 |

## 4. Scope

### 4.1 In scope

The Obstacles, Helpers and Partners pages, their add forms, the obstacle and helper drawer, and the partner page.

### 4.2 Out of scope

- A merged People page. BRD 48 removed it on purpose, and helpers and partners stay separate records.
- Any change to statuses, stored data, business rules or the Get help steps after step 1.
- Messages (Communication Builder) and follow-ups.

## 5. Decisions

| ID | Decision | Answer |
| --- | --- | --- |
| D-70-1 | How is an obstacle added? | **One form, then offer help.** One primary "Add obstacle" button opens the short form. After saving, a prompt offers "Find who can help", which opens Get help at its second step for that obstacle. Get help in the journey header stays for people who start stuck. The form and Get help step 1 use the same words. "Add without help" and the header Help button are removed; page help stays under "Help with this". (PO, 18 Dec 2026) |
| D-70-2 | How is a partner's progress shown? | **The D-66-5 stages everywhere:** Identified → Contacted → In talks → Agreed, or Declined. The partner page shows one stepper, and the list has one Stage column. The old Recruitment stepper, the duplicate badge and the list's Status column are removed. The stored status does not change and is still edited in the form. (PO, 18 Dec 2026) |
| D-70-3 | What is a type called? | The obstacle kind's own name (Knowledge, Skill, Time, Money, Motivation, Partner, System, Decision, Other) on all three pages. The support suggestion ("Financial partner or sponsor") becomes the hint under it. (BA, follows D-70-1) |
| D-70-4 | How much filter is shown? | Search and a "Filters" button with a count of active filters. The other controls open from the button, and they start open when a filter is already set. (BA) |

## 6. Functional requirements

| ID | Requirement | Fixes |
| --- | --- | --- |
| FR-70-01 | The obstacle, helper, partner and message drawer has a padded body. Facts show as label and value side by side, and the title uses the heading size. | P-70-01 |
| FR-70-02 | A helper's story reads as the helper's: "Not on any obstacle yet." when it has no links. It does not list itself under "Who can help". | P-70-02 |
| FR-70-03 | Obstacles shows one primary "Add obstacle" button in the header. "Add without help" and the header Help button are removed. | P-70-03, D-70-1 |
| FR-70-04 | After an obstacle is added, the page offers "Find who can help" (with "Not now"). It opens Get help at "Who or what can help?" for that obstacle. "Save & add another" does not offer it. | D-70-1 |
| FR-70-05 | The add/edit obstacle form uses the Get help words: "What is blocking you?", "What kind of blocker is it?", "Which step does it block?", "How serious is it?". | P-70-04 |
| FR-70-06 | Obstacles, Helpers and Partners show search and a "Filters" button on every screen size. The button shows the number of filters in use, and the other controls open below it. The panel starts open when a filter is set. | P-70-05, D-70-4 |
| FR-70-07 | Helpers show the obstacle kind name. The list column and filter are called "Helps with" and show the kind label, with the support suggestion as a hint in the form. The filter's first option is "All". | P-70-06, D-70-3 |
| FR-70-08 | One verb on all three pages: buttons and dialog titles say "Add obstacle", "Add helper", "Add partner"; edit dialogs say "Edit …". | P-70-07 |
| FR-70-09 | Add helper asks for Name first. Code moves to the end and is suggested only once Details names a provider (V38.2 keeps working); Suggest still fills it. The "Also add as a partner" box becomes a choice in the Partner picker: "Add as a new partner". | P-70-08 |
| FR-70-10 | An open obstacle with no helpers shows "1 helper fits" (or "n helpers fit") in its Helpers cell when unarchived helpers of the same kind exist. The link opens Get help at its second step. | P-70-09 |
| FR-70-11 | An open obstacle's row shows a "Get help" button in words, and Get help leaves the ⋮ menu. | P-70-10 |
| FR-70-12 | Partners list: one Stage column (D-66-5). The code moves under the name in small text. | P-70-11, P-70-12, D-70-2 |
| FR-70-13 | Partner page: one stage stepper (D-66-5), and no separate status badge or "Stage:" text. Write a message and Edit sit at the top (Log contact stays on the Contacts card). The Profile shows only the fields that have a value, plus "Add details" when most are empty. | P-70-11, P-70-13, D-70-2 |

## 7. Non-functional requirements

- No new API, migration or stored field.
- Every new string is in `km.ts`, and the Khmer reviewer checks them in [km-review-v70.csv](km-review-v70.csv).
- Existing accessibility checks still pass: labelled buttons, keyboard-reachable filters, and no horizontal scroll at 390 px.
- Frontend tests are updated for every changed label; `npm run build` and the test suite pass.

## 8. Acceptance criteria

- AC-70-01: Opening "Need funding" from the list shows a padded drawer with "Status OPEN", "Kind Money" and "Severity High" as side-by-side pairs.
- AC-70-02: Adding an obstacle shows "Find who can help". Choosing it opens Get help at "Who or what can help?" with that obstacle.
- AC-70-03: With one obstacle, the Obstacles page shows one primary add button, the journey header's Get help, search and a Filters button. It shows no Help button and no "Add without help".
- AC-70-04: With a Money helper on file, the open Money obstacle's Helpers cell says "1 helper fits".
- AC-70-05: The Helpers list shows "Money" under "Helps with" for Bank adviser, and the filter's first option reads "All".
- AC-70-06: An Agreed partner shows "Agreed" once in the list and one stepper on its page, with Agreed current.

## 9. Implementation phases

1. **Drawer and words:** FR-70-01, 02, 07, 08, 09.
2. **Obstacles page:** FR-70-03, 04, 05, 06, 10, 11.
3. **Partners:** FR-70-12, 13.

## 10. Open questions

- Q-70-1: Should the D-66-5 stage stepper on the partner page also let you change the stage by clicking? Proposed: no; status is changed in the form, as today.

## 11. Build record (18 Dec 2026)

- **Frontend only.** No API, migration or stored-data change.
- **Shared components:** `FilterPanel` gains a `lead` control (compact mode). `CrudModalForm` gains `onCreated`.
- **Tests:**
  - New tests: FR-70-02 and FR-70-03/04/06/09/10/11/12/13.
  - Existing tests updated to the new words.
  - Full suite: 2233 tests pass, and `npm run build` passes.
- **Visual check:** the running app at 1440×900 shows AC-70-01 to AC-70-06.

