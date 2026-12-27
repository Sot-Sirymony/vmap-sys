# Business Requirements Document

> **Document note:** BRD **V127.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V127 makes **Light the default theme for a new user**. It changes the default
> of FR-18.2 and FR-39 (System).
>
> **Source:** the product owner's request of 27 Dec 2026: "currently while new user login theme was dark, i want to
> default theme should be light for new user".
>
> **Checked against** `main` at `477f43c`, by reading the source.
>
> **Document ID:** BRD_VMS_v127 · **Status:** Built; UAT to do · **Date:** 27 Dec 2026

---

## 1. Executive Summary

A new user whose computer or phone is set to dark gets a dark app before choosing anything. V127 starts every new
user in Light. Dark and System stay available.

- **Project Name:** Light theme for new users.
- **Business Objective:** The same first screen for every new user, as `DESIGN.md` describes.
- **Project Scope:** The default colour mode, on the server and in the browser.
- **Key Stakeholders:** Product owner, new users, developer.

## 2. Project Background

| Topic | Before V127 (read in the code) |
|---|---|
| New account | `theme_mode` = `SYSTEM`, `theme_preset` = `FLUENT_SYSTEM` (migration `V16`, `AppUser`) |
| Browser with nothing saved | Mode `system` (`ThemeModeContext.tsx`) |
| What System does | Follows the device, so a dark device gives a dark app |
| `DESIGN.md` | "Light by default … Dark is offered, not pushed." |

- **Business Problem:** The app did not follow its own design rule, and new users saw dark without asking for it.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-127-1 | New users start in Light | A new account on a dark device is Light |
| BO-127-2 | No one loses a setting | No stored account value changes |

## 4. Project Scope & Deliverables

**In scope:** new accounts (register, Google, created by an admin), the signed-out pages in a browser with nothing
saved, and Appearance → Reset.

**Out of scope:** changing existing accounts; removing Dark or System; colours of any theme.

| ID | Deliverable |
|---|---|
| DL-127-1 | Migration `V187`: new column defaults |
| DL-127-2 | Server and browser defaults |
| DL-127-3 | Tests, CHANGELOG, API, User Guide, DESIGN.md decision row, `docs/UAT_V127.md` |

## 5. Assumptions & Constraints

- No library is added and no API shape changes.

### 5.1 Decisions

The developer chose these. The product owner can change them.

| ID | Question | Options | Chosen |
|---|---|---|---|
| D-127-1 | What does "light" set? | **A.** Mode Light and preset Fluent Light. **B.** Mode only. | **A**: the Appearance page then names the look correctly |
| D-127-2 | Do existing accounts change? | **A.** No. **B.** Accounts on System move to Light. | **A**: the request is about new users, and a chosen System cannot be told from the old default |

## 6. Functional Requirements

| ID | Requirement |
|---|---|
| FR-127-01 | A browser with no saved appearance shows Light, whatever the device is set to. |
| FR-127-02 | A new account is stored with mode `LIGHT` and preset `FLUENT_LIGHT`, however it is created. |
| FR-127-03 | Appearance → Reset sets Light. |
| FR-127-04 | Dark and System stay as choices, are saved to the account, and behave as before. |
| FR-127-05 | A stored account value is not changed by the upgrade. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-127-01 | The upgrade changes column defaults only; it rewrites no row. |
| NFR-127-02 | The dark theme keeps its accessibility checks. |

## 8. User Acceptance Criteria

| ID | Criterion | Requirement |
|---|---|---|
| AC-127-01 | I register on a dark device: the app is Light. | FR-127-01, 02 |
| AC-127-02 | In a private window on a dark device the sign-in page is Light. | FR-127-01 |
| AC-127-03 | I choose System: the app follows my device. | FR-127-04 |
| AC-127-04 | My account from before V127 looks as before. | FR-127-05 |

## 9. Project Timeline and Deliverables

| Phase | Work | Requirements |
|---|---|---|
| 1 Server | Migration, account defaults, server tests | FR-127-02, 05 |
| 2 Browser | Default and Reset, unit and browser tests | FR-127-01, 03, 04 |
| 3 Documents | BRD, CHANGELOG, API, User Guide, DESIGN.md, UAT | – |

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| A browser that opened the app before still shows dark on the sign-in page, because it saved `system` | It turns Light after a new user signs in. Clearing the site's data also does it |
| A person who wants dark must now choose it | Appearance offers Dark and System |
| Dark-mode browser tests silently run in Light | The test account is set to System |

## 11. Project Team

| Role | Responsibility |
|---|---|
| Product owner | Accepts the feature; may change D-127-1 and D-127-2 |
| Developer (Claude Code) | Builds, tests and documents |

## 12. Project Sign Off Sheet

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | | |
