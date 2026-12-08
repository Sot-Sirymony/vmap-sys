# BRD – Tracker interface style: a dense, status-first look for heavy plan tracking

Dec 8, 2026

## Document control

This is draft 41.0.0. It keeps every requirement in BRD 40.0.0 and the earlier BRDs, in particular BRD 26 (interface
styles, one style token layer, D-26-1 to D-26-11), BRD 25 (one token source `design/tokens.ts`, colour for meaning),
FR-39 (presets, high contrast, reduce motion), FR-40 (background tones), FR-42 (fonts) and BR-35 (no appearance choice
can make text unreadable).

It adds a fourth interface style, **Tracker**. Tracker is modelled on the design principles of enterprise issue trackers,
as described in the public Atlassian Design System (ADS) brief that the product owner supplied on 8 Dec 2026. It is
**inspired by** those principles. It is not a copy: it uses no Atlassian or Jira name, logo, font file, icon set or
asset, and it keeps VMS's own brand colours, accents and wording.

No plan data, permission or business rule changes. There is one schema change: the interface style column accepts a
new value.

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Interface style addendum |
| Version | 41.0.2 – Built |
| Parent documents | BRD 26.0.2 (interface styles, D-26-1 one token layer, D-26-2 no hard-coded style values, D-26-9 header anatomy, D-26-10 density stays separate), BRD 25.0.0 (D-25-6 one token source, D-25-7 accent replaces the brand slot only), FR-39, FR-40, FR-42, FR-18.4 (density), BR-34 (status hue under high contrast), BR-35 |
| Design reference | Atlassian Design System principles (token roles, surface elevation, lozenges, issue cards, focus vs selection states), used as a reference only |
| Business owner | To be confirmed |
| Product owner | To be confirmed |
| Approvers | Sponsor, Product owner, Design reviewer, Accessibility reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 41.0.2 (all phases built) | Built in full on 8 Dec 2026, Q-41-1 to Q-41-10 taken as proposed. Clarified during build: (1) the sheet's alpha colours (hairline border, grey lozenge fill) are stored as their solid equivalents over the surface they sit on (`#DCDFE4` / `#333B43`, `#F1F2F4` / `#272D33`), so contrast checks and `color-mix()` stay exact; (2) Tracker's hover and pressed fills point at `--secondary` and `--border`, which the Tracker neutral block sets to the sheet's values, so a tone or High contrast still reaches them; (3) with a background tone other than Neutral, Tracker uses that tone's surfaces (as §3.2 requires) and keeps its shape, lozenges and fonts; (4) the record detail opens with `?open=<id>` and the page URLs use ids (`/tasks/12`), not codes, because codes are not unique lookup keys on the server; (5) the activity endpoint returns both lists in one unpaged call, since one task's history is short; (6) the coach's read-only record detail is built and tested (`readOnly`), but no coach page links to it yet; (7) TR-FR-08 (one primary button per screen) is a token rule (`neutralButton: 'subtle'` makes secondary buttons grey) plus a UAT check; pages were not audited for a second filled button in V41 (follow-up); (8) Playwright snapshots and axe runs (phase 7) are in the UAT checklist, not automated in this build | Dev |
| 41.0.1 | Second brief from the product owner (8 Dec 2026): a reference token sheet (surfaces, ink, brand, status, shadows, type, spacing, radii, light and dark) and the record detail screen layout. Added D-41-13 to D-41-15, §3.9 lozenge colours, §3.11 token map, §5.1 rewritten as the **record detail** layout (two columns, status button, Details panel, activity tabs), and §3.10 **font family** (Inter-first UI stack, code stack, 14px / 20px body, TF-01 to TF-08) from a third brief the same day. §3.2–3.4 now use the sheet's values; every pair was contrast-checked. Q-41-5 changed: limited click-to-edit inside the record detail only. New Q-41-8 to Q-41-10 | BA |
| 41.0.0 | First draft, from the product owner's request of 8 Dec 2026: an appearance that supports a Jira-like, status-heavy way of working. Findings come from the code at commit `d4041b1` | BA |

---

## Executive summary

VMS is used more and more as a daily tracker: participants and coaches scan dozens of tasks, steps and obstacles,
move cards across the Tasks board, and check status at a glance. The three current styles each serve a different
purpose (BRD 26):

- **Modern**: calm and spacious, for most people.
- **Classic**: compact Fluent 2, crisp 4px corners, breadcrumbs.
- **Liquid Glass**: expressive, with frosted floating layers.

None of them is built around **status scanning**. Status chips are soft tinted pills that read as labels, record codes
(`T-014`, `G-003`) are set in the body font and blend into titles, the Tasks board columns and cards share the same
white surface, and keyboard focus and selection can look alike.

V41 adds **Tracker**, a fourth interface style for people who manage a lot of work in VMS:

| Principle | What Tracker does in VMS |
| --- | --- |
| Neutral surfaces, one reserved accent | Neutral ink and surfaces everywhere. The user's accent is used for the one primary action on a screen, links, selection and focus, and nothing else |
| Elevation by surface contrast, not heavy shadows | Four levels: **sunken** (board columns, sidebar), **default** (canvas, list rows), **raised** (cards, with a hairline border and a 1px shadow), **overlay** (menus, dialogs, drawers) |
| Status you can read in under a second | Status shown as **lozenges**: compact, upper-case, square-ended status labels in a fixed colour per status family |
| Record codes stand apart | Codes such as `VA-001`, `D-004`, `T-014` set in a monospace font with tabular figures |
| Dense, ordered cards | Task cards follow a strict layout: title on top, tags and dates in the middle, code, priority and owner along the bottom |
| Progressive disclosure | Secondary actions stay behind the existing `•••` row menu and appear on hover or focus |
| Focus is not selection | Selected rows and cards get an accent tint; keyboard focus gets a separate 2px ring. They never look the same |
| Non-blocking confirmations | Confirmations appear as **flags** (toasts) in one fixed corner; system-wide notices use a full-width **banner** at the top |

Tracker is opt-in. **Modern stays the default** (D-26-7), and no account is moved to Tracker.

### Expected benefits

- Faster status scanning on the Tasks board, Goals, Steps and Obstacles tables.
- Fewer misread records, because codes are visually distinct from titles.
- A familiar look for participants and coaches who already use issue trackers at work, which lowers the learning cost.
- Better keyboard accessibility for everyone, because the focus-versus-selection rule (D-41-8) applies to all four
  styles, not only Tracker.

