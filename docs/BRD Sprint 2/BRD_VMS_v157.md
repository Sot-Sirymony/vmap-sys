# Business Requirements Document

> **Document note:** BRD **V157.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V157 continues the **speed work on the Serenity theme** (V155, V156): on a
> first visit the frosted panels now arrive with the page and not after it. It changes **no business rule, API answer,
> stored value or pixel** of what Serenity shows.
>
> **Source:** the product owner's request of 2 Jan 2027: "write next BRD version purpose continue improve performance
> while currency system using theme Serenity and then implement all phases".
>
> **Checked against** `main` at `4647ffa`, by running the app (section 2). The live site and real devices were **not**
> measured, and no user was asked.
>
> **Document ID:** BRD_VMS_v157 · **Status:** Requested and built in one step (results in section 9.1); UAT to do
> ([UAT_V157.md](../UAT_V157.md)) · **Date:** 2 Jan 2027

---

## 1. Executive Summary

- **Project Name:** Serenity's frost on time.
- **Problem:** on a first visit the page is drawn, and the frosted panels arrive more than a second later. V156 caused
  this: the browser packs a canvas picture only when the page has a moment to spare.
- **What V157 does:** the app writes the picture file itself, which needs no waiting.
- **Business Objective:** opening VMS in Serenity feels as quick as in the other themes.
- **Project Scope:** the web app, Serenity only.
- **Feasibility:** **Possible**, with no new library, hosting cost or migration.

## 2. Gaps found

### 2.1 How it was measured

A development container with no graphics card, Chromium with the processor slowed 4 times, the production build, the
test plan of BRD V130 section 2.1 (600 tasks). First visit of Today, Serenity against Modern, on a phone (390 × 844) and
a computer (1,440 × 900), with a profile and a trace of what the page does.

### 2.2 Gaps

| ID | Gap | Evidence | V157 |
|---|---|---|---|
| G-1 | The frosted picture is ready late on a first visit | Its inputs are ready at about 1.2 s, the picture at about 2.7 s on a phone | **Closed** |
| G-2 | Because it is late, the whole page is restyled once more, and until then the panels blur by themselves | One restyle of about 1,700 elements, about 90 ms | **Closed** |
| G-3 | The browser counts the late frosted card as the page's largest content | 2.9 s in Serenity, 1.2 s in Modern | **Closed** |
| G-4 | A first visit still keeps the page busier than in Modern | About 0.3 to 0.4 s more: style recalculation and the moving scenery | Open |
| G-5 | Moving scenery uses the processor on a page nobody touches | About 140 ms busy in 5 s, Modern 1 ms | Open: held to 4 drawings a second, and it can be turned off |
| G-6 | A window opens with a slightly longer pause | Longest pause 176 ms, Modern 152 ms | Open: the blur behind a window is the theme's look (V146) |

Scrolling and page changes are as fast as in Modern and need no work.

Tried and rejected: packing on an `OffscreenCanvas` (it waits the same way); starting the scenery later (no gain that
could be told from the spread of the runs).

## 3. Business Objectives

| ID | Objective | Measure | Now | Target |
|---|---|---|---|---|
| BO-157-1 | The panels are frosted when they appear | Time until the frosted picture is on the page, first visit | 2.3 to 2.4 s | **Under 1.4 s** |
| BO-157-2 | Largest content near the other themes | Largest content, first visit on a phone | 2.7 to 2.9 s | **Under 1.8 s** |
| BO-157-3 | The look is the same | Screen pixels that differ from before | — | **0** |
| BO-157-4 | Nothing gets worse | Page busy and slider figures of V155 | — | No worse |

## 4. Project Scope & Deliverables

**In scope:** how the two frosted pictures are packed; tests.

**Out of scope:** G-4 to G-6, for the reasons above.

| ID | Deliverable |
|---|---|
| DL-1 | Change of FR-157-01 to 03 |
| DL-2 | Tests |
| DL-3 | UAT checklist, change log |

## 5. Assumptions & Constraints

- **Assumption, not checked:** browsers other than Chromium show a 32-bit BMP picture. Every current browser reads BMP.
- The site's security policy already allows `blob:` pictures. It is not changed.
- A BMP is not compressed: about 300 KB of memory for each picture on a computer, 75 KB on a phone. Nothing of it
  travels over the network.
- The rules of V146, V155 and V156 stay, except that a picture is no longer packed by the browser (FR-156-01).

## 6. Functional Requirements

| ID | Requirement |
|---|---|
| FR-157-01 | The frosted pictures are made into picture files without waiting for the browser to be idle. |
| FR-157-02 | The pixels of the pictures are the same as before. |
| FR-157-03 | A picture the browser cannot read leaves the panels their own blur, as before. |
| FR-157-04 | Every rule of V156 about the addresses stays: short `blob:` addresses, each given back, late ones dropped. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-157-01 | No change under `backend/` or `render.yaml`; no API, data or migration change. |
| NFR-157-02 | Existing tests expect the same behaviour. Their stand-ins for the browser change, because a picture is packed another way. |
| NFR-157-03 | Other themes load and behave as before. |

- **BR-157-1:** Speed never changes what a person may do, what is saved, or whether text can be read.

## 8. User Acceptance Criteria

| ID | As a user of Serenity… | Covers |
|---|---|---|
| AC-157-01 | I open Today and the panels are frosted as soon as they appear | FR-157-01 |
| AC-157-02 | Panels look as before, on a computer and a phone, in Light and Dark | FR-157-02 |
| AC-157-03 | I change scene, light and sliders, and panels follow | FR-157-04 |

## 9. Timeline

| Phase | Work |
|---|---|
| 1 Measure | Section 2 |
| 2 Pictures without waiting | FR-157-01 to 04 |
| 3 Tests | Serenity tests, new tests of the picture file |
| 4 Prove and record | Figures, screen comparison, change log, UAT |

### 9.1 Results (2 Jan 2027)

Conditions of 2.1. Old and new build alternating, median of 8 (range).

| First visit | Before | After |
|---|---|---|
| Frosted picture on the page, phone | 2.37 s (1.82 to 2.68) | 0.99 s (0.70 to 1.66) |
| Frosted picture on the page, computer | 2.32 s (1.94 to 3.29) | 1.17 s (0.87 to 1.64) |
| Largest content, phone | 2.73 s (2.12 to 3.04) | 1.42 s (1.04 to 1.83) |
| Largest content, computer | 2.49 s (2.08 to 3.71) | 1.36 s (1.19 to 1.85) |
| Page busy, phone | 2.89 s (2.22 to 3.19) | 2.94 s (2.27 to 3.64) |
| Page busy, computer | 3.43 s (2.66 to 4.32) | 3.40 s (2.61 to 3.79) |
| Eight Brightness steps, computer, busy | 1.88 s (1.62 to 2.11) | 1.93 s (1.56 to 2.16) |

- **BO-157-1 and 2 are met.** BO-157-3: screenshots of Tasks, computer and phone, Light and Dark, movement off, differ in
  0 values. BO-157-4: no change beyond the spread of the runs.
- The page is **not** less busy. The gain is in when the panels are finished, not in the work done.

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| The picture file is written wrongly and panels are empty | Its headers and colour order are tested; a picture that cannot be read keeps the real blur (FR-157-03) |
| More memory for the pictures | Two pictures at a time, each given back when replaced |

## 11. Project Team

| Role | Task |
|---|---|
| Product owner | Runs UAT and accepts |
| Developer (Claude Code) | Measures, builds, tests and documents |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
|  | Product owner |  |  |
