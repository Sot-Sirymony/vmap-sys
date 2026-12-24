# Business Requirements Document

> **Document note:** BRD **V100.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V99.0.0. Everything in those documents stays in force unless a requirement below changes it. V100 makes
> VMS an app people can **rely on**: it never turns into a blank page, it opens faster on a slow connection, and marking
> work as done takes one press and can be undone. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "please advise write next BRD v100 for recommend improve
> UX/UI on current system".
>
> **How the request was read:** as for V98 and V99, this document advises what to improve next, and looks only at what
> those two do not cover. Section 11 lists what was considered and left out.
>
> **Checked against** `main` at `48e778c`, by **using the running app** in a browser with an example plan, on a fast
> connection, on a slow one (1.6 Mbit/s, 300 ms delay, files compressed) and with the connection switched off. Nothing
> is built yet.
>
> **V97** is a draft. **V98** and **V99** are approved but not built. V100 needs none of them; see section 9.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v100.0.0 · **Status:** Decisions D-100-1 to D-100-5 answered by
> the product owner (each with option A, 24 Dec 2026); phases 2 and 3 built, phase 4 in progress; UAT to do ·
> **Date:** 24 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V100 does |
|---|---|---|
| P-1 | **The whole app can turn white.** When the file of a page cannot be loaded, everything disappears: menu, title, page. Reconnecting does not help, and neither does Back. Only a reload does | A message in the place of the page, with **Try again**; the menu stays |
| P-2 | **The same is expected after every new release**, for people who left VMS open: the old page files are gone | VMS notices the new version and loads it, without losing typed text |
| P-3 | **The sign-in page downloads 651 KB**, and is ready after 4.3 seconds on a slow connection. About half is not needed there: all Khmer texts, also for people who use English, and the code for charts | At most 350 KB |
| P-4 | **On a computer a task cannot be marked done in the Tasks list.** On a phone it can, since V86 | The status in the lists of tasks, steps and goals can be changed on a computer too |
| P-5 | **"Done" cannot be undone.** One press on the circle on the Dashboard completes a task at once. The message has no Undo | Undo after every change of status |

**P-1 is a defect, not a wish.** It can be corrected at once as a small patch, before any of the approved versions.

### Before and after

| | Today | After |
|---|---|---|
| Page cannot be loaded | Blank page | Message, **Try again**, menu still there |
| Sign-in page, first visit | 651 KB, 4.3 s | **at most 350 KB, at most 3 s** |
| Mark a task done from the Tasks list, computer | Open the task, open the status, choose (3 presses) | **2 presses** |
| Take back "done" on the Dashboard | Find the task again, open it, change the status | **1 press** |

"After" is what the requirements ask for. It was not tried in the browser.

**The product owner chose option A for every decision on 24 Dec 2026.** Phase 2 is the first to build, once the product
owner gives the go-ahead.

**A word on the order of work.** V97, V98 and V99 are written, but not built. The advice is to build before a V101 is
written: people using the new versions will tell more than a further review can.

## 2. Project Background

### 2.1 The blank page

| Test | Result |
|---|---|
| Open Goals. Switch the connection off. Press **Steps** in the menu, a page not opened before | The page is **completely white** |
| Switch the connection on again and wait 4 seconds | Still white |
| Press Back | Still white |
| Reload | VMS works again |
| Connection on, but the file of the page is missing on the server, as after a new release (Journal was used) | **Completely white** |

The cause is in the code: each page is a file of its own that is loaded when it is first opened, and nothing in the app
catches a failure. The same would happen after any unexpected error while a page is drawn.

What already works well: saving a form without a connection keeps the form open, with "VMS could not be reached. Check
your internet connection and try again. Your text is still here."

### 2.2 The time until VMS can be used

| Measured on the slow connection | Result |
|---|---|
| Sign-in page, first visit | 4.3 s; 24 files; 651 KB |
| Today, opened by its address, files already on the computer | 3.2 s until the title shows |
| Tasks, the same | 2.7 s |
| Goals, the same | 1.7 s |
| First press on Tasks in the menu | 4.0 s until the list shows |
| Next presses in the menu | about 0.1 to 0.2 s |

Moving around is fast once VMS is open. The **first** visit and the first page are slow.

What the sign-in page downloads:

| Part | Compressed | Needed there? |
|---|---|---|
| Khmer texts (in the file `sizes-….js`) | about 225 KB | Only in Khmer |
| Charts | 111 KB | No |
| React, MUI and routing | 198 KB | Yes |
| Everything else | about 117 KB | Mostly |

