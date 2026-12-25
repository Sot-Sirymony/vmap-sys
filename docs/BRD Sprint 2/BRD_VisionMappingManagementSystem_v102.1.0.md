# Business Requirements Document

> **Document note:** BRD **V102.1.0** for the Vision Mapping Management System (VMS). It extends
> [BRD V102.0.0](BRD_VisionMappingManagementSystem_v102.0.0.md), which adds to the consolidated baseline,
> [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to V71.0.0 to
> V101.0.0. Everything in those documents stays in force unless a requirement below changes it. V102.1 adds **Show and
> Hide**: an eye icon that takes an item out of view without archiving or deleting it. It does not remove a feature, a
> field or any data.
>
> **Source:** the product owner's request of 25 Dec 2026: "write BRD V102.1.0 for a new feature: a show/hide toggle
> (eye icon) for Visions", with five requirements (click to show or hide; saved in the database; hiding a parent hides
> its children; showing it again returns each child to its own state; Hide is not Archive).
>
> **How the request was read:** "Visions" means every level of the Vision Map: **Vision Area, Dream, Goal, Step and
> Task** (D-102.1-1). Points the request does not settle are decisions in section 5.3. Statements not taken from the
> request or the code are marked **Assumption**.
>
> **Checked against** `main` at `b6791a7`, by reading the code and documents. The running app was not used. Built since; see the Changelog for where the build differs.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v102.1.0 · **Status:** Decisions D-102.1-1 to D-102.1-5 answered by
> the product owner (each with option A, 25 Dec 2026); **built** (phases 2 and 3; migration V181), Khmer review,
> screen reader check and UAT to do · **Date:** 25 Dec 2026

---

## 1. Executive Summary

A plan grows. Parts of it are waiting, private on a shared screen, or simply not the focus now. The only way to take
them out of view today is **Archive**, which says the item is finished with, and takes it out of the plan.

V102.1 adds an **eye icon** to every Vision Area, Dream, Goal, Step and Task:

- A press **hides** the item; a press again **shows** it.
- The choice is **saved in the database**: it is the same after a refresh, a new login and on another device.
- Hiding a parent hides **everything under it**.
- Showing the parent brings each child back **as it was**: a child hidden on its own stays hidden.
- Hide changes **only what is displayed**. Status, progress, dates, order and links stay as they are.

### Hide and Archive

| | Hide (new) | Archive (today) |
|---|---|---|
| Meaning | "Not on my screen now" | "I am done with this" |
| Control | Eye icon, one press | Row menu |
| Part of the plan | Yes | No |
| Counts in progress and figures | Yes, as before | As today |
| Status, dates, reason | Unchanged | A vision area or dream gets a new status; a reason can be kept |
| Children | Out of view while the parent is hidden; their own settings are not written | Archived with the parent, as one group (V102) |
| Way back | Eye icon | Restore |
| Delete permanently | Not offered for being hidden | Offered for archived records |

## 2. Project Background

### 2.1 Today (checked in the code)

| Area | Found |
|---|---|
| Show or hide one item | None. No column on the five records holds it |
| Levels | `VisionArea`, `Dream`, `Goal`, `VisionStep`, `TaskItem`, each with an `archived` flag |
| Archive | Goes down to all children (`ArchiveCascade`). V102 marks them as one group so that Restore brings back exactly that group |
| Lists | The pages have a "Show archived" checkbox (`ShowArchivedToggle`). The task list is paged by the server, 20 by default |
| Goal and Vision Area | A goal belongs to a dream. It can also name its **own** vision area, which may differ from the dream's |
| Eye icon | `Eye` and `EyeOff` (lucide) are used for showing a password, and `Eye` in "Who can see this" |
| Database | The latest migration is `V180__archive_groups.sql` |

### 2.2 Problems addressed

| # | Problem |
|---|---|
| P-1 | To shorten a list, people archive items that are not finished |
| P-2 | An archived item leaves the plan, so it no longer counts and is easy to forget |
| P-3 | Filters and closed tree branches do not last as a choice about one item on every page and device |

