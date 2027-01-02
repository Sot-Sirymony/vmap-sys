# Business Requirements Document

> **Document note:** BRD **V156.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V156 records the **speed gaps still there in the Serenity theme** after V155
> and closes the ones that can be closed without changing what Serenity looks like. It changes **no business rule, API
> answer or stored value**.
>
> **Source:** the product owner's request of 2 Jan 2027: "write next BRD version for define gaps to improve performance
> while using with Theme Serenity, make sure don't impact current business logic", then "implement all phases".
>
> **Checked against** `main` at `63fac20`, by running the app (section 2). The live site and real devices were **not**
> measured, and no user was asked.
>
> **Document ID:** BRD_VMS_v156 · **Status:** Requested and built in one step (results in section 9.1); UAT to do
> ([UAT_V156.md](../UAT_V156.md)) · **Date:** 2 Jan 2027

---

## 1. Executive Summary

- **Project Name:** Serenity's remaining gaps.
- **Business Objective:** Serenity costs as little as it can over the other themes.
- **Project Scope:** The web app, Serenity only.
- **Feasibility:** **Possible**, with no new library, hosting cost or migration. The gain is **small**.

## 2. Gaps found

A development container with no graphics card, processor slowed 4 times, 600 tasks, Serenity against Modern and Liquid
Glass — Premium. Figures differ a lot from run to run, so a gap is listed only where it held over repeated runs or has a
cause that can be shown.

| ID | Gap | Evidence | V156 |
|---|---|---|---|
| G-1 | The two frosted pictures (about 100 KB and 75 KB of text) sit on the page's root element, which every element inherits. Each full restyle of the page is slower for it, for example when the top bar changes on scroll | Full restyle at phone width, six alternating readings: about 125 ms with them, 95 ms with none | **Closed** |
| G-2 | Those pictures are packed into text on the thread that answers the person | 150 ms of a slider step in the V155 profile | **Closed** |
| G-3 | On a first visit on a phone, Serenity keeps the page busy longer | Median of five: 920 ms against 615 to 685 ms. The greeting and text appear at the same time as in Modern. The later "largest content" figure comes from decorative clouds | Open |
| G-4 | A window opens with a slightly longer pause on a computer | Longest frame 650 ms against 555 ms | Open: the blur behind a window is the theme's look (V146) |
| G-5 | Moving scenery uses the processor on a page nobody touches | 0.1 to 0.3 s busy in 5 s | Open: already held to 4 drawings a second, and it can be turned off |
| G-6 | A change of the top bar restyles the whole page | One pause of about 100 ms while scrolling. All themes do it; Premium is slower than Serenity | Open: not Serenity's, needs its own BRD |

Tried and rejected: removing the CSS `:has()` rules of Serenity. Measured, it changed nothing.

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-156-1 | The frosted pictures cost nothing to restyle | Characters on the root element for both pictures | Under 200 (now about 175,000) |
| BO-156-2 | Nothing is packed into text while the person waits | `toDataURL` calls by Serenity | 0 |
| BO-156-3 | Nothing gets worse | Slider and first-visit figures of V155 | No worse |

## 4. Scope

**In scope:** how the two frosted pictures are handed to the page; tests. **Out of scope:** G-3 to G-6, for the reasons
above.

## 5. Assumptions & Constraints

- The site's security policy already allows `blob:` pictures (`img-src` in `render.yaml`). It is not changed.
- The rules of V146 and V155 stay.

## 6. Functional Requirements

| ID | Requirement |
|---|---|
| FR-156-01 | The frosted pictures are given to the page as `blob:` addresses, packed without holding up the page. |
| FR-156-02 | A picture is read by the browser before a panel shows it. Until the first one is ready, panels keep their own blur. |
| FR-156-03 | Every address is given back when replaced, when glass is turned off and when Serenity is left. A picture that arrives late is dropped. |
| FR-156-04 | A change between Light and Dark takes the old pictures away at once, so no panel shows the other mode's colour (FR-155-04). |
| FR-156-05 | The pixels of the pictures are the same as before. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-156-01 | No change under `backend/` or `render.yaml`; no API, data or migration change. |
| NFR-156-02 | Existing tests expect the same behaviour. Their stand-ins for the browser change, because a picture is packed another way. |

- **BR-156-1:** Speed never changes what a person may do, what is saved, or whether text can be read.

## 8. User Acceptance Criteria

| ID | As a user of Serenity… | Covers |
|---|---|---|
| AC-156-01 | Panels are frosted as before, on a computer and a phone | FR-156-01, 05 |
| AC-156-02 | Changing Light and Dark shows no panel in the old colour and no empty panel | FR-156-02, 04 |

## 9. Timeline

| Phase | Work |
|---|---|
| 1 Find the gaps | Section 2 |
| 2 Short addresses | FR-156-01, 02 |
| 3 Give them back | FR-156-03, 04 |
| 4 Prove and record | Tests, figures, change log, UAT |

### 9.1 Results (2 Jan 2027)

| Measure (old and new build, alternating) | Before | After |
|---|---|---|
| Characters on the root element | about 175,000 | under 200 |
| Full restyle at phone width, median of six | 100 ms | 88 ms |
| Pauses while scrolling Today on a phone, median of six (range) | 20 ms (0 to 550) | 0 ms (0 to 18) |
| First visit, page busy, median of six | 920 ms | 950 ms |
| Eight slider steps, page could not answer, median of 12 | about 900 ms | about 670 ms |

- **BO-156-1 and 2 are met.** BO-156-3: no worse within the spread of the runs. Single readings spread widely (sliders
  300 to 4,700 ms in both builds), so read these as a direction, not a promise.

## 10. Risks

| Risk | Mitigation |
|---|---|
| An address is never given back, and memory grows | FR-156-03, tested |
| A panel is empty while a picture loads | FR-156-02 |

## 11. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
|  | Product owner |  |  |
