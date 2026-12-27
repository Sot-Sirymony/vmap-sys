# Business Requirements Document

> **Document note:** BRD **V121.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V121 changes **where a person is after pressing something inside a drawer or a
> window**: they stay on the page they were on. It removes no feature, field, address or data.
>
> **Source:** the product owner's request of 26 Dec 2026: "Write the next Business Requirements Document (BRD) version
> to fix navigation and modal behavior across the system. Currently, on almost every page, clicking actions (add, edit,
> or update) on a Dream, Goal, Step, or Task opens a form or modal. However, clicking nested actions (such as edit, add,
> or other actions) on a Step, Task, or Blocker inside that modal redirects the user to another page. Update the
> requirements to ensure that all modal and nested actions remain within the current page context (in-place or nested
> modals/drawers) without redirecting away to separate Step or Task pages."
>
> **How the request was read:** "Blocker" is what the screens also call an **obstacle**. "That modal" covers both the
> record drawer (the panel from the right) and the windows (forms and dialogs). "Nested" covers everything pressed
> inside them. Actions in the row menus of lists that only **add** something (Add goal, Add step, Add task) are included,
> because they leave the page in the same way; this is D-121-3.
>
> **Checked against** `main` at `f7c284f`, by **reading the frontend code** only. The app was not run, so the findings
> need to be confirmed in a browser before building (section 9).
>
> **Number:** [BRD_VMS_v120.md](BRD_VMS_v120.md) (loading states) is the version before this one.
>
> **Document ID:** BRD_VMS_v121 · **Status:** The product owner ordered the build of all phases on 26 Dec 2026,
> without answering D-121-1 to D-121-5 one by one; the recommended options are built · **Date:** 26 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V121 does |
|---|---|---|
| P-1 | In the drawer of a goal, step or task, **+ Task, + Step, + Obstacle, + Partner** and **+ Message** open another page with a form | The form opens in a window over the drawer |
| P-2 | A press on a child step or task, or on the goal or step in the path, replaces the page with a full Step or Task page | The same drawer shows that record; **Back** returns |
| P-3 | A blocker, partner or message in the drawer opens a **whole list**, not the item | That item opens in the drawer, where it can be edited |
| P-4 | **Edit** and **Write a message** in the drawer of a blocker, helper or message go to another page | The form opens over the drawer |
| P-5 | Inside the blocker and message forms, **Create a task** and **Write a message** leave the form and the page | A second window opens; the first stays as it was |
| P-6 | "Add step", "Add task" and "Add goal" in the row menu of a list open the list of that kind | The form opens on the page where the person is |

**The one rule of V121:** a press inside a drawer or a window never changes the page behind it, unless the words on the
control say that it will (**Full screen**, **Show on the map**, **View tasks**, the menu).

### Before and after

| | Today | After |
|---|---|---|
| Kinds of quick add in a record drawer that leave the page (Step, Task, Obstacle, Partner, Message) | 5 of 5 | **0** |
| Kinds of linked record in a record drawer that leave the page (goal, step, task, obstacle, partner, message) | 6 of 6 | **0** |
| Presses to get back after adding a task from the drawer of a step | Menu, find the page, find the step | **0** (still there) |
| Typed text lost by pressing a link inside a form | Possible | **None** |

"Today" comes from section 2. "After" is what the requirements ask for and was not tried.

## 2. Project Background

### 2.1 Why it matters

VMS is a chain: dream, goal, step, task, with blockers on steps and tasks. Planning means walking that chain and adding
to it. Today each step along it can throw the person onto another page: the place in the list or map is lost, the
filters may be gone, and a half-filled form can be left behind.

### 2.2 What already works (keep, and use as the model)

| Built | Where |
|---|---|
| Record drawer for goals, steps and tasks, open record in the address (`?open=`) | `useRecordDrawer.tsx`, `usePlanRecordDrawer.tsx` |
| Drawer for blockers, helpers, partners and messages, whose story links change the drawer in place | `useSupportDrawer.tsx`, `SupportRecordView.tsx` |
| Windows that open **over** the drawer: Get help, Break it down, blocker reason, What changed | `RecordDetail.tsx` |
| Change title, status, dates and other fields of a goal, step or task inside the drawer | `RecordDetail.tsx` |
| Add a step or task on the line, on the Vision Map | `TreeAddRows.tsx` |

