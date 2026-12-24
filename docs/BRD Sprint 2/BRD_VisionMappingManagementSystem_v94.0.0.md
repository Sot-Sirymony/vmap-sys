# Business Requirements Document

> **Document note:** BRD **V94.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V93.0.0. Everything in those documents stays in force unless a requirement below changes it. V94 makes
> every create, edit, archive, restore and delete dialog show its own errors: **an action started in a dialog reports
> its failure in that dialog, never on the page behind it.** It does not remove a feature, a rule, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write BRD V94 for improvement all crude operations action
> under form Modals, should load err message exceptions on Modal form not load message error on page this wrong ux
> experience".
>
> **How the request was read:**
> - "Crude operations" means CRUD operations: create, edit, archive, restore and delete.
> - "Form Modals" means every window that opens over a page and changes data: form dialogs, confirm dialogs, bottom
>   sheets and drawers.
> - "Err message exceptions" means every failure: a server refusal, a field that is not valid, no connection, a server
>   fault.
> - Errors that belong to the page itself, such as a list that cannot load, stay on the page.
>
> **Checked against** `main` at `f55a5dc` by reading the code. The main fault was also **reproduced** with a temporary
> test of the Goals page, which was then deleted (section 2). The other places were read, not run. Files read:
> - `hooks/useCrudEntity.ts`, `components/common/CrudModalForm.tsx`, `Modal.tsx`, `ConfirmDialog.tsx`,
>   `RowActionsMenu.tsx`, `BulkArchiveAction.tsx`, `ErrorMessage.tsx`, `BottomSheet.tsx`, `context/ToastContext.tsx`
> - `api/apiClient.ts`; `exception/GlobalExceptionHandler.java`, `exception/Problems.java`, `dto/request/GoalRequest.java`
> - The error handling of the pages and dialogs listed in section 2; `DESIGN.md`
>
> **Document ID:** BRD_VisionMappingManagementSystem_v94.0.0 · **Status:** Decisions D-94-1 to D-94-6 answered by
> the product owner (each with the recommended option); nothing is built · **Date:** 24 Dec 2026

---

## 1. Executive Summary

Today, when a person presses **Create goal** and the server refuses, the form stays open but says nothing. The reason
appears on the page **behind** the form, dimmed and often covered. It looks as if the button does not work.

V94 sets one rule for the whole system:

| Where the action started | Where its error appears |
|---|---|
| A form dialog | In that dialog: beside the field when the server names one, else in one message above the buttons |
| A confirm dialog (archive, restore, delete) | In that dialog, which stays open until the server has answered |
| The page itself (loading the list, moving a card, adding a row) | On the page, as today |

After a failure the dialog stays open, everything typed is kept, and the person can correct it and press the button again.

### Four things to know before approving

| # | Finding | What V94 does |
|---|---|---|
| L-1 | **One shared cause covers most of the problem.** The nine main CRUD pages use the same hook, which keeps "the list did not load" and "the save failed" in one variable that the page shows | Splits them in the shared hook and form. The nine pages follow with small edits |
| L-2 | **Confirm dialogs close before the server answers**, so they have nowhere to show an error | They wait, show progress, and close only on success |
| L-3 | **The server already names the wrong fields**, in the `errors` list of its answer, but the web client throws that list away | Reads it and shows each message beside its field |
| L-4 | **Many dialogs already do this correctly**, each with its own look | They keep their behaviour and get the one shared look |

**Recommendation:** approve with option A for every decision. No database migration and no new library are needed.

## 2. Project Background

### What happens today (reproduced on the Goals page)

The test opened **Create goal**, filled it in and made the server refuse the save.

| Check | Result |
|---|---|
| Is the message inside the dialog? | **No**, it is on the page behind |
| Can a screen reader reach it? | **No**. The page behind an open dialog is hidden from screen readers |
| What does the message offer? | **Retry**, which reloads the list. It does not send the form again |
| After **Cancel**, is the message gone? | **No**. It stays on the page for a form that is no longer open |

### Why it happens

1. `useCrudEntity` has one `error` for loading, saving, archiving, restoring and deleting.
2. Each page shows that `error` above its list, with **Retry** wired to the list reload.
3. `CrudModalForm` has no place for an error. It only learns that the save returned `false`.
4. `RowActionsMenu` and `BulkArchiveAction` close their question first and call the server afterwards.
5. `apiClient` keeps the server's message but drops its `errors` list (field and message).

### Inventory

**Group A: the dialog stays open and the error shows behind it**

| ID | Dialog | File |
|---|---|---|
| A-1 | Vision Area: create, edit | `pages/VisionAreasPage.tsx` |
| A-2 | Dream: create, edit | `pages/DreamsPage.tsx` |
| A-3 | Goal: create, edit | `pages/GoalsPage.tsx` |
| A-4 | Step: create, edit | `pages/StepsPage.tsx` |
| A-5 | Task: create, edit | `pages/TasksBoardPage.tsx` |
| A-6 | Partner: create, edit, including the "record why you are proceeding" check | `pages/PartnersPage.tsx` |
| A-7 | Obstacle: create, edit | `pages/ObstaclesPage.tsx` |
| A-8 | Message: create, edit | `pages/CommunicationBuilderPage.tsx` |
| A-9 | Review: create, edit | `pages/ReviewsHistoryPage.tsx` |
| A-10 | Ideal partner profile: save, remove | `pages/StepsPage.tsx` |
| A-11 | Strength or gap: edit | `pages/StrengthsPage.tsx` |
| A-12 | Boil it down: "Test it small" | `components/streamline/StreamlineGround.tsx` |
| A-13 | Disconnect an app | `components/common/ConnectedAppsCard.tsx` |

**Group B: the dialog closes first and the error shows afterwards on the page (B-17: in a flag)**

| ID | Dialog | File |
|---|---|---|
| B-1 | Archive or delete one record, from the row menu (11 pages and views) | `components/common/RowActionsMenu.tsx` |
| B-2 | Archive, restore or delete selected records (10 pages) | `components/common/BulkArchiveAction.tsx` |
| B-3 | Archive or delete selected rows on the Vision Map | `components/vision-map/tree/TreeSelectionBar.tsx` |
| B-4 | Archive on the timeline | `hooks/useTimelineActions.tsx` |
| B-5 | Delete a helper permanently | `pages/HelpersPage.tsx` |
| B-6 | Report: rename, move to series, change scope, finalise, archive, delete | `pages/SavedReportPage.tsx` |
| B-7 | Streamline review: skip a stage, stop, cancel, leave no open items | `pages/StreamlineReviewPage.tsx` |
| B-8 | Boil it down: skip | `components/streamline/StreamlineGround.tsx` |
| B-9 | Inner blocker: make a habit, stop the habit | `components/inner-blockers/InnerBlockerList.tsx` |
| B-10 | Habit: archive | `components/today/HabitsBlock.tsx` |
| B-11 | Today: move an item to another date | `components/today/TodayRow.tsx` |
| B-12 | Strength or gap: remove | `pages/StrengthsPage.tsx` |
| B-13 | Connected apps: stop sharing, undo a change | `components/common/ConnectedAppsCard.tsx` |
| B-14 | Add the five life areas | `components/growth/LifeAreaSelect.tsx` |
| B-15 | Undo the last added plan | `components/plan-builder/UndoLastAdd.tsx` |
| B-16 | Issue reports: confirm an action | `pages/IssueReportsPage.tsx` |
| B-17 | Record details: complete a goal anyway | `components/record-detail/RecordDetail.tsx` |

**Group C: the error shows as a short flag (toast)**

| ID | Dialog | Extra problem | File |
|---|---|---|---|
| C-1 | "What is blocking this task?" | The flag is shown as a **success** (green tick), because no kind is given, and goes away after 6 seconds | `components/record-detail/RecordDetail.tsx` |

**Group D: already right.** These show their error inside the dialog and need only the shared look: the Dream edit dialog
on the Vision Map, the Vision Area and Dream wizards, the helper form, mark as blocked, ask for help, close an obstacle,
get help, break down, gap step, gap cover, contact log, user and role dialogs, triage and report an issue, catch up,
close the day, plan my day, add to Today, guided reviews, share a report, and add on the timeline.
Today they use **four** different styles for the same thing (`ErrorMessage`, a plain `Alert`, red text in a paragraph,
red small text).

