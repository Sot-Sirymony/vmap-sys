# Business Requirements Document

> **Document note:** BRD **V77.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V76.0.0. Everything in those documents stays in force unless a requirement below changes it.
>
> **Source:** the product owner's request "improve UX/UI for the side bar" (20 Dec 2026), checked against the code on
> `main` (commit `eee51f6`): `nav-items.ts`, `Sidebar.tsx`, `BottomNav.tsx`, `sidebar-context.tsx`, and against
> [DESIGN.md](../../DESIGN.md). It builds on V37 (sidebar regroup, SB-FR-01 to SB-FR-08) and V66 (D-66-9, the
> sidebar layout the product owner listed). Statements not found in the code are marked **Assumption**; missing facts
> are marked `[TBC]`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v77.0.0 · **Status:** Built in full (20 Dec 2026, proposed answers taken); UAT and Khmer review pending ·
> **Date:** 20 Dec 2026

---

## 1. Executive Summary

The sidebar is how every page in VMS is reached, and it has grown. V37 cut it to 20 links in five groups. V66
(D-66-9) added the three frameworks of the method as groups and moved every other page into **More tools**. A
normal user now sees **32 links**, before the coach button and any Admin links. The pages the Vision Mapping method
is built on (Vision Map, Build my plan, Goals, Obstacles, Helpers, Partners) sit inside More tools, the largest
group, below three groups named after book frameworks.

V77.0.0 makes the sidebar answer one question quickly: **"Where do I go next?"** It does five things:

1. **The plan first.** A **My plan** group under Home holds the method's own pages, and More tools is split into
   **Get unstuck** and **Look back**. The three framework groups from D-66-9 stay, with shorter headings.
2. **Fewer links on screen.** New users see Home and My plan open and the rest folded. Anyone can hide groups or
   links they don't use and pin up to five favourites. The setting is saved to the account, so phone and desktop
   match.
3. **A quiet signal of what needs you.** Small numbers next to Today, Obstacles and Requests, and "Due" next to the
   review that is due, from one server summary. They use words for screen readers and no extra colour.
4. **One look that follows DESIGN.md.** Sentence-case headings, a 232 px width, the primary tint for the current
   page, search in every interface style, "Ask the coach" as a quiet row, and the Khmer gaps fixed.
5. **Better small screens.** The collapsed rail shows one icon per group, with the group's links in a flyout, and
   remembers its state. The phone bottom bar starts with Today, as the sidebar does.

No page, route or permission is removed. Every page stays reachable from the command palette, even when hidden
(BR-37-1). No AI is used.

**The product owner should answer Section 5.3 (D-77-1 to D-77-10) before phase 1 starts.**

---

## 2. Project Background

### Current state (checked in the code, 20 Dec 2026)

| Area | What the system does now | Where |
|---|---|---|
| Groups | **Home** (flat, always open): Today, Dashboard, Weekly Review, Monthly Review. **Wisdom-based management**: Daily Log, Tasks (diligence), Verse Library, Character Log, Relationship Log. **Super-achiever management**: Profile Assessment, Session Path, Gaps & Partners, Requests, Setbacks & Attempts. **Dream conversion system**: Dream & Goals, Steps, Chain Assessment, Chain Plans, Criticism Log, Passion Check. **More tools** (12): Vision Areas, Vision Map, Plan checklist, Build my plan, Goals, Obstacles, Helpers, Partners, Streamline, Insights, Work Style, Journal. **Admin** (by permission, up to 9). | `nav-items.ts` `navGroups` |
| Link count | 4 + 5 + 5 + 6 + 12 = **32** for a user with no admin permission, plus Ask the coach. | same |
| Folding | The current page's group cannot fold (BR-37-3); other groups remember open or closed per device (`vms.sidebar.openGroups`). With nothing stored, **every folding group starts closed**. | `Sidebar.tsx` |
| Hide wisdom | An account setting hides the whole Wisdom group (V67, GW-FR-15); the pages still open by address. | `useHideWisdom`, `navGroupsFor` |
| Headings | MUI `overline` (uppercase by default) with `letterSpacing: 0.05em`, 12 px. Long names wrap to two lines. | `Sidebar.tsx:285`, `theme.ts:1447` |
| Width | 256 px open, 64 px collapsed. | `Sidebar.tsx:29-30` |
| Current page | Modern and Liquid Glass: tinted pill. Classic: a left accent bar, no tint. | `Sidebar.tsx:309-324` |
| Ask the coach | First row, outlined in primary blue, on every page. | `CoachButton` |
| Search | A search button opening the command palette (⌘K / Ctrl K), **Modern style only**. In Classic there is no visible search in the sidebar; the shortcut still works. | `SidebarSearch` |
| Collapsed rail | Shows **every** link icon (32+) with dividers between groups and a tooltip per icon. Starts collapsed under 1280 px; the person's choice is **forgotten on reload**. | `NavList`, `sidebar-context.tsx` |
| Account card | Classic: name and email. Modern: "{first name}'s Workspace" and the name. "'s Workspace" and the brand caption "Mapping System" are **not translated**. The version number shows under the card. | `NavUser`, `Brand` |
| Account menu | Account, Security, Appearance, Import / Export, Issue Reports, Log out (V37 D-37-4). | `accountMenuItems` |
| Phone | Below 900 px a bottom bar: **Dashboard, Map, Tasks, Today**, More (opens the full drawer). The sidebar puts Today first (restored 19 Dec 2026). | `BottomNav.tsx` |
| Signals | The sidebar shows no counts or "due" markers. Today shows due and late work; Reviews shows due reviews (`/api/v1/reviews/due`); follow-ups due show on Today (V48). | — |
| Every page reachable | Header titles and the command palette read `navItems` (sidebar, Vision Map tabs, account menu, coach) (D-37-6). | `nav-items.ts` |