Each page opened by its address also asks the server 14 to 18 questions. Most are small and run side by side, but on a
slow connection the last answer decides when the page is quiet. In production the first call may also wait for the
server to wake up; that was not measured.

### 2.3 Marking work as done

| Place | How to mark a task done today | Undo? |
|---|---|---|
| Dashboard, "Next up" | Press the circle, 1 press | **No** ("Task completed: …") |
| Tasks, list on a phone | Press the status, choose | Not tested |
| Tasks, list on a **computer** | Not possible. The status is only a label, and the row menu has Edit and Archive | – |
| Tasks, board on a computer | Drag the card | Not tested |
| The page of a task | Open the status, choose, 2 presses | **No** ("Status changed to Completed.") |
| Vision Map tree | Change the status | Yes |

Steps and goals follow the same pattern: changeable in the phone list, a label in the computer list. Marking a task done
also sets its progress to 100%, so a mistake loses the old progress number.

### Strengths (keep)

- After the first page, moving between pages is quick.
- A failed save never loses the form (V94).
- The phone status sheet (V86) is a good model, and so is Undo in the tree.
- The weekly and monthly reviews open as short steps ("1 of 5", "1 of 4") with "Save and finish later".

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-100-1 | Never a blank page | 0 blank pages in the tests of section 2.1, on every page |
| BO-100-2 | A new release disturbs nobody | A tab open during a release goes on working, or updates itself, without lost text |
| BO-100-3 | Quick to open | On the slow connection the sign-in page can be used within 3 seconds |
| BO-100-4 | Done in the place where you see it | Status can be changed in every list of tasks, steps and goals, on every screen |
| BO-100-5 | No fear of a wrong press | Every change of status can be undone in one press |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- What VMS shows when a page cannot be loaded or drawn, on all pages, also the public ones.
- New releases while VMS is open.
- What is downloaded before sign-in and for the first page.
- Changing the status of tasks, steps and goals in lists, on the Dashboard, on Today, on the boards and on their own
  pages, with Undo.

**Out of scope**

- Using VMS without a connection, and installing it as an app.
- Hosting plans, the speed of the server and its wake-up time.
- Filters, search and kept text (V98); the forms and the first minutes (V99).
- Changing priority or dates inside tables.
- New statuses, or other rules for blocked and completed work.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-100-1 | An error page inside the app, and one for the whole app |
| DL-100-2 | Update to a new release |
| DL-100-3 | Khmer texts and charts loaded only when needed; a size limit checked by CI |
| DL-100-4 | Status control in the computer lists of tasks, steps and goals |
| DL-100-5 | One shared Undo for status changes |
| DL-100-6 | Tests, CHANGELOG, User Guide, Khmer drafts (`docs/km-review-v100.csv`), `docs/UAT_V100.md` |

## 5. Assumptions & Constraints

### Assumptions

- Some people use VMS on a phone network that is slow or drops out. How many was not measured.
- Production compresses files like the test did.

### Constraints

- The stack does not change. **No new library, no migration.** No new endpoint is expected; Undo uses the existing ways
  to save a status and progress.
- The service worker of V87 stays as it is: it stores no pages and no plan data (NFR-87-06).
- The rules stay: a blocked task needs a reason, and a goal is completed only as today.
- Khmer must never flash in English first when the page opens.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-100-1 | How much of this to build? | **A.** All, in three building phases. **B.** Only the blank page and new releases (phase 2). | **A**, with phase 2 first in any case | **A** (recommended; chosen by the product owner) |
| D-100-2 | When is the blank page corrected? | **A.** At once, as a small patch before V98 and V99. **B.** Together with the rest of V100. | **A**: it can hit anybody, and hits most after a release. V98 and V99 bring several releases | **A** (recommended; chosen by the product owner) |
| D-100-3 | What happens in an open tab after a new release? | **A.** VMS loads the new version by itself at the next change of page, when no form is open; otherwise it shows "A new version is ready" with **Update**. **B.** Always only the message. | **A**: most people never notice it, and no text is lost | **A** (recommended; chosen by the product owner) |
| D-100-4 | How is the status changed in a list on a computer? | **A.** Press the status and choose, as on a phone. **B.** A tick box for "done" at the start of the row. | **A**: the same everywhere, and it covers all statuses. **B** is one press less, but stands beside the box that selects rows | **A** (recommended; chosen by the product owner) |
| D-100-5 | How long can a status change be undone? | **A.** While the message shows; it stays until it is closed or the page changes. **B.** 6 seconds. | **A**: this is the present rule for messages with an action (FR-NAV-04), and gives slow readers time | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

The requirements are written for option A of every decision.

### 6.1 WP1 Never a blank page

| ID | Requirement |
|---|---|
| FR-100-01 | When a page cannot be loaded, the menu and top bar stay, and the page area says "This page could not be opened", with the likely reason and **Try again**. |
| FR-100-02 | Without a connection the text is "You are offline. This page opens when the connection is back." When it is back, the page opens by itself. |
| FR-100-03 | Choosing another page or pressing Back always works from the error page. |
| FR-100-04 | When drawing a page fails for another reason, the same place shows "Something went wrong on this page", with **Try again**, **Go to Today** and the reference for a report. |
| FR-100-05 | When the whole app fails, a simple page with **Reload** appears. It needs no other file. |
| FR-100-06 | When one window or panel fails, such as a chart or a dialog, only that part shows the message. |
| FR-100-07 | Each failure is written to the existing error log for Admins, without any text from the plan. |

### 6.2 WP2 New releases

| ID | Requirement |
|---|---|
| FR-100-08 | VMS knows when the open version is older than the released one: when a page file is missing, and by a small check when the tab is used again after a while. |
| FR-100-09 | With no form open, the next change of page loads the new version and opens the chosen page (D-100-3). |
| FR-100-10 | With a form open or text not saved, VMS shows "A new version is ready" with **Update**, and does nothing by itself. |
| FR-100-11 | VMS reloads by itself at most once for the same page. If that does not help, the message of FR-100-01 shows. It never reloads again and again. |

### 6.3 WP3 Quick to open

| ID | Requirement |
|---|---|
| FR-100-12 | The Khmer texts are a file of their own. It is loaded when the language is Khmer, or when the person changes to Khmer. |
| FR-100-13 | In Khmer the first screen appears in Khmer. Until the texts are there, a neutral loading sign shows, not English. |
| FR-100-14 | If the Khmer texts cannot be loaded, VMS opens in English, says so and offers **Try again**. |
| FR-100-15 | The code for charts is loaded only on pages that show a chart. |
| FR-100-16 | After sign-in, when the connection is quiet, VMS loads the files of Today, Tasks and Vision Map in advance, but not when the device asks to save data. |
| FR-100-17 | Pages opened by their address show the title and the frame first, and do not wait for questions that only small signs need, such as counts in the menu. |

### 6.4 WP4 Done, and undone

| ID | Requirement |
|---|---|
| FR-100-18 | In the lists of tasks, steps and goals on a computer the status is a button that opens the choices, with the same rules and order as on a phone (D-100-4). |
| FR-100-19 | Blocked asks for the reason, and completing a goal or step asks what it asks today. |
| FR-100-20 | After each change of status in the places of section 2.3, the message says what changed and has **Undo**. |
| FR-100-21 | Undo brings back the status, the progress and the reason for being blocked as they were. |
| FR-100-22 | If the record was changed elsewhere in the meantime, Undo changes nothing and says so. |
| FR-100-23 | A question that follows a completed task, such as the next action or completing the step above, does not hide Undo. |
| FR-100-24 | The row stays in its place until the list is loaded again, so that it does not vanish under the mouse. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-100-01 | The sign-in page downloads at most 350 KB compressed in English. CI fails when the limit is passed. |
| NFR-100-02 | On the slow connection of section 2.2 the sign-in page can be used within 3 seconds, measured the same way. |
| NFR-100-03 | In Khmer the sign-in page is not slower than today. |
| NFR-100-04 | WCAG 2.2 AA: error pages take the focus and are read out; the status button and Undo work with the keyboard; the status is never shown by colour alone. |
| NFR-100-05 | The error page and the version check send no text of the plan. |
| NFR-100-06 | Light and dark mode and all three interface styles follow DESIGN.md. |
| NFR-100-07 | All new texts exist in English and as Khmer drafts. The texts of FR-100-02, FR-100-05 and FR-100-14 are part of the first download in both languages. |

### Business rules

| ID | Rule |
|---|---|
| BR-100-1 | No failure of one page may take away the menu. |
| BR-100-2 | VMS never reloads by itself while text is not saved. |
| BR-100-3 | A change of status by one press can be undone by one press. |

### Data and API

| Item | Change |
|---|---|
| Database | None |
| Server | None expected. To check while building: whether the present status calls are enough for FR-100-21 and FR-100-22 |
| Hosting | A small file with the version number, published with each release and never stored by the browser |
| Browser | Error boundaries, version check, separate files for Khmer and charts, a shared status control and Undo |

### Example: a page that cannot be opened