### 2.3 Findings: the drawer of a goal, step or task

File: `components/record-detail/RecordDetail.tsx`.

| ID | Pressed | Goes to | Line |
|---|---|---|---|
| R-1 | + Task, + Step | `/tasks?create=task`, `/steps?create=step` | 480-498, 769 |
| R-2 | + Obstacle | `/obstacles?create=obstacle` | 480-498 |
| R-3 | + Partner | `/partners?create=partner` | 480-498 |
| R-4 | + Message | `/communication?create=message`, without the record it came from | 482, 496 |
| R-5 | A child step or task | The full page `/steps/{id}`, `/tasks/{id}` | 815, 824 |
| R-6 | Goal or step in the path | The full page | 686-687 |
| R-7 | A blocker (table or side panel) | `/obstacles`, the whole list | 833, 936 |
| R-8 | A partner | `/partners/{id}` | 959 |
| R-9 | A message | `/communication`, the whole list | 965 |
| R-10 | Dream or vision area in the path, or the Dream field | The map, or all vision areas | 658, 684-685 |

The full page of a record (`/tasks/{id}`) uses the same component, so it behaves the same way.

A blocker cannot be edited from the drawer at all today: the person must find it again in the list.

### 2.4 Findings: other drawers, windows and forms

| ID | Where | Pressed | Goes to | File |
|---|---|---|---|---|
| S-1 | Drawer of a blocker, helper or message, on a page that does not edit that kind | Edit | That kind's page | `SupportRecordView.tsx` (`editPathFor`) |
| S-2 | Drawer of a partner or helper | Write a message | `/communication` | `SupportRecordView.tsx:124, 145` |
| S-3 | Story in a drawer | A next action (step or task) | `/steps?open=` or `/tasks?open=` | `StoryPanel.tsx:104` |
| F-1 | Blocker form, helper suggestions | Create the task | `/tasks` | `ObstacleHelpers.tsx:176` |
| F-2 | Blocker form, a helper | Write a message | `/communication` | `ObstacleHelperPicker.tsx:182` |
| F-3 | Blocker form, a criticism | Turn into a task | `/tasks` | `ObstaclesPage.tsx:300-306` |
| F-4 | Blocker form, no step yet | Add a step first | `/steps` | `ObstacleFormFields.tsx:151` |
| F-5 | Message form, a meeting | Create the meeting task | `/tasks` | `CommunicationHelpers.tsx:220` |
| F-6 | Forms and lists, "Next action" or "Created from" | The title of the step or task | The map or another page | `HelperAction.tsx:67-80`, `FollowUpSource.tsx:59`, `FollowUpHistory.tsx:34` |
| F-7 | Task form of a task blocked three times | Add an obstacle on this task | `/obstacles` | `TasksBoardPage.tsx:414` |
| F-8 | Get help, "Done. Here is what was saved" | Each saved item | Other pages | `GetHelpDialog.tsx:925-962` |
| F-9 | Dashboard, the window of blocked items | An item | The full Step or Task page | `BlockedDialog.tsx:32` |
| F-10 | Vision Map assistant, blocker analysis | Add obstacle, Find a helper | Other pages | `BlockerAnalysisResult.tsx:221-233` |

### 2.5 Findings: row menus of lists

| ID | Page | Action | Goes to |
|---|---|---|---|
| L-1 | Goals | Add step | `/steps` |
| L-2 | Steps | Add task | `/tasks` |
| L-3 | Dreams | Add goal | `/goals` |
| L-4 | Vision areas | Add dream | `/dreams` |

Messages and questions that offer a next action leave the page in the same way (L-5): **Add partner** after completing
(`contributionNudge.ts`), **Log contact** and **Add next action** (`NextActionPromptContext.tsx`).

### 2.6 The cause

1. Links to linked records were written as page addresses, before the drawers existed everywhere.
2. The create forms of tasks, steps, blockers, partners and messages live **inside their own list page** (its form
   values, lists of parents and save function). No other page can show them, so other places send the person there with
   `?create=`.
3. Three drawer hooks each know only some kinds of record, although they use the same address words (`open`, `openKind`).

Cause 2 is most of the work: each form must become a window that any page can open.

### 2.7 Link to BRD V115, V109 and V120

- **V115** (not built) found R-5 to R-10 in part. Its decision D-115-4, answered **A**, already says that the same drawer
  shows the other record. V121 extends that answer to all kinds and to forms. It **takes over** FR-115-13, 14, 19, 20
  and 21; the rest of V115 (moving, Previous and Next, Show on the map, progress) stays there.
- **V109** FR-109-13 (not built) asks that **Edit** in a drawer opens the form on the same page. FR-121-09 covers it.
- **V120** (draft) asks that a page does not blank while data is read again. Saving from a window must follow it, or the
  person stays on the page and still sees it vanish.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-121-1 | A person never loses their place by accident | No press inside a drawer or window changes the page path, except the named controls |
| BO-121-2 | A chain of work is done in one place | From a step's drawer: add a task, add a blocker on it, ask a helper, without leaving |
| BO-121-3 | Nothing typed is lost | No action inside a form closes it without asking |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The record drawer and full record page of goals, steps and tasks.
- The drawer of blockers, helpers, partners and messages.
- The forms of dream, goal, step, task, blocker, partner and message, and the dialogs named in section 2.
- The "Add …" actions of section 2.5.

**Out of scope**

- The menu, search, breadcrumbs of a page, notices and dashboard tiles: these are page navigation and stay.
- **View steps**, **View tasks**, **View goals**, **View dreams**, **View map**: they say that they go elsewhere.
- **Streamline** and **Build my plan**: flows of several screens, opened by their own named command.
- Links to lessons, strengths, assessments and settings.
- New fields, new record kinds, changes to business rules or the server.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-121-1 | One record drawer for all seven kinds, with Back |
| DL-121-2 | Create and edit windows for step, task, blocker, partner and message that any page can open |
| DL-121-3 | All links of sections 2.3 to 2.5 changed |
| DL-121-4 | Tests, CHANGELOG, User Guide, Khmer drafts (`docs/km-review-v121.csv`), `docs/UAT_V121.md` |

## 5. Assumptions & Constraints

### Assumptions

- People who press a linked item want to see or change it, and then go on with what they were doing.
- The owner's "almost every page" means the pages with these drawers and forms: Dashboard, Today, Plan, Vision Map,
  Timeline, Dreams, Goals, Steps, Tasks, Obstacles, Who can help, Requests and the reports. `[TBC]` in the browser.

### Constraints

- The stack does not change. No new library. **No migration and no new server call are expected.**
- Every check a form has today (required fields, blocker reason, goal completion, integrity questions) stays.
- Existing addresses, including `?create=`, `?edit=`, `?open=` and `/tasks/{id}`, keep working from outside: bookmarks,
  reminders, copied links and the connector for Claude.
- Forms move out of large pages (`TasksBoardPage.tsx`, about 1,000 lines) into parts of their own. Each form is moved
  once and used by its old page too; there are no second copies.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-121-1 | How much to build? | **A.** All, in three building phases. **B.** Phases 2 and 3 only (drawer and forms opened from it). | **A**, with a stop after each phase | **A** (recommended; taken with the order to build) |
| D-121-2 | Does **Full screen** stay in the drawer? | **A.** Yes: the person asks for it by name. **B.** Remove it; `/tasks/{id}` opens only from outside links. | **A**, as D-115-4 | **A** (recommended; taken with the order to build) |
| D-121-3 | Do "Add goal, step, task, dream" in list menus open in place too? | **A.** Yes. **B.** No, only what is inside drawers and windows. | **A**: the same word then always does the same | **A** (recommended; taken with the order to build) |
| D-121-4 | What does the dream or vision area in a record's path do? | **A.** Opens its edit window over the drawer, which has **Open the map** (or **View dreams**). **B.** Leaves for the map, as V115 FR-115-14 says; the control is renamed so that it says so. | **A**: nothing leaves without saying | **A** (recommended; taken with the order to build) |
| D-121-5 | How many layers? | **A.** One drawer and at most two windows over it. **B.** No limit. | **A**: more layers cannot be followed, least of all on a phone | **A** (recommended; taken with the order to build) |

## 6. Functional Requirements

The requirements are written for the recommended option of every decision.

### 6.1 WP1 One drawer

| ID | Requirement |
|---|---|
| FR-121-01 | Every page that opens a record drawer can show all seven kinds in it: goal, step, task, blocker, helper, partner, message. |
| FR-121-02 | A press on a linked record in a drawer (path, children, side panels, story, "Next action", "Created from") shows it **in the same drawer**. The page behind keeps its path, filters, sort, view, fold state and scroll. |
| FR-121-03 | The address holds the record shown (`?open=&openKind=`). Browser **Back** returns to the record before it. **Close** and Esc close the drawer at once, however many records were visited, and Back afterwards does not open it again. |
| FR-121-04 | With more than one record visited, the drawer has its own **Back** button, naming where it goes: "Back to S-004". |
| FR-121-05 | After closing, focus returns to the row or card that opened the first record. |
| FR-121-06 | A blocker on a record opens that blocker, a message that message, a partner that partner. No link in a drawer opens a whole list. |
| FR-121-07 | **Full screen** stays and is the only control in the record's top bar that leaves the page (D-121-2). |
| FR-121-08 | On the full page of a record, the same presses open the drawer over that page. |

### 6.2 WP2 Edit and add in place

| ID | Requirement |
|---|---|
| FR-121-09 | **Edit** on any record in a drawer opens its full form in a window over the drawer, on every page. After saving, the window closes and the drawer shows the new values. |
| FR-121-10 | **+ Task** on a step and **+ Step** on a goal add in a window (or on a line inside the record), with the parent already set. **Add another** keeps it open. The new item shows in the list of children at once. |
| FR-121-11 | **+ Obstacle** opens the blocker form over the drawer, filled with the step or task and its title. After saving, the offer "Find who can help" stays in the same place. |
| FR-121-12 | **+ Partner** and **+ Message** open their forms over the drawer, linked to the record they were opened from. **This also fixes R-4**: a message from a task or goal keeps that link. |
| FR-121-13 | **Write a message** in the drawer of a partner or helper opens the message form over the drawer, with the same values as today. |
| FR-121-14 | Blocked tasks and blockers keep their actions in the drawer: Get help, Break it down, Mark complete, change status, Archive and Restore. Each acts in place. |
| FR-121-15 | A dream in the path opens the dream's edit window; a vision area opens its edit window (D-121-4). Each window has a named button to leave for the map or the dreams. |

### 6.3 WP3 Inside forms and dialogs

| ID | Requirement |
|---|---|
| FR-121-16 | **Create the task**, **Turn into a task**, **Create the meeting task**, **Write a message** and **Add an obstacle** inside a form (F-1 to F-3, F-5, F-7) open a second window over the first. The first keeps every typed value. After saving the second, the person is back in the first, which shows the result. |
| FR-121-17 | **Add a step first** (F-4) adds the step in a second window; the blocker form then has it chosen. |
| FR-121-18 | At most two windows stand over a drawer (D-121-5). In the second, the actions of FR-121-16 are not offered. |
| FR-121-19 | A link to a saved item on the last screen of a finished flow (F-8) closes the flow and opens that item in the drawer on the same page. |
| FR-121-20 | An item in the Dashboard window of blocked items (F-9) opens in the drawer over the Dashboard; closing it returns to the window. |
| FR-121-21 | The actions of the blocker analysis (F-10) open windows over the Vision Map; the analysis stays. |
| FR-121-22 | A window over another, or over a drawer, closes only itself: Esc, the close button and the backdrop act on the top layer. |
| FR-121-23 | Closing a window with typed changes asks first (V98). Opening a second window never counts as closing the first. |

### 6.4 WP4 Add from lists

| ID | Requirement |
|---|---|
| FR-121-24 | **Add goal**, **Add step**, **Add task** and **Add dream** in the row menu of a list (L-1 to L-4) open the form on the same page, with the parent set (D-121-3). The message after saving has **Show**, which opens the new item in the drawer. |
| FR-121-25 | The same applies to **Add partner** in the message after completing a goal or dream, and to **Add next action** and **Log contact** in the question and message about a next action: they open a window where the person is. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-121-01 | A save from a window updates the drawer and the list behind without blanking either (V120). |
| NFR-121-02 | A second record opens in the drawer within 300 ms when the plan is loaded already; the whole plan is not read again for it. |
| NFR-121-03 | WCAG 2.2 AA: focus stays inside the top layer, returns to the control that opened it, and each layer has a name that is read out. Messages and their **Undo** can be reached from any layer (V116). |
| NFR-121-04 | On a phone a window over a drawer fills the screen and has its Close and Save in reach; no page scrolls sideways from 360 px. |
| NFR-121-05 | A coach's read-only view stays read-only in every layer. Each person still sees only their own records. |
| NFR-121-06 | Light and dark mode and all interface styles follow DESIGN.md: one solid button on each layer. |
| NFR-121-07 | All new texts exist in English and as Khmer drafts. |