### Problems addressed

| ID | Area | Problem | Impact |
|---|---|---|---|
| P-77-01 | Length | 32 links for a normal user; the folded state for a new user hides everything but Home. | New users either see four links or a long list; neither shows the plan. |
| P-77-02 | Order | The method's own pages (Vision Areas, Vision Map, Build my plan, Goals, Obstacles, Helpers, Partners) are in More tools, the last and largest group. | The flow Vision Area → Dream → Goal → Step → Task → Partner is hard to follow from the sidebar. |
| P-77-03 | Split pages | Dream & Goals and Steps are under Dream conversion; Goals is under More tools; Partners is under More tools but Gaps & Partners and Requests are under Super-achiever. | The same idea is in two or three places. |
| P-77-04 | Names | Group headings are framework names ("Super-achiever management") that wrap; links mix plain names with labels in brackets ("Tasks (diligence)"). | Extra reading; headings take two lines, more so in Khmer. |
| P-77-05 | DESIGN.md | Uppercase, letter-spaced headings; 256 px width; the current page in Classic has no tint; Ask the coach is a second blue element on every screen. | The sidebar breaks rules every page is meant to follow. |
| P-77-06 | Styles | Search shows in Modern only. | Classic users don't know search exists. |
| P-77-07 | Language | "{name}'s Workspace" and "Mapping System" are English in Khmer. | Mixed-language sidebar. |
| P-77-08 | Rail | The collapsed rail shows 32+ icons that look alike, and forgets its state on reload. | Icon-hunting; the rail opens again after every reload on a wide screen, or stays shut on a laptop. |
| P-77-09 | Phone | The bottom bar puts Today last; the sidebar puts it first. | Two orders to learn. |
| P-77-10 | Signals | Nothing in the sidebar says where something waits (late work, a blocking obstacle, a follow-up, a due review). | Users open pages to check, or miss things. |
| P-77-11 | Choice | Only the Wisdom group can be hidden. Users who never use a tool still scroll past it. | A long list that does not fit how each person works. |

---

## 3. Business Objectives

**Business goal:** every user finds the page they need in one look, and the sidebar shows where something waits for
them, without adding noise.

### Short-term Goals

| Goal No. | Goal Description | Target | KPI | Duration |
|---|---|---|---|---|
| BO-77-01 | Find the right page first time | ≥ 4 of 5 users | First-click success on 8 "find the page" tasks (e.g. "add a helper", "see this week's timeline") in a usability round | Release |
| BO-77-02 | Fewer links on screen by default | ≤ 12 | Links visible on first sign-in for a new user with no admin permission | Release |
| BO-77-03 | People shape their own sidebar | ≥ 25% | Share of active users who hide, show or pin at least one item (server count of saved preferences; no plan data) | 90 days after release |
| BO-77-04 | Signals are used | ≥ 30% | Share of visits to Obstacles, Requests and Reviews that start from a sidebar link showing a count or "Due" (**Assumption**: needs a counter on the attention endpoint, see Constraints) | 90 days after release |

### Long-term Goals

| Goal No. | Goal Description | Target | KPI | Duration |
|---|---|---|---|---|
| BO-77-05 | DESIGN.md compliance in the frame | 0 findings | Design review findings on the sidebar and bottom bar | Every release |
| BO-77-06 | No lost pages | 100% | Every route reachable before V77 is reachable after it (test, BR-77-01) | Every release |

