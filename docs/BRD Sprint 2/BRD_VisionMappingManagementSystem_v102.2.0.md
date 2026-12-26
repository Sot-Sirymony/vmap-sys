# Business Requirements Document

> **Document note:** BRD **V102.2.0** for the Vision Mapping Management System (VMS). It extends
> [BRD V102.1.0](BRD_VisionMappingManagementSystem_v102.1.0.md), which extends
> [BRD V102.0.0](BRD_VisionMappingManagementSystem_v102.0.0.md) and the consolidated baseline,
> [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md). Everything in those
> documents and in later versions stays in force unless a requirement below changes it. V102.2 adds a theme named
> **Orbit** to Appearance. It does not remove a feature, a field or any data, and nobody's look changes until they
> choose Orbit.
>
> **Source:** the product owner's request of 26 Dec 2026: "write BRD V102.2, please add appearance add on theme name:
> Orbit", with two files as the sample prototype, `VisionMap-Orbit.html` and `VisionMap-Orbit.css`, and this list:
> dark navy hero banner with abstract blue and cyan waves; compact sidebar with a dark active selection; two-column
> dashboard for weekly reminders and Daily Log; modern typography; electric blue buttons; minimal task tables with
> colour-coded status badges; responsive layout for desktop, tablet and phone.
>
> **How the request was read:** Orbit is one more option beside today's themes, not a replacement and not the new
> default. The prototype's "dashboard" is the **Today** page. The request's table also names "Indigo" and "Grove";
> neither exists in VMS and neither is part of this document. Points the prototype does not settle are decisions in
> section 5.3. Statements not taken from the request, the prototype or the code are marked **Assumption**.
>
> **Checked against** `main` at `4c2e488`, by reading the code and `DESIGN.md`, and by rendering the prototype at
> 1,280, 900 and 390 px wide. The running app was not used.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v102.2.0 · **Status:** Decisions D-102.2-1 to D-102.2-7 answered by
> the product owner (each with option A, 26 Dec 2026); **built** (all three phases, 26 Dec 2026); Khmer review and UAT (`docs/UAT_V102.2.md`) to do ·
> **Date:** 26 Dec 2026

---

## 1. Executive Summary

A person opens **Settings → Appearance → Theme and mode**, picks **Orbit**, and VMS takes on a modern, premium,
technology look: a navy banner with blue and cyan waves on Today, a dark mark for the current page in the sidebar,
electric blue buttons, rounded cards and quiet tables. Picking another theme takes it away again.

The work is more than a colour change. A theme in VMS today is only a **mode and an accent**. Orbit also changes shape
and layout, so it needs a new **interface style** behind the theme card (D-102.2-1).

### Sample prototype

Copies of the supplied prototype with sample names and tasks in place of personal ones:

| Desktop, 1,280 px | Phone, 390 px |
|---|---|
| ![Orbit on a desktop](assets/v102.2/orbit-desktop.png) | ![Orbit on a phone](assets/v102.2/orbit-phone.png) |

The prototype is a **picture of the look**, not a specification of the screen. It is a single static Today page. Where
it differs from this document or from what VMS does today, this document and VMS win.

## 2. Project Background

### 2.1 Today (checked in the code)

| Area | Found |
|---|---|
| Theme cards | Eight presets (`themePresets`): Fluent System, Fluent Light, Fluent Dark, Ocean, Forest, Slate, Midnight, Stitch. Each sets **only** mode and accent. "Custom" shows when none matches |
| Interface style | Four: Modern (default), Classic, Liquid Glass, Tracker. A style changes shape and density; Tracker also has its own neutral colours and fonts |
| Storage | `theme_preset` VARCHAR(40) and `interface_style` VARCHAR(20) on `app_users`, saved per account (FR-39). No database rule limits their values |
| Unknown style | The web app shows Modern for a stored style it does not know |
| Accessibility settings | High contrast, reduce motion, text size and density work with every theme |
| Design rules | `DESIGN.md`: one blue accent; no gradients, glows or illustrations; no capital-letter labels; primary tint marks the current page in every style; one solid button per page; text at least 12 px (13 px Khmer); 44 px buttons on a phone |

### 2.2 Where the prototype differs from the rules (measured or seen)

| # | Finding | Answered by |
|---|---|---|
| F-1 | The banner is a gradient illustration. `DESIGN.md` forbids both | D-102.2-3 |
| F-2 | The current page is dark navy. `DESIGN.md` and V77 use the primary tint | D-102.2-4 |
| F-3 | Table heads and sidebar group names are in capitals with letter spacing | D-102.2-5 |
| F-4 | Text of 10 and 11 px | D-102.2-5 |
| F-5 | At 390 px every one of the 21 visible buttons is lower than 44 px | BR-102.2-4 |
| F-6 | At 390 px the task table is cut at the right edge, and the round coach button covers "Mark as read" | FR-102.2-17, FR-102.2-18 |
| F-7 | Three controls use the solid button style | FR-102.2-10 |
| F-8 | The prototype has light colours only | D-102.2-2 |
| F-9 | The two cards show reminders open above **Your day**. Since V86 VMS folds them into one line under Focus **on a phone** (on a computer they show open) | D-102.2-7 |
| F-10 | The prototype leaves out parts of Today: Focus, the week's top three, Close the day, "Customise Today" wording | BR-102.2-2 |

White text on the electric blue has a contrast of 5.7 : 1, white on the navy selection 16 : 1, and muted text on the
page 5.1 : 1. All pass 4.5 : 1.

### 2.3 Problems addressed

| # | Problem |
|---|---|
| P-1 | Every theme in VMS looks the same apart from mode and accent colour |
| P-2 | The product owner wants a premium, technology-focused look to offer |

Both are **Assumptions** drawn from the request, which names a design and no user problem.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-102.2-1 | A person turns Orbit on in one press | One press on the Orbit card changes the whole signed-in app, with no reload |
| BO-102.2-2 | The choice lasts | Same after refresh, sign-out and sign-in, and on a second device |
| BO-102.2-3 | Nothing is lost by choosing it | Every action and figure available in Modern is available in Orbit |
| BO-102.2-4 | It is as usable as Modern | The existing contrast, keyboard, phone and Khmer checks pass in Orbit |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The **Orbit** card in Theme and mode, and the Orbit interface style behind it.
- Colours, shape, buttons, sidebar, cards, tables and status chips in Orbit, on every signed-in page.
- The banner and the two-card row on **Today**.
- Desktop, tablet and phone; English and Khmer.

**Out of scope**