---

## Decisions recorded by this BRD

| ID | Decision |
| --- | --- |
| D-41-1 | **A fourth interface style, not a rework of Classic.** Classic users kept their choice in BRD 26 (Q-26-1), so Classic stays as it is. The new style is `tracker` in code and CSS, and `TRACKER` on the wire and in the database. The display name is **Tracker** (see Q-41-1) |
| D-41-2 | **No third-party branding.** The product shows no "Jira", "Atlassian" or "ADS" name in the interface, uses no Atlassian font files, icons or logos, and keeps VMS's own brand blue and accents. Token values are chosen by VMS and checked for contrast; some match common neutral values by coincidence of good practice, not by copying |
| D-41-3 | **Tracker is built on the BRD 26 token layer.** It adds a `tracker` entry to `styleTokens` and a `:root[data-style="tracker"]` block in global.css, generated from `styleCssVariables()`, as BRD 26 requires. No component checks the style by name. The few new token fields (§3) are added to `StyleTokens` and filled for all four styles |
| D-41-4 | **Elevation by surface contrast.** Tracker has four surface levels (§3.3). Shadows are limited to a 1px shadow on raised cards and one overlay shadow. Tracker never uses glass or blur |
| D-41-5 | **One reserved accent.** In Tracker the accent fills only: the single primary button on a screen, links, the selected navigation item, selected rows and cards (as a tint), and the focus ring. Secondary buttons are neutral (subtle grey). A page that shows two filled primary buttons fails the Tracker visual check |
| D-41-6 | **Status lozenges.** In Tracker, `StatusBadge` renders as a lozenge (§4.1). Every VMS status maps to one of six lozenge colours through the existing status families (`design/tokens.ts`, `STATUS_FAMILIES`), so colour meaning stays the same across styles. Lozenge text is upper case in English only; Khmer has no case and is shown as is |
| D-41-7 | **Monospace record codes.** In Tracker, every record code (`VA-`, `D-`, `G-`, `S-`, `T-`, `P-`, `H-`, `O-`) is rendered by one shared `RecordCode` component in a monospace stack with tabular figures. The code text and its copy behaviour do not change |
| D-41-8 | **Focus and selection are separate in every style.** Selection uses the accent tint background (`--style-selected-bg`); keyboard focus uses a 2px outer ring in the accent (`--style-focus-ring`) with a 2px offset, shown on `:focus-visible` only. This rule applies to Modern, Classic, Liquid Glass and Tracker, because it is an accessibility fix (WCAG 2.4.7, 2.4.11, 1.4.11) |
| D-41-9 | **Density stays its own setting** (D-26-10). Tracker tightens layout (card padding and gaps) like Classic does; control and row heights still follow Density. The picker shows a hint: "Pair with Compact density for the densest view" |
| D-41-10 | **Header and navigation.** Tracker uses the breadcrumbs header (like Classic) and rectangular navigation with a 2px accent bar on the left of the selected item, on a sunken sidebar. This is decided by the `--style-header` and `--style-nav-shape` tokens |
| D-41-11 | **Layout patterns stay shared.** The record detail (§5.1), flags and banners (§5.3) and list keyboard navigation (§5.4) are behaviours, not styles. Where VMS adds them they work in all four styles; Tracker only styles them. This avoids two code paths that could disagree |
| D-41-13 | **The reference token sheet supplies values, not names.** The values in the product owner's token sheet (8 Dec 2026) are used for Tracker's surfaces, ink, status colours, shadows, type sizes, spacing and radii (§3.11). They are stored under VMS's own names (`neutrals`, `statusTones`, `--style-*`) in `design/tokens.ts`; no `--ds-*` property is added to the product. Three sheet values are **not** used: the brand blue (the user's accent fills that slot, D-41-5 and D-25-7), the sheet's own font faces (the fallback order is used, D-41-12), and the alpha hairline border as an input outline (it is 1.33:1, below the 3:1 that WCAG 1.4.11 requires; inputs keep `borderStrong`) |
| D-41-14 | **One record detail layout.** Tasks, steps and goals open in one shared record detail layout (§5.1): a top bar with breadcrumbs and actions, a left column (about 65%) for title, description, child records and activity, and a right column (about 35%) for status and structured fields. It opens as a side drawer from the Tasks board and tables and as a full page from a direct link. It is a layout, so it works in all four styles (D-41-11) |
| D-41-15 | **Click-to-edit only inside the record detail, only for text.** Title, description and next action can be edited in place in the record detail. Each save uses the existing update API and validation. Status, owner, priority and dates are changed through their own controls in the right column, so the business rules (rule 5 required fields, rule 6 blocker reason, rule 8 goal completion) keep running exactly as today. Tables and board cards are not click-to-edit |
| D-41-12 | **Tracker font stacks (§3.10).** Tracker's UI stack starts with **Inter**, which VMS already self-hosts (`"Inter Variable"`, `@fontsource-variable/inter`), then the system faces in the reference order, with **Noto Sans Khmer** before the generic fallback so Khmer always has a proper face (D-25-9). Its code stack is `"SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace`. The reference sheet's first faces, "Atlassian Sans" and "Atlassian Mono", are **left out**: VMS does not ship or name them (D-41-2, TR-NFR-07). Body text is 14px with a 20px line height. A font the user picks in Appearance (FR-42) always wins over Tracker's default. No new web font is downloaded |

---

## 1. Diagnosis (code at `d4041b1`)

| Area | Today | Gap for status-heavy use |
| --- | --- | --- |
| Interface styles | `InterfaceStyle = 'modern' \| 'classic' \| 'glass'` in `design/tokens.ts`; backend enum `InterfaceStyle` holds `CLASSIC`, `MODERN`, `LIQUID_GLASS`; column `app_users.interface_style VARCHAR(20)` with no check constraint (V20, V93) | No style built around status scanning. Adding one is a token entry plus one enum value |
| Status chips | `StatusBadge` → `TintedChip`: a soft tinted pill, raw upper-case text in English | Reads as a label, not a state. In dense tables the pills vary in width and wrap |
| Record codes | Codes are plain text in the body font | Codes and titles run together, especially in Khmer pages where the code is the only Latin text |
| Tasks board | Columns and cards both sit on `--surface` with a border | Columns do not recede, so the cards do not stand out |
| Focus vs selection | Focus styling varies by MUI component; selected rows use MUI's default selected colour | In some components a focused row and a selected row look alike |
| Primary actions | Several pages show more than one filled button | No rule that one action leads |
| Shortcuts | `GlobalShortcuts.tsx`: `g` chords (go to), `n` (new), `/` (search), `?` (help) | No list navigation (`j` / `k`), no shortcut to open the selected item |
| Confirmations | `ToastContext` shows toasts | Position and look are not defined per style; there is no full-width banner for system notices |

---

## 2. Style definition

| | **Tracker** |
| --- | --- |
| Purpose | Fast, accurate scanning and updating of many records: status first, then title, then metadata |
| Target user | Participants with large plans, coaches who review many participants, admins, and anyone used to issue trackers at work |
| Principles | Neutral surfaces; one reserved accent; elevation by surface contrast; status lozenges; monospace codes; secondary actions on demand; focus and selection never alike |
| Header / nav | Breadcrumbs; rectangular navigation with a 2px accent bar on the selected item, on a sunken sidebar |
| Not for | People who want a calm, spacious or decorative look. Modern and Liquid Glass serve them |

---

## 3. Token values

All values go in `design/tokens.ts` (`styleTokens.tracker[mode]`) and global.css under `:root[data-style="tracker"]` and
`:root[data-theme="dark"][data-style="tracker"]`, generated by `styleCssVariables()`. "=" means the same as light.

### 3.1 Shape

| Token | Tracker | For comparison: Classic |
| --- | --- | --- |
| `--style-radius-control` (buttons, inputs, selects) | 4px | 4px |
| `--style-radius-card` | 8px | 4px |
| `--style-radius-chip` (lozenges, tags) | 3px (lozenges); 999px for count badges only (§4.2) | 4px |
| `--style-radius-dialog` | 12px | 4px |
| `--style-radius-menu` | 6px | 4px |
| `--style-nav-shape` | rect + 2px accent bar | rect + 3px accent bar |
| `--style-header` | breadcrumbs | breadcrumbs |
| Heatmap cell radius | 2px | 1px |

### 3.2 Neutrals

Tracker overrides the neutral slots below; everything else (accents, status tones, chart palette) stays from BRD 25.
Contrast is shown against the surface the text sits on.

Values come from the reference token sheet (D-41-13). Contrast was calculated on 8 Dec 2026 (sRGB, alpha colours
composited over the surface below them). The worst case across default, sunken, raised and overlay is shown.

| Token | Light | Dark | Worst contrast (light / dark) |
| --- | --- | --- | --- |
| canvas (default surface) | `#FFFFFF` | `#1D2125` | – |
| surfaceSunken | `#F8F8F8` | `#161A1D` | – |
| surfaceRaised | `#FFFFFF` | `#22272B` | – |
| surfaceOverlay | `#FFFFFF` | `#282E33` | – |
| surfaceHovered | `#F1F2F4` | `#2C333A` | – |
| surfacePressed | `#DCDFE4` | `#38414A` | – |
| border (hairline) | `#091E4224` | `#A6C5E229` | 1.33:1, decorative only (dividers, card edges) |
| borderStrong (inputs) | `#8590A2` | `#738496` | 3.03 / 3.74, meets 3:1 (WCAG 1.4.11) |
| textPrimary | `#292A2E` | `#B6C2CF` | 13.48 / 7.59 |
| textSecondary | `#505258` | `#9FADBC` | 7.34 / 6.00 |
| textTertiary | `#626F86` | `#8C9BAB` | 4.77 / 4.83, meets 4.5:1 |
| textInverse | `#FFFFFF` | `#1D2125` | on accent fills; checked per accent |

All values must pass the existing token contrast tests (`tokens.test.ts`) for every accent, tone and high-contrast
combination before they are accepted. If a background tone (FR-40) is chosen, it tints canvas and sunken as it does in
other styles, and the same tests apply.

### 3.3 Elevation (surface contrast)

| Level | Token | Used for | Light | Dark |
| --- | --- | --- | --- | --- |
| Sunken | `--style-sunken-bg` | Tasks board columns, sidebar, table header row, the inside of filter panels | `#F8F8F8`, no shadow | `#161A1D`, no shadow |
| Default | `--style-card-bg` on the canvas | Page canvas, list and table rows | `#FFFFFF` | `#1D2125` |
| Raised | `--style-shadow-rest` + `--style-card-border` | Board cards, dashboard widgets, KPI cards | `#FFFFFF`, `0 1px 1px rgba(9,30,66,.25), 0 0 1px rgba(9,30,66,.31)` | `#22272B`, `0 1px 1px rgba(3,4,4,.50), 0 0 1px rgba(3,4,4,.50)` |
| Raised, hover | `--style-shadow-hover` | Clickable cards on hover | `0 4px 8px -2px rgba(9,30,66,.25), 0 0 1px rgba(9,30,66,.31)` | `0 4px 8px -2px rgba(3,4,4,.60)` |
| Overlay | `--style-shadow-overlay` | Menus, popovers, dialogs, the record detail drawer, flags | `#FFFFFF`, `0 8px 12px rgba(9,30,66,.15), 0 0 1px rgba(9,30,66,.31)` | `#282E33`, `0 8px 12px rgba(3,4,4,.36), 0 0 1px rgba(3,4,4,.50)` |

Tracker has no blur: `--style-blur: none`, `floatingAlpha: 1`, `floatingCanvasAlpha: 1`.

### 3.4 Interaction states (new fields, filled for all four styles; D-41-8)

| Token | Tracker light | Tracker dark | Other styles |
| --- | --- | --- | --- |
| `--style-selected-bg` | accent tint (`brand.tint` of the chosen accent) | accent tint (dark) | accent tint, same rule |
| `--style-selected-fg` | accent tint foreground | = | = |
| `--style-hover-bg` (rows, menu items, click-to-edit fields) | `#F1F2F4` | `#2C333A` | each style's current hover |
| `--style-pressed-bg` | `#DCDFE4` | `#38414A` | each style's current pressed |
| `--style-focus-ring` | `2px solid` accent, offset 2px, outside the element | = | same rule in every style |

With the default blue accent the ring matches the reference sheet's focused border (`#388BFF` light, 3.33:1 on white;
`#85B8FF` dark, 7.94:1). For other accents the ring uses the accent's main colour, and the token test checks it is at
least 3:1 on every surface.

A selected **and** focused item shows both the tint and the ring.

### 3.5 Type

| Token | Tracker | Notes |
| --- | --- | --- |
| UI scale | 12 / 14 / 16 / 20 / 24 / 28px | Body 14px; table cells and card metadata 12px; section headers 16px; sub-headings 20px; record title 24px |
| Body line height | 20px (1.4286) at 14px | Khmer keeps its existing taller line height (about 25% more, global.css) |
| `--style-font-sans` | UI stack in §3.10 | Used when the font setting is System default |
| `--style-font-mono` | code stack in §3.10 | Codes, keyboard keys in Shortcut help, numbers in the Details panel |
| Code numerals | `font-variant-numeric: tabular-nums` | Codes line up in columns |
| Metric scale (dashboard numbers) | 28 / 36px, weight 600, tabular figures | KPI numbers on the Dashboard; used by Tracker only |
| Lozenge text | 11px, weight 700, letter-spacing 0.02em, upper case (English) | Khmer: 12px, normal case |

### 3.6 Density (layout only)

| Token | Tracker |
| --- | --- |
| `--style-card-pad` | 12px (12px under 600px) |
| `--style-gap` | 16px / 12px / 8px |
| `--style-zone-gap` | 24px |
| Spacing unit | 8px base, 4px half step (`spacing` in `design/tokens.ts` already follows this) |

### 3.7 Motion

| Token | Tracker |
| --- | --- |
| `--style-motion-fast` / `base` / `slow` | 100 / 150 / 200 ms |
| `--style-ease` | `cubic-bezier(0.15, 1, 0.3, 1)` |
| Press scale | 1 (colour change only) |

All zeroed under `prefers-reduced-motion` and Appearance → Reduce motion, as today.

### 3.8 Charts

| Token | Tracker |
| --- | --- |
| `--style-chart-grid-width` | 1px solid, `border` colour |
| `--style-chart-bar-radius` | 2px |
| `--style-chart-tooltip-bg` | overlay surface, overlay shadow, 6px |

### 3.9 Lozenge colours

Values from the reference token sheet. Subtle lozenges are text on a tinted fill; bold lozenges are white (or dark) text
on a solid fill. All pairs were calculated on 8 Dec 2026 and meet 4.5:1.

| Lozenge | Light subtle (text / fill) | Contrast | Light bold (fill, text) | Contrast | Dark subtle (text / fill) | Contrast |
| --- | --- | --- | --- | --- | --- | --- |
| Grey | `#44546F` / `#091E420F` | 6.82 | `#44546F`, white | ≥ 7 | `#9FADBC` / `#A1BDD914` | 6.06 |
| Blue | `#0055CC` / `#E9F2FF` | 5.87 | `#0C66E4`, white | 5.20 | `#579DFF` / `#1C2B41` | 5.21 |
| Green | `#216E4E` / `#DCFFF1` | 5.76 | `#1F845A`, white | 4.66 | `#4BCE97` / `#1C3329` | 6.80 |
| Yellow | `#7F5F01` / `#FFF7D6` | 5.52 | `#F5CD47`, `#292A2E` | 9.36 | `#F5CD47` / `#332E1B` | 8.86 |
| Red | `#AE2E24` / `#FFECEB` | 5.74 | `#C9372C`, white | 5.16 | `#F87168` / `#42221F` | 5.10 |
| Purple | `#5E4DB2` / `#F3F0FF` | 5.89 | `#6E5DC6`, white | 5.19 | `#9F8FEF` / `#2B243F` | 5.36 |

Dark bold lozenges use the dark subtle text colour as the fill with `#1D2125` text. Each one is checked by the token
test, as the sheet does not list dark bold fills. Under high contrast, BR-34 still applies: the text darkens (light
mode) or lightens (dark mode) and the hue stays the same.

### 3.10 Font family

The product owner's font brief (8 Dec 2026) gives a UI stack and a code stack. VMS adapts them as follows.

**UI and heading stack (`--style-font-sans`)**

```css
"Inter Variable", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu",
"Fira Sans", "Droid Sans", "Helvetica Neue", "Noto Sans Khmer Variable", sans-serif
```

**Code, record code and tabular number stack (`--style-font-mono`)**

```css
"SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace
```

**Body text**

| Property | Value |
| --- | --- |
| `font-size` | 14px (0.875rem) |
| `line-height` | 20px (1.4286); Khmer keeps its existing taller line height |
| `-webkit-font-smoothing` | `antialiased` |
| `-moz-osx-font-smoothing` | `grayscale` |
| Numbers in tables, codes and KPIs | `font-variant-numeric: tabular-nums` |

**Rules**

| ID | Rule |
| --- | --- |
| TF-01 | The two stacks are stored once, in `design/tokens.ts` (`styleTokens.tracker[mode].fontSans` and `.fontMono`), and generated into global.css like every other style token. No component sets a font family of its own |
| TF-02 | "Atlassian Sans" and "Atlassian Mono" are not in either stack, in code, CSS or the built bundle (D-41-2). A unit test fails if either name appears in `src/` or `dist/` |
| TF-03 | Inter loads from the existing self-hosted `@fontsource-variable/inter` files. Tracker adds no font file and no request to a font CDN |
| TF-04 | Font setting priority: (1) a font the user picked in Appearance (FR-42), (2) Tracker's UI stack when the setting is System default and the style is Tracker, (3) `SYSTEM_STACK` in the other styles. Switching away from Tracker restores the previous font with no saved change |
| TF-05 | Khmer text always renders in Noto Sans Khmer, in both stacks. Record codes inside Khmer text use the code stack, since codes are Latin letters and digits |
| TF-06 | Font smoothing is applied only under `data-style="tracker"`, so the other styles do not change |
| TF-07 | The Appearance font picker shows, under Tracker, "Tracker looks best with Inter or System default". It never changes the user's font by itself |
| TF-08 | Text sizes in rem follow the Text size setting (FR-39), so a user's larger text setting still scales Tracker's 14px body |

### 3.11 Token map (reference sheet → VMS)

| Reference sheet group | VMS home | Used in Tracker? |
| --- | --- | --- |
| Surfaces and elevation (`surface`, `-sunken`, `-raised`, `-overlay`, `-hovered`, `-pressed`) | `neutrals` override for Tracker; `--style-sunken-bg`, `--style-hover-bg`, `--style-pressed-bg` | Yes, §3.2–3.4 |
| Text and ink (`text`, `-subtle`, `-subtlest`, `-inverse`) | `textPrimary`, `textSecondary`, `textTertiary`, `contrastText` | Yes, §3.2 |
| Text brand, brand bold (hover, pressed) | `brand` slot, replaced by the user's accent (D-25-7) | **No.** VMS keeps its accents. The sheet's blue is close to VMS's own default blue, so the default look is similar |
| Selected background | `--style-selected-bg` = accent tint | Yes, as a rule (D-41-8), with the accent's tint |
| Border (alpha hairline) | `border` | Yes, decorative only |
| Border focused | `--style-focus-ring` | Yes, §3.4 |
| Semantic status (neutral, information, success, warning, danger, discovery) | `statusTones` for Tracker, by status family | Yes, §3.9 |
| Shadows (raised, overlay) | `--style-shadow-rest`, `--style-shadow-overlay` | Yes, §3.3 |
| Font families (sans, mono) | `--style-font-sans`, `--style-font-mono` (§3.10) | **Partly.** The fallback order is used, with Inter first and Noto Sans Khmer added; the Atlassian faces are left out (D-41-12) |
| Font sizes 12 / 14 / 16 / 20 / 24px | `typeScale` | Yes, §3.5 |
| Spacing 4 / 8 / 12 / 16 / 24 / 32px | `spacing` (already the same scale) | Yes, no change |
| Radii 3 / 4 / 8 / 12 / 9999px | `--style-radius-chip` (3), `-control` (4), `-card` and `-menu` (8 cards, 6 menus), `-dialog` (12), count badges and avatars (999) | Yes, §3.1 |

---

## 4. Components in Tracker

### 4.1 Status lozenges

A lozenge is a compact status label: 20px high, 3px corners, 0 6px padding, no icon, never wrapping (it truncates with
an ellipsis and shows the full text in a tooltip).

| Lozenge colour | Status family (`STATUS_FAMILIES`) | VMS statuses (examples) |
| --- | --- | --- |
| Grey (neutral) | `idle`, `open` | Not Started, Idea, To Contact, Draft, Open |
| Blue | `moving` | In Progress, Active, Contacted, Sent |
| Yellow | `waiting` | Waiting, Followed Up |
| Red | `blocked`, `declined` | Blocked, Declined |
| Green | `done` | Completed, Resolved, Replied, Closed |
| Purple | `held` | Paused, Accepted |

The exact family for each status is the one `statusColor()` already uses; this table only shows examples, and the code
mapping is the source of truth.

- **Subtle** lozenges (tinted fill, dark text) are the default in tables, lists and cards.
- **Bold** lozenges (solid fill, white or dark text by contrast) are used only where one status is the subject of the
  view: the status button in the record detail (§5.1) and the column headers of the Tasks board.
- Every lozenge meets 4.5:1 for its text in both fills, in light, dark and high contrast (BR-34: under high contrast the
  hue moves in lightness only).
- Colour is never the only signal: the status word is always shown (WCAG 1.4.1).

### 4.2 Badges and tags

| Element | Tracker look |
| --- | --- |
| Count badge (e.g. helpers on an obstacle, tasks in a column) | Pill (999px), 16px high, neutral fill, bold 12px tabular numbers |
| Priority | Existing `PriorityBadge`, shown as a small icon plus word in tables; icon only with a tooltip and an accessible name on board cards |
| Tags (vision area, dream) | 3px corners, neutral subtle fill, 12px |

### 4.3 Task cards (Tasks board)

```text
┌──────────────────────────────────────┐
│ Search PubMed for 15 articles        │  title, 14px, max 3 lines
│ [Career] [Concept note]   Due 12 Dec │  tags and due date, 12px
│                                      │
│ T-014   ▲ High            (SM)       │  code (mono), priority, owner initials
└──────────────────────────────────────┘
```

- Raised surface inside a sunken column (§3.3).
- Overdue: the due date shows in the red status colour with the word "Overdue" (not colour alone).
- Blocked: a red left edge (3px) and a "BLOCKED" lozenge, in addition to the existing blocked highlight rule.
- Hover shows the `•••` menu in the top-right corner; it is always reachable by keyboard focus.
- Drag and drop keeps today's behaviour; the drop zone in the target column is shown as a dashed accent outline.

### 4.4 Tables (Goals, Steps, Obstacles, Partners, Helpers)

- Header row on the sunken surface, 12px semibold secondary text.
- Rows on the default surface, separated by hairline dividers; no zebra stripes.
- Code column first, in the mono font; status column as subtle lozenges.
- Row actions in the existing `RowActionsMenu`, shown on hover and focus.
- Selected rows use `--style-selected-bg` (D-41-8).

### 4.5 Buttons

| Kind | Tracker look |
| --- | --- |
| Primary (one per screen, D-41-5) | Accent fill, 4px corners, 32px high (Comfortable) |
| Default | Neutral subtle fill (`rgba(9,30,66,.06)` light), primary text |
| Subtle | No fill until hover |
| Danger | Red fill, used only in confirmation dialogs |

### 4.6 Other components

| Component | Tracker look |
| --- | --- |
| Sidebar | Sunken surface, rectangular selection with a 2px accent bar and accent tint |
| Header | Breadcrumbs, default surface, hairline bottom border |
| Menus, popovers, tooltips | Overlay surface and shadow, 6px |
| Dialogs | Overlay surface, 12px, scrim 50% |
| Empty states | Default surface, centred, one primary action |
| Vision Map tree | Rows like tables; codes in mono; progress bars 6px high, 3px corners |

---

## 5. Shared patterns (all styles, D-41-11)

These patterns come with the brief. They change layout and behaviour, so they are offered to every style. Tracker
only styles them. Each one is a **Should**, built in its own phase, and can be dropped without affecting Tracker's look.

### 5.1 Record detail (tasks, steps, goals; D-41-14)

The record detail is one shared layout for a task, step or goal. It adapts the two-column issue detail pattern from the
product owner's brief to VMS's own records and rules.

**Where it opens**

| Opened from | Opens as |
| --- | --- |
| Tasks board card, Goals / Steps / Obstacles table row, Vision Map tree row | Side drawer over the list (overlay surface), so the list stays in view |
| A direct link (`/tasks/T-014`, `/steps/S-007`, `/goals/G-003`) or the drawer's **Full screen** button | Full page with the same two columns |

The drawer and the page have the same URL pattern (the drawer adds `?open=T-014` to the list's URL), so a link can be
shared and survives refresh. **Esc** or **Close** closes the drawer and returns focus to the row or card that opened it.

**Layout**

```text
┌ Top bar (sticky) ────────────────────────────────────────────────────────────┐
│ Career / Become an AI-assisted researcher / Prepare concept note / S-007 / T-014 │
│                                         [Copy link] [Full screen] [•••] [✕] │
├──────────────────────────────── ~65% ───────────┬──────────── ~35% ─────────┤
│ Search PubMed for 15 articles     (24px title)  │ [ IN PROGRESS ▾ ]         │
│ [+ Obstacle] [+ Partner] [+ Message] [+ Task]   │ ┌ Details ─────────────┐  │
│ Description                                     │ │ Owner      Sok Mony  │  │
│ Next action                                     │ │ Priority   ▲ High    │  │
│ Child records (only if any)                     │ │ Due date   12 Dec    │  │
│ Activity: All | Progress | History | Comments   │ │ Progress   40%       │  │
│                                                 │ └──────────────────────┘  │
│                                                 │ ▸ Obstacles (2)           │
│                                                 │ ▸ Partners and messages   │
│                                                 │ Created 3 Dec · Updated 14 minutes ago │
└─────────────────────────────────────────────────┴───────────────────────────┘
```

Both columns scroll on their own, so status and fields stay in view while reading a long description or activity
list. Under 1200px the right column moves above the left one; under 600px the drawer is full screen.

**Top bar (sticky)**

| Part | Content |
| --- | --- |
| Breadcrumbs | Vision Area / Dream / Goal / Step / code of the record, each a link; codes in the mono font. The parent context stays visible without leaving the record |
| Actions | **Copy link**, **Full screen** (drawer only), **•••** (Archive, Duplicate, Move to another step or goal where it exists today), **Close** (drawer only). Icon buttons with tooltips and accessible names |
| Not adapted | Watch, Vote and Share from the brief. VMS plans are personal (rule 14), so there is nobody to notify or vote. **Copy link** covers sharing with oneself or a coach who already has read access |

**Left column (about 65%): what the record is and what happened**

| # | Part | Rule |
| --- | --- | --- |
| 1 | Title | 24px heading. Click-to-edit (D-41-15): hover shows `--style-hover-bg` and a pencil hint; Enter or **Save** saves, Esc or **Cancel** restores. Empty title is rejected with the existing message |
| 2 | Quick-add strip | Subtle buttons that open the existing add flows **in place**, below the description: **+ Obstacle** (task or step, V17), **+ Partner**, **+ Message** (V38.12), and **+ Task** on a step or **+ Step** on a goal. Nothing is shown in advance for empty sections, so an empty record stays short |
| 3 | Description | Plain text with line breaks (as stored today, 3000 characters for a task). Click-to-edit with pinned **Save** / **Cancel**. Rich text is out of scope (Q-41-8) |
| 4 | Next action (task) / Success criteria (goal) | Click-to-edit, same rules as the description |
| 5 | Child records | Step: its tasks. Goal: its steps. Task: the obstacles on it. A compact table with code, title, status lozenge, owner initials and a progress bar. **Hidden when there are none** |
| 6 | Activity | Tabs: **All**, **Progress** (ProgressLog: before → after %, note), **History** (task status changes, `TaskStatusChange`), **Comments** (coach comments, read-only for the participant to reply as today). Default tab: All. Sort toggle: Newest first / Oldest first. Each entry shows a relative time (existing `RelativeDate`) with the exact time in a tooltip |

Coach comments today target a dream, goal or step (`CoachCommentTarget`), not a task. On a task, the Comments tab shows
the comments on its step, labelled "On step S-007". History for goals and steps lists their status changes only if
that data exists (Q-41-9); otherwise the History tab is not shown on them.

**Right column (about 35%): status and structured fields**

| # | Part | Rule |
| --- | --- | --- |
| 1 | Status button (pinned at the top) | A **bold lozenge** button showing the current status (§3.9). It opens a menu of the statuses the record may move to. The existing rules run on the choice: Blocked asks for the blocker reason first (rule 6); Completed on a goal with unfinished steps asks for the manual override (rule 8); all child tasks completed suggests completing the step (rule 11) |
| 2 | Details panel | A collapsible panel with a hairline border, open by default. Two columns: label (40%, 12px secondary text) and value (60%, editable control) |
| 3 | Details fields, task | Owner (with **Me**, which fills the user's own name), Priority (icon + word), Start date, Due date (red with "Overdue" when overdue), Progress % (the existing typed progress box, V38.6), Estimated hours, Actual hours, Blocker reason (only when Blocked) |
| 4 | Details fields, step | Sequence number, Complex (yes or no; when yes with no tasks, the existing prompt to break it into tasks), Priority, Target date, Progress (auto or custom, V38.13) |
| 5 | Details fields, goal | Dream, Priority, Target date, Progress (auto or custom, V38.13) |
| 6 | Secondary panels (closed by default) | **Obstacles** (count badge; each with severity and helper count), **Partners and messages** (linked partners with contact status; messages with status and follow-up date) |
| 7 | Not adapted | Development and Automation panels, story points, sprints, components and versions from the brief. VMS has no such data |
| 8 | Footer | "Created 3 Dec 2026 · Updated 14 minutes ago" in 12px tertiary text, from `createdAt` and `updatedAt` |

**Rules**

- Every save goes through the existing update or status API for that record. No new write endpoint is added; one read
  endpoint per record type may be added if the page needs the activity in one call (see Data and API changes).
- A coach viewing a participant's record (rule 14) sees the same layout read-only: no click-to-edit, no quick-add, and
  the status button shows the status without a menu.
- Archived records open read-only with a banner "This task is archived" and a **Restore** action where restore exists
  today.
- Focus order: top bar → title → quick-add → description → next action → child records → activity → status button →
  Details → secondary panels.

### 5.2 Click-to-edit

Only in the record detail, only for title, description, next action and success criteria (D-41-15). It is keyboard
reachable: Tab focuses the field, Enter starts editing, Ctrl/Cmd+Enter saves a multi-line field, Esc cancels. A failed
save keeps the typed text and shows the server's message under the field. Tables and board cards keep today's edit
forms.

### 5.3 Flags and banners

| Element | Rule |
| --- | --- |
| Flag (toast) | Non-blocking confirmation ("Task saved", "Step archived"). Bottom-left on screens 600px and wider, bottom-centre on phones. Overlay surface and shadow, status icon plus text, a close button, closes after 6s unless it holds an action (e.g. **Undo**), which then stays until closed. Announced with `role="status"` |
| Banner | Full-width, top of the page, for system-level notices only (maintenance, AI budget used up, account warnings). One at a time. Warning (yellow) or error (red) fill with text at 4.5:1. Not used for page-level form errors |

### 5.4 Keyboard

The existing shortcuts (`g` chords, `n`, `/`, `?`) stay. Added:

| Key | Action | Where |
| --- | --- | --- |
| `j` / `k` | Move focus to the next / previous row or card | Tables, Tasks board, Vision Map tree |
| `Enter` / `o` | Open the focused record (record detail, §5.1) | Same |
| `Esc` | Close the drawer, menu or dialog; cancel a click-to-edit field | Everywhere |
| `x` | Select or clear the focused row (for bulk actions) | Tables that already have bulk actions |

- Shortcuts never fire while typing in a field, and they can be turned off in Appearance (existing WCAG 2.1.4 rule).
- Shortcut help (`?`) lists the new keys with Khmer translations.

---

## 6. Appearance settings: the picker

- `InterfaceStylePicker` shows four cards instead of three (two by two on tablets, stacked on phones), each with a live
  mini preview from the real tokens.
- Tracker's preview shows a sunken column with one raised card, a lozenge, and a mono code.
- One-line description: **Tracker:** "Dense and status-first, for tracking a lot of work."
- Under Tracker, the density hint from D-41-9.
- Picking Tracker sets `interface_style_source` to `CHOSEN`, as for any other style (BRD 26.0.1).

---

## Functional requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| TR-FR-01 | `data-style` on `<html>` accepts `tracker`, and the wire value `TRACKER` is stored, read and returned by the appearance preferences API | Must |
| TR-FR-02 | `styleTokens.tracker` (light and dark) holds the values in §3; the global.css blocks are generated from it; the sync test covers all four styles | Must |
| TR-FR-03 | Every component reads Tracker's radius, shadow, surface, border and motion from style tokens or `surface()`; no component checks for `tracker` by name (D-41-3, IS-NFR-02) | Must |
| TR-FR-04 | In Tracker, `StatusBadge` renders as a lozenge per §4.1, subtle by default and bold where §4.1 says | Must |
| TR-FR-05 | A shared `RecordCode` component renders every record code; in Tracker it uses the mono stack and tabular figures (D-41-7) | Must |
| TR-FR-06 | The Tasks board in Tracker uses sunken columns and raised cards with the layout in §4.3 | Must |
| TR-FR-07 | Focus and selection are visually distinct in all four styles (D-41-8), with the new `--style-selected-*`, `--style-hover-bg`, `--style-pressed-bg` and `--style-focus-ring` tokens | Must |
| TR-FR-08 | In Tracker, at most one filled primary button is visible per screen (D-41-5) | Must |
| TR-FR-09 | Tracker uses the breadcrumbs header and rectangular navigation with a 2px accent bar (D-41-10) | Must |
| TR-FR-10 | The appearance picker offers Tracker per §6 | Must |
| TR-FR-11 | Dashboard KPI numbers use the metric scale in Tracker (§3.5) | Should |
| TR-FR-12 | Record detail for tasks, steps and goals per §5.1: drawer from lists and the board, full page from a link, two columns, sticky top bar with breadcrumbs, independent column scroll, in all styles | Should |
| TR-FR-12a | Record detail status button: a bold lozenge with a menu of allowed statuses, running rules 6, 8 and 11 as today | Should |
| TR-FR-12b | Record detail Details panel with the fields in §5.1 for each record type, label 40% / value 60% | Should |
| TR-FR-12c | Record detail activity tabs All / Progress / History / Comments with a sort toggle, built from existing progress logs, task status changes and coach comments | Should |
| TR-FR-12d | Click-to-edit of title, description, next action and success criteria inside the record detail only (D-41-15, §5.2) | Should |
| TR-FR-12e | Coaches see the record detail read-only (rule 14) | Must, if TR-FR-12 is built |
| TR-FR-13 | Flags and banners per §5.3, in all styles | Should |
| TR-FR-14 | `j` / `k` / `Enter` / `o` / `Esc` / `x` per §5.4, in all styles | Should |
| TR-FR-15 | Excel export is unchanged by the interface style | Must |
| TR-FR-16 | Tracker font stacks, body size, line height and smoothing per §3.10 and rules TF-01 to TF-08 | Must |
| TR-FR-17 | Record codes, tabular numbers and Shortcut help keys use `--style-font-mono` in Tracker | Must |

## Non-functional requirements

| ID | Requirement |
| --- | --- |
| TR-NFR-01 | WCAG 2.2 AA in Tracker for every mode × accent × tone × high-contrast combination: text 4.5:1 (1.4.3), UI parts and lozenge edges 3:1 (1.4.11), focus visible and not hidden (2.4.7, 2.4.11), colour never the only signal (1.4.1). Checked by the token tests and by axe in Playwright |
| TR-NFR-02 | No hard-coded radius, shadow, surface or border colour in components; `no-hardcoded-style.test.ts` keeps passing |
| TR-NFR-03 | No layout shift when switching style: the Tasks board and tables keep their scroll position |
| TR-NFR-04 | Khmer does not clip in lozenges, cards or table headers at 360px and 1280px (lozenges use the Khmer size in §3.5) |
| TR-NFR-05 | Tracker adds no web font download (D-41-12) and no more than 4 KB gzipped of CSS |
| TR-NFR-06 | New interface text has Khmer drafts in `km-review-v41.csv` |
| TR-NFR-07 | No Atlassian or Jira name, logo, font file or icon appears in the product, its assets or its user guide (D-41-2). This includes CSS font-family names (TF-02) |
| TR-NFR-08 | Record detail drawer opens in under 300 ms (p95) on the Tasks board with 200 tasks, measured in Playwright with a warm cache |
| TR-NFR-09 | Text in the record detail is readable at 200% text size (WCAG 1.4.4) with no horizontal scroll at 1280px; the columns stack instead |

## Data and API changes

- Backend enum `InterfaceStyle` gains `TRACKER`. The column is `VARCHAR(20)` with no check constraint, so no column change
  is needed.
- Migration `V113__interface_style_tracker.sql` only adds a column comment listing the allowed values (so the schema
  documents the new value). If Q-41-4 prefers a check constraint, the migration adds
  `CHECK (interface_style IN ('CLASSIC','MODERN','LIQUID_GLASS','TRACKER'))` instead.
- `AppearancePreferencesRequest` and `AppearancePreferencesResponse` accept and return `TRACKER`. No new endpoint.
- Record detail (if built): one read endpoint per record type, `GET /api/v1/tasks/{id}/activity` (and the same for steps
  and goals), returning progress logs, status changes and the comments the reader may see, newest first, paged. It is
  user-scoped (rule 13) and coach-checked (rule 14). All writes use the existing update and status endpoints.
- A client that does not know `TRACKER` (an old cached build) falls back to Modern (`fromStored` default), and does not
  save that fallback back to the account.

## Implementation phases

| Phase | Content | Behaviour change |
| --- | --- | --- |
| 1 | Tracker tokens in `design/tokens.ts`, generated global.css blocks, new state tokens for all styles, the backend enum value, V113, contrast and sync tests | Tracker can be selected through the API; focus and selection fix in all styles |
| 2 | `RecordCode`, lozenge variant of `StatusBadge`, Tracker buttons, tables, sidebar and header, metric scale | Tracker looks complete on all pages |
| 3 | Tasks board cards and columns (§4.3); one-primary-action pass on the main pages | Board reworked in Tracker |
| 4 | Appearance picker with the fourth card (§6), user guide section, Khmer drafts | Tracker offered to users |
| 5 | Record detail (§5.1): layout, top bar, Details panel, status button, child records, activity tabs, click-to-edit (§5.2), coach read-only view | New record detail in all styles |
| 6 | Flags and banners (§5.3), keyboard navigation (§5.4) | New patterns in all styles |
| 7 | Playwright snapshots (Dashboard, Tasks board, Goals table, Vision Map, a dialog, the record detail as drawer and page) × Tracker × 2 modes × 2 languages; axe per combination; `UAT_V41.md`; CHANGELOG | None |

## Acceptance criteria

| ID | Criterion |
| --- | --- |
| TRC-01 | A user can pick Tracker in Appearance; it stays on every browser and device they sign in from |
| TRC-02 | In Tracker, every status chip on the Tasks board, Goals, Steps, Obstacles and Partners pages is a lozenge in the colour of its status family, and the status word is always shown |
| TRC-03 | In Tracker, every record code is in the mono font and codes line up in table columns |
| TRC-04 | In Tracker, board columns are sunken and cards are raised; a blocked card shows the red edge and the BLOCKED lozenge; an overdue card shows "Overdue" |
| TRC-05 | In every style, a focused row and a selected row look different, and a row that is both shows the tint and the ring |
| TRC-06 | axe reports no contrast or focus violations in Tracker for any mode × accent × tone × high-contrast combination, in English and Khmer |
| TRC-07 | `no-hardcoded-style.test.ts`, `style-tokens.test.ts` and `tokens.test.ts` pass with four styles, and fail if a Tracker value is hand-edited in global.css |
| TRC-08 | A new account still gets Modern; no existing account's style changes |
| TRC-09 | If built: the record detail opens from a row or card as a drawer and from a link as a page, has its own URL, closes with Esc and returns focus; `j` / `k` move focus without firing inside text fields |
| TRC-12 | If built: in the record detail, choosing Blocked asks for a blocker reason before saving; choosing Completed on a goal with open steps asks for the override; empty sections (child records, obstacles) are not shown |
| TRC-13 | If built: a coach opening a participant's task sees the record detail with no edit controls |
| TRC-14 | In Tracker with the font setting on System default, body text renders in Inter at 14px / 20px; with a font picked in Appearance, that font is used; Khmer text renders in Noto Sans Khmer |
| TRC-15 | The built frontend contains no "Atlassian Sans" or "Atlassian Mono" string, and Tracker loads no font file that the other styles do not already load |
| TRC-10 | No Atlassian or Jira name, logo, font or icon appears anywhere in the product |
| TRC-11 | Frontend and backend builds and tests pass |

## Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-41-1 | What should the style be called in the interface? Options: **Tracker**, **Workspace**, **Board**, **Focus** | **Tracker**. It says what the style is for, and "Focus" was ruled out as a VMS term in BRD 25 (D-26-11) |
| Q-41-2 | Should Tracker reuse Classic's place in the picker and Classic be hidden for new users? | No. Keep four styles (D-41-1). Revisit after three months of usage counts per style |
| Q-41-3 | Should Tracker download a dedicated UI font? | No. **Updated in 41.0.1:** Tracker's UI stack starts with Inter, which VMS already self-hosts, so no download is needed (§3.10) |
| Q-41-4 | Add a database check constraint for `interface_style`? | Not needed: the enum already rejects unknown values at the API. A column comment is enough |
| Q-41-5 | Add inline (click-to-edit) fields in the drawer and tables? | **Changed in 41.0.1:** yes, but only inside the record detail and only for text fields (D-41-15). Status, owner, priority and dates use their own controls so rules 5, 6 and 8 keep running. Tables and cards stay as today |
| Q-41-6 | Should the record detail (§5.1) and keyboard navigation (§5.4) be in V41 at all, given the request is about appearance? | Yes, as Should items in phases 5 and 6, so Tracker's look ships first (phases 1–4) and can be released on its own |
| Q-41-7 | Should `n` also answer to `c` ("create")? | No. Keep `n` to avoid two keys for one action; Shortcut help documents it |
| Q-41-8 | Should the description become rich text (Markdown, lists, links, mentions)? | Not in V41. Descriptions are plain text today, Excel import and export depend on that, and mentions have no meaning in a personal plan. Keep plain text with line breaks and clickable links |
| Q-41-9 | Should goals and steps keep a status history like tasks (`TaskStatusChange`)? | Not in V41. Show History on tasks only; a goal and step history needs a new table and its own retention rule |
| Q-41-10 | Should coaches be able to comment on a task, not only on a dream, goal or step? | Not in V41 (no change to `CoachCommentTarget`). The task shows its step's comments, labelled as such |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Accessibility reviewer | | | |
| Khmer reviewer | | | |
