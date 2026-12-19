# BRD detail – V37: A shorter sidebar

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V37 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Executive summary | The sidebar grew one BRD at a time. A participant now sees **29 links in 3 groups** (Plan 11, Execute 7, Support 11), and an admin up to 8 more. Related pages sit in different groups (Assessment under Plan, Work Style under Support), and settings, reports and admin pages sit next to daily work.<br>V37 regroups the same pages by what the person is doing:<br>**Group:** **Home** · **Pages:** Today, Dashboard<br>**Group:** **Plan** · **Pages:** Vision Areas, Dreams, Vision Map, Plan checklist<br>**Group:** **Do** · **Pages:** Goals, Steps, Tasks, Obstacles, Partners, Communication<br>**Group:** **Review** · **Pages:** Reviews, Streamline, Insights<br>**Group:** **Know yourself** · **Pages:** Assessment, Strengths and Gaps, Work Style, Modules, Journal<br>**Group:** **Admin** (only with permission) · **Pages:** Coaching, Users, Roles, Security access, Cohorts, AI settings, Security log, Two-step sign-in<br>And moves three kinds of pages out of the list:<br>- **Vision Map tabs:** Timeline, Management Report and Saved reports become tabs on the Vision Map.<br>- **Account menu:** Account, Security, Appearance, Import / Export and Issue Reports move to the account menu.<br>- **Ask the coach:** Dream Coach becomes a button at the top of the sidebar.<br>A participant goes from **29 links to 20**, in **5 groups**, and only the group they are in is unfolded. |

## 2. Project Background

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 1. Fit analysis | **Need:** Find a page quickly · **Today:** 29 links, 3 groups · **Gap:** Long list; related pages apart<br>**Need:** Keep daily work in view · **Today:** Settings and admin pages mixed in · **Gap:** Noise for participants<br>**Need:** See map, timeline and reports together · **Today:** Four separate links · **Gap:** No shared navigation<br>**Need:** Reach settings · **Today:** Five sidebar links · **Gap:** No account menu beyond Sign out<br>**Need:** Grow the app · **Today:** Every new page lengthens the list · **Gap:** No folding |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

3 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `SBM-01` | "I can't find …" issue reports and coach questions about where a page is · **Target:** Down | Measuring the benefits | Target defined; result not recorded |
| `SBM-02` | Use of the command palette to reach pages · **Target:** Watched; a big rise means a page is hard to find in the groups | Measuring the benefits | Target defined; result not recorded |
| `SBM-03` | Visits to the Vision Map tabs compared with the old separate links · **Target:** Same or up | Measuring the benefits | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| Executive summary › Expected benefits | **#:** 1 · **Change:** Five groups by activity · **Benefit to users:** Easier to find a page; related pages together · **Benefit to the project:** New pages have an obvious home<br>**#:** 2 · **Change:** Folding groups · **Benefit to users:** A short list at a glance · **Benefit to the project:** Room for future pages without a longer list<br>**#:** 3 · **Change:** Reports as Vision Map tabs · **Benefit to users:** Map, timeline and reports read as one place · **Benefit to the project:** Four sidebar links become one<br>**#:** 4 · **Change:** Account menu · **Benefit to users:** Settings out of the way of daily work · **Benefit to the project:** The sidebar holds work, not configuration<br>**#:** 5 · **Change:** Admin group · **Benefit to users:** Admins see admin pages together; participants never see them · **Benefit to the project:** Clear split between using and running the program |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

7 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `SB-FR-02` | Folding groups; the current page's group always open; other groups remembered per device (D-37-2) · **Priority:** Must | Functional requirements | Built |
| `SB-FR-03` | Collapsed icon sidebar shows all icons with group dividers, no folding (D-37-2) · **Priority:** Must | Functional requirements | Built |
| `SB-FR-04` | Vision Map tab bar on the four Vision Map pages; Vision Map marked current on all of them (D-37-3) · **Priority:** Must | Functional requirements | Built |
| `SB-FR-05` | Account menu with Account, Security, Appearance, Import / Export, Issue Reports and Sign out (D-37-4) · **Priority:** Must | Functional requirements | Built |
| `SB-FR-06` | Ask the coach button at the top of the sidebar (D-37-5) · **Priority:** Must | Functional requirements | Built |
| `SB-FR-07` | Command palette and header titles still cover every page (D-37-6, BR-37-1) · **Priority:** Must | Functional requirements | Built |
| `SB-FR-08` | Admin group only with permission (BR-37-2) · **Priority:** Must | Functional requirements | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