P-1 to P-3 are **Assumptions**: the request asks for the feature and names no problem.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-102.1-1 | People take an item out of view in one press | One press hides; one press shows |
| BO-102.1-2 | The choice lasts | Same after refresh, sign-out and sign-in, and on a second device |
| BO-102.1-3 | Nothing is lost or changed by hiding | Status, progress, dates, order and links are identical before and after |
| BO-102.1-4 | Showing again is exact | 100% of children return to the state they had |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The eye icon on Vision Areas, Dreams, Goals, Steps and Tasks.
- Saving the choice, and inheriting it down the levels.
- A **Show hidden** control, so that hidden items can be found and shown again.
- What every screen that lists items does with a hidden item.
- The connector for Claude: it can see that an item is hidden.

**Out of scope**

- Changes to Archive, Restore or Delete permanently, beyond keeping the hidden setting.
- Hiding obstacles, helpers, partners, messages, reviews and other records on their own.
- Hiding a selection of several items at once, and hiding until a date.
- Password protection or encryption. **Hide is not a security feature.**

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-102.1-1 | Database column, rule of inheritance and API |
| DL-102.1-2 | Eye icon, "Hidden" mark and **Show hidden** |
| DL-102.1-3 | Hidden items left out of the screens of section 6.4 |
| DL-102.1-4 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v102.1.csv`), `docs/UAT_V102.1.md` |

## 5. Assumptions & Constraints

### 5.1 Assumptions

- Hiding is a choice of the owner about their own plan. Nobody else can hide or show their items.
- A goal's parent is its **dream**. The goal's own vision area (V66) is a label and does not hide the goal.
- People expect totals to stay the same when they hide something, because nothing about the work has changed.

### 5.2 Constraints

- The stack does not change. No new library.
- One small migration: a `hidden` column, not null, default false, on the five tables. Its number is the next free one
  when merged (`V181` today). No existing row changes its meaning: everything starts as shown.
- Existing API calls go on working (API version 1). New fields are added; none is removed or renamed.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-102.1-1 | Which items get the eye? | **A.** All five levels. **B.** Vision Areas and Dreams only. | **A**: requirement 3 names all five || **A** (recommended; chosen by the product owner) |
| D-102.1-2 | Where is a hidden item left out? | **A.** Every screen that lists or suggests items: the five lists, tree, board, Timeline, Today, Dashboard lists, Search and pickers. **B.** Only the five lists, the tree and the Timeline. | **A**: "hidden" should not come back on Today || **A** (recommended; chosen by the product owner) |
| D-102.1-3 | Do hidden items still count in progress, figures, reports and files? | **A.** Yes, all as before. **B.** No, figures and reports leave them out. | **A**: requirement 5, only the display changes || **A** (recommended; chosen by the product owner) |
| D-102.1-4 | What do other people see (shared plan link, coach)? | **A.** Hidden items are left out there too. **B.** Others see everything. | **A**: a person who hid an item does not expect to see it on a shared page || **A** (recommended; chosen by the product owner) |
| D-102.1-5 | Reminders and messages that name an item | **A.** They do not name hidden items. **B.** As today. | **A** || **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

The requirements are written for option A of every decision.

### 6.1 WP1 The eye icon

| ID | Requirement |
|---|---|
| FR-102.1-01 | Every row, card and record page of a Vision Area, Dream, Goal, Step and Task has an eye button, also in the tree and on the board and phone cards. |
| FR-102.1-02 | A shown item has an open eye, named "Hide {title}". A hidden item has a crossed eye, named "Show {title}". The same words are the tooltip. |
| FR-102.1-03 | One press changes the state, without a question. A message says what happened and how many items under it are affected, with **Undo**: "Hidden: 1 goal. 2 steps and 6 tasks under it are hidden too." |
| FR-102.1-04 | If saving fails, the item stays as it was and a message says so. |
| FR-102.1-05 | An archived item has no eye. Archive and Restore keep the hidden setting. |

### 6.2 WP2 Saving and inheriting

| ID | Requirement |
|---|---|
| FR-102.1-06 | Each of the five records stores its **own** setting, shown or hidden. |
| FR-102.1-07 | An item is **out of view** when it, or any item above it (Vision Area → Dream → Goal → Step → Task), is hidden. |
| FR-102.1-08 | Hiding or showing a parent writes **only the parent**. The settings of its children are never changed by it. |
| FR-102.1-09 | When the parent is shown again, each child follows its own setting: shown children return, children hidden on their own stay hidden (requirement 4). |
| FR-102.1-10 | A child that is out of view only because of a parent says which: "Hidden with goal G-004". Its eye cannot show it alone; it offers **Show goal G-004**. When several items above are hidden, the highest is named first. |
| FR-102.1-11 | A new item under a hidden parent is out of view, and the message after saving says so. Its own setting is shown. |
| FR-102.1-12 | An item moved to another parent keeps its own setting and follows the new parent. Before a move under a hidden parent, VMS says that the item will be out of view. |
| FR-102.1-13 | A copy made by a repeating task, a split or a merge takes the own setting of the item it was made from. |
| FR-102.1-14 | The setting is kept in the database. It is the same after a refresh, a new sign-in and on every device. |

### 6.3 WP3 Finding hidden items

| ID | Requirement |
|---|---|
| FR-102.1-15 | Every list, the tree, the board and the Timeline have **Show hidden**, beside "Show archived". It is off at first. |
| FR-102.1-16 | With **Show hidden** on, items out of view appear in their place, with less strong colour **and** the word "Hidden". Colour alone never says it. |
| FR-102.1-17 | With **Show hidden** off, a list that leaves items out says how many: "3 hidden. Show". |
| FR-102.1-18 | A list that is empty only because everything is hidden says so, and does not say that nothing was created yet. |
| FR-102.1-19 | The address of a hidden item still opens its page, with a note "This goal is hidden" and the way to show it. |

### 6.4 WP4 What each place does

| Place | A hidden item (own or from a parent) |
|---|---|
| The five lists, tree, board, Timeline | Left out unless **Show hidden** is on |
| Today, Catch up, week plan | Not listed or suggested. A task already chosen for today or a week comes back when shown |
| Dashboard lists and "Next up" | Not listed or suggested |
| Figures and progress bars | Counted as before. A figure that leads to a list with hidden items says how many are hidden |
| Dashboard "Needs attention" | A blocked or critical hidden item is not named; one line says "1 more in hidden items". "All clear" does not show (BR-102-3 of V102) |
| Search, pickers for a parent or a link | Not offered, unless Search has **Show hidden** on. A value already chosen stays and is shown as "Hidden" |
| Management report, saved reports, PDF and Excel files, account export | All items, as before |
| Shared plan link, coach pages | Left out (D-102.1-4) |
| Reminders, notifications and messages | Not named (D-102.1-5) |
| AI helpers inside VMS | Do not suggest work on hidden items |
| Connector for Claude | Items carry their own setting and whether they are out of view. Day and focus tools leave them out. Claude can hide or show only with the person's approval |

| ID | Requirement |
|---|---|
| FR-102.1-20 | Every place in the table behaves as written there, decided by the one rule of FR-102.1-07. |
| FR-102.1-21 | Paged lists leave hidden items out on the server, so that page sizes and totals are right. |
| FR-102.1-22 | Reordering shown items keeps the places of hidden items. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-102.1-01 | A press on the eye is shown within 1 second for a dream with 200 tasks. |
| NFR-102.1-02 | Lists load no slower than today by more than 10%. |
| NFR-102.1-03 | A person can hide and show only their own records. A test checks two people. |
| NFR-102.1-04 | WCAG 2.2 AA: keyboard use, a name for every eye, the state read out, targets of at least 24 px on a computer and 44 px on a phone. |
| NFR-102.1-05 | Light and dark mode and all three interface styles follow DESIGN.md; icons use `ICON_SIZE`. |
| NFR-102.1-06 | All new texts exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-102.1-1 | Hide changes what is displayed, never the work: no status, progress, date, order, link or archive mark changes. |
| BR-102.1-2 | Hiding and showing are not counted as activity: reviews, "stale" rules and "what changed" do not treat them as work on the item. |
| BR-102.1-3 | Out of view = own setting hidden, or any parent hidden. |
| BR-102.1-4 | A parent never writes the setting of a child. |
| BR-102.1-5 | Hide is not a way to protect private data. |

### Data and API

| Item | Change |
|---|---|
| Database | `hidden boolean not null default false` on vision areas, dreams, goals, steps and tasks |
| Server, new call | `PATCH /{id}/visibility` with `{"hidden": true}` or `false`, for the five kinds. The same value twice is not an error |
| Server, answers | Each record gets `hidden` (own) and `hiddenBy` (the highest hidden item, itself included, or empty) |
| Server, lists | Paged lists take `includeHidden`. Without it, existing calls answer as today, so that no app loses records; the VMS pages send `false` unless **Show hidden** is on |
| Server, rule | One place works out "out of view" |
| Browser | Eye button, mark, **Show hidden**, messages |
| Baselines | `openapi.json`, `mcp.json` and the contract snapshot are made again |

### Example: how the levels work

| Step | Dream D | Goal G1 | Goal G2 (own setting) | Tasks of G1 |
|---|---|---|---|---|
| Start | shown | shown | shown | shown |
| Hide G2 | shown | shown | **hidden** | shown |
| Hide D | **out of view** | out of view (D) | out of view (D, own: hidden) | out of view (D) |
| Show D | shown | shown | **still hidden** | shown |
| Show G2 | shown | shown | shown | shown |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-102.1-01 | I press the eye on a goal: it leaves the list. With **Show hidden** on I see it, marked "Hidden", and show it again. |
| AC-102.1-02 | I hide a dream, refresh, sign out and in: it is still hidden. The same on my phone. |
| AC-102.1-03 | I hide a vision area: its dreams, goals, steps and tasks are all out of view. |
| AC-102.1-04 | The same works from a dream, a goal and a step. |
| AC-102.1-05 | I hide one task, hide its goal, then show the goal: the other tasks return and that task stays hidden. |
| AC-102.1-06 | After hide and show, status, progress, dates and order are as before, and nothing is archived. |
| AC-102.1-07 | Progress of a dream is the same before and after I hide one of its goals. |
| AC-102.1-08 | A hidden task is not on Today, not suggested as "Next up" and not found by Search. |
| AC-102.1-09 | A task under a hidden step tells me which step, and offers to show it. |
| AC-102.1-10 | I hide an item, archive it and restore it: it is still hidden. |
| AC-102.1-11 | A shared plan link does not show the hidden item; the Management report and the Excel file do. |
| AC-102.1-12 | With the keyboard I can reach the eye, press it, and hear the new state. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-102.1-1 to D-102.1-5 | – |
| 2 Hide in the plan | WP1 to WP3 | Medium, with a migration |
| 3 Everywhere else | WP4 | Medium to large: many places |

Phase 2 alone leaves hidden items on Today and the Dashboard, so it is advised to release phases 2 and 3 together.

### Where the work goes

| Phase | Files |
|---|---|
| 2, server | A migration; the entities `VisionArea`, `Dream`, `Goal`, `VisionStep`, `TaskItem`; their services, controllers, response records and mappers; one new shared rule in `service/support` |
| 2, browser | The five list pages, `VisionMapTree.tsx` and `components/vision-map/tree/*`, `VisionMapTimeline.tsx`, board and phone cards, `RecordDetail.tsx`, `ListToolbar.tsx`, `useCrudEntity.ts`, a toggle like `ShowArchivedToggle.tsx` |
| 3 | `TodayPage.tsx` and its services, `DashboardService`, `DashboardAttention`, search, `PlanShareService`, `CoachService`, reminders, AI services, the connector tools |

### Tests to add

- Backend: the example table on every level; move, repeat, split, archive and restore; paged totals; two people; each
  row of section 6.4.
- Unit: eye names and states, messages with numbers, Undo, empty lists, **Show hidden**.
- Browser: AC-102.1-01 to -05 and -12, at 1,280 px and on a phone, light and dark.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| People think hidden items are lost | The count "3 hidden. Show", the message with Undo, and the note on the item's page |
| One screen still shows hidden items | One rule on the server (FR-102.1-20) and a test for each row of 6.4 |
| Hidden work is forgotten and becomes late | It still counts in figures and reports; "Needs attention" says that hidden items are affected |
| Hide and Archive are confused | Different control and words; the User Guide shows the table of section 1 |
| Totals differ from the rows shown | The list says how many are hidden |
| People rely on Hide for privacy | Not presented as security (BR-102.1-5); reports and files include hidden items, and the User Guide says so |
| An eye on every row crowds the tables and phone | One icon size from the design; checked at 390 px before release |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-102.1-1 to D-102.1-5; accepts each phase |
| Coach or manager | Checks what a coach and a shared link see |
| UAT testers | One person with a large plan; one who uses a phone |
| Khmer reviewer | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-102.1-1 to D-102.1-5: option A; building not started yet | 25 Dec 2026 |