---

## 4. Project Scope & Deliverables

### Project Scope

| S. No. | Task Name | Task Description | In-Scope / Out-Scope |
|---|---|---|---|
| 1 | New grouping | My plan, Get unstuck, Look back; framework groups kept with short headings; More tools removed (D-77-1) | In-Scope |
| 2 | Default open groups | Home and My plan open for a new user (D-77-3) | In-Scope |
| 3 | Customise sidebar | Hide groups or links, pin up to five, reset; saved to the account (D-77-4) | In-Scope |
| 4 | Attention signals | Counts and "Due" from one server summary (D-77-5) | In-Scope |
| 5 | Look | Headings, width, current page, coach row, search in all styles, account card (D-77-7, D-77-8) | In-Scope |
| 6 | Collapsed rail | One icon per group with a flyout; state remembered (D-77-6) | In-Scope |
| 7 | Phone | Bottom bar order; drawer with search and the same groups (D-77-9) | In-Scope |
| 8 | Khmer | Fix untranslated text; Khmer for every new string | In-Scope |
| 9 | Pages | Changing, merging or removing any page, route or permission | Out-Scope |
| 10 | Header | Header, command palette behaviour (they keep reading `navItems`) | Out-Scope |
| 11 | Full DESIGN.md migration | Restyling pages beyond the sidebar, bottom bar and account card | Out-Scope |
| 12 | Usage analytics | A general analytics system (only the counter in BO-77-04, if approved) | Out-Scope |

### Project Deliverables

| S. No. | Deliverable Name | Deliverable Description | Owner |
|---|---|---|---|
| 1 | Frontend changes | `nav-items.ts`, `Sidebar.tsx`, `BottomNav.tsx`, `sidebar-context.tsx`, Customise sidebar dialog, styles | Development (Claude Code) |
| 2 | Backend changes | Sidebar preferences on the account; `GET /api/v1/nav/attention`; migration (V158 or next free number) | Development (Claude Code) |
| 3 | Automated tests | Unit tests for grouping, defaults, preferences and every-page-reachable; component tests for the sidebar, rail flyout, bottom bar; backend tests for the summary and access sweep | Development (Claude Code) |
| 4 | Sidebar mock | One artifact showing the new sidebar (open, collapsed, phone) for the product owner before phase 1 | Development (Claude Code) |
| 5 | UAT script | `docs/UAT_V77.md` covering Section 8 | Development; run by Product Owner |
| 6 | Usability test plan | `docs/UX_TEST_SIDEBAR.md`: 8 find-the-page tasks, five users | Development; run by Product Owner |
| 7 | Khmer review file | `docs/km-review-v77.csv` | Development; reviewed by Khmer reviewer |
| 8 | Documentation | `docs/USER_GUIDE.md` (the sidebar), `docs/API.md`, `docs/CHANGELOG.md`, DESIGN.md decisions log | Development (Claude Code) |

---

## 5. Assumptions & Constraints

### Assumptions

1. **Assumption:** most users use fewer than half of the 32 links in a normal week; folding and hiding the rest
   loses nothing they need.
