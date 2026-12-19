# BRD detail – V38.1: One Helpers page

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V38.1 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Executive summary | BRD 38 added a **Helpers** group to the sidebar with nine links, one per obstacle type. In use, the product owner found that this repeats what the forms already do:<br>- The **Add helper** form has a **Category** field with all nine categories and a **Kind** field with all ten kinds.<br>- The obstacle form's helper picker offers helpers of every category, its own category first (D-38-4).<br>The nine links all open the same page with a different filter, and they take the participant's sidebar from 20 links back to 29, which undoes BRD 37 (Q-38-1 had flagged this).<br>V38.1 keeps the helpers and everything they do, and changes only how you reach them:<br>**Before (V38.0):** A **Helpers** sidebar group with nine category links · **After (V38.1):** One **Helpers** link under **Do**, after Obstacles<br>**Before (V38.0):** Nine pages, `/helpers/{category}`, one category each · **After (V38.1):** One page, `/helpers`, showing every helper, with a category filter<br>**Before (V38.0):** Category chosen by the link · **After (V38.1):** Category chosen by a filter on the page (**All** or one of the nine)<br>**Before (V38.0):** Sidebar: 29 links for a participant · **After (V38.1):** Sidebar: 21 links |

## 2. Project Background

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 1. Fit analysis | **Need:** A short sidebar · **V38.0:** 29 links; nine are Helpers · **Gap:** Undoes BRD 37<br>**Need:** Choose a helper's category · **V38.0:** The form has all nine; the link picks one too · **Gap:** The same choice in two places<br>**Need:** See all helpers at once · **V38.0:** Nine separate pages · **Gap:** No overall view<br>**Need:** See which kinds of help are missing · **V38.0:** Open each page in turn · **Gap:** No counts side by side |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

3 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `HNM-01` | Sidebar links for a participant · **Target:** 21 (from 29) | Measuring the benefits | Target defined; result not recorded |
| `HNM-02` | Visits to the Helpers page compared with the nine pages before · **Target:** Same or up | Measuring the benefits | Target defined; result not recorded |
| `HNM-03` | Helpers added from the Helpers page in categories that had none · **Target:** Watched; the counts should prompt it | Measuring the benefits | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| Executive summary › Expected benefits | **#:** 1 · **Change:** One sidebar link · **Benefit to users:** A short sidebar again; Helpers sits beside Obstacles and Partners, where it is used · **Benefit to the project:** Keeps the BRD 37 promise of a short list<br>**#:** 2 · **Change:** One page with a filter · **Benefit to users:** See all your helpers at once, or narrow to one category · **Benefit to the project:** One page to maintain instead of nine entries<br>**#:** 3 · **Change:** Counts on the filter · **Benefit to users:** See at a glance which kinds of help you have, and which you lack · **Benefit to the project:** The same counts the summary API already gives |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

7 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `HN-FR-01` | One **Helpers** link in the Do group after Obstacles; the Helpers group is removed (D-38.1-1) · **Priority:** Must | Functional requirements | Built |
| `HN-FR-02` | One Helpers page at `/helpers` with everything the category pages did (D-38.1-2) · **Priority:** Must | Functional requirements | Built |
| `HN-FR-03` | Category filter with **All** and the nine categories, each with its count; **All** by default (D-38.1-3) · **Priority:** Must | Functional requirements | Built |
| `HN-FR-04` | The category shows on each card when **All** is chosen (D-38.1-3) · **Priority:** Must | Functional requirements | Built |
| `HN-FR-05` | **Add helper** presets the chosen category, or the first one under **All** (D-38.1-4) · **Priority:** Must | Functional requirements | Built |
| `HN-FR-06` | `/helpers/{category}` opens the page filtered; an unknown category opens **All** (D-38.1-5) · **Priority:** Must | Functional requirements | Built |
| `HN-FR-07` | The filter is kept in the address as `?category=` (D-38.1-6) · **Priority:** Should | Functional requirements | Built |