Dialogs not listed here (for example browser questions made with `window.confirm`) are checked in phase 1.

### Strengths (keep)

- A failed save on the CRUD forms already keeps the form open with the typed text.
- Server errors are safe to show: short, no internal names, with a reference number for faults (V10, V33).
- DESIGN.md already asks for "red text under the field", and V78 for errors "by their cause". V94 applies both.

### Gaps (change)

| ID | Gap | Effect |
|---|---|---|
| G-94-1 | Save errors appear behind the form (group A) | People press again and again, or think the save worked |
| G-94-2 | Confirm dialogs close too early (group B) | The person must find the record and start again; a typed reason or name has to be opened again |
| G-94-3 | Old errors stay after the form is closed | The page reports a problem that no longer exists |
| G-94-4 | **Retry** beside a save error reloads the list | The button does not do what the person expects |
| G-94-5 | Field errors are not shown by the field, and use code names ("title: size must be between 0 and 220") | Hard to understand, hardest in long forms such as Dream and Task |
| G-94-6 | A failure can look like a success (C-1) | Wrong information |
| G-94-7 | On the nine CRUD pages server messages are not passed through the translation | English text in the Khmer interface |

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-94-1 | Errors appear where the person is looking | 0 dialogs in groups A, B and C that report a failed action outside themselves |
| BO-94-2 | Nothing typed is lost | 100% of failed saves keep every field |
| BO-94-3 | The person knows what to correct | Every field named by the server, and shown in the form, has its message beside it |
| BO-94-4 | Everyone can notice the error | The message is announced by screen readers and gets focus; it is visible at 360 px without searching |
| BO-94-5 | It stays that way | An automatic check fails when a new dialog reports its error on the page |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The shared hook, form, dialog, confirm dialog and row and bulk actions.
- All dialogs in groups A, B and C; the shared look for group D.
- Field errors from the server, in plain words, in English and Khmer.
- Protection against a double save and against closing a dialog while it saves.
- Tests, an automatic check, User Guide, DESIGN.md rule, UAT.

**Out of scope**

- Changing validation rules or business rules. The same things are refused as today.
- Errors of actions made directly on the page: moving a card, reordering, the quick-add row, edits inside a table.
- Pages that are forms themselves: sign in, sign up, settings, Daily Log. They already show errors by the form.
- Redesigning forms or changing their fields.
- "Verify it's you", two-step and behaviour check windows (V20, V21, V92), which have their own rules.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-94-1 | `useCrudEntity`: separate load, form and action errors; actions that report success or the reason |
| DL-94-2 | `components/common/FormError.tsx` (the one message box for dialogs) and `components/common/Field.tsx` (label, hint and error of one field) |
| DL-94-3 | `CrudModalForm`, `ConfirmDialog`, `RowActionsMenu`, `BulkArchiveAction`: show errors, wait for the answer |
| DL-94-4 | `apiClient`: `ApiError` carries the field errors and the reference; `utils/formErrors.ts` turns a failure into messages |
| DL-94-5 | Backend: each entry in `errors` also names the broken rule and its limit |
| DL-94-6 | Groups A, B and C corrected; group D on the shared look |
| DL-94-7 | Tests, `e2e/dialogErrorsV94.e2e.ts` and the automatic check |
| DL-94-8 | DESIGN.md rule, `docs/API.md`, CHANGELOG and User Guide sections, `docs/km-review-v94.csv`, `docs/UAT_V94.md` |

## 5. Assumptions & Constraints

### Assumptions

- The server's messages are correct; V94 changes where and how they are shown.
- The server checks every rule. Checks in the browser are only a help.

### Constraints

- The stack does not change. **No new library and no migration.**
- `errors` in the server's answer may only gain fields, never lose them, because older open browser tabs still read it.
- Files should stay under 800 lines. `GoalsPage`, `DreamsPage`, `StepsPage`, `TasksBoardPage` and `RecordDetail` are
  already over, so new logic goes into the shared files and page edits stay small.
- Shared files: `km.ts` gets one `// V94 ...` block at the end; each document gets its own section.
- New-code coverage at least 80%; the backend minimums stay (94% lines, 75% branches).

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-94-1 | Which windows does the rule cover? | **A.** All windows that change data (groups A, B, C). **B.** Only the create and edit forms (group A). | **A**: with **B**, archive and delete would still fail behind the person's back | **A** (recommended; chosen by the product owner) |
| D-94-2 | Where in the form does the general message go? | **A.** Directly above the buttons. **B.** At the top of the form. | **A**: the person has just pressed the button, so they are looking there. In a long form the top is out of view | **A** (recommended; chosen by the product owner) |
| D-94-3 | What happens to a confirm dialog while it works? | **A.** It stays open, shows "Archiving...", and closes on success. **B.** It closes at once, as today, and a flag reports a failure. | **A**: the only way to keep the error with the question | **A** (recommended; chosen by the product owner) |
| D-94-4 | How do field messages become plain words in both languages? | **A.** The server adds the rule and limit to each field error, and the web page writes the sentence. **B.** Show the server's own text. **C.** Write a message for every rule on the server. | **A**: about 720 rules exist and only 19 have their own message, so **C** is much work and **B** gives "size must be between 0 and 220" | **A** (recommended; chosen by the product owner) |
| D-94-5 | Closing a form that has a failed save? | **A.** Close at once, as today. **B.** Ask first when something was typed. | **A**: Dream, Obstacle and Message forms already keep a draft. **B** can be its own small BRD for the other forms | **A** (recommended; chosen by the product owner) |
| D-94-6 | Bulk actions where some records fail? | **A.** The dialog stays, says how many worked, lists those that failed with the reason, and offers **Try again** for them. **B.** Only the number that failed, as today. | **A**: the person can act on it | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

### 6.1 WP1 The rule

| ID | Requirement |
|---|---|
| FR-94-01 | A failure of an action started in a dialog, sheet or drawer form is shown **inside that window**. It is not also shown on the page or as a flag. |
| FR-94-02 | The window stays open after a failure. Every value, tick and choice is kept. |
| FR-94-03 | The window closes only after the server has confirmed the action, or when the person closes it. |
| FR-94-04 | Success is reported as today: the window closes and a flag says so. |
| FR-94-05 | If the save worked but the list could not be loaded again, the window closes, success is reported, and the **page** shows the loading error with **Retry**. The person is never told to save again something that is saved. |

### 6.2 WP2 Shared hook and form

| ID | Requirement |
|---|---|
| FR-94-06 | `useCrudEntity` keeps three separate errors: **load** (shown on the page, with **Retry**), **form** (shown in the form) and **page action** (moves, reorders, quick add; shown on the page **without** a Retry that reloads). |
| FR-94-07 | The form error is cleared when the form opens, when it closes, when another record is opened, and when the person saves again. |
| FR-94-08 | Editing a field clears that field's own error. The general message stays until the next save. |
| FR-94-09 | `CrudModalForm` receives the form error and shows it, so a page cannot forget it: the property is required by its type. |
| FR-94-10 | **Save & add another** follows the same rule. After a failure nothing is cleared, and the button is the same one to press again. |
| FR-94-11 | Checks a page makes before sending, such as the partner integrity note (A-6), use the same form error and are shown by their field. |

### 6.3 WP3 What the message looks like

| ID | Requirement |
|---|---|
| FR-94-12 | **General message:** one red error box directly above the buttons (D-94-2), with an icon and text. In dialogs with a fixed button bar it sits just above the bar and does not scroll away. |
| FR-94-13 | **Field message:** red text under the field, and a red field border (DESIGN.md). The text says what is wrong and how to correct it. |
| FR-94-14 | When there are field messages, the general box says "Check the marked fields." and does not repeat them. |
| FR-94-15 | If the server names a field that is not in the form, or is hidden, its message goes in the general box, so no error is lost. |
| FR-94-16 | If a marked field is inside a closed "More" section, the section opens. |
| FR-94-17 | After a failed save, focus moves to the first marked field; if there is none, to the general box. The place is scrolled into view. |

### 6.4 WP4 The words

| Failure | Message in the dialog |
|---|---|
| Not valid (400, with field errors) | By field: "Write a title.", "Use at most 220 characters.", "Choose a date." |
| A business rule (400) | The server's message, for example that a goal's date is earlier than one of its steps' dates |
| Not allowed (403) | The server's message |
| Not found (404) | "This record no longer exists. Close this window to refresh the list." |
| Conflict (409) | The server's message |
| Too many tries (429) | The server's message |
| No connection | "VMS could not be reached. Check your internet connection and try again. Your text is still here." |
| Server fault (500, 503) | The server's message and "Reference: {reference}", which can be selected and copied |

| ID | Requirement |
|---|---|
| FR-94-18 | Messages follow the table above. A raw browser text such as "Failed to fetch" is never shown. |
| FR-94-19 | `ApiError` carries the field errors and the reference. The older parts of `ApiError` do not change. |
| FR-94-20 | The server adds to each entry of `errors`: `rule` (for example `NotBlank`, `Size`) and, when there is one, `min` and `max`. The existing `field` and `message` stay. The rejected value is **never** sent back. |
| FR-94-21 | The page writes the sentence from the rule and limit (D-94-4). A rule it does not know shows the server's message. Code names such as `visionAreaId` are never shown. |
| FR-94-22 | Every message goes through the translation. Server messages without a Khmer text are listed in `docs/km-review-v94.csv`. |
| FR-94-23 | After a "not found" answer, closing the window reloads the list. |

### 6.5 WP5 Confirm dialogs, one record and many

| ID | Requirement |
|---|---|
| FR-94-24 | `ConfirmDialog` accepts an action that takes time. While it runs, the button says what is happening ("Archiving...", "Deleting...") and cannot be pressed again. |
| FR-94-25 | On failure the dialog stays open with the error above its buttons, and the button can be pressed again. On success it closes. |
| FR-94-26 | **Restore** from a row menu has no dialog, so its error stays on the page, above the list. The same is true of **Undo** in a flag. |
| FR-94-27 | Bulk actions: when all succeed, the dialog closes as today. When some fail, it stays and shows "{done} of {total} archived." and a list of the failed records with code, title and reason (D-94-6). |
| FR-94-28 | **Try again** repeats only the failed records. **Close** leaves them selected; those that worked are no longer selected. |
| FR-94-29 | Bulk archive, which today reports only the first error and not which records were archived, counts results the way bulk restore and delete do. |
| FR-94-30 | If a bulk action fails for more than 10 records, the first 10 are listed, then "and {count} more". |

### 6.6 WP6 While it is saving

| ID | Requirement |
|---|---|
| FR-94-31 | Pressing the button twice, or Enter twice, sends one request. |
| FR-94-32 | While a request runs, Escape, a tap outside and the Close button do nothing, and **Cancel** is disabled, so a save is never left with an unknown result. |
| FR-94-33 | If there is no answer after 30 seconds, the window can be closed again and says: "This is taking long. It may still be saved. Check the list before you try again." |

### 6.7 WP7 All dialogs

| ID | Requirement |
|---|---|
| FR-94-34 | A-1 to A-13 show their errors inside, through the shared form where they use it. |
| FR-94-35 | B-1 to B-17 wait for the answer and show their errors inside. Text already typed (report name, reason, habit name, date) is still there after a failure. |
| FR-94-36 | C-1 shows its error in the dialog. Flags in `RecordDetail` that report a failure use the error kind, never the success kind. |
| FR-94-37 | Group D uses the shared `FormError` and keeps its behaviour. |
| FR-94-38 | The coloured frame, sizes and fonts follow DESIGN.md in light and dark mode and in all three interface styles. |

### 6.8 WP8 Keeping it right