4 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-37-1` | Every page reachable before V37 is reachable after it: from the sidebar, a Vision Map tab, the account menu or the coach button, and from the command palette (D-37-6) | 4. Business rules | Built |
| `BR-37-2` | Admin pages show only with their permission, exactly as before (D-23-1); a participant never sees the Admin group | 4. Business rules | Built |
| `BR-37-3` | The group of the current page is always unfolded (D-37-2) | 4. Business rules | Built |
| `BR-37-4` | Remembered fold state lives only in that browser; losing it never hides the current page (D-37-2) | 4. Business rules | Built |

### 6.39 Decision register, V1 to V70 (current system only)

4 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-37-2` | **Folding groups.** Each group heading can be folded or unfolded. The group of the page being viewed always unfolds when that page opens. Which other groups are open is remembered on that device only (browser storage, with a safe default when storage is unavailable). Default: only the current page's group is open. In the collapsed icon sidebar (BRD 26), all icons show with a divider between groups, as today, and there is no folding | Decisions recorded by this BRD | In force |
| `D-37-4` | **Account menu.** The account button at the foot of the sidebar (today it only offers Sign out) opens a menu with **Account**, **Security**, **Appearance**, **Import / Export** and **Issue Reports**, a divider, then **Sign out**. The mock showed it top right. In the app the existing account button is used, so there is one account menu, not two | Decisions recorded by this BRD | In force |
| `D-37-5` | **Ask the coach.** A button at the top of the sidebar opens the Dream Coach page (`/dream-coach`). The floating Dream Coach launcher is not changed in V37: bringing all AI help into one entry is a separate, later change (Q-37-4) | Decisions recorded by this BRD | In force |
| `D-37-6` | **Nothing else changes.** No route, page, permission, API or data changes. Old links keep working. The command palette and the page title in the header still find every page, including the ones that moved to tabs, the account menu or the coach button. The mobile bottom bar (Dashboard, Map, Tasks, Today) is unchanged | Decisions recorded by this BRD | In force |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 2. Where each page goes | **Page:** Dashboard · **Today:** Plan · **V37:** Home<br>**Page:** Vision Areas, Dreams, Vision Map, Plan checklist · **Today:** Plan · **V37:** Plan<br>**Page:** Timeline, Management Report, Saved reports · **Today:** Plan · **V37:** Vision Map tabs<br>**Page:** Modules, Assessment, Strengths and Gaps · **Today:** Plan · **V37:** Know yourself<br>**Page:** Today · **Today:** Execute · **V37:** Home<br>**Page:** Goals, Steps, Tasks, Obstacles · **Today:** Execute · **V37:** Do<br>**Page:** Streamline · **Today:** Execute · **V37:** Review<br>**Page:** Journal · **Today:** Execute · **V37:** Know yourself<br>**Page:** Dream Coach · **Today:** Support · **V37:** Ask the coach button<br>**Page:** Partners, Communication · **Today:** Support · **V37:** Do<br>**Page:** Work Style · **Today:** Support · **V37:** Know yourself<br>**Page:** Reviews, Insights · **Today:** Support · **V37:** Review<br>**Page:** Issue Reports, Import / Export, Appearance, Security, Account · **Today:** Support · **V37:** Account menu<br>**Page:** Coaching, Users, Roles, Security access, Cohorts, AI settings, Security log, Two-step sign-in · **Today:** Support (with permission) · **V37:** Admin (with permission) |
| 3. Data model and API | No migration and no API change. |
| 5. Pages and components | - **`nav-items.ts`**: the new groups; a separate list of every destination (sidebar, tabs, account menu, coach) for the header title and the command palette.<br>- **`Sidebar.tsx`**: folding group headings, the **Ask the coach** button, the account menu items.<br>- **`VisionMapTabs`** (new, `components/vision-map`): the shared tab bar on the four Vision Map pages.<br>- **`Header.tsx`**, **`CommandPalette.tsx`**: read the full destination list.<br>- Khmer drafts for the new names (`km-review-v37.csv`). |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

5 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `SB-NFR-01` | No route, API, permission or data change | Non-functional requirements | Built |
| `SB-NFR-02` | WCAG 2.2 AA: group headings are buttons with `aria-expanded`; the tab bar is a list of links with the current one marked `aria-current="page"`; the account menu is keyboard operable | Non-functional requirements | Built |
| `SB-NFR-03` | Works at 360px: the mobile drawer shows the same groups; the tab bar wraps or scrolls | Non-functional requirements | Built |
| `SB-NFR-04` | Khmer drafts for all new text in `km-review-v37.csv` | Non-functional requirements | Built |
| `SB-NFR-06` | Frontend build and tests (`--testTimeout=20000`) pass; backend unchanged | Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

