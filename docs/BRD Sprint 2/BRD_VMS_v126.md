# Business Requirements Document

> **Document note:** BRD **V126.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V126 lets a person **show or hide the whole sidebar** on a computer and
> **saves that choice to their account**, so it holds after a reload, a new sign-in and on their other computers. It
> amends [V77](BRD_VMS_v77.md) FR-77-26.
>
> **Source:** the product owner's request of 27 Dec 2026: "write the next BRD version … a show/hide sidebar toggle
> feature. I want the sidebar visibility state (shown or hidden) to be saved to the database so it persists across
> sessions and page reloads".
>
> **Corrected by** [BRD_VMS_v126.1.md](BRD_VMS_v126.1.md): "hidden" means the icon rail, not off the screen.
>
> **Checked against** `main` at `e7dd4fa`, by reading the source. The app was not run for this draft, so nothing here
> is measured.
>
> **Document ID:** BRD_VMS_v126 · **Status:** Draft. D-126-1 to D-126-5 are answered (A, 27 Dec 2026). Built; UAT and Khmer review to do ·
> **Date:** 27 Dec 2026

---

## 1. Executive Summary

A person who wants the full width for the Vision Map, a table or a report cannot get it: the sidebar can only shrink
to a 64 px icon rail. V126 adds a real show and hide, and remembers it in the database.

- **Project Name:** Show or hide the sidebar.
- **Project Description:** The button at the left of the header hides the sidebar completely, or shows it again.
- **Business Objective:** More room for the work, set once and kept.
- **Project Scope:** The desktop layout, one new setting on the account, and its API.
- **Key Stakeholders:** Product owner, all signed-in users, developer.
- **Timeline:** Three phases (section 9). No time estimate is given.

**All five decisions follow the recommendation**: hidden means off the screen, and the icon rail stays.

## 2. Project Background

### 2.1 What exists today

| Topic | Today (read in the code) |
|---|---|
| Header button, **Toggle sidebar** | On a computer (900 px and wider) it switches the sidebar between 232 px and a **64 px icon rail**. The sidebar never leaves the screen |
| Where the choice is kept | In the browser only: `localStorage`, key `vms.sidebar.collapsed` (V77 FR-77-26) |
| With no choice stored | Rail under 1280 px, open from 1280 px |
| Phone (under 900 px) | The sidebar is a drawer, closed until **More** or the header button opens it |
| Other sidebar choices | Customise sidebar (hidden links, pins, signals) **is** saved to the account: `app_users.sidebar_preferences`, `PUT /api/v1/nav/preferences` |

- **Business Problem:** The sidebar cannot be put away. The rail choice is lost on another computer or browser, or
  when the browser's storage is cleared, and two people who share a browser share it.
- **Business Opportunity:** VMS already saves personal settings to the account and already sends the theme with the
  sign-in answer (FR-39.6), so the same way can be used here.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-126-1 | The page can use the full width | With the sidebar hidden, the content area starts at the left edge of the window |
| BO-126-2 | The choice is kept | It is the same after a reload, after sign-out and sign-in, and on a second computer |
| BO-126-3 | The page does not jump | A person who hid the sidebar never sees it appear and then disappear while a page loads |
| BO-126-4 | Nobody gets stuck | The button that brings the sidebar back is on every signed-in page |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Show and hide on computer screens, with the header button.
- One setting for each account, stored in the database.
- The setting delivered with the session, so the first screen is right.
- English and Khmer, all interface styles, light and dark.

**Out of scope**

- The phone drawer. It opens and closes as today and saves nothing (D-126-4).
- A setting for each page or each device.
- Changes to links, groups, pins, signals or Customise sidebar.
- Hiding the header or the phone's bottom bar.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-126-1 | Migration: one new column on `app_users` |
| DL-126-2 | API to save the setting, and the setting in the sign-in and renewal answers |
| DL-126-3 | Show and hide in the layout, and the rail control (D-126-2) |
| DL-126-4 | Tests, Khmer texts, CHANGELOG, API, User Guide, DESIGN.md decision row, `docs/UAT_V126.md` |

## 5. Assumptions & Constraints

### Assumptions

