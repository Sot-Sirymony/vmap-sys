# Business Requirements Document

> **Document note:** BRD **V155.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V155 is about **speed while using the Serenity theme** (V146). It changes
> **no business rule, API answer or stored value**, and what Serenity shows when it stands still is the same.
>
> **Source:** the product owner's request of 2 Jan 2027: "write next BRD version for improve performance while using
> with Theme Serenity, make sure don't impact current business logic", then "implement all phases".
>
> **Checked against** `main` at `ba1f184`, by running the app and reading the code (section 2). The live site and real
> devices were **not** measured, and no user was asked.
>
> **Document ID:** BRD_VMS_v155 · **Status:** Requested and built in one step (results in section 9.1); UAT to do
> ([UAT_V155.md](../UAT_V155.md)) · **Date:** 2 Jan 2027

---

## 1. Executive Summary

| # | Problem found | What V155 does |
|---|---|---|
| P-1 | **Moving Blur, Brightness or Saturation stutters.** Each step reads, recolours, blurs and packs the scene again before the page can answer | Makes the same calculation with less work |
| P-2 | **The frosted picture is made for every step of a slider**, although only the last one is seen | Makes it once, when the slider pauses |
| P-3 | **On a phone or tablet, the address bar showing or hiding makes Serenity redo all of it**, in the middle of a scroll | Leaves the picture as it is for such a small change of height |
| P-4 | **Nothing would notice if these came back** | Tests that fail if they do |

- **Project Name:** A lighter Serenity.
- **Business Objective:** Serenity answers as quickly as possible while it is used and adjusted.
- **Project Scope:** The web app, Serenity only. No change to the server, API, data or rules.
- **Key Stakeholders:** Product owner, users of Serenity, developer.
- **Timeline:** Five phases, built together.
- **Feasibility:** **Possible**, with no new library, no hosting cost and no database migration.

## 2. Project Background

### 2.1 How it was measured

A development container: 4 processors, **no graphics card**, Chromium at 1,440 × 900 with the processor slowed 4 times,
the production build, and the test plan of BRD V130 section 2.1 (600 tasks). Serenity at its defaults with Medium
movement, compared with Modern and Liquid Glass — Premium on the same data. "Busy" is the browser's main-thread time.

### 2.2 What is already good

| | Modern | Premium | Serenity |
|---|---|---|---|
| Scrolling Today, Tasks, Vision Map (frames a second) | 58 to 60 | 56 to 59 | 59 |
| Four page changes, busy | 4.0 s | 3.7 s | 4.3 s |
| A page nobody touches, busy in 5 s | 0.01 to 0.14 s | 0.01 to 0.16 s | 0.13 to 0.30 s |

Scrolling and moving between pages need no work: V146 already fixed them. The idle time is the moving scenery, which can
be turned off. V155 changes neither.

### 2.3 What is slow

Eight steps of a slider on Appearance, busy time, two runs:

| Slider | Busy | Of which the page could not answer |
|---|---|---|
| Glass transparency | 1.6 to 1.8 s | 0.4 to 0.5 s |
| Sidebar transparency | 1.2 to 1.4 s | 0.3 to 0.4 s |
| Background blur | 3.0 to 3.2 s | 1.6 to 1.9 s |
| Brightness | 2.6 to 3.0 s | 1.4 to 1.8 s |
| Saturation | 2.7 to 3.6 s | 1.5 to 2.3 s |

Changing the window width three times: 3.0 to 3.4 s busy (Modern 2.4 s, Premium 2.0 s). Changing only the height four
times at phone width: 1.0 to 1.4 s busy.

The profiler shows why. For each step of the last three sliders the app recolours about 40,000 cells, creating several
short-lived lists for each, then blurs them and packs two pictures as text.

## 3. Business Objectives

| ID | Objective | Measure | Now | Target |
|---|---|---|---|---|
| BO-155-1 | A slider step answers sooner | Time the page could not answer, Blur, Brightness and Saturation | 1.4 to 2.3 s | **Half or less** |
| BO-155-2 | One picture for one move | Frosted pictures made for 8 quick slider steps | 8 | **1** |
| BO-155-3 | A phone's address bar costs nothing | Pictures made when only the height changes a little | Each time | **0** |
| BO-155-4 | The look is the same | Values calculated differently from before | — | **0** |

## 4. Project Scope & Deliverables

**In scope:** the picture calculations of Serenity; when the frosted picture is made; small height changes on narrow
windows; tests.

**Out of scope, and why:**

| Item | Why not |
|---|---|
| Scrolling and page changes | Already as fast as the other themes (2.2) |
| Moving scenery | Held to 4 drawings a second since V146; it can be turned off |
| Moving the calculations to a background worker, or the pictures to `blob:` addresses | Needs a change to the site's security policy or a much larger change; see whether V155 is enough first |
| Fewer redraws when a transparency slider moves | That time is the browser repainting glass, which is the theme |