- "Indigo", "Grove" and any other new theme.
- Making Orbit the default, or moving any account to it.
- New data, figures or features on Today, and changes to menu items or their order.
- A banner on pages other than Today.
- Sign-in, shared plan links, emails, PDF and Excel files.
- A redesign of the header: the prototype's header controls are those VMS already has.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-102.2-1 | `ORBIT` as a theme preset and interface style, in the server, the web app and the API description |
| DL-102.2-2 | Orbit colour and shape values in the one token source (`design/tokens.ts`) |
| DL-102.2-3 | The Today banner, its wave artwork and the two-card row |
| DL-102.2-4 | An Orbit section in `DESIGN.md` |
| DL-102.2-5 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v102.2.csv`), `docs/UAT_V102.2.md` |

## 5. Assumptions & Constraints

### 5.1 Assumptions

- "Orbit" is a product name and is written the same in English and Khmer. Its description line is translated.
- The waves may be drawn again as the app's own artwork from the prototype's SVG, which carries no third-party mark.
- The banner's four numbers can be counted from what Today already loads.

### 5.2 Constraints

- The stack does not change. No new library. No image or font is fetched from another site.
- No database migration is needed: both columns hold the new value.
- No colour or font size is written into a component; values come from tokens (existing CI checks).
- Existing API calls go on working (API version 1).
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-102.2-1 | What is Orbit? | **A.** A theme card that sets an Orbit interface style, Light mode and the Orbit blue. **B.** A theme card with colours only: no banner, no new sidebar or layout. **C.** Only a fifth interface style, no theme card. | **A**: the request says "theme" and describes shape and layout | **A** (recommended; chosen by the product owner) |
| D-102.2-2 | Dark mode | **A.** Orbit has a light and a dark set; Mode still works. **B.** Orbit is light only, and Mode is off while it is on. | **A**: a person who works in dark keeps it | **A** (recommended; chosen by the product owner) |
| D-102.2-3 | The wave banner | **A.** On Today, in Orbit only, decorative; `DESIGN.md` records the exception. **B.** Flat navy without waves. | **A**: it is the heart of the design | **A** (recommended; chosen by the product owner) |
| D-102.2-4 | Current page in the sidebar | **A.** Dark navy in Orbit only, recorded as an exception. **B.** Primary tint, as in every other style. | **A**: the request asks for it | **A** (recommended; chosen by the product owner) |
| D-102.2-5 | Capitals and small text | **A.** Keep VMS rules: sentence case, the existing type sizes, the person's chosen font; one larger title size for the banner. **B.** As drawn: capitals, 10 px, Inter. | **A**: Khmer has no capitals, and 10 px is hard to read | **A** (recommended; chosen by the product owner) |
| D-102.2-6 | Leaving Orbit by picking another theme | **A.** The style goes back to Modern. **B.** The style that was there before Orbit comes back. **C.** Orbit's shape stays and only colours change. | **A**: simple and predictable; other styles are one press away | **A** (recommended; chosen by the product owner) |
| D-102.2-7 | Reminders and Daily Log on Today | **A.** In Orbit, open in two cards above **Your day**; other styles keep the V86 fold. **B.** Keep the fold in Orbit too. | **A**: the request asks for the two columns | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

The requirements are written for option A of every decision.

### 6.1 WP1 Choosing Orbit

| ID | Requirement |
|---|---|
| FR-102.2-01 | **Theme and mode** shows a card **Orbit** with the line "Navy and electric blue" and a swatch of the Orbit blue, after the existing cards. |
| FR-102.2-02 | Pressing it sets preset Orbit, interface style Orbit and mode Light, and saves them to the account. The preview on the page changes at once. |
| FR-102.2-03 | **Interface style** also lists **Orbit**, so a person can keep the Orbit shape and choose Dark or System mode. |
| FR-102.2-04 | The Orbit card shows as selected only while the style is Orbit and the mode is Light. With the Orbit style in another mode, the theme shows as "Custom". |
| FR-102.2-05 | With the Orbit style, pressing another theme card sets the style to Modern, and the message offers **Undo** (D-102.2-6). |
| FR-102.2-06 | While the style is Orbit, the accent is the Orbit blue. The accent and background choices are kept, are shown as not in use with the reason, and come back with another style. |
| FR-102.2-07 | Text size, density, font, high contrast, reduce motion and a background image keep working. |

### 6.2 WP2 The look, on every signed-in page

| Part | Value in Orbit (light) |
|---|---|
| Page | `#F5F6FA`; surfaces white; lines `#E6E9EF`; text `#151828`; muted `#60697C` |
| Blue | Buttons `#2754F7`, hover `#173DD4`; links `#244FED`; tint `#EAF0FF` |
| Current page | `#182039` with white text and a light blue icon `#9DBBFF` |
| Cards | 18 px corners, a thin line and a very soft shadow |
| Buttons and fields | Buttons fully round as in V105; fields 10 px corners |
| Banner | Navy `#10152C` with blue, cyan and violet waves |

| ID | Requirement |
|---|---|
| FR-102.2-08 | All values above, and their dark counterparts, are tokens in the one token source. |
| FR-102.2-09 | The dark set keeps the navy character, gives text at least 4.5 : 1 on every surface, and marks the current page so that it stands out from the sidebar by more than colour of the text. |
| FR-102.2-10 | The solid blue button stays the **one** main action of a page (V78). Other actions are outline or text buttons. |
| FR-102.2-11 | The sidebar is compact: the same items, groups and order as today, with 9 px of space above and below each row on a computer. |
| FR-102.2-12 | Tables have rows parted by thin lines, a soft head and no coloured rows. Status shows as a **word** on a tint of its meaning family, with the same meanings as today (BRD 25). Priority colours do not change. |

### 6.3 WP3 Today

| ID | Requirement |
|---|---|
| FR-102.2-13 | The top of Today is the banner: the title, the date, the counts **to do**, **late**, **done today** and **waiting**, the button for more options and the **Tomorrow** button. |
| FR-102.2-14 | The counts agree with the groups under **Your day** and change with them at once. Hidden items (V102.1) are not counted here, because they are not listed. A count is a word and a number; the dot beside it adds nothing that the word does not say. |
| FR-102.2-15 | The waves are decoration: hidden from screen readers, never behind text without a navy wash over them, and not moving. In high contrast the banner is flat, with no waves. A background image does not show inside the banner. |
| FR-102.2-16 | Under the banner, two cards side by side: **reminders** (the notices of today, each with its action and "Hide for today") and **Daily Log**. When one has nothing to show, the other takes the full width; when both have nothing, the row is not there. |

### 6.4 WP4 Desktop, tablet and phone

| ID | Requirement |
|---|---|
| FR-102.2-17 | The two cards are side by side only when the content area has room for both (about 900 px); otherwise they are stacked. The sidebar and the bottom bar change over at the same widths as today. |
| FR-102.2-18 | On a phone there is no sideways page scroll; a task's time and status stand under its title; the banner counts stay in one row or wrap without overlap; and no floating button covers a control at the end of the scroll. |
| FR-102.2-19 | Every part of FR-102.2-13 to FR-102.2-16 works in Khmer at 390 px. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-102.2-01 | Contrast: 4.5 : 1 for text, 3 : 1 for focus rings and control edges, in light, dark and high contrast. |
| NFR-102.2-02 | Every control is reached by keyboard and has a visible focus ring, on the navy banner too. |
| NFR-102.2-03 | The artwork adds at most 30 KB to the first load, and only Orbit draws it. The banner causes no visible jump when data arrives. |
| NFR-102.2-04 | Changing style needs no reload, and typed text is not lost. |
| NFR-102.2-05 | Motion follows `DESIGN.md`; reduce motion is honoured. |

## 8. Business Rules

| ID | Rule |
|---|---|
| BR-102.2-1 | Orbit is chosen by the person. No account is moved to it, and no default changes. |
| BR-102.2-2 | A theme changes how VMS looks, never what a person can do or see. Every part of Today stays, including those the prototype leaves out. |
| BR-102.2-3 | Appearance is saved per account and nobody else can change it. |
| BR-102.2-4 | Text is at least 12 px (13 px in Khmer) and buttons at least 32 px on a computer and 44 px on a phone. |

## 9. Dependencies & Risks

| # | Item | Effect | Answer |
|---|---|---|---|
| R-1 | An older server cannot read `ORBIT` once it is stored | After a rollback, requests for that account can fail | Release the server that knows the value first; a rollback also sets `ORBIT` back to the Modern style |
| R-2 | A fifth style and its dark set add combinations to test | Visual faults go unseen | Add Orbit to the token, contrast and end-to-end look tests |
| R-3 | Exceptions to `DESIGN.md` spread to other styles | The calm design erodes | Each exception applies to Orbit only and is written in `DESIGN.md`; tests check that Modern is unchanged |
| R-4 | Today's layout is shared with all styles | A change for Orbit breaks another style | Keep the Orbit layout behind the style and run Today's tests in Modern and Orbit |
| R-5 | The API description and connector baselines list the allowed values | CI fails | Regenerate `openapi.json` and the upgrade baselines |

**Depends on:** nothing that is not on `main`. V102.1 (Show and hide) is built and FR-102.2-14 follows it.

## 10. Acceptance Criteria

| ID | Given / When / Then |
|---|---|
| AC-1 | Given any theme, when the person presses **Orbit**, then the app is in the Orbit style, light, and the card is selected. |
| AC-2 | Given Orbit, when the person signs out and in on another device, then it is still Orbit. |
| AC-3 | Given Orbit, when the person presses **Ocean**, then the style is Modern, the mode Light and the accent teal; **Undo** brings Orbit back. |
| AC-4 | Given Orbit, when the person chooses **Dark** mode, then the Orbit dark set shows and the theme reads "Custom". |
| AC-5 | Given 1 task to do and 1 waiting, when the person ticks the waiting one, then **waiting** falls by 1 and **done today** rises by 1. |
| AC-6 | Given no reminders, when Today opens, then Daily Log takes the full width. |
| AC-7 | Given 390 px, when Today opens in English and in Khmer, then nothing scrolls sideways and every button is at least 44 px high. |
| AC-8 | Given high contrast, then the banner has no waves and contrast passes. |
| AC-9 | Given an account that never chose Orbit, then every page looks as before. |

**Delivery, if approved:** phase 1, the theme card, the style, colours and shape (FR-01 to FR-12); phase 2, the Today
banner and cards (FR-13 to FR-16); phase 3, phone, Khmer, dark, tests and documents.
