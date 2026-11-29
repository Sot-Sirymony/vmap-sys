# BRD – One Helpers page

Nov 29, 2026

## Document control

This is draft 38.1.0. It keeps every requirement in BRD 38.0.0 and the earlier BRDs, except that the sidebar's
**Helpers** group of nine category links (D-38-7) becomes **one Helpers link**, and the nine category pages (D-38-8)
become **one page with a category filter**. It answers Q-38-1 of BRD 38. No data, API or permission changes.

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Helpers navigation addendum |
| Version | 38.1.0 – Draft |
| Parent documents | BRD 38.0.0 (D-38-7, D-38-8, Q-38-1), BRD 37.0.0 (D-37-1 sidebar groups, SBM-01 shorter sidebar), CLAUDE.md frontend rules (responsive layout, simple English) |
| Business owner | To be confirmed |
| Product owner | To be confirmed |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 38.1.0 | First draft, from the product owner's review of 29 Nov 2026: the category links should leave the sidebar, because the helper form and the obstacle form already offer every category and every kind | BA |
| 38.1.0 (all phases built) | Both phases implemented, 29 Nov 2026; Q-38.1-1 to Q-38.1-3 taken as proposed. Frontend only, no backend change. Clarified during build: (1) the filter buttons are the app's normal buttons with `aria-pressed`; the chosen one is filled. (2) Saving a helper in another category while one is chosen switches the filter to that category, so the helper doesn't seem to vanish. (3) If the counts can't be loaded, the filter shows the names without counts and the list still loads. (4) `HelpersCategoryRedirect` handles `/helpers/{category}` | Dev |

---

## Executive summary

BRD 38 added a **Helpers** group to the sidebar with nine links, one per obstacle type. In use, the product owner found
that this repeats what the forms already do:

- The **Add helper** form has a **Category** field with all nine categories and a **Kind** field with all ten kinds.
- The obstacle form's helper picker offers helpers of every category, its own category first (D-38-4).

The nine links all open the same page with a different filter, and they take the participant's sidebar from 20 links
back to 29, which undoes BRD 37 (Q-38-1 had flagged this).

V38.1 keeps the helpers and everything they do, and changes only how you reach them:

| Before (V38.0) | After (V38.1) |
| --- | --- |
| A **Helpers** sidebar group with nine category links | One **Helpers** link under **Do**, after Obstacles |
| Nine pages, `/helpers/{category}`, one category each | One page, `/helpers`, showing every helper, with a category filter |
| Category chosen by the link | Category chosen by a filter on the page (**All** or one of the nine) |
| Sidebar: 29 links for a participant | Sidebar: 21 links |

### Expected benefits

| # | Change | Benefit to users | Benefit to the project |
| --- | --- | --- | --- |
| 1 | One sidebar link | A short sidebar again; Helpers sits beside Obstacles and Partners, where it is used | Keeps the BRD 37 promise of a short list |
| 2 | One page with a filter | See all your helpers at once, or narrow to one category | One page to maintain instead of nine entries |
| 3 | Counts on the filter | See at a glance which kinds of help you have, and which you lack | The same counts the summary API already gives |

---

## Decisions recorded by this BRD

| ID | Decision |
| --- | --- |
| D-38.1-1 | **One sidebar link.** The **Helpers** group is removed. A single **Helpers** link goes in the **Do** group, right after **Obstacles**: Goals, Steps, Tasks, Obstacles, Helpers, Partners, Communication. It replaces D-38-7. In the collapsed icon sidebar it has one icon (a life buoy) |
| D-38.1-2 | **One page.** `/helpers` shows the participant's helpers, all categories by default. It replaces the nine pages of D-38-8 and keeps all they did: name, kind, code, linked partner, details, web link, open obstacle count, help status counts, Show obstacles, Edit, Write a message, Archive, Restore, Delete permanently, Show archived |
| D-38.1-3 | **Category filter.** A row of choices above the list: **All**, then the nine categories in the D-38-7 order, each with its count of active helpers, for example "Advisor (2)". **All** is chosen by default. Choosing one shows only that category. On a phone the row scrolls sideways. When **All** is chosen, each helper card shows its category |
| D-38.1-4 | **The filter presets new helpers.** With a category chosen, **Add helper** opens with that category filled in. With **All** chosen it opens with the first category (Mentor / Expert / Book / Course). The participant can change it in the form either way |
| D-38.1-5 | **Old links keep working.** `/helpers/{category}` (for example `/helpers/knowledge`) opens `/helpers` with that category chosen, so bookmarks, the user guide and earlier notes still land in the right place. An unknown category opens **All** |
| D-38.1-6 | **The filter is in the address.** The chosen category is kept as `?category=knowledge`, so a filtered view can be bookmarked and the browser's Back button returns to the last filter |
| D-38.1-7 | **Nothing else changes.** No migration, API, permission or data change. The obstacle form, Match my helpers, the coach's Helpers card, Excel import and export, and the account export stay as in BRD 38. The counts come from the existing `GET /api/v1/helpers/summary` |

---

## 1. Fit analysis