5 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `SBC-03` | An admin with only VIEW_USERS sees an Admin group with Users only | Acceptance criteria | Built; UAT result not recorded |
| `SBC-05` | The account menu opens Account, Security, Appearance, Import / Export and Issue Reports, and Sign out still works | Acceptance criteria | Built; UAT result not recorded |
| `SBC-06` | Ask the coach opens the Dream Coach | Acceptance criteria | Built; UAT result not recorded |
| `SBC-07` | The command palette finds Appearance, Timeline and Dream Coach; their pages show the right title in the header | Acceptance criteria | Built; UAT result not recorded |
| `SBC-09` | Builds and tests pass | Acceptance criteria | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Nov 28, 2026 |
| Document control | This is draft 37.0.0. It keeps every requirement in BRD 36.0.0 and the earlier BRDs. It regroups the sidebar so a participant sees fewer, clearer choices. **Only navigation changes**: every page, route, permission and piece of data stays as it is.<br>The product owner reviewed a clickable mock of this change before this BRD was written (28 Nov 2026).<br>**Item:** Document · **Value:** Business Requirements Document (BRD) – Sidebar regrouping addendum<br>**Item:** Version · **Value:** 37.0.0 – Draft<br>**Item:** Parent documents · **Value:** FR-23.2 (three labelled sidebar sections Plan / Execute / Support), BRD 23 (D-23-1 permissions decide which admin pages show), BRD 26 (interface styles; the collapsed icon sidebar), BRD 35 (Plan checklist), BRD 34 and 36 (My inner blockers on the Assessment page), CLAUDE.md frontend rules (responsive layout, simple English)<br>**Item:** Business owner · **Value:** To be confirmed<br>**Item:** Product owner · **Value:** To be confirmed<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 37.0.0 · **Change:** First draft, from the product owner's request of 28 Nov 2026 to find complicated parts of the system, and their review of the sidebar mock · **Author:** BA<br>**Version:** 37.0.0 (all phases built) · **Change:** All three phases implemented, 28 Nov 2026 (no migration, no backend change). SB-FR-01 to SB-FR-08. Clarified during build: (1) **BR-37-3:** the current page's group heading can't fold (it is marked `aria-disabled`); only the other groups' open state is stored, under `vms.sidebar.openGroups` in that browser. (2) A group with nothing the person may see is left out (so a coach with only `VIEW_USERS` sees Admin with Users only). (3) The Map tab is the Vision Map link itself, so the full destination list (header titles, command palette) has each page once. (4) The dream page (`/dreams/{id}`) and a saved report (`/vision-map/reports/{id}`) show the tab bar with Map and Saved reports marked. (5) The pages' own shortcut buttons (for example "Back to the Vision Map" on the Timeline, "Management report" on the map, which keeps the selected dream) are kept. (6) The tab bar is hidden when printing. (7) "Map" and "Admin" already had Khmer text; 5 new drafts · **Author:** Dev |
| Implementation phases | Each phase is built in full.<br>**Phase:** 1 · **Content:** New groups, folding, Admin group, account menu, Ask the coach; command palette and header titles (SB-FR-01 to 03, 05 to 08); tests<br>**Phase:** 2 · **Content:** Vision Map tab bar (SB-FR-04); tests<br>**Phase:** 3 · **Content:** `km-review-v37.csv`, CHANGELOG, `UAT_V37.md`, user guide section "Finding your way (V37)" |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

4 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-37-1` | Are the group names right (Home, Plan, Do, Review, Know yourself)? · **Proposed answer:** Yes, as in the reviewed mock; the Khmer reviewer checks the drafts | Open questions | Proposed answer; product owner to confirm |
| `Q-37-2` | Should Partners and Communication sit under Do, or in their own People group? · **Proposed answer:** Under Do for V37, to keep five groups; revisit if people look for them elsewhere | Open questions | Proposed answer; product owner to confirm |
| `Q-37-3` | Should Today become the page that opens after sign-in? · **Proposed answer:** Not in V37; decide after SBM-01, since the Dashboard is what people know now | Open questions | Proposed answer; product owner to confirm |
| `Q-37-4` | Should the floating Dream Coach launcher go, leaving only Ask the coach? · **Proposed answer:** In the later "one AI entry" change, together with the page help and plan assistant buttons | Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
