# Business Requirements Document

> **Document note:** BRD **V102.3.0** for the Vision Mapping Management System (VMS). It extends
> [BRD V102.2.0](BRD_VisionMappingManagementSystem_v102.2.0.md) and the consolidated baseline,
> [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md). Everything in those
> documents and in later versions stays in force unless a requirement below changes it. V102.3 adds a theme named
> **Liquid Glass — Premium** to Appearance. It does not remove a feature, a field or any data, and nobody's look changes
> until they choose it.
>
> **Source:** the product owner's request of 26 Dec 2026: "write BRD V102.3, please add appearance add on theme name:
> Liquid Glass — Premium", with two files as the sample prototype, `VisionMap-LiquidGlass.html` and
> `VisionMap-LiquidGlass.css`, a list of design highlights, a table of settings (Transparency, Display density, Sample
> data, Preferences) and a recommended configuration: Light, Glass, Standard density, Sapphire Blue, 24 px corners,
> 24 px blur.
>
> **How the request was read:** one more theme beside today's, not a replacement and not the default. The request's
> table compares it with **Modern** and **Classic**, which are interface styles. Statements not taken from the request,
> the prototype or the code are marked **Assumption**.
>
> **Checked against** `main`, by reading the code and by rendering the prototype at 1,440, 1,280, 900, 390 and 320 px.
> The running app was not used.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v102.3.0 · **Status:** Decisions D-102.3-1 to D-102.3-8 answered by
> the product owner (each with option A, 26 Dec 2026); **built** (all three phases, 26 Dec 2026); Khmer review, UAT (`docs/UAT_V102.3.md`) and the phone scrolling speed (NFR-102.3-02) to do · **Date:** 26 Dec 2026

---

## 1. Executive Summary

A person opens **Settings → Appearance**, picks **Liquid Glass — Premium**, and VMS becomes light and fluid: a soft
blue, cyan and lavender background, frosted cards, a floating rounded sidebar, a pill-shaped header and glossy blue
buttons. A **Solid** choice removes the translucency for easier reading.

VMS **already has an interface style named Liquid Glass**. It frosts only floating layers (sidebar, header, menus,
dialogs) and has no gradient background. The Premium theme goes further: it frosts content cards and tables too. So it
needs its own style, and the existing one stays as it is (D-102.3-1).

### Sample prototype

Copies of the supplied prototype with sample names and tasks in place of personal ones:
[interactive prototype](assets/v102.3/VisionMap-LiquidGlass.html) (download and open in a browser; its stylesheet is
inside the file and is the same as the supplied `.css`).

| Desktop, 1,440 px, Glass | Phone, 390 px |
|---|---|
| ![Desktop](assets/v102.3/glass-premium-desktop.png) | ![Phone](assets/v102.3/glass-premium-phone.png) |

| Solid and Compact, 13 sample rows |
|---|
| ![Solid and Compact](assets/v102.3/glass-premium-solid-compact.png) |

The prototype is a **picture of the look**, not a specification of the screen. It is a static Today page. Where it
differs from this document or from what VMS does today, this document and VMS win.

## 2. Project Background

### 2.1 Today (checked in the code)

| Area | Found |
|---|---|
| Theme cards | `themePresets`, including **Orbit**, which also sets an interface style |
| Interface styles | Modern (default), Classic, Liquid Glass, Tracker, Orbit |
| Existing Liquid Glass | Translucent floating layers only (D-26-3), 18 px cards, 20 px blur, light and dark |
| Solid fallback | Liquid Glass turns solid in high contrast, when the system asks for more contrast or less transparency, or when the browser cannot blur (D-26-6). A person cannot turn it solid by choice |
| Storage | `theme_preset` VARCHAR(40) and `interface_style` VARCHAR(20) on `app_users`. Density is saved per account too |

### 2.2 What the prototype does (measured)