2. The existing data can give every attention count without new tables: late and due tasks (Today's daily plan),
   open obstacles on blocked work, follow-ups due (V48), due reviews (`ReviewRhythmService`).
3. The command palette stays the way to reach hidden pages; users who hide a link can still find it.
4. The interface styles (Modern, Classic, Liquid Glass, Tracker) stay; D-77-8 decides how far DESIGN.md applies in
   each.

### Constraints

1. No page, route or permission changes; Admin links still show only with their permission (V23, V24).
2. Every page stays reachable from the sidebar (even if folded), a Vision Map tab, the account menu or the coach row,
   and always from the command palette (BR-37-1, D-37-6).
3. DESIGN.md: blue means "act"; the primary tint marks only the current page and the next step; state colours only on
   labels; sentence case, no letter-spacing; 44 px touch targets on phones.
4. The attention summary must be cheap: one request, cached on the server for 60 seconds per user, and it must not
   slow page loads (it loads after the page).
5. Preferences are user-scoped; admins never see another user's preferences or counts (D-23-3).
6. CI gates: backend line coverage ≥ 94%, branch ≥ 75%; SonarQube new-code gate; frontend tests with
   `--testTimeout=20000`.
7. New endpoints follow the V33 controller standard.
8. No in-app analytics exist; BO-77-04 needs a small per-link counter, which needs the product owner's agreement
   (Q-77-4).

### 5.3 Decisions for the product owner

| ID | Question | Proposed answer | Needed for |
|---|---|---|---|
| D-77-1 | How should the sidebar be grouped? (amends D-66-9) | **Option A (proposed):** Home; **My plan**; **Get unstuck**; **Look back**; then the three framework groups with short headings; then Admin. More tools is removed and its pages move to the new groups. See Section 6.1. **Option B:** activity groups only, as in V37, with the framework pages spread across them. **Option C:** keep D-66-9 as it is and only change the look (Sections 6.4 to 6.6). | Phase 1 |
| D-77-2 | Where does Tasks go, and what is it called? | Home, as **Tasks**, beside Today. "(diligence)" goes; the Daily Log page keeps the wisdom wording. | Phase 1 |
| D-77-3 | Which groups are open for a new user? | Home and My plan. The others start folded; a user's own choice wins after that (D-37-2). | Phase 1 |
| D-77-4 | Where is Customise sidebar saved? | On the account (one preference), so phone and desktop match. The existing **Hide the wisdom tools** setting becomes the Wisdom group's switch in the same dialog (one setting, not two). | Phase 2 |
| D-77-5 | Which signals show, and how? | **Today**: number of tasks due today plus late. **Obstacles**: open obstacles on blocked steps or tasks. **Requests**: follow-ups due. **Weekly Review / Monthly Review**: the word "Due" when due by the rhythm (V76 D-76-7 rule, or 7 days when there is no rhythm). Neutral grey number, no red; "9+" above 9; each can be turned off in Customise. | Phase 3 |
| D-77-6 | How does the collapsed rail work? (amends SB-FR-03) | One icon per group (plus Home's links and pinned links as their own icons). Hover, focus or tap opens a flyout with the group's name and links. The open or collapsed choice is remembered per device. | Phase 2 |
| D-77-7 | How does "Ask the coach" look? (amends D-37-5 styling) | A normal row at the end of Home with the coach icon, no blue outline. It stays visible when AI is off; the Dream Coach page explains why help is unavailable, as today. | Phase 1 |
| D-77-8 | Does the DESIGN.md current-page look (primary tint, primary text) apply in every interface style? | Yes for the current page in all styles. Classic keeps its left bar as well, inside the tint. Liquid Glass keeps its glass sidebar background. | Phase 1 |
| D-77-9 | What is the phone bottom bar order? | **Today, Tasks, Map, Dashboard, More.** More opens the drawer with search at the top. | Phase 3 |
| D-77-10 | What are the framework groups called in the sidebar? | Short headings, full name in the group's tooltip and accessible description: **Wisdom** (Wisdom-based management), **Super-achiever** (Super-achiever management), **Dream conversion** (Dream conversion system). | Phase 1 |

---

## 6. Functional Requirements

### 6.1 Grouping and names (phase 1)

| ID | Requirement | Priority |
|---|---|---|
| FR-77-01 | **Groups (D-77-1, Option A)**, in this order, with every page kept: **Home** (flat, always open): Today, Tasks, Dashboard, Ask the coach. **My plan**: Vision Areas, Dreams, Goals, Steps, Vision Map, Build my plan, Plan checklist. **Get unstuck**: Obstacles, Helpers, Partners, Requests. **Look back**: Weekly Review, Monthly Review, Streamline, Insights, Journal. **Wisdom**: Daily Log, Verse Library, Character Log, Relationship Log. **Super-achiever**: Profile Assessment, Session Path, Strengths & gaps, Setbacks & Attempts, Work Style. **Dream conversion**: Chain Assessment, Chain Plans, Criticism Log, Passion Check. **Admin**: unchanged, by permission. | Must |
| FR-77-02 | **Coaching** moves out of Admin into its own flat link above Admin, shown only with `COACH_COHORTS`. Admin keeps the settings pages. | Should |
| FR-77-03 | **Labels**: "Dream & Goals" → **Dreams** (the page lists dreams; Goals has its own link); "Tasks (diligence)" → **Tasks**; "Gaps & Partners" → **Strengths & gaps** (Partners has its own link) (Q-77-2). Page titles in the header follow the new labels. | Must |
| FR-77-04 | **Short headings (D-77-10)** with the full framework name as the heading's tooltip and `aria-description`. | Must |
| FR-77-05 | **Default open groups (D-77-3)**: with nothing stored, Home and My plan are open and the rest folded. The current page's group is always open (BR-37-3). A stored choice from before V77 is read; group ids that no longer exist (`more`) are ignored. | Must |
| FR-77-06 | **Every page reachable**: a test lists every route in `App.tsx` that has a sidebar entry before V77 and checks it is still in `navItems` after V77 (BR-77-01). | Must |

### 6.2 Customise sidebar (phase 2)

| ID | Requirement | Priority |
|---|---|---|
| FR-77-07 | **Customise sidebar** opens from a small "Customise" link at the end of the list (and from Appearance settings). It lists each group with a switch, and each link with a switch and a **Pin** button. Home's Today and the current page cannot be hidden. | Must |
| FR-77-08 | **Pinned**: up to five links, shown at the top of Home in the order pinned, and not repeated in their group. Pinning a sixth says "You can pin up to 5. Unpin one first." | Should |
| FR-77-09 | **Hidden** groups and links are not shown in the sidebar, the rail or the phone drawer. They still open by address and from the command palette, which marks them "Hidden from sidebar". A line at the end of the sidebar says "{n} hidden · Customise" when anything is hidden. | Must |
| FR-77-10 | **Wisdom switch (D-77-4)**: the Wisdom group's switch is the existing Hide the wisdom tools setting; changing either changes both. | Must |
| FR-77-11 | **Reset to default** restores the V77 default (nothing hidden, nothing pinned, default open groups), with Undo for 10 seconds. | Must |
| FR-77-12 | **Saved to the account (D-77-4)**: `sidebarPreferences` (hidden group ids, hidden link paths, pinned link paths, signals off) on the user's settings, read with the account and saved on change ("Saved" next to the switch; "Not saved · Try again" on failure). Unknown ids are ignored, so a later regroup never breaks a saved preference. | Must |

### 6.3 Attention signals (phase 3)

| ID | Requirement | Priority |
|---|---|---|
| FR-77-13 | **`GET /api/v1/nav/attention`** returns, for the signed-in user only: `todayCount` (tasks due today or late, not completed or archived), `blockingObstacles` (open obstacles on a Blocked step or task), `followUpsDue` (V48 follow-ups due today or earlier), `weeklyReviewDue`, `monthlyReviewDue` (booleans by the rhythm rule; 7-day fallback for weekly). Cached 60 s per user; cleared when the user changes a task, obstacle, follow-up or review. | Must |
| FR-77-14 | **Signals in the sidebar (D-77-5)**: a neutral number after Today, Obstacles and Requests (hidden at 0, "9+" above 9); the word **Due** after Weekly Review or Monthly Review. Each link's accessible name includes it ("Obstacles, 3 blocking"). On the collapsed rail, a small dot on the group icon and the numbers in the flyout. | Must |
| FR-77-15 | **Refresh**: on sign-in, when the window regains focus, every 5 minutes while visible, and after the app's own saves to those records. A failed fetch shows no signals and no error; the sidebar works without them. | Must |
| FR-77-16 | **Signals off**: one switch per signal in Customise sidebar, and **Show no signals**. | Must |

### 6.4 Look (phase 1)

| ID | Requirement | Priority |
|---|---|---|
| FR-77-17 | **Headings**: sentence case, no letter-spacing, 13 px, muted text, one line with ellipsis (full text in the tooltip). Khmer uses Khmer line height (1.7). | Must |
| FR-77-18 | **Width**: 232 px open, 64 px collapsed (DESIGN.md Layout). | Must |
| FR-77-19 | **Current page (D-77-8)**: primary tint background and primary text in every style, with `aria-current="page"`; Classic keeps its left bar inside the tint. Hover tints with the canvas colour only. | Must |
| FR-77-20 | **Ask the coach (D-77-7)**: a normal row at the end of Home with the coach icon; no blue outline. | Must |
| FR-77-21 | **Search in every style**: the search button (opens the command palette, shows ⌘K or Ctrl K) shows in all interface styles when the sidebar is open. | Must |
| FR-77-22 | **Account card**: name and email in every style; "{name}'s Workspace" is removed. The brand caption "Mapping System" is translated. The version moves into the account menu as a last, read-only line "Version {n}". | Must |
| FR-77-23 | **Rows**: link rows at least 40 px tall on desktop and 44 px on touch screens; icons 18 px; labels 14 px (DESIGN.md body-small), never wrapping (ellipsis with the full label in a tooltip). | Must |

### 6.5 Collapsed rail (phase 2)

| ID | Requirement | Priority |
|---|---|---|
| FR-77-24 | **One icon per group (D-77-6)**: Home's links and pinned links show as their own icons; every other group shows one icon (its first link's icon or a group icon from the icon list). | Must |
| FR-77-25 | **Flyout**: hover (after 150 ms), keyboard focus plus Enter or Arrow Right, or tap opens a flyout beside the rail with the group name and its links (and signals). Escape or moving away closes it and returns focus to the group icon. The current page's group icon carries the current-page tint. | Must |
| FR-77-26 | **Remembered**: open or collapsed is stored per device (`vms.sidebar.collapsed`). With nothing stored, the rule stays: collapsed under 1280 px, open from 1280 px. | Must |

### 6.6 Phone (phase 3)

| ID | Requirement | Priority |
|---|---|---|
| FR-77-27 | **Bottom bar (D-77-9)**: Today, Tasks, Map, Dashboard, More. Today shows its signal number. | Must |
| FR-77-28 | **Drawer**: More opens the drawer with search at the top, then the same groups, pinned links and hidden-items line as the desktop sidebar; it closes after choosing a link. | Must |
| FR-77-29 | **Touch**: 44 × 44 px targets, safe-area padding, no sideways scroll at 360 px, English and Khmer. | Must |

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-77-01 | Performance | The sidebar renders with the page shell, before any data; the attention summary answers in under 150 ms (p95) from cache and under 500 ms uncached, and never blocks the page. |
| NFR-77-02 | Accessibility | WCAG 2.2 AA in all four interface styles, light and dark, English and Khmer. The sidebar is a `nav` landmark; group headings are buttons with `aria-expanded`; the flyout is reachable and closable by keyboard; signals are in accessible names, not colour alone; motion respects `prefers-reduced-motion`. |
| NFR-77-03 | Privacy | Preferences and counts are the user's own; counts contain no titles or plan text; admins never see them (D-23-3). |
| NFR-77-04 | Security | `GET /api/v1/nav/attention` and the preferences save are authenticated and user-scoped, listed in `AccessControlSweepTests`; preferences are validated (known shape, at most 5 pins, at most 100 hidden entries). |
| NFR-77-05 | Compatibility | Stored open groups from V37/V66 are read; stored ids that no longer exist are ignored; a user with Hide the wisdom tools on keeps it. |
| NFR-77-06 | Testing | `mvn verify` gates; component tests for FR-77-01 to FR-77-29; the every-page-reachable test (FR-77-06). |
| NFR-77-07 | Language | Every new or changed string has a Khmer draft in `km.ts` and a row in `docs/km-review-v77.csv`. |

### Business rules

| ID | Rule |
|---|---|
| BR-77-01 | Every page reachable before V77 is reachable after it: from the sidebar (folded or not), a Vision Map tab, the account menu or the coach row, and always from the command palette, even when the user hid its link. |
| BR-77-02 | The current page's group is always open, and the current page's link is never hidden while on that page. |
| BR-77-03 | Signals inform; they never block, nag or send anything. |
| BR-77-04 | Admin links show only with their permission, whatever the user's preferences. |

---

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-77-01 | A new user with no admin permission signs in and sees Home and My plan open, the other groups folded, and no more than 12 links. |
| AC-77-02 | Vision Map, Build my plan, Goals and Steps are under My plan; Obstacles, Helpers, Partners and Requests under Get unstuck; Weekly Review, Monthly Review, Streamline, Insights and Journal under Look back. |
| AC-77-03 | Every page from the V76 sidebar opens from the V77 sidebar or the command palette (automated test and a manual check of five pages). |
| AC-77-04 | Group headings are sentence case, one line, with no letter-spacing, in English and Khmer; hovering a framework heading shows its full name. |
| AC-77-05 | In Classic, Modern, Liquid Glass and Tracker, the current page has the primary tint and the search button is visible. |
| AC-77-06 | In Khmer, the account card and brand show no English. |
| AC-77-07 | I hide the Super-achiever group and pin Vision Map: on my phone, after signing in, the group is hidden and Vision Map is at the top of Home. The command palette still opens Profile Assessment and marks it "Hidden from sidebar". Reset to default brings everything back, and Undo restores my choices. |
| AC-77-08 | Turning on Hide the wisdom tools in Account hides the Wisdom group; turning its switch on in Customise sidebar shows it again and changes the Account setting too. |
| AC-77-09 | With 3 tasks due today and 2 late, Today shows 5; with one obstacle on a blocked task, Obstacles shows 1 and a screen reader reads "Obstacles, 1 blocking". After I complete one of the tasks, Today shows 4 without a reload. |
| AC-77-10 | With a weekly rhythm on Wednesday, Weekly Review shows "Due" on Wednesday. With signals off, no numbers or "Due" show. |
| AC-77-11 | On a 1280 px screen I collapse the sidebar and reload: it stays collapsed. Each group is one icon; hovering or tabbing to it opens its links; Escape closes it. |
| AC-77-12 | At 360 px the bottom bar reads Today, Tasks, Map, Dashboard, More; More opens the drawer with search at the top; nothing scrolls sideways. |
| AC-77-13 | All existing automated tests and CI gates pass. |

---

## 9. Project Timeline and Deliverables

### Project Timeline

| S. No. | Phase | Task Name | Task Description | Start Date | End Date | Duration | Owner |
|---|---|---|---|---|---|---|---|
| 1 | 0 | Decisions and mock | Product owner answers D-77-1 to D-77-10 and Q-77-1 to Q-77-5 after seeing the sidebar mock | `[TBC]` | `[TBC]` | `[TBC]` | Product Owner |
| 2 | 1 | Structure and look | FR-77-01 to FR-77-06, FR-77-17 to FR-77-23 | `[TBC]` | `[TBC]` | `[TBC]` | Development (Claude Code) |
| 3 | 2 | Customise and rail | FR-77-07 to FR-77-12, FR-77-24 to FR-77-26; preferences migration | `[TBC]` | `[TBC]` | `[TBC]` | Development (Claude Code) |
| 4 | 3 | Signals and phone | FR-77-13 to FR-77-16, FR-77-27 to FR-77-29 | `[TBC]` | `[TBC]` | `[TBC]` | Development (Claude Code) |
| 5 | 4 | Close-out | UAT, usability round, Khmer review, docs, DESIGN.md decisions log | `[TBC]` | `[TBC]` | `[TBC]` | Product Owner, Khmer reviewer |

Each phase is built in full, frontend and backend, and passes CI before the next starts. Phase 1 alone is a
complete improvement if phases 2 and 3 wait.

---

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| S. No. | Key Risk | Risk Identified in Detail | Impact on Project | Mitigation Plan |
|---|---|---|---|---|
| 1 | Lost habits | Users who learned the D-66-9 layout look for pages where they were. | A few slower days; support questions. | Command palette finds every page; the user guide lists old → new places; a one-time notice "The sidebar has a new order. Search finds any page." (dismissible). |
| 2 | Framework visibility | Moving the method's frameworks below the plan groups may feel like it lowers them. | Product owner concern (D-66-9). | Option A keeps the three framework groups and their content; D-77-1 offers Option C (look only). |
| 3 | Noisy signals | Numbers on several links compete with the next-step block (DESIGN.md). | A busier frame. | Neutral style, three numbers and one word at most, each switchable off; review in the usability round. |
| 4 | Count cost | The attention summary runs on every page visit. | Database load. | 60 s cache per user, cleared on relevant saves; one query per count with existing indexes; load test with 300 users. |
| 5 | Hidden pages forgotten | A user hides a link and later can't find the page. | Frustration. | "{n} hidden · Customise" line; palette shows hidden pages; Reset to default. |
| 6 | Flyout usability | Hover flyouts can open by accident or be hard to use by keyboard. | Annoyance; accessibility failures. | 150 ms hover delay; full keyboard support; e2e axe checks. |

---

## 11. Project Team

### Project Team Structure

- **Product Owner** – answers Section 5.3 and the open questions; runs UAT
  - Development (Claude Code) – frontend, backend, tests, docs, mock
  - Design reviewer – sidebar against DESIGN.md, usability round
  - Khmer reviewer – `km-review-v77.csv`, short heading names in Khmer

### Stakeholders

- Product Owner / Sponsor `[TBC]`
- Users (personal and cohort participants), coaches, admins

### Open questions

| ID | Question | Proposed answer |
|---|---|---|
| Q-77-1 | Who is the named product owner for sign-off? | `[TBC]` |
| Q-77-2 | Are the new labels right: Dreams, Tasks, Strengths & gaps? | Yes |
| Q-77-3 | Should Customise sidebar also allow reordering groups? | No; pins cover the need. Revisit after BO-77-03 data |
| Q-77-4 | May the attention endpoint count which signal links are clicked (for BO-77-04), with no plan data? | Yes, as daily totals per signal, no user ids kept |
| Q-77-5 | Show the one-time "new order" notice to existing users? | Yes, once, dismissible |

---

## 12. Project Sign Off Sheet

**Project Name:** VMS V77.0.0 – Sidebar UX and UI

**Project Manager:** `[TBC]`

**Date:** `[TBC]`

### Signatories

1. **Product Owner:** `[TBC]` – Signature: ________ – Date: ________
2. **Design reviewer:** `[TBC]` – Signature: ________ – Date: ________
3. **Khmer reviewer:** `[TBC]` – Signature: ________ – Date: ________

### Deliverables Accepted

| S. No. | Deliverable Name | Deliverable Status | Comments |
|---|---|---|---|
| 1 | Frontend changes | `[TBC]` | |
| 2 | Backend changes and migration | `[TBC]` | |
| 3 | Automated tests | `[TBC]` | |
| 4 | Sidebar mock | `[TBC]` | |
| 5 | UAT script and result | `[TBC]` | |
| 6 | Usability round | `[TBC]` | |
| 7 | Khmer review | `[TBC]` | |
| 8 | Documentation | `[TBC]` | |

### Closure Activities

- Run `docs/UAT_V77.md` and record results.
- Run one usability round with `docs/UX_TEST_SIDEBAR.md`.
- Khmer reviewer signs off `docs/km-review-v77.csv`.
- Add the sidebar decisions to the DESIGN.md decisions log.
- Add V77 to the consolidated BRD's version list.

### What changes from earlier decisions

| Earlier decision | Change in V77 | Why |
|---|---|---|
| D-66-9 (sidebar layout, More tools) | Amended by D-77-1: More tools split into My plan, Get unstuck, Look back; framework groups kept with short headings | The method's own pages were in the last, largest group |
| SB-FR-03 (collapsed rail shows all icons) | Amended by D-77-6: one icon per group with a flyout | 32+ similar icons |
| D-37-5 (Ask the coach button) | Kept, restyled as a quiet row (D-77-7) | DESIGN.md: one blue thing per screen |
| D-37-2 (groups remembered per device) | Kept; adds defaults for new users (D-77-3) and account-wide hide and pin (D-77-4) | New users saw only Home |

---

## Build note (20 Dec 2026)

Built in full, phases 1 to 3, from the product owner's instruction "following mock ux/ui please start implement all
phases" and the sidebar mock (Option A). D-77-1 to D-77-10 were built as proposed. Differences from the text above:

| Item | What was built | Why |
|---|---|---|
| Server cache for the attention summary (NFR) | None. `GET /api/v1/nav/attention` runs four counted queries each call; the browser asks on sign-in, on page change, on window focus and every 5 minutes, and not while the tab is hidden | Counts are small and indexed; a cache would show stale numbers after a change |
| D-77-5 Today count | Today's own list: steps and tasks due today or late, the same items the Today page shows | So the number matches what Today opens to |
| AC-77-09 "without a reload" | The count refreshes on the next page change or window focus, not the instant a task is ticked | No app-wide event for "a task changed" exists yet |
| D-77-6 hover opens the flyout | Click, tap, Enter or Space opens it; hovering shows the group name as a tooltip | A flyout that opens on hover takes focus and jumps under the pointer |
| D-77-4 Wisdom switch | `hiddenGroups` never stores `wisdom`; the server strips it, and the Wisdom switch saves Hide the wisdom tools | One setting, not two |
| Icons, logo and type | The sidebar, rail and phone bar use the mock's own icon set (`sidebar-icons.tsx`), the mock's mark (blue disc with a rising path) and Nunito Sans at the mock's sizes (rows 14px, headings 13px bold, brand 14px extra-bold). The sign-in pages, shared pages and favicon keep the brand mark | Product owner asked to follow the mock's icons, logo and font (20 Dec 2026) |
| Q-77-5 notice | A one-time note at the top of the sidebar, "The sidebar has a new order. Search finds any page.", remembered on the device | |

Files: `V158__sidebar_preferences.sql`, `NavController`, `NavService`, `NavResponses`, `SidebarPreferencesRequest`,
`ObstacleRepository.countBlocking`; `nav-items.ts`, `Sidebar.tsx`, `CustomiseSidebarDialog.tsx`, `BottomNav.tsx`,
`sidebar-context.tsx`, `CommandPalette.tsx`, `AppearanceSettingsPage.tsx`, `navApi.ts`, `useSidebarChoices.ts`,
`useNavAttention.ts`, `km.ts`.

**Later change (V77.1, 20 Dec 2026):** the sidebar's blue-disc mark is retired; the sidebar and rail use the brand VM mark, and the sidebar follows the page font instead of forcing Nunito Sans (BRD 77.1.0, D-77.1-1, D-77.1-5).
