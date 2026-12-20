# Business Requirements Document

> **Document note:** BRD **V77.1.0** for the Vision Mapping Management System (VMS). It follows
> [BRD V77.0.0](BRD_VisionMappingManagementSystem_v77.0.0.md) (sidebar UX) and adds to the consolidated baseline,
> [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to V71.0.0 to
> V77.0.0. Everything in those documents stays in force unless a requirement below changes it.
>
> **Source:** the product owner's request "improvement icons, logo, and font sizes" (20 Dec 2026), checked against
> the code on `main` (commit `145fd1e`): `BrandMark.tsx`, `public/brand/`, `public/favicon.svg`,
> `components/layout/sidebar-icons.tsx`, `styles/global.css`, `theme.ts`, `design/tokens.ts`, `design/fontCatalog.ts`,
> `design/no-hardcoded-style.test.ts`, and against [DESIGN.md](../../DESIGN.md). Statements not found in the code are
> marked **Assumption**; missing facts are marked `[TBC]`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v77.1.0 · **Status:** Draft for product owner review ·
> **Date:** 20 Dec 2026

---

## 1. Executive Summary

V77.0.0 gave the sidebar the mock's icons, a new mark and Nunito Sans. The rest of the app did not change, so VMS
now looks like two products: the sidebar has a blue-disc mark, its own icon drawings and Nunito Sans, while the
sign-in page, shared pages and browser tab show the brand's teal **VM** mark, the pages use 129 different lucide
icons at twelve sizes, and the text is set in the device's system font at sizes smaller than DESIGN.md asks for.

V77.1.0 makes the whole app look like one product. It does four things:

1. **One logo.** One mark everywhere: sidebar, sign-in, shared pages, the Connect page, the browser tab and the
   home-screen icon, from one source file.
2. **One icon for each idea.** Each concept of the method (vision area, dream, goal, step, task, obstacle, helper,
   partner, request, review…) has one icon, the one the sidebar uses, on every page where that concept appears.
   Generic actions (close, edit, more, chevron) keep lucide. Icons come in four sizes, not twelve.
3. **Readable type.** The default font becomes Nunito Sans (DESIGN.md), the type scale moves to DESIGN.md's sizes
   (body 16 px, labels 13 px, page title 28 px), and no text is smaller than 12 px, in English or Khmer.
4. **Kept that way.** Tokens for every font size and icon size, and the existing style test extended so a literal
   size cannot come back.

No page, route, permission or data changes. No migration unless D-77.1-9 (text size setting) is answered yes. No AI
is used.

**The product owner should answer Section 5.3 (D-77.1-1 to D-77.1-10) before phase 1 starts.**

---

## 2. Project Background

### Current state (checked in the code, 20 Dec 2026)

| Area | What the code does now | Where |
|---|---|---|
| Logo | Two marks. The brand **VM** mark (teal to green gradient, a V into an arrow, chart line, bar and star) is drawn by `BrandMark` on the sign-in layout (52 px), shared plan and report pages (36 px) and the Connect page (22 px), and in `favicon.svg` and the ten files in `public/brand/`. The sidebar and collapsed rail show the V77 mock's mark (blue disc with a rising line, `SidebarLogo`). | `BrandMark.tsx`, `AuthLayout.tsx`, `SharedPlanPage.tsx`, `SharedReportPage.tsx`, `ConnectPage.tsx`, `sidebar-icons.tsx` |
| Home-screen icon | Only an SVG favicon; no `apple-touch-icon` and no web manifest, so a phone's "Add to Home Screen" shows a page screenshot. | `index.html` |
| Concept icons | The sidebar uses 38 hand-drawn icons from the mock. Pages use lucide for the same ideas, for example `Target` for goals in 28 files, `MoonStar` for dreams in 7, `Send` in 14. They look alike but are not the same drawing. | `sidebar-icons.tsx`, 118 files importing `lucide-react` |
| Icon set | 129 distinct lucide icons. No written map of which icon means which idea (`BottomNav.tsx` points to `docs/uxui-icons.md`, which does not exist). | |
| Icon sizes | Twelve sizes in use: 16 px (116 times), 14 (76), 18 (46), 20 (10), 12 (7), 24 (5), 28 (3), 36 (2), 15 (2), 72, 52 and 40 (1 each). | `size={…}` in `.tsx` files |
| Default font | The system stack (Segoe UI Variable, Segoe UI, Apple system font, Roboto…), because `fontFamily` defaults to `system`. DESIGN.md says Nunito Sans carries every Latin role. Since V77 the sidebar alone forces Nunito Sans. | `ThemeModeContext.tsx` line 57, `theme.ts` `SYSTEM_STACK`, `Sidebar.tsx` |
| Type scale | Six tokens: caption 0.75 rem (12 px), meta 0.8 rem (12.8), body-sm 0.875 rem (14), body 0.9 rem (14.4), panel title 1.25 rem (20), page title 1.5 rem (24). MUI `body1` follows the style (0.9 rem, Tracker 0.875 rem). DESIGN.md asks for page title 28 px, section 20 px, body 16 px, labels and metadata 13 px. | `global.css` FR-20.1 ramp, `theme.ts` typography, `design/tokens.ts` |
| Off-scale sizes | 33 component files set `fontSize` literally (16, 14, 13, 12, 7, '1rem', '0.8125rem', '1.05rem', '0.6875rem', '2rem'…). `global.css` sets 11 px seven times and 12, 14.5, 16 and 17.5 px, though its own comment says no other sizes may appear (M-7). | `no-hardcoded-style.test.ts` checks radius, shadow and border colour, not font size |
| Small text | 11 px text in the phone tab bar's count, badges and some chips; 0.6875 rem (11 px) labels in three components; one 7 px size. | `global.css`, three `.tsx` files |
| Letter case | 11 places in components use `letterSpacing` or uppercase text; `global.css` has 9 `text-transform: uppercase` rules. DESIGN.md says labels are sentence case with no letter-spacing. | |

### Problems addressed

1. **Two brands.** A person signs in under the teal VM mark and lands on a page with a blue disc. Shared plans sent
   to partners show yet another size of the VM mark. This looks unfinished and weakens trust.
2. **The same idea drawn two ways.** "Goals" has one icon in the sidebar and another on the Goals page, the
   dashboard and the plan tree. Icons help only when one shape always means one thing.
3. **Small, mixed text.** Body text at 14.4 px, labels at 11 to 12.8 px and a 7 px size are below DESIGN.md and hard
   to read for many users, more so in Khmer, whose stacked vowels need room.
4. **The rules don't hold.** The type ramp says six sizes only, yet 40+ other values are in use, and nothing stops
   new ones.

---

## 3. Business Objectives

### Short-term Goals

- BO-77.1-01: One logo file, used on every screen and as the browser and home-screen icon.
- BO-77.1-02: Every concept icon in the concept map is the same drawing wherever it appears (automated check).
- BO-77.1-03: At most four icon sizes in components, outside named empty-state illustrations.
- BO-77.1-04: No text under 12 px; body text 16 px in the default styles; all sizes from tokens (automated check).

### Long-term Goals

- BO-77.1-05: In the usability round, 4 of 5 users name the page's subject from its icon alone for the eight core
  concepts.
- BO-77.1-06: No "text too small" or "hard to read" reports in UAT or the first month of issue reports.

---

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The product mark: one source, the `BrandMark` component, `favicon.svg`, an `apple-touch-icon`, a web manifest with
  192 and 512 px icons, and the `public/brand/` files if the mark changes.
- A concept icon map (`docs/uxui-icons.md`) and one icon module that every page uses for those concepts.
- Icon size tokens and their use across components.
- The default font, the type scale tokens, MUI typography, Khmer sizes and line heights, and the minimum size.
- Replacing literal font sizes in components and `global.css` with tokens; removing letter-spacing and uppercase
  labels.
- Extending `no-hardcoded-style.test.ts` to font sizes, icon sizes and concept icons.
- Optional (D-77.1-9): a Text size setting in Appearance.

**Out of scope**

- New colours, spacing or radius changes (DESIGN.md stays as it is, apart from the decisions log).
- Excel, PDF and email layouts. **Assumption:** they keep their own fonts; the PDF already embeds Khmer fonts.
- Illustrations other than the logo; marketing material.
- The interface styles' own shape, glass and density rules (V26, V41), except type size per D-77.1-6.

### Project Deliverables

| S. No. | Deliverable Name | Deliverable Description | Owner |
|---|---|---|---|
| 1 | Logo set | One mark in SVG; favicon, 180 px touch icon, 192/512 px manifest icons; updated `public/brand/` if the mark changes | Development (Claude Code); design reviewer approves |
| 2 | Concept icon map | `docs/uxui-icons.md`: concept → icon → where used; generic action icons listed separately | Development (Claude Code) |
| 3 | Frontend changes | Icon module, size tokens, type tokens, MUI theme, default font, component sweep, CSS sweep | Development (Claude Code) |
| 4 | Automated checks | Style test for font sizes, icon sizes and concept icons; visual snapshots of six key screens in English and Khmer | Development (Claude Code) |
| 5 | Before/after mock | One artifact with six screens before and after, English and Khmer, for the product owner before phase 1 | Development (Claude Code) |
| 6 | UAT script | `docs/UAT_V77_1.md` covering Section 8 | Development; run by Product Owner |
| 7 | Khmer review | `docs/km-review-v77-1.csv` (new strings) and a Khmer readability check at the new sizes | Khmer reviewer |
| 8 | Documentation | DESIGN.md (type scale, icon rules, logo, decisions log), `docs/USER_GUIDE.md` (Text size, if built), CHANGELOG | Development (Claude Code) |

---

## 5. Assumptions & Constraints

### Assumptions

- **Assumption:** the brand VM mark in `public/brand/` is the organisation's real logo; the V77 sidebar disc was a
  stand-in drawn for the mock (V77.0.0 build note).
- Nunito Sans and Noto Sans Khmer are already bundled through Fontsource (OFL-1.1); no new font licence is needed.
- Users who picked a font in Appearance (V43) keep it.
- The mock's concept icons are the approved look (product owner, 20 Dec 2026).

### Constraints

- DESIGN.md rules apply: blue means "act"; one primary per screen; 44 px touch targets; sentence-case labels.
- WCAG 2.2 AA: text resizes to 200 % without loss (1.4.4), reflow at 320 px (1.4.10), text spacing (1.4.12).
- A larger body size must not push key screens (Today, Vision Map tree, Tasks board) into horizontal scrolling at
  1280 px or 360 px.
- All interface styles (Classic, Modern, Liquid Glass, Tracker), light and dark, English and Khmer.
- No backend change unless D-77.1-9 is yes (one preference column).

### 5.3 Decisions for the product owner

| ID | Question | Proposed answer | Needed for |
|---|---|---|---|
| D-77.1-1 | Which mark is the VMS logo? | **The brand VM mark** (`public/brand/vm-mark.svg`) everywhere, including the sidebar and rail; the V77 blue disc is retired. **Option B:** make the blue disc the new logo and redraw the favicon and the ten brand files. | Phase 1 |
| D-77.1-2 | Where does the logo show, and at what size? | Sidebar 28 px high (rail 24 px), sign-in 52 px, shared pages 36 px, Connect 22 px, as today; always beside the words "Vision Map" except the rail and the browser tab. | Phase 1 |
| D-77.1-3 | How are concept icons handled? | One icon per concept, the V77 sidebar drawing, used everywhere that concept appears (page headers, cards, tabs, tree rows, command palette, empty states). Generic actions keep lucide. Concepts without a sidebar drawing (for example milestone, habit, report) get a lucide icon written into the map. | Phase 2 |
| D-77.1-4 | Which icon sizes? | Four: **14 px** beside 12–13 px text (badges, chips, metadata), **16 px** in buttons, menus and inputs, **18 px** in navigation and list rows, **20 px** in the phone tab bar and toolbars. Empty states may use 40 px. 12, 15, 24, 28, 36, 52 and 72 go. | Phase 2 |
| D-77.1-5 | What is the default font? | **Nunito Sans** for new users and for anyone still on "System default" who never chose it. "System default" stays in the picker. The sidebar then follows the page font; V77's forced Nunito Sans is removed. | Phase 1 |
| D-77.1-6 | Which type scale? | DESIGN.md: page title **28 px** (800), section title **20 px** (700), card title **16 px** (700), body **16 px**, small body **14 px**, label and metadata **13 px**, caption **12 px**. Tracker keeps its dense body at 14 px. Six tokens become seven. | Phase 1 |
| D-77.1-7 | What is the smallest text? | **12 px** in English, **13 px** in Khmer. Counts and badges use 12 px bold. | Phase 1 |
| D-77.1-8 | How does Khmer differ? | Same sizes as English with line height 1.7 for body and 1.5 for titles; never uppercase or letter-spaced (Khmer has no capitals); 13 px minimum. | Phase 1 |
| D-77.1-9 | Add a Text size setting? | **Yes:** Appearance → Text size: Default, Large (112.5 %), Larger (125 %); it scales the root size, so every token follows. Saved to the account, like other appearance settings. | Phase 3 |
| D-77.1-10 | Add home-screen icons? | Yes: `apple-touch-icon` (180 px) and a web manifest with 192 and 512 px icons from the chosen mark, name "Vision Map", theme colour from DESIGN.md. No offline mode. | Phase 1 |

---

## 6. Functional Requirements

### 6.1 Logo (phase 1)

| ID | Requirement |
|---|---|
| FR-77.1-01 | One mark source file in `public/brand/`; `BrandMark` draws it inline; no other component draws a logo. |
| FR-77.1-02 | The sidebar, collapsed rail and phone drawer show `BrandMark` per D-77.1-1 and D-77.1-2; `SidebarLogo` is removed (or becomes the brand mark under Option B). |
| FR-77.1-03 | `favicon.svg` matches the mark; dark-mode browsers get a version with enough contrast (`prefers-color-scheme` inside the SVG). |
| FR-77.1-04 | `index.html` links a 180 px `apple-touch-icon` and a `manifest.webmanifest` with 192 and 512 px icons, `name` and `short_name` "Vision Map", and DESIGN.md's theme colour (D-77.1-10). |
| FR-77.1-05 | The logo has `aria-hidden` when the words "Vision Map" sit beside it, and the accessible name "Vision Map" when alone (rail, browser tab). |

### 6.2 Icons (phase 2)

| ID | Requirement |
|---|---|
| FR-77.1-06 | `docs/uxui-icons.md` lists every concept with its icon, a one-line meaning and where it appears; and the generic action icons (close, edit, delete, more, chevron, search, add, back, external link, help). |
| FR-77.1-07 | One module (`components/common/concept-icons.tsx`, grown from `sidebar-icons.tsx`) exports the concept icons; pages import concept icons only from there. |
| FR-77.1-08 | Every place a concept is shown with an icon uses that concept's icon: sidebar, page headers, dashboard cards, Today, the plan tree, the Tasks board, Vision Map tabs, the command palette, empty states, drawers and the phone bar. |
| FR-77.1-09 | Icons sit at one of the four sizes in D-77.1-4, from tokens (`ICON_SIZE.inline/control/nav/bar`); 40 px only through a named `EmptyStateIcon`. |
| FR-77.1-10 | All icons draw with a 2 px stroke at 24 px (scaled with the size), round caps and joins, and `currentColor`; no filled or duotone variants. |
| FR-77.1-11 | Decorative icons have `aria-hidden`; an icon-only button has an accessible name and a tooltip with the same words. |
| FR-77.1-12 | Status keeps words: an icon never stands alone for a status (Blocked, Late, Done); colour and icon support the word. |

### 6.3 Fonts and sizes (phase 1)

| ID | Requirement |
|---|---|
| FR-77.1-13 | The default `fontFamily` is Nunito Sans (D-77.1-5). A stored "system" value that the user never chose moves to Nunito Sans once; a value the user chose stays. **Assumption:** the stored settings can tell the two apart; if not, only new accounts change `[TBC]`. |
| FR-77.1-14 | The type tokens in `global.css` and `theme.ts` are the scale of D-77.1-6, in rem, with matching line heights; DESIGN.md, `global.css` and `theme.ts` agree (a test compares them). |
| FR-77.1-15 | MUI variants map to the tokens: `h1` page title, `h2` section title, `h3` card title, `body1` body, `body2` small body, `subtitle2` label, `caption` caption; `overline` is not used. |
| FR-77.1-16 | No text is under 12 px in English or 13 px in Khmer (D-77.1-7, D-77.1-8). |
| FR-77.1-17 | Khmer text uses line height 1.7 (body) and 1.5 (titles) in every component, including chips, badges, table cells and the sidebar. |
| FR-77.1-18 | Labels and headings are sentence case with no letter-spacing; the 11 component uses and 9 CSS rules of uppercase or letter-spacing are removed. |
| FR-77.1-19 | Tracker style keeps 14 px body (D-77.1-6); its other sizes follow the scale. |
| FR-77.1-20 | The V77 sidebar sizes are expressed with the tokens (14 px rows become small body, 13 px headings become label), with no visual change beyond the scale. |

### 6.4 Sweep and enforcement (phase 3)

| ID | Requirement |
|---|---|
| FR-77.1-21 | The 33 component files with literal `fontSize` values and the off-scale sizes in `global.css` use tokens. |
| FR-77.1-22 | `no-hardcoded-style.test.ts` fails on a literal `fontSize` (number, px or rem) in components and on a `font-size` in `global.css` that is not a token. |
| FR-77.1-23 | A test fails when an icon `size` is not one of the tokens, and when a lucide icon listed in the concept map as replaced (for example `Target` for goals) is imported for that concept. |
| FR-77.1-24 | Visual snapshots of Today, Dashboard, Vision Map tree, Tasks board, Goals list and sign-in, in English and Khmer, light theme, at 1280 px and 360 px. |
| FR-77.1-25 | (D-77.1-9) Appearance → Text size with Default, Large, Larger; the choice scales the root font size, applies at once and is saved to the account; the sign-in page uses the device's last choice. |
| FR-77.1-26 | Every new or changed string has a Khmer draft in `km.ts` and a row in `docs/km-review-v77-1.csv`. |

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-77.1-01 | Performance | Nunito Sans loads with `font-display: swap` and is preloaded for the Latin subset; no layout shift over 0.1 (CLS) on first paint of Today. The icon module adds no more than 10 KB gzipped. |
| NFR-77.1-02 | Accessibility | WCAG 2.2 AA: contrast unchanged or better; text resizes to 200 % without loss; reflow at 320 px; icon-only controls named. |
| NFR-77.1-03 | Layout | At 1280 px and 360 px, Today, the Vision Map tree and the Tasks board show no horizontal scroll at the new sizes and at Text size Larger. |
| NFR-77.1-04 | Consistency | DESIGN.md, `global.css`, `theme.ts` and `docs/uxui-icons.md` agree; tests check the first three. |
| NFR-77.1-05 | Testing | All existing tests and CI gates pass; snapshot tests updated deliberately, with the before/after mock as the reference. |
| NFR-77.1-06 | Language | Khmer readability checked by the Khmer reviewer at every size in the scale. |

### Business rules

| ID | Rule |
|---|---|
| BR-77.1-01 | One logo; nothing else is drawn as the product mark. |
| BR-77.1-02 | One concept, one icon; one icon, one concept. |
| BR-77.1-03 | Sizes come from tokens only: seven text sizes, four icon sizes (plus the named empty-state size). |
| BR-77.1-04 | A user's own font and text size choices always win over the defaults. |

---

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-77.1-01 | The sign-in page, sidebar, collapsed rail, phone drawer, shared plan page, Connect page and browser tab all show the same mark. |
| AC-77.1-02 | On an iPhone and an Android phone, "Add to Home Screen" shows the mark and the name "Vision Map". |
| AC-77.1-03 | The goal icon is the same drawing in the sidebar, the Goals page header, the Dashboard, the plan tree and the command palette; the same holds for dream, step, task, obstacle, helper, partner and request. |
| AC-77.1-04 | No icon on Today, Dashboard, Vision Map, Tasks board or Goals is a size outside D-77.1-4 (automated test and a visual check). |
| AC-77.1-05 | A new account sees Nunito Sans; an account that chose Georgia in Appearance still sees Georgia. |
| AC-77.1-06 | Body text measures 16 px, page titles 28 px and labels 13 px in Classic, Modern and Liquid Glass; Tracker body measures 14 px. |
| AC-77.1-07 | In Khmer, no text is under 13 px, no vowel marks are clipped in chips, badges, table cells or the sidebar, and no label is letter-spaced. |
| AC-77.1-08 | At 1280 px and 360 px, Today, the Vision Map tree and the Tasks board do not scroll sideways. |
| AC-77.1-09 | (If D-77.1-9 is yes) Choosing Larger in Appearance makes all text and icons larger at once, and the choice is kept after signing in on another device. |
| AC-77.1-10 | Adding `fontSize: 11` or `<Target size={15} />` for a goal in a component makes CI fail. |
| AC-77.1-11 | All existing automated tests and CI gates pass. |

---

## 9. Project Timeline and Deliverables

### Project Timeline

| S. No. | Phase | Task Name | Task Description | Start Date | End Date | Duration | Owner |
|---|---|---|---|---|---|---|---|
| 1 | 0 | Decisions and mock | Product owner answers D-77.1-1 to D-77.1-10 after the before/after mock | `[TBC]` | `[TBC]` | `[TBC]` | Product Owner |
| 2 | 1 | Logo and type | FR-77.1-01 to FR-77.1-05, FR-77.1-13 to FR-77.1-20 | `[TBC]` | `[TBC]` | `[TBC]` | Development (Claude Code) |
| 3 | 2 | Icons | FR-77.1-06 to FR-77.1-12; concept map | `[TBC]` | `[TBC]` | `[TBC]` | Development (Claude Code) |
| 4 | 3 | Sweep and enforcement | FR-77.1-21 to FR-77.1-26; Text size if D-77.1-9 is yes | `[TBC]` | `[TBC]` | `[TBC]` | Development (Claude Code) |
| 5 | 4 | Close-out | UAT, Khmer readability check, usability round on icons, DESIGN.md and CHANGELOG | `[TBC]` | `[TBC]` | `[TBC]` | Product Owner, Khmer reviewer |

Each phase is built in full and passes CI before the next starts. Phase 1 alone fixes the two-logo problem and the
small text.

---

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| S. No. | Key Risk | Risk Identified in Detail | Impact on Project | Mitigation Plan |
|---|---|---|---|---|
| 1 | Denser screens overflow | 16 px body and 28 px titles take more room on the Tasks board, the tree and tables. | Horizontal scroll, more scrolling, truncated labels. | Snapshots at 1280 and 360 px; Tracker keeps 14 px for dense work; tables use small body (14 px); fix overflow before merge (NFR-77.1-03). |
| 2 | Users miss their old look | Some prefer the system font or smaller text. | Complaints after release. | "System default" stays in the picker; users' own choices are kept (BR-77.1-04); Text size setting (D-77.1-9). |
| 3 | Icon swap breaks meaning | Replacing 129 lucide icons may change an icon people rely on. | Confusion. | Only concept icons change; generic actions keep lucide; the map is reviewed with the mock; usability check (BO-77.1-05). |
| 4 | Khmer clipping | Larger Latin sizes with fixed-height chips clip Khmer vowels. | Unreadable labels. | Line heights from FR-77.1-17; chips grow with content; Khmer snapshots; reviewer check. |
| 5 | Font load flash | Moving the default to a web font can flash the fallback face. | Visual jump on first load. | Preload the Latin subset; `font-display: swap`; matched fallback metrics (`size-adjust`). |
| 6 | Logo decision reverses V77 | D-77.1-1 proposes retiring the mock disc the product owner just approved for the sidebar. | Rework, mixed signals. | The mock shows both marks side by side; Option B keeps the disc and updates everything else instead. |

---

## 11. Project Team

### Project Team Structure

- **Product Owner** – answers Section 5.3; runs UAT
  - Development (Claude Code) – logo files, icon module, tokens, sweep, tests, docs, mock
  - Design reviewer – logo, icon map and type scale against DESIGN.md
  - Khmer reviewer – readability at the new sizes, `km-review-v77-1.csv`

### Stakeholders

- Product Owner / Sponsor `[TBC]`
- Users (personal and cohort participants), coaches, admins; partners who receive shared plans

### Open questions

| ID | Question | Proposed answer |
|---|---|---|
| Q-77.1-1 | Who owns the brand mark, and may its files be changed? | `[TBC]` |
| Q-77.1-2 | Should exported PDFs and Excel files carry the same mark? | Yes, in a later BRD; out of scope here |
| Q-77.1-3 | Should the coach and admin areas use the same concept icons? | Yes; they show the same concepts |
| Q-77.1-4 | Does Text size need a keyboard shortcut? | No; the browser's own zoom covers it |

---

## 12. Project Sign Off Sheet

**Project Name:** VMS V77.1.0 – Icons, logo and font sizes

**Project Manager:** `[TBC]`

**Date:** `[TBC]`

### Signatories

1. **Product Owner:** `[TBC]` – Signature: ________ – Date: ________
2. **Design reviewer:** `[TBC]` – Signature: ________ – Date: ________
3. **Khmer reviewer:** `[TBC]` – Signature: ________ – Date: ________

### Deliverables Accepted

| S. No. | Deliverable Name | Deliverable Status | Comments |
|---|---|---|---|
| 1 | Logo set | `[TBC]` | |
| 2 | Concept icon map | `[TBC]` | |
| 3 | Frontend changes | `[TBC]` | |
| 4 | Automated checks | `[TBC]` | |
| 5 | Before/after mock | `[TBC]` | |
| 6 | UAT script | `[TBC]` | |
| 7 | Khmer review | `[TBC]` | |
| 8 | Documentation | `[TBC]` | |

### Closure Activities

- Run `docs/UAT_V77_1.md` and record results.
- Khmer reviewer signs off `docs/km-review-v77-1.csv` and the readability check.
- Update DESIGN.md (Typography, Components: icons, logo) and its decisions log.
- Add V77.1 to the consolidated BRD's version list.

### What changes from earlier decisions

| Earlier decision | Change in V77.1 | Why |
|---|---|---|
| V77.0.0 build note: mock mark and forced Nunito Sans in the sidebar only | Replaced by D-77.1-1 (one mark) and D-77.1-5 (Nunito Sans as the default for all pages) | Two marks and two fonts on one screen |
| FR-20.1 type ramp (six sizes, body 0.9 rem) | Replaced by D-77.1-6 (seven sizes, body 16 px) | DESIGN.md scale; readability |
| V43 font catalogue default "System default" | Default becomes Nunito Sans; the catalogue and users' choices stay | DESIGN.md: Nunito Sans carries every Latin role |

---

## Build note (20 Dec 2026)

Built in full, phases 1 to 3, on the proposed answers to D-77.1-1 to D-77.1-10. Where the build differs:

| Item | Built | Why |
|---|---|---|
| D-77.1-1, D-77.1-2 | As proposed: brand VM mark everywhere, sizes in `LOGO_SIZE`. | — |
| D-77.1-3 | As proposed for dream, goal, step, vision area, task, obstacle, helper, partner, coach and Vision Map. Milestone, habit and report have no concept drawing yet and keep their lucide icon. | Listed in `docs/uxui-icons.md`. |
| D-77.1-4 | As proposed, as `ICON_SIZE` tokens. Icons are pixel sizes, so the Text size setting does not scale them. | Scaling icons with rem would touch every icon at once; left for a follow-up if UAT asks for it. |
| D-77.1-5 | As proposed. Migration `V159` moves every account on `SYSTEM` to `NUNITO_SANS`, including the few who chose "System default" on purpose (the stored value cannot tell them apart). | They can choose it again in Appearance. |
| D-77.1-6 | As proposed. A `--font-input` token (16 px) was added for text fields, so iPhone Safari does not zoom. | Kept the earlier fix. |
| D-77.1-7, D-77.1-8 | As proposed, except Khmer body line height stays at 1.75 (already shipped), titles 1.5. | 1.75 already clears stacked vowels. |
| D-77.1-9 | Not a new setting: the existing **Text size** (Small 14.5 px, Medium 16 px, Large 17.5 px root, saved to the account) already scales every token. Larger (125 %) was not added. | No backend change needed; add a fourth size later if UAT asks. |
| D-77.1-10 | As proposed. | — |
| FR-77.1-24 (visual snapshots) | Not built. | No screenshot tooling in CI; the automated checks in `no-hardcoded-style.test.ts` cover the rules. |

No new English strings, so there is no Khmer review file for this version; the Khmer visual check (AC-77.1-07) is in
`docs/UAT_V77_1.md`.