### Business rules

| ID | Rule |
|---|---|
| BR-121-1 | Nothing inside a drawer or window leaves the page unless its words say so. |
| BR-121-2 | A link opens the thing it names, never only its list. |
| BR-121-3 | What can be saved in the form on a list page is saved the same way, with the same checks, from a window elsewhere. |

### Data and API

| Item | Change |
|---|---|
| Database, server, connector | None |
| Browser | One drawer controller for all kinds; form windows shared by pages; the files of sections 2.3 to 2.5 |

### Example: a blocked task, without leaving the Vision Map

> Map → drawer of step S-004 → task T-012 → blocker "No budget" → **Edit** (window) → a helper → **Write a message**
> (second window) → save → back in the blocker → save → **Close**. The map is where it was.

## 8. User Acceptance Criteria

| ID | Criterion | Requirement |
|---|---|---|
| AC-121-01 | In the drawer of a step on the Steps page I add a task. I am still on Steps, the drawer is open and the task is listed. | FR-121-10 |
| AC-121-02 | From a goal's drawer I open a step, then a task, press Back twice and see the goal. Close returns to my row. | FR-121-02 to 05 |
| AC-121-03 | On a task I press a blocker: that blocker opens, and I edit and save it there. | FR-121-06, 09 |
| AC-121-04 | On a task I add a blocker, a partner and a message. The path of the page never changes, and the message shows on the task. | FR-121-11, 12 |
| AC-121-05 | In a half-filled blocker form I create a task from a suggestion. Afterwards every letter is still in the blocker form. | FR-121-16, 23 |
| AC-121-06 | With two windows open, Esc closes only the upper one. | FR-121-22 |
| AC-121-07 | After Get help I press the follow-up task: it opens over the page where I started. | FR-121-19 |
| AC-121-08 | On the Dashboard I open a blocked task from the window, close it, and am in the window again. | FR-121-20 |
| AC-121-09 | On Goals I choose Add step and save: I am still on Goals with the same filters. | FR-121-24 |
| AC-121-10 | **Full screen** still opens the page of the task, and an old link `/tasks?create=task` still opens the form. | FR-121-07, constraints |
| AC-121-11 | On a phone I do AC-121-01 to 06 without moving sideways. | NFR-121-04 |
| AC-121-12 | An automatic browser round presses every link and button in all seven drawers and fails when the path changes without a named control. | BR-121-1 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request, is useful alone, and ends with a stop for the product owner.

| Phase | Work | Requirements | Size |
|---|---|---|---|
| 1 Decide and confirm | D-121-1 to D-121-5; try the findings of section 2 in the running app and record what differs | – | Small |
| 2 Drawer | One drawer for all kinds; linked records in place | FR-121-01 to 08, 14, 19, 20 | Medium |
| 3 Forms over the drawer | Forms moved into shared windows; edit and add; dream and area | FR-121-09 to 13, 15 | Large |
| 4 Forms in forms, and lists | Second window; row menus and messages | FR-121-16 to 18, 21 to 25 | Medium |

No time estimate is given: who builds it, and when, is not decided.

### Tests to add

- Unit: for each link of section 2, the path does not change; Back and Close with three records visited; old `?open=`
  links without `openKind`; typed values kept under a second window; Esc with two layers.
- Present tests that expect a page change are updated, not removed.
- Browser: AC-121-12, on computer and phone size, in English and Khmer.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Moving forms out of their pages drops a check or a default | One shared form, used by the old page too (BR-121-3); present tests stay |
| Layers become confusing, mostly on a phone | At most two windows (FR-121-18); Back names its target |
| Drawer history fights the browser's Back | One controller owns `open` and `openKind`; tested on its own (FR-121-03) |
| The three old drawer hooks disagree during the change | They are replaced in one phase (2) |
| Another branch changes `RecordDetail.tsx` (V102, V103, V115) | Small pull requests; merge `main` before each (CLAUDE.md) |
| A new link is later written as a page address again | The browser round of AC-121-12 runs in CI |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-121-1 to D-121-5; accepts each phase |
| Participants who plan daily | Try the example of section 7 |
| Khmer editor | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | Ordered the build of all phases | 26 Dec 2026 |