| # | Finding | Answered by |
|---|---|---|
| F-1 | No sideways page scroll at any of the five widths | Keep (FR-102.3-14) |
| F-2 | Glass/Solid and Density are remembered after a reload. **Show sample rows** is not | D-102.3-4, D-102.3-7 |
| F-3 | Sample rows bring the table from 1 to 13 rows. Table headings stay in place inside a box that scrolls | FR-102.3-11 |
| F-4 | At 390 px all 24 visible buttons are lower than 44 px, and 23 are lower than 32 px | BR-102.3-4 |
| F-5 | Text as small as 10 px; table headings and menu group names are in capitals | D-102.3-8 |
| F-6 | On a phone the round coach button can lie over a row's action while scrolling | FR-102.3-14 |
| F-7 | Text visible on the first screen at 1,440, 900 and 390 px measured at least 4.5 : 1 in Glass (sampled from the rendered pixels). Hover, focus, lower parts of the page and other backgrounds were not measured | NFR-102.3-01 |
| F-8 | White text on the lightest end of the blue button gradient (`#3478F4`) is about 4.1 : 1 | FR-102.3-09 |
| F-9 | Light colours only | D-102.3-3 |
| F-10 | Sapphire Blue, 24 px corners and 24 px blur are fixed values; the prototype has no control for them. Cards use 18 px corners on a phone | D-102.3-6 |
| F-11 | Frosted content cards, gradients and a gradient button go beyond D-26-3 and `DESIGN.md` | D-102.3-2 |

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-102.3-1 | The theme is turned on in one press | The whole signed-in app changes with no reload |
| BO-102.3-2 | The choice lasts | Same after sign-out and on a second device |
| BO-102.3-3 | Reading stays easy | Contrast passes in Glass and Solid, light and dark, over any part of the background |
| BO-102.3-4 | Nothing is lost | Every action and figure available in Modern is available here |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The theme card and a new interface style behind it.
- Background, frosted surfaces, sidebar, header, buttons, tables and status chips on every signed-in page.
- A **Transparency** choice: Glass or Solid.
- Desktop, tablet and phone; English and Khmer.

**Out of scope**