### 6.39 Decision register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-38.1-2` | **One page.** `/helpers` shows the participant's helpers, all categories by default. It replaces the nine pages of D-38-8 and keeps all they did: name, kind, code, linked partner, details, web link, open obstacle count, help status counts, Show obstacles, Edit, Write a message, Archive, Restore, Delete permanently, Show archived | Decisions recorded by this BRD | In force |
| `D-38.1-3` | **Category filter.** A row of choices above the list: **All**, then the nine categories in the D-38-7 order, each with its count of active helpers, for example "Advisor (2)". **All** is chosen by default. Choosing one shows only that category. On a phone the row scrolls sideways. When **All** is chosen, each helper card shows its category | Decisions recorded by this BRD | In force |
| `D-38.1-4` | **The filter presets new helpers.** With a category chosen, **Add helper** opens with that category filled in. With **All** chosen it opens with the first category (Mentor / Expert / Book / Course). The participant can change it in the form either way | Decisions recorded by this BRD | In force |
| `D-38.1-5` | **Old links keep working.** `/helpers/{category}` (for example `/helpers/knowledge`) opens `/helpers` with that category chosen, so bookmarks, the user guide and earlier notes still land in the right place. An unknown category opens **All** | Decisions recorded by this BRD | In force |
| `D-38.1-6` | **The filter is in the address.** The chosen category is kept as `?category=knowledge`, so a filtered view can be bookmarked and the browser's Back button returns to the last filter | Decisions recorded by this BRD | In force |
| `D-38.1-7` | **Nothing else changes.** No migration, API, permission or data change. The obstacle form, Match my helpers, the coach's Helpers card, Excel import and export, and the account export stay as in BRD 38. The counts come from the existing `GET /api/v1/helpers/summary` | Decisions recorded by this BRD | In force |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 2. Pages and components | - **`nav-items.ts`**: remove the `helpers` group; add `{ to: '/helpers', label: 'Helpers' }` to the Do group after Obstacles. The full destination list (header titles, command palette) then has Helpers once.<br>- **`HelpersPage`**: route `/helpers`; reads `?category=`; loads all helpers, or one category, and the summary counts; the filter row; the category shown on each card when **All** is chosen; **Add helper** presets the chosen category.<br>- **`App.tsx`**: `/helpers` renders the page; `/helpers/:category` redirects to `/helpers?category={category}`.<br>- **`helperCategories.ts`**: unchanged labels; the category icons stay for the filter and the cards. The `icon` field is no longer used by the sidebar.<br>- Khmer drafts for new text, such as **All** and "{label} ({count})" (`km-review-v38.1.csv`). |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `HN-NFR-01` | No migration, API, permission or data change (D-38.1-7) | Non-functional requirements | Built |
| `HN-NFR-02` | WCAG 2.2 AA: the filter is a group of toggle buttons with `aria-pressed`, keyboard operable, and the counts are part of each button's name | Non-functional requirements | Built |
| `HN-NFR-03` | Works at 360px: the filter row scrolls sideways without scrolling the page | Non-functional requirements | Built |
| `HN-NFR-04` | Khmer drafts for all new text in `km-review-v38.1.csv` | Non-functional requirements | Built |
| `HN-NFR-05` | Frontend tests: the Do group order and no Helpers group; the page under **All** and under one category; counts on the filter; the preset category in Add helper; the old address redirect; the command palette and header title find Helpers | Non-functional requirements | Built |
| `HN-NFR-06` | Frontend build and tests (`--testTimeout=20000`, with coverage, as CI runs them) pass; backend unchanged | Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

7 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `HNC-02` | Helpers opens every helper, with **All** chosen and a count on each filter | Acceptance criteria | Built; UAT result not recorded |
| `HNC-03` | Choosing **Advisor** shows only Advisor helpers; **Add helper** then opens with Advisor as the category | Acceptance criteria | Built; UAT result not recorded |
| `HNC-04` | Opening `/helpers/time` shows the page with **Delegate / Assistant** chosen; Back after changing the filter returns to the previous one | Acceptance criteria | Built; UAT result not recorded |
| `HNC-05` | Everything the category pages did still works: Show obstacles, Edit, Write a message, Archive, Restore, Delete permanently | Acceptance criteria | Built; UAT result not recorded |
| `HNC-06` | The obstacle form, Match my helpers, the coach's Helpers card and Excel are unchanged | Acceptance criteria | Built; UAT result not recorded |
| `HNC-07` | The command palette finds Helpers; the header shows "Helpers" | Acceptance criteria | Built; UAT result not recorded |
| `HNC-08` | Builds and tests pass, including the CI coverage run | Acceptance criteria | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Nov 29, 2026 |
| Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – Helpers navigation addendum<br>**Item:** Version · **Value:** 38.1.0 – Draft<br>**Item:** Parent documents · **Value:** BRD 38.0.0 (D-38-7, D-38-8, Q-38-1), BRD 37.0.0 (D-37-1 sidebar groups, SBM-01 shorter sidebar), CLAUDE.md frontend rules (responsive layout, simple English)<br>**Item:** Business owner · **Value:** To be confirmed<br>**Item:** Product owner · **Value:** To be confirmed<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 38.1.0 · **Change:** First draft, from the product owner's review of 29 Nov 2026: the category links should leave the sidebar, because the helper form and the obstacle form already offer every category and every kind · **Author:** BA<br>**Version:** 38.1.0 (all phases built) · **Change:** Both phases implemented, 29 Nov 2026; Q-38.1-1 to Q-38.1-3 taken as proposed. Frontend only, no backend change. Clarified during build: (1) the filter buttons are the app's normal buttons with `aria-pressed`; the chosen one is filled. (2) Saving a helper in another category while one is chosen switches the filter to that category, so the helper doesn't seem to vanish. (3) If the counts can't be loaded, the filter shows the names without counts and the list still loads. (4) `HelpersCategoryRedirect` handles `/helpers/{category}` · **Author:** Dev |
| Implementation phases | Each phase is built in full.<br>**Phase:** 1 · **Content:** Sidebar link, one page with the filter, old address redirect (HN-FR-01 to HN-FR-07); tests<br>**Phase:** 2 · **Content:** `km-review-v38.1.csv`, CHANGELOG, `UAT_V38.md` rows OHC-05 and OHC-06 updated, user guide section "Getting help with obstacles (V38)" updated, BRD 38 Q-38-1 marked answered |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

3 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-38.1-1` | Should Helpers sit under Do, or next to Partners in a future People group? · **Proposed answer:** Under Do after Obstacles for now; decide with Q-37-2 and Q-38-3 | Open questions | Proposed answer; product owner to confirm |
| `Q-38.1-2` | Should the filter hide categories with no helpers? · **Proposed answer:** No; showing "(0)" is what tells the participant which kind of help is missing | Open questions | Proposed answer; product owner to confirm |
| `Q-38.1-3` | Should the page also filter by kind (book, course, person…)? · **Proposed answer:** Not now; the kind shows on each card, and the search can be added later if the list grows long | Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