| ID | Deliverable |
|---|---|
| DL-1 | Changes of WP1 to WP3 |
| DL-2 | Tests of WP4 |
| DL-3 | UAT checklist, change log |

## 5. Assumptions & Constraints

- **Assumption, not checked:** devices with a graphics card gain on the calculations, which run on the processor, and
  less on painting.
- The stack in `CLAUDE.md` and the design in `DESIGN.md` stay.
- The rules of V146 stay, above all readability (FR-146-15, FR-146-16, BR-146-4): how solid a panel must be is still
  worked out at once for every change.

## 6. Functional Requirements

| ID | Requirement |
|---|---|
| FR-155-01 | The colours seen through a panel, the darkest and lightest places behind it, and the blurred picture have exactly the same values as before. |
| FR-155-02 | A scene already read at one size is not read again only because Brightness, Saturation or the wash changed. |
| FR-155-03 | While only Blur, Brightness, Saturation, transparency or the wash change, the frosted picture is made once, 150 ms after the last change. Until then the panels keep the one they have. |
| FR-155-04 | The first picture, a new scene or light, a new window size and a change between Light and Dark are drawn at once. A panel never shows the other mode's colour. |
| FR-155-05 | Turning glass off, High contrast, or a blur under 8 takes the picture away at once, as before. |
| FR-155-06 | On a window under 900 px wide, a change of height of 120 px or less with the same width changes nothing. |
| FR-155-07 | Tests fail when FR-155-01, 03 or 06 stops holding. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-155-01 | No change under `backend/`; no API, data or migration change. |
| NFR-155-02 | Existing tests pass unchanged. |
| NFR-155-03 | Other themes load and behave as before; nothing is added to what they download. |

### Business rules

- **BR-155-1:** Speed never changes what a person may do, what is saved, or whether text can be read.

## 8. User Acceptance Criteria

| ID | As a user of Serenity… | Covers |
|---|---|---|
| AC-155-01 | I move Brightness: the scene follows at once and the panels follow when I pause | FR-155-03 |
| AC-155-02 | I change between Light and Dark: no panel shows the old colour | FR-155-04 |
| AC-155-03 | On a phone I scroll so that the address bar hides and shows: the page does not stutter or flash | FR-155-06 |
| AC-155-04 | A page that stands still looks as it did before V155 | FR-155-01 |

## 9. Project Timeline and Deliverables

| Phase | Work | Size |
|---|---|---|
| 1 Measure | Section 2 | Small |
| 2 Lighter calculations | FR-155-01, 02 | Small |
| 3 One picture for one move | FR-155-03 to 05 | Small |
| 4 Small height changes | FR-155-06 | Small |
| 5 Prove and record | FR-155-07, test run, figures, change log, UAT | Small |

### 9.1 Results (2 Jan 2027)

Conditions of 2.1, two runs before and two after.

| Eight steps of a slider, busy (could not answer) | Before | After |
|---|---|---|
| Glass transparency | 1.6 to 1.8 s (0.4 to 0.5) | 1.4 to 1.6 s (0.2 to 0.4) |
| Sidebar transparency | 1.2 to 1.4 s (0.3 to 0.4) | 0.8 to 1.0 s (0.1 to 0.2) |
| Background blur | 3.0 to 3.2 s (1.6 to 1.9) | 1.3 to 1.5 s (0.2) |
| Brightness | 2.6 to 3.0 s (1.4 to 1.8) | 1.3 to 1.6 s (0.1 to 0.2) |
| Saturation | 2.7 to 3.6 s (1.5 to 2.3) | 1.2 to 1.3 s (0.1) |

| Other | Before | After |
|---|---|---|
| Height changed four times at phone width, busy | 1.0 to 1.4 s | 0.2 to 0.3 s |
| Frosted pictures made for 8 quick slider steps | 8 | 1 |
| Window width changed three times, busy | 3.0 to 3.4 s | 2.3 to 2.8 s |

- **BO-155-1 to 4 are met.** BO-155-4 is checked by comparing each calculation with the one of V146.
- Runs differ by some tenths of a second, so small differences (window width, transparency) are a direction only.
- Scrolling and page changes were not a target and were not changed.

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| A faster calculation gives another colour | Compared value by value with the old one on random pictures (FR-155-07) |
| Panels lag behind the scene while a slider is dragged | 150 ms after the last step; transparency and solidness are still set at once |
| After a small height change the crop behind text differs slightly | At most 120 px on a narrow window; the panels were worked out for almost the same picture |

## 11. Project Team

| Role | Task |
|---|---|
| Product owner | Runs UAT and accepts |
| Developer (Claude Code) | Measures, builds, tests and documents |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
|  | Product owner |  |  |