| ID | Requirement |
|---|---|
| FR-94-39 | DESIGN.md gets the rule in one line: "An action started in a dialog shows its error in that dialog; the dialog closes only on success." |
| FR-94-40 | A shared test runs over the dialogs of groups A, B and C: make the request fail, then check that the message is inside the dialog, the dialog is open and the values are kept. A dialog missing from the list fails the check. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-94-01 | Accessibility (WCAG 2.2 AA): the general box has `role="alert"`; each field message is linked to its field (`aria-describedby`) and the field is marked `aria-invalid`. Colour is never the only sign. |
| NFR-94-02 | At 360 px, and with the phone keyboard open, the message and the buttons can be reached without sideways scrolling. |
| NFR-94-03 | The message appears within 100 ms after the server's answer. |
| NFR-94-04 | No extra server request in the normal case. |
| NFR-94-05 | Security: no stack trace, SQL, class name or rejected value reaches the browser (V10, V33). Messages are shown as text, never as HTML. |
| NFR-94-06 | Failures inside dialogs are still recorded by the page problem log (`useClientErrorLog`), which listens to `apiClient`. |
| NFR-94-07 | Every new text has a Khmer draft in `docs/km-review-v94.csv`. |

### Business rules

| ID | Rule |
|---|---|
| BR-94-1 | An error is shown once, where the action was started. |
| BR-94-2 | A dialog closes only on success or when the person closes it. |
| BR-94-3 | A failed action never removes what the person typed. |
| BR-94-4 | **Retry** on a page only means "load again". |
| BR-94-5 | All rules on what may be saved, archived or deleted stay as they are. |

### Data and API (outline; final names in the build)

| Item | Change |
|---|---|
| Database | None |
| `Problems.FieldProblem` | Adds `rule`, `min`, `max` (left out when empty) |
| `GlobalExceptionHandler.handleValidation` | Fills them from the validation error |
| `ApiError` | Adds `fieldErrors` and `reference` |

Example of the new answer:

```json
{
  "status": 400,
  "detail": "title: size must be between 0 and 220",
  "errors": [
    { "field": "title", "message": "size must be between 0 and 220", "rule": "Size", "max": 220 }
  ]
}
```

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-94-01 | I create a goal whose title is longer than 220 characters. The form stays open, the title is marked, and the text says "Use at most 220 characters." Nothing appears on the page behind. |
| AC-94-02 | I shorten the title and press **Create goal** again. The goal is saved, the form closes and a flag confirms it. |
| AC-94-03 | I edit a goal and give it a date earlier than one of its steps. The reason appears above the buttons. All other changes are still in the form. |
| AC-94-04 | After a failed save I press **Cancel**. The page shows no error. I open the form again: no old error there either. |
| AC-94-05 | AC-94-01 to AC-94-04 hold for Vision Areas, Dreams, Goals, Steps, Tasks, Partners, Obstacles, Messages and Reviews, each with a failure that fits. |
| AC-94-06 | I turn off the network and save. The form says VMS could not be reached and keeps my text. I turn it on, press again, and it is saved once. |
| AC-94-07 | I archive a record and the server refuses. The question stays open with the reason, and I can try again or cancel. |
| AC-94-08 | I archive five records and two fail. I see "3 of 5 archived.", the two records and their reasons. **Try again** repeats only those two. |
| AC-94-09 | A report rename fails. The rename window is still open with the name I typed. |
| AC-94-10 | Marking a task blocked in the record details fails. The reason I typed is still there, with a red error and no green tick. |
| AC-94-11 | I press **Create goal** twice quickly. One goal is created. |
| AC-94-12 | The save works but the list cannot load. The form closes, success is reported, and the page offers **Retry**. |
| AC-94-13 | The list cannot load when I open the page. The error is on the page with **Retry**, as today. |
| AC-94-14 | With a screen reader, a failed save is announced and focus is on the first marked field or the message. |
| AC-94-15 | On a phone at 360 px I see the message after a failed save in the Dream and Task forms without searching. |
| AC-94-16 | In Khmer, the general and field messages are in Khmer. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase ends in its own pull request to `main` and waits for the product owner (CLAUDE.md).

| Phase | Work | Result |
|---|---|---|
| 1 Decide and confirm | D-94-1 to D-94-6; check the inventory against the latest `main`, including `window.confirm` questions | Answers recorded here; final list |
| 2 Foundation | FR-94-06 to FR-94-23, FR-94-31 to FR-94-33: server fields, `ApiError`, `FormError`, `Field`, hook, `CrudModalForm` | Shared parts, tested |
| 3 Main forms | A-1 to A-9: the nine CRUD pages | The reported problem is solved |
| 4 Confirm dialogs | FR-94-24 to FR-94-30; B-1 to B-5 | Archive, restore and delete, one and many |
| 5 Other dialogs | A-10 to A-13, B-6 to B-17, C-1; group D look | The rule holds everywhere |
| 6 Finish | FR-94-39, FR-94-40, browser tests, Khmer drafts, documents, UAT script | AC-94-01 to AC-94-16 checked |