> **This page could not be opened**
> The connection was lost. Your saved work is safe.
> **[Try again]** Go to Today

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-100-01 | I switch the connection off and open a page I have not opened yet: I see a message and the menu, not a white page. |
| AC-100-02 | I switch the connection on: the page opens by itself. |
| AC-100-03 | From the message I can go to another page or back. |
| AC-100-04 | VMS is open while a new version is released. I open another page: it opens in the new version. |
| AC-100-05 | The same with a half-filled form: nothing reloads, I see "A new version is ready", and my text is still there. |
| AC-100-06 | On a slow connection the sign-in page is ready within 3 seconds. |
| AC-100-07 | With Khmer chosen, I never see English texts first. |
| AC-100-08 | I change the language to Khmer and back: every text changes. |
| AC-100-09 | In the Tasks list on a computer I press the status and choose Completed. The same works for steps and goals. |
| AC-100-10 | I press the wrong circle on the Dashboard and press Undo: the task has its old status and its old progress. |
| AC-100-11 | Undo works in the same way in the lists, on Today, on the boards and on the page of a task. |
| AC-100-12 | Choosing Blocked still asks for the reason. |
| AC-100-13 | Sorting, dragging, selecting, bulk actions and the phone lists work as before. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-100-1 to D-100-5 | – |
| 2 Never blank | WP1 and WP2 | Small |
| 3 Quick to open | WP3 | Small to medium |
| 4 Done and undone | WP4 | Medium |

### Order with V97 to V99

| Order | Build | Why |
|---|---|---|
| 1 | **V100 phase 2** (never blank) | A defect; and each later release can trigger it |
| 2 | V98 phase 2 (lists) | Used every day |
| 3 | V98 phase 3 with V99 phase 2 (typed text and forms) | The same form dialog |
| 4 | V100 phase 4 (done and undone) | Uses the lists after V98 |
| 5 | V99 phase 3 with V100 phase 3 (first minutes, quick to open) | Both shape the first impression |
| 6 | V98 phase 4 (search, phone pages) | The only larger server change |

V97 is small and fits anywhere after its decisions.

### Where the work goes

| Phase | Files |
|---|---|
| 2 | A new `components/common/PageErrorBoundary.tsx`; `App.tsx`; `main.tsx`; `hooks/useClientErrorLog.ts`; `vite.config.ts` (version file); `render.yaml` (how long the version file is kept) |
| 3 | `i18n/translate.ts`, `i18n/km.ts` (loaded separately; its content does not change), `vite.config.ts`, the pages that import charts, `.github/workflows/ci.yml` (size limit) |
| 4 | `TasksBoardPage`, `StepsPage`, `GoalsPage`, `DashboardPage`, `TodayPage`, `RecordDetailPage`; a shared hook for the status change; `PhoneControls.tsx` as the model |

### Tests to add

- Unit: a page that fails to load, a page that fails to draw, one reload only, no reload with a form open; Undo with old
  progress and reason.
- Browser: section 2.1 again for each page in the menu; an old tab after a release; size and time of the sign-in page;
  Khmer from the first screen; the status in three lists; Undo in each place.
- The tests that read Khmer texts directly must still pass when the texts are a file of their own.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| VMS reloads in a circle | At most one reload for each page (FR-100-11), with a test |
| A reload loses text | Never while a form is open (BR-100-2) |
| Khmer texts arrive late and English flashes | FR-100-13, checked on the slow connection |
| Many files use Khmer texts directly at start-up, so that splitting them is more work than expected | Phase 3 starts with a short trial; if it fails, charts alone save about 111 KB, and the 350 KB limit is discussed again |
| Undo and "complete the step above?" get in each other's way | FR-100-23; tried with real cases in UAT |
| A press on the status opens the choices by accident | Nothing changes until a choice is made, and it can be undone |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-100-1 to D-100-5; accepts each phase |
| UAT testers | One person on a slow phone network; one who uses VMS in Khmer |
| Khmer reviewer | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V100

| Candidate | Why not now |
|---|---|
| Khmer review inside the app | Still waits for a reviewer. The review files hold 3,880 rows without a corrected text filled in |
| Clearing the open UAT lists | The 54 UAT files in the repository have 877 empty boxes and no ticked one. If the tests were done elsewhere, the files should say so; if not, a short round on the most used pages is worth more than a new feature |
| Using VMS without a connection | Large: conflicts between devices, and plan data kept on the device |
| Shorter weekly and monthly reviews | Opened in this check: they already go step by step |
| Changing priority and dates inside tables | After people have used the status control |
| Fewer questions to the server for each page | FR-100-17 takes the visible part; the rest needs measuring in production first |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-100-1 to D-100-5: option A; building not started yet | 24 Dec 2026 |