| Need | V38.0 | Gap |
| --- | --- | --- |
| A short sidebar | 29 links; nine are Helpers | Undoes BRD 37 |
| Choose a helper's category | The form has all nine; the link picks one too | The same choice in two places |
| See all helpers at once | Nine separate pages | No overall view |
| See which kinds of help are missing | Open each page in turn | No counts side by side |

---

## 2. Pages and components

- **`nav-items.ts`**: remove the `helpers` group; add `{ to: '/helpers', label: 'Helpers' }` to the Do group after
  Obstacles. The full destination list (header titles, command palette) then has Helpers once.
- **`HelpersPage`**: route `/helpers`; reads `?category=`; loads all helpers, or one category, and the summary counts;
  the filter row; the category shown on each card when **All** is chosen; **Add helper** presets the chosen category.
- **`App.tsx`**: `/helpers` renders the page; `/helpers/:category` redirects to `/helpers?category={category}`.
- **`helperCategories.ts`**: unchanged labels; the category icons stay for the filter and the cards. The `icon` field is no
  longer used by the sidebar.
- Khmer drafts for new text, such as **All** and "{label} ({count})" (`km-review-v38.1.csv`).

---

## Functional requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| HN-FR-01 | One **Helpers** link in the Do group after Obstacles; the Helpers group is removed (D-38.1-1) | Must |
| HN-FR-02 | One Helpers page at `/helpers` with everything the category pages did (D-38.1-2) | Must |
| HN-FR-03 | Category filter with **All** and the nine categories, each with its count; **All** by default (D-38.1-3) | Must |
| HN-FR-04 | The category shows on each card when **All** is chosen (D-38.1-3) | Must |
| HN-FR-05 | **Add helper** presets the chosen category, or the first one under **All** (D-38.1-4) | Must |
| HN-FR-06 | `/helpers/{category}` opens the page filtered; an unknown category opens **All** (D-38.1-5) | Must |
| HN-FR-07 | The filter is kept in the address as `?category=` (D-38.1-6) | Should |

## Non-functional requirements

| ID | Requirement |
| --- | --- |
| HN-NFR-01 | No migration, API, permission or data change (D-38.1-7) |
| HN-NFR-02 | WCAG 2.2 AA: the filter is a group of toggle buttons with `aria-pressed`, keyboard operable, and the counts are part of each button's name |
| HN-NFR-03 | Works at 360px: the filter row scrolls sideways without scrolling the page |
| HN-NFR-04 | Khmer drafts for all new text in `km-review-v38.1.csv` |
| HN-NFR-05 | Frontend tests: the Do group order and no Helpers group; the page under **All** and under one category; counts on the filter; the preset category in Add helper; the old address redirect; the command palette and header title find Helpers |
| HN-NFR-06 | Frontend build and tests (`--testTimeout=20000`, with coverage, as CI runs them) pass; backend unchanged |

## Implementation phases

Each phase is built in full.

| Phase | Content |
| --- | --- |
| 1 | Sidebar link, one page with the filter, old address redirect (HN-FR-01 to HN-FR-07); tests |
| 2 | `km-review-v38.1.csv`, CHANGELOG, `UAT_V38.md` rows OHC-05 and OHC-06 updated, user guide section "Getting help with obstacles (V38)" updated, BRD 38 Q-38-1 marked answered |

## Acceptance criteria

| ID | Criterion |
| --- | --- |
| HNC-01 | A participant's sidebar has no Helpers group; Do lists Goals, Steps, Tasks, Obstacles, Helpers, Partners, Communication; 21 links in all |
| HNC-02 | Helpers opens every helper, with **All** chosen and a count on each filter |
| HNC-03 | Choosing **Advisor** shows only Advisor helpers; **Add helper** then opens with Advisor as the category |
| HNC-04 | Opening `/helpers/time` shows the page with **Delegate / Assistant** chosen; Back after changing the filter returns to the previous one |
| HNC-05 | Everything the category pages did still works: Show obstacles, Edit, Write a message, Archive, Restore, Delete permanently |
| HNC-06 | The obstacle form, Match my helpers, the coach's Helpers card and Excel are unchanged |
| HNC-07 | The command palette finds Helpers; the header shows "Helpers" |
| HNC-08 | Builds and tests pass, including the CI coverage run |

## Measuring the benefits

| ID | Measure | Target |
| --- | --- | --- |
| HNM-01 | Sidebar links for a participant | 21 (from 29) |
| HNM-02 | Visits to the Helpers page compared with the nine pages before | Same or up |
| HNM-03 | Helpers added from the Helpers page in categories that had none | Watched; the counts should prompt it |

## Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-38.1-1 | Should Helpers sit under Do, or next to Partners in a future People group? | Under Do after Obstacles for now; decide with Q-37-2 and Q-38-3 |
| Q-38.1-2 | Should the filter hide categories with no helpers? | No; showing "(0)" is what tells the participant which kind of help is missing |
| Q-38.1-3 | Should the page also filter by kind (book, course, person…)? | Not now; the kind shows on each card, and the search can be added later if the list grows long |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