Phases 2 and 3 bring the largest gain. If time is short, they can be released first.

### Where the work goes

| Phase | Backend | Frontend |
|---|---|---|
| 2 | `Problems.java`, `GlobalExceptionHandler.java` | `api/apiClient.ts`, `hooks/useCrudEntity.ts`, `components/common/CrudModalForm.tsx`, `Modal.tsx`, new `FormError.tsx`, `Field.tsx`, `utils/formErrors.ts` |
| 3 | None | The nine pages in A-1 to A-9, `components/forms/*`, `PartnerFormFields.tsx`, `ObstacleFormFields.tsx`, `MessageFormFields.tsx` |
| 4 | None | `ConfirmDialog.tsx`, `RowActionsMenu.tsx`, `BulkArchiveAction.tsx`, `TreeSelectionBar.tsx`, `useTimelineActions.tsx`, `HelpersPage.tsx` |
| 5 | None | The files in the inventory |

### Tests to add

- `useCrudEntity`: a failed save fills only the form error; a failed load only the load error; the save works and the
  reload fails (FR-94-05). The current test "keeps the form open with the reason when saving fails" expects the shared
  error and **must change**, because V94 changes that behaviour on purpose.
- `CrudModalForm`: message inside the dialog, values kept, focus, cleared on close and on the next save, one request on
  a double press, no closing while saving.
- `ConfirmDialog`, `RowActionsMenu`, `BulkArchiveAction`: wait, fail, try again, part failure.
- `formErrors`: each row of the table in 6.4, an unknown rule, a field not in the form.
- Backend: `errors` has the rule and limits, the old fields are unchanged, and the rejected value is absent.
- Each page of A-1 to A-9: one refused save.
- Browser: Playwright for AC-94-01, -04, -06, -07, -08 and -15 at 1,280 px and 360 px, with an accessibility check.
- Rebuild the upgrade baselines and the API contract snapshot if they change (CLAUDE.md rule 7).

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Changing the shared hook breaks a page | It has tests now; the type system forces each page to pass the form error; one refused-save test per page |
| A page error disappears without appearing in a dialog | FR-94-15 and the shared check FR-94-40 |
| A dialog cannot be closed because a request hangs | FR-94-33 |
| A record is created twice after a lost connection | The message says the text is kept; after a long wait it says to check the list first. A full protection would need a request key on the server (see the other candidates) |
| Field names on the server differ from the form | A small table per form; anything unknown goes to the general box |
| Other agents work on the same pages | Small page edits, one pull request per phase, merge `origin/main` first |
| Rules with free English text have no Khmer | Listed for review in FR-94-22; English is shown until then, as today |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-94-1 to D-94-6; accepts each phase |
| Khmer reviewer | Reviews `docs/km-review-v94.csv` |
| UAT testers | One participant, one coach and one Admin, on a computer and a phone |
| Developer (Claude Code) | Builds phases 1 to 6, tests and documentation |

### Open questions

1. Are there one or two screens where this problem troubled you most? They will be checked first in UAT.

### Other candidates considered for V94

| Candidate | Why not now |
|---|---|
| Show errors as flags over the dialog | They disappear, are far from the field, and are hidden from screen readers while a dialog is open |
| Keep the error on the page **and** in the dialog | The same error twice, and the page one stays behind |
| Check every rule in the browser before sending | The rules would be written twice and could differ; the server must decide |
| A request key against double creation | Useful, but a server change for every create; its own BRD |
| Ask before closing a form with typed text | D-94-5 |

### References

- W3C, WCAG 2.2, Error Identification (3.3.1): <https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html>
- W3C, WCAG 2.2, Error Suggestion (3.3.3): <https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion.html>
- RFC 9457, Problem Details for HTTP APIs: <https://www.rfc-editor.org/rfc/rfc9457.html>

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-94-1 to D-94-6 | |