- Changing the existing Liquid Glass style or any other style, or any default.
- A new layout or new content on Today.
- Sample data in the app.
- Settings for accent colour, corner radius or blur strength.
- Sign-in, shared plan links, emails, PDF and Excel files.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-102.3-1 | The preset and style `LIQUID_GLASS_PREMIUM` in the server, web app and API description |
| DL-102.3-2 | Its light and dark values in `design/tokens.ts` |
| DL-102.3-3 | The Transparency setting, with one database migration |
| DL-102.3-4 | A section in `DESIGN.md` for the style and its exceptions |
| DL-102.3-5 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v102.3.csv`), `docs/UAT_V102.3.md` |

## 5. Assumptions & Constraints

### 5.1 Assumptions

- The problem behind the request is that the product owner wants a more premium look; the request names no user problem.
- "Liquid Glass — Premium" is a product name, written the same in English and Khmer. Its description is translated.
- The background can be drawn as the app's own artwork after the prototype's.

### 5.2 Constraints

- No new library. No image or font is fetched from another site.
- No colour or size is written into a component; values come from tokens.
- Existing API calls go on working.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-102.3-1 | What is the Premium theme? | **A.** A new theme card and a new style; today's Liquid Glass stays. **B.** Today's Liquid Glass is redrawn as the Premium look, so people who use it see it change. | **A**: nobody's look changes without their choice | **A** (recommended; chosen by the product owner) |
| D-102.3-2 | Frosted content and gradients | **A.** Allowed in this style only, recorded in `DESIGN.md`. **B.** Frost floating layers only, cards stay solid. | **A**: it is the heart of the design | **A** (recommended; chosen by the product owner) |
| D-102.3-3 | Dark mode | **A.** Light and dark sets; Light is what the card picks. **B.** Light only. | **A**: a person who works in dark keeps it | **A** (recommended; chosen by the product owner) |
| D-102.3-4 | Where is Glass or Solid saved? | **A.** On the account, like other appearance choices. **B.** In the browser only, as the prototype does. | **A**: it follows the person, as Appearance does today | **A** (recommended; chosen by the product owner) |
| D-102.3-5 | "Standard" density | **A.** It is VMS's existing **Comfortable**; Compact stays. The theme does not change the person's density. **B.** The card also sets Comfortable. | **A**: density is a reading preference | **A** (recommended; chosen by the product owner) |
| D-102.3-6 | Sapphire Blue, 24 px, 24 px | **A.** Fixed parts of the theme. **B.** Adjustable settings. | **A**: fewer settings and fewer contrast cases | **A** (recommended; chosen by the product owner) |
| D-102.3-7 | Density, Glass/Solid and sample rows at the top of Today | **A.** Not built there: settings live in Appearance; sample rows are for the prototype only. **B.** Build the two settings on Today too. | **A**: Today is for the day's work | **A** (recommended; chosen by the product owner) |
| D-102.3-8 | Capitals and 10 px text | **A.** Keep VMS rules: sentence case, existing sizes, the person's font. **B.** As drawn. | **A**: Khmer has no capitals, and 10 px is hard to read | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

The requirements are written for option A of every decision, which the product owner chose.

### 6.1 Choosing the theme

| ID | Requirement |
|---|---|
| FR-102.3-01 | Theme and mode shows a card **Liquid Glass — Premium** with the line "Light, fluid and translucent" and its swatch, after the existing cards. |
| FR-102.3-02 | Pressing it sets the preset, the style and Light mode, and saves them to the account. |
| FR-102.3-03 | Interface style also lists it, so its shape can be used with Dark or System mode. The theme then reads "Custom". |
| FR-102.3-04 | Picking another theme card from this style sets the style to Modern and offers **Undo**, as for Orbit. |
| FR-102.3-05 | The accent is Sapphire Blue while the style is on. The person's accent is kept and comes back with another style. |
| FR-102.3-06 | With the style on, Appearance shows **Transparency: Glass / Solid**, Glass by default. Solid gives opaque surfaces, no blur and a flat background. |
| FR-102.3-07 | The surfaces are solid whatever the choice in the D-26-6 cases (section 2.1), and Appearance says why. |

### 6.2 The look

| ID | Requirement |
|---|---|
| FR-102.3-08 | Background of sky blue, cyan and lavender, fixed while the page scrolls and not moving. A person's own background image replaces it. |
| FR-102.3-09 | Primary buttons are blue with a soft inner highlight, pill-shaped, with white text at least 4.5 : 1 over the whole gradient. One solid button per page. |
| FR-102.3-10 | Cards and sidebar have 24 px corners and 24 px blur (18 px corners on a phone); the sidebar floats with a gap around it; the header is a rounded glass bar. Menu items and their order do not change. |
| FR-102.3-11 | Tables have a near-opaque head that stays visible while rows scroll, thin row lines and a readable hover and selection. Status shows as a word on a tint. |
| FR-102.3-12 | Menus and dialogs are dense enough that text behind them cannot be read through. |

### 6.3 Desktop, tablet and phone

| ID | Requirement |
|---|---|
| FR-102.3-13 | The sidebar and bottom bar change over at the same widths as today. |
| FR-102.3-14 | No sideways page scroll; table rows stack on a phone; no floating button covers a control at the end of the scroll. |
| FR-102.3-15 | Every part works in Khmer at 390 px. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-102.3-01 | Contrast 4.5 : 1 for text and 3 : 1 for focus rings and control edges, in Glass and Solid, light and dark, measured against the darkest and lightest background behind each surface. |
| NFR-102.3-02 | Scrolling a list of 100 tasks stays smooth on a mid-range phone. If it does not, rows and nested layers lose their blur first. **Assumption:** to be measured while building. |
| NFR-102.3-03 | The background artwork adds at most 30 KB and only this style loads it. |
| NFR-102.3-04 | Changing style or transparency needs no reload and keeps typed text. |
| NFR-102.3-05 | Every control keeps a visible focus ring; reduce motion is honoured. |

## 8. Business Rules

| ID | Rule |
|---|---|
| BR-102.3-1 | The person chooses the theme. No account is moved to it. |
| BR-102.3-2 | A theme changes how VMS looks, never what a person can do or see. |
| BR-102.3-3 | A system request for less transparency or more contrast wins over the Glass choice. |
| BR-102.3-4 | Text is at least 12 px (13 px in Khmer); buttons at least 32 px on a computer and 44 px on a phone. |

## 9. Dependencies & Risks

| # | Item | Effect | Answer |
|---|---|---|---|
| R-1 | An older server cannot read the new value | Requests can fail after a rollback | Release the server first; a rollback sets the value back to Modern |
| R-2 | Two themes with "Liquid Glass" in the name | People confuse them | The card says "Premium" and has its own description and swatch |
| R-3 | Blur on many surfaces is costly | Slow scrolling, battery use | NFR-102.3-02 and Solid |
| R-4 | A sixth style adds test combinations | Faults go unseen | Add it to token, contrast and end-to-end look tests |
| R-5 | API description and connector baselines list allowed values | CI fails | Regenerate them |
| R-6 | Another branch takes the next migration number | Merge fails | Check `main` just before merging |

## 10. Acceptance Criteria

| ID | Given / When / Then |
|---|---|
| AC-1 | Given any theme, when the person presses **Liquid Glass — Premium**, then the app shows it in Light and the card is selected. |
| AC-2 | Given the theme with **Solid**, when the person signs in on another device, then it is still the theme, solid. |
| AC-3 | Given Glass, when the system asks for reduced transparency, then the surfaces are solid and Appearance says why. |
| AC-4 | Given the theme, when the person presses **Ocean** and then **Undo**, then the theme is back. |
| AC-5 | Given 390 px in English and in Khmer, then nothing scrolls sideways and every button is at least 44 px high. |
| AC-6 | Given an account that never chose it, then every page, today's Liquid Glass included, looks as before. |

**Delivery, once building is approved:** phase 1, theme card, style, colours and shape; phase 2, Transparency and its migration;
phase 3, phone, Khmer, dark, speed, tests and documents.