- "Hidden" in the request means off the screen, not shrunk to icons (D-126-1).
- One choice for each person is wanted, not one for each computer (D-126-3).

### Constraints

- The stack does not change and no library is added.
- The migration takes the next free number at merge time. The highest on `main` is `V182` today.
- A user reads and changes only their own setting.
- New-code coverage at least 80%.

### 5.1 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-126-1 | What does "hidden" mean? | **A.** The sidebar leaves the screen and the page takes its width. **B.** "Hidden" is today's icon rail, now saved to the account. | **A**: it is what the request says | **A** (27 Dec 2026) |
| D-126-2 | What happens to the icon rail? | **A.** It stays. The header button shows and hides; a small button at the foot of the sidebar switches between full and rail, kept on the device as today. **B.** The rail is removed: the sidebar is full or hidden (amends FR-77-24 to 26). **C.** The header button goes round: full, rail, hidden. | **A**: nothing is lost, and each button does one thing | **A** (27 Dec 2026) |
| D-126-3 | One choice for all computers? | **A.** Yes, on the account. **B.** One for each device, stored in the database. | **A**: B needs a record of devices | **A** (27 Dec 2026) |
| D-126-4 | Does the phone drawer save its state? | **A.** No. **B.** Yes. | **A**: a drawer that opens by itself covers the page | **A** (27 Dec 2026) |
| D-126-5 | Is there a keyboard key? | **A.** `[` shows or hides, under the same rules as the other single-letter keys, and is listed in the `?` help. **B.** No. | **A** | **A** (27 Dec 2026) |

## 6. Functional Requirements

Written for the chosen option of every decision.

### 6.1 Show and hide

| ID | Requirement |
|---|---|
| FR-126-01 | On a computer the header button hides the sidebar when it is shown and shows it when it is hidden. |
| FR-126-02 | Hidden means no sidebar and no rail: the header and content take the full window width, up to their usual maximum widths. |
| FR-126-03 | The button is on every signed-in page, in the same place in both states. Its name and tooltip say what a press does: **Hide sidebar** or **Show sidebar**. |
| FR-126-04 | A hidden sidebar cannot be reached with Tab and is not read by a screen reader. |
| FR-126-05 | The view changes at once, without waiting for the server. Focus stays on the button, and the page keeps its content, scroll place and unsaved text. |
| FR-126-06 | A small button at the foot of the sidebar switches between full and rail. FR-77-26 keeps applying to that choice only. |
| FR-126-07 | Showing the sidebar again brings it back as full or rail, whichever it was on this device. |
| FR-126-08 | `[` does the same as the header button (D-126-5). It does nothing while the person types or a dialog or drawer is open. |
| FR-126-09 | While the sidebar is hidden, search (Ctrl K or ⌘ K) and the other shortcuts work as before. |

### 6.2 Saving and loading

| ID | Requirement |
|---|---|
| FR-126-10 | Each press on a computer saves shown or hidden to the person's account. No Save button. |
| FR-126-11 | A person who never pressed it has the sidebar shown. Existing accounts start as shown; an existing rail choice stays. |
| FR-126-12 | The sign-in answer and the session renewal answer carry the setting, so the first signed-in screen is already right. This covers password, Google and passkey sign-in. |
| FR-126-13 | After a reload the setting comes from the account. A copy in the browser may be used before the server answers, and it is kept for each account apart. |
| FR-126-14 | When two computers differ, the last press wins. An open page takes the other computer's choice at its next load or session renewal only if the person has not pressed the button on that page since. |
| FR-126-15 | If saving fails, the view stays as the person chose and a message says "Couldn't save your sidebar choice. It may come back next time." The next press saves again. |
| FR-126-16 | Several quick presses end with the last one saved. |
| FR-126-17 | **Customise sidebar → Reset to default** does not show or hide the sidebar, and saving Customise choices does not change this setting. |

### 6.3 Screen size

| ID | Requirement |
|---|---|
| FR-126-18 | Under 900 px the header button opens and closes the drawer as today. The saved setting is neither read nor changed. |
| FR-126-19 | When a window grows to 900 px or more, the saved setting applies again. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-126-01 | WCAG 2.2 AA. The button gives its state (`aria-expanded`), has a visible focus, and is at least 24 px with a mouse and 44 px on touch. |
| NFR-126-02 | The width change takes no more than today's sidebar transition, and is instant when the person asks for reduced motion. |
| NFR-126-03 | No extra request is needed to draw the first screen. Saving never blocks the page. |
| NFR-126-04 | The save needs sign-in, changes only the caller's account and accepts only `true` or `false`. It is listed in `AccessControlSweepTests`. |
| NFR-126-05 | The page never scrolls sideways because of the change, at any width from 320 px. Charts, the Vision Map and the Timeline fit the new width without a reload. |

### Business rules

| ID | Rule |
|---|---|
| BR-126-1 | The account holds the truth. A browser copy only prevents a jump while loading. |
| BR-126-2 | Shown or hidden (account) and full or rail (device) are separate choices. |

### Data and API

| Item | Change |
|---|---|
| Database | `ALTER TABLE app_users ADD COLUMN sidebar_hidden BOOLEAN NOT NULL DEFAULT FALSE;` |
| Why not `sidebar_preferences` | Saving Customise choices rewrites that whole value, so a field added there could be overwritten |
| Save | New: `PUT /api/v1/nav/visibility` with `{ "hidden": true }`, which answers with the stored value |
| Read | New field `sidebarHidden` in the session answer (`AuthResponse`) |
| Contract files | Upgrade baselines and the API contract snapshot are rebuilt |

## 8. User Acceptance Criteria

| ID | Criterion | Requirement |
|---|---|---|
| AC-126-01 | I press the header button: the sidebar is gone and the page is wider. I press again: it is back. | FR-126-01, 02 |
| AC-126-02 | I hide it and reload: it is still hidden, and I never see it flash. | FR-126-10, 12, 13 |
| AC-126-03 | I hide it, sign out, and sign in on another computer: it is hidden. | FR-126-10, 12 |
| AC-126-04 | I show it, reload, and it is shown. | FR-126-10 |
| AC-126-05 | Another person signs in on my browser: they see their own setting, not mine. | FR-126-13 |
| AC-126-06 | With the rail chosen, I hide and then show: the rail comes back. | FR-126-06, 07 |
| AC-126-07 | With the sidebar hidden on the computer, my phone's **More** opens the drawer as always. | FR-126-18 |
| AC-126-08 | With the server unable to save, the sidebar still hides and I am told it was not saved. | FR-126-15 |
| AC-126-09 | I hide the sidebar, then reset Customise sidebar: it stays hidden. | FR-126-17 |
| AC-126-10 | With the keyboard only I hide and show the sidebar, and Tab never goes into a hidden sidebar. | FR-126-03 to 05, 08 |

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Requirements | Size |
|---|---|---|---|
| 1 Decide (done) | D-126-1 to D-126-5 | – | Small |
| 2 Save it | Column, save API, session field, tests | FR-126-10 to 12, 17; NFR-126-04 | Small |
| 3 Show it | Header button, full hide, rail control, key, Khmer, documents | The rest | Medium |

Phases 2 and 3 can go in one pull request.

### Tests to add

- Server: the default is shown; save and read back; one user cannot change another's; the session answers carry the
  value; saving Customise choices leaves it alone.
- Unit: hide and show; a failed save; quick presses; the phone leaves the setting alone; `[` while typing.
- Browser: AC-126-02, 03 and 10, axe, a wide page (Vision Map, Timeline) after hiding.
- `AppLayout.test.tsx` and `searchV98.e2e.ts` use the name **Toggle sidebar** and are updated for FR-126-03.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| A person hides the sidebar and thinks the menu is lost | The button stays in the same place and says **Show sidebar** |
| The account menu, sign out and the sidebar's attention numbers are out of sight while hidden | One press brings them back; search still opens the pages |
| The sidebar flashes before it hides | The value comes with the session (FR-126-12) |
| People who use the header button for the rail are surprised | A CHANGELOG and User Guide note; the rail button at the foot of the sidebar |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-126-1 to D-126-5; accepts the feature |
| Khmer editor | Checks the new texts |
| Developer (Claude Code) | Builds, tests and documents |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | | |
