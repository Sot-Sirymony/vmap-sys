# BRD – 100 popular fonts in Appearance

Dec 10, 2026

## Document control

This is version 43.0.0. It keeps every requirement in BRD 42.0.2 and the earlier BRDs, in particular FR-42 (font family, self-hosted faces fetched on demand, BR-36), BR-35 (no appearance choice can make text unreadable), D-25-9 (Khmer always has a proper face) and BRD 41 TF-01 to TF-08 (Tracker's font rules).

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Font catalogue addendum |
| Version | 43.0.0 – Approved and built |
| Parent documents | FR-42, BR-35, BR-36, BRD 25 (D-25-9 Khmer), BRD 41 (TF-01 to TF-08) |
| Business owner | To be confirmed |
| Product owner | To be confirmed |
| Approvers | Sponsor, Product owner, Design reviewer, Accessibility reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 43.0.0 | First draft and build, from the product owner's request of 10 Dec 2026: "add 100 popular fonts to Appearance", with "implement all phases" in the same request | BA / Dev |

---

## Executive summary

Appearance offers **System default plus 7 web fonts** today (Public Sans, Inter, DM Sans, Nunito Sans, Montserrat, Lexend, Plus Jakarta Sans). V43 grows this to **System default plus 100 popular fonts**, in five categories, chosen from the most used Google Fonts. All are open-licensed (SIL Open Font License or Apache 2.0).

Three things keep 100 fonts fast, readable and safe:

1. **Still self-hosted and on demand (BR-36).** Each font is an npm `@fontsource` package bundled with the app. A font's files download only when someone picks it. Previews in the picker load only the fonts scrolled into view. The app still makes no request to a font CDN.
2. **Readable by rule (BR-35).** Display and Handwriting fonts are for headings only. When one is picked, page titles and headings use it, and body text, tables and forms stay in System default. Sans serif, Serif and Monospace fonts are used everywhere.
3. **Khmer is never lost (D-25-9).** Every stack ends with Noto Sans Khmer and the system faces, so Khmer text keeps its proper face whatever font is picked.

---

## Decisions recorded by this BRD

| ID | Decision |
| --- | --- |
| D-43-1 | **One catalogue.** `design/fontCatalog.ts` lists the 100 fonts: id, stored enum name, label, category, npm package, and whether it is a variable font. Every other list (the backend enum, the picker, the loader, the wire mapping, the tests) is checked against it |
| D-43-2 | **Self-hosted, on demand.** Variable fonts use `@fontsource-variable/<name>` (one file for all weights). Others use `@fontsource/<name>`, only the Latin subset, in weights 400, 500, 600 and 700. Each font is its own lazy chunk, loaded by `loadFont(id)`, so a user on System default still downloads no font |
| D-43-3 | **Five categories:** Sans serif (45), Serif (20), Display (15), Handwriting (10), Monospace (10) |
| D-43-4 | **Headings only for Display and Handwriting (BR-35).** These fonts set `--font-heading` and MUI h1 to h4. Body text keeps the system stack. The picker says so under those categories |
| D-43-5 | **The picker scales to 100.** It has a search box, category chips (All, Sans serif, Serif, Display, Handwriting, Monospace), and a "Selected" chip at the top. Each card shows the font's name in its own face, loaded only when the card scrolls into view. Keyboard: Tab into the list, arrow keys to move, Enter to choose |
| D-43-6 | **Stored like before.** The backend `FontFamily` enum gains the new values. The longest stored name is 18 characters (`SHADOWS_INTO_LIGHT`, `CORMORANT_GARAMOND`), so `app_users.font_family VARCHAR(20)` needs no change and there is no migration; a test keeps every name within 20. The 7 existing values and System default are unchanged, so no account changes |
| D-43-7 | **Tracker keeps its rule (TF-04).** A font the user picks wins; with System default, Tracker uses Inter |
| D-43-8 | **Unknown values fall back.** A stored font this build does not know (an older client) renders System default and is not saved back |

## Font list

`*` = variable font.

| Category | Count | Fonts |
| --- | --- | --- |
| Sans serif | 45 | Inter *, Public Sans *, DM Sans *, Nunito Sans *, Montserrat *, Lexend *, Plus Jakarta Sans *, Roboto *, Open Sans *, Lato, Poppins, Noto Sans *, Raleway *, Nunito *, Ubuntu, Rubik *, Work Sans *, Roboto Condensed *, Fira Sans, Mukta, Kanit, Quicksand *, Barlow, Mulish *, Heebo *, Manrope *, IBM Plex Sans *, Karla *, Josefin Sans *, Hind, Cabin *, Outfit *, Figtree *, Source Sans 3 *, PT Sans, Titillium Web, Exo 2 *, Archivo *, Red Hat Display *, Asap *, Assistant *, Overpass *, Sora *, Urbanist *, Space Grotesk * |
| Serif | 20 | Merriweather *, Playfair Display *, Lora *, PT Serif, Noto Serif *, Libre Baskerville *, EB Garamond *, Crimson Text, Source Serif 4 *, Roboto Slab *, Bitter *, Arvo, Cormorant Garamond *, Zilla Slab, Domine *, Spectral, Frank Ruhl Libre *, Literata *, Alegreya *, DM Serif Display |
| Display (headings only) | 15 | Oswald *, Bebas Neue, Anton, Abril Fatface, Righteous, Lobster, Alfa Slab One, Archivo Black, Fjalla One, Comfortaa *, Fredoka *, Bungee, Russo One, Teko *, Barlow Condensed |
| Handwriting (headings only) | 10 | Dancing Script *, Pacifico, Caveat *, Shadows Into Light, Indie Flower, Satisfy, Kalam, Great Vibes, Permanent Marker, Amatic SC |
| Monospace | 10 | Roboto Mono *, Source Code Pro *, Fira Code *, JetBrains Mono *, IBM Plex Mono, Space Mono, Inconsolata *, Ubuntu Mono, DM Mono, Courier Prime |

## Functional requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FC-FR-01 | The 100 fonts in the list are selectable in Appearance → Font, plus System default | Must |
| FC-FR-02 | Search by name and filter by category; the current font is shown first and marked | Must |
| FC-FR-03 | Previews load only for cards in view; opening Appearance loads no font file by itself | Must |
| FC-FR-04 | Display and Handwriting fonts apply to headings only (D-43-4), and the picker says so | Must |
| FC-FR-05 | The choice is saved to the account and follows the user to every device (FR-39.6) | Must |
| FC-FR-06 | Backend enum; the frontend catalogue and backend enum are the same set (test) | Must |
| FC-FR-07 | The appearance quick menu keeps a short list (System default and the 7 original fonts) and a "More fonts…" link to Appearance | Should |

## Non-functional requirements

| ID | Requirement |
| --- | --- |
| FC-NFR-01 | No request to a third-party font host; all font files come from the app's own origin |
| FC-NFR-02 | A user on System default downloads no font file on any page |
| FC-NFR-03 | Picking a font downloads only that font (variable: one file per subset in use; static: the Latin 400 to 700 files) |
| FC-NFR-04 | Khmer text renders in Noto Sans Khmer with every font |
| FC-NFR-05 | The font list scrolls smoothly with 100 cards (only visible previews load) |
| FC-NFR-06 | New interface text has Khmer drafts in `km-review-v43.csv` |

## Implementation phases

| Phase | Content |
| --- | --- |
| 1 | Catalogue, npm packages, loader, backend enum, catalogue and enum tests |
| 2 | Heading-only rule for Display and Handwriting (`--font-heading`, MUI headings) |
| 3 | Picker with search, category chips and lazy previews; quick menu "More fonts…" |
| 4 | User guide, CHANGELOG, `UAT_V43.md`, `km-review-v43.csv` |

## Acceptance criteria

| ID | Criterion |
| --- | --- |
| FCC-01 | Appearance → Font offers System default plus 100 fonts in five categories; search "gar" finds EB Garamond and Cormorant Garamond |
| FCC-02 | Picking Lora changes all text to Lora and survives sign-out and sign-in on another browser |
| FCC-03 | Picking Pacifico changes headings only; body text and tables stay in System default |
| FCC-04 | Opening Appearance downloads no font until cards scroll into view; System default users download none anywhere |
| FCC-05 | Khmer text keeps Noto Sans Khmer with any font |
| FCC-06 | Backend and frontend builds and tests pass |

## Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-43-1 | Offer a separate "Heading font" setting so body and headings can differ for every category? | Not now. Display and Handwriting are headings-only by rule; revisit if users ask |
| Q-43-2 | Load all subsets (Cyrillic, Greek, Vietnamese) for static fonts? | No. Latin only; the app's languages are English and Khmer, and Khmer has its own face |
