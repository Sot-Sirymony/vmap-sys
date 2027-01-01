---
# gstack: design-md-format=spec
name: Vision Map
description: A quiet planning instrument; plain type, one blue that means "do this", and space instead of boxes, so the next step is always obvious.
colors:
  primary: "#2855D9"
  primary-hover: "#1944BF"
  on-primary: "#FFFFFF"
  primary-tint: "#EEF3FF"
  canvas: "#F6F7F9"
  surface: "#FFFFFF"
  text: "#1B1F24"
  text-muted: "#57606A"
  line: "#E5E7EB"
  line-soft: "#EEF0F3"
  success: "#0E6B0E"
  success-tint: "#E6F3E6"
  warning: "#7A4100"
  warning-tint: "#FFF5CC"
  error: "#B4262A"
  error-tint: "#FDECEC"
  dark-primary: "#4FA3F0"
  dark-canvas: "#0E1014"
  dark-surface: "#171A1F"
  dark-text: "#E8EAED"
  dark-text-muted: "#A8B0BA"
  dark-line: "#2A2F37"
  dark-success: "#6CC46C"
  dark-warning: "#E8B04A"
  dark-error: "#F08080"
typography:
  display:
    fontFamily: Nunito Sans Variable
    fontWeight: 800
    fontSize: 1.75rem
    lineHeight: 1.2
    letterSpacing: -0.01em
  title:
    fontFamily: Nunito Sans Variable
    fontWeight: 700
    fontSize: 1.25rem
    lineHeight: 1.3
  body:
    fontFamily: Nunito Sans Variable
    fontWeight: 400
    fontSize: 1rem
    lineHeight: 1.5
  body-khmer:
    fontFamily: Noto Sans Khmer Variable
    fontWeight: 400
    fontSize: 1rem
    lineHeight: 1.7
  label:
    fontFamily: Nunito Sans Variable
    fontWeight: 700
    fontSize: 0.8125rem
    letterSpacing: 0
  meta:
    fontFamily: Nunito Sans Variable
    fontWeight: 400
    fontSize: 0.8125rem
rounded:
  sm: 4px
  md: 8px
  lg: 12px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: 10px
    minHeight: 41px
    minHeightPhone: 44px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-outline:
    borderColor: "{colors.line}"
    textColor: "{colors.text}"
    rounded: 10px
  button-text:
    textColor: "{colors.primary}"
  input:
    borderColor: "{colors.line}"
    rounded: "{rounded.md}"
    minHeight: 44px
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
  next-step:
    backgroundColor: "{colors.primary-tint}"
    rounded: "{rounded.lg}"
  chip:
    rounded: 8px
  nav-link-current:
    backgroundColor: "{colors.primary-tint}"
    textColor: "{colors.primary}"
---

# Vision Map

## Overview

**Creative North Star:** A quiet instrument. The dream can be big; the screen is calm, and it points at one thing to do next.
**Product context:** A planning app that turns dreams into vision areas, goals, steps and daily tasks, then tracks blockers, helpers, partners and reviews. Users are individuals and coaches with cohorts, in English and Khmer. Most work happens at a desk; daily check-ins happen on phones.
**Mode per surface:** Operate everywhere in the signed-in app (Today, Dashboard, Tasks, Vision Map, Obstacles). Read for guides and reports. Sign-in is the only Persuade surface, and it stays as plain as the app.
**Reference sites:** none; built from the app's own code and a design review on 2026-12-18.
**Key characteristics:**
- The next step is the one blue thing on the screen.
- Neutral greys everywhere else; colour appears only to say "do this" or to describe a state.
- One type family, in two scripts, with clear size steps.
- Sections are separated by space and thin lines, not by stacked white boxes.
- Nothing decorative: no emoji, gradients, glows or illustrations.

## Colors

**Strategy:** Restrained. Blue is the only accent and it means "act". Green, amber and red describe state (done, waiting or late, blocked or overdue) and appear only on labels, dates and notices, never as row backgrounds or side stripes. The only colours that are not states are the moonshot violet, the vision area dots and the priority scale, each kept to a small mark or chip (D-105-5); there are no other exceptions than the assistant's icon (see Assistant, D-132-6).
**Light or dark:** Light by default, because most use is desk work in daylight and quick phone check-ins. Dark is offered, not pushed.
Neutrals are cool greys, matched to the blue so they never look warm next to it. The primary tint marks the current next step and the current page in the sidebar; nothing else uses it. In dark mode, surfaces get lighter as they rise (canvas, then surface) instead of inverting, text is off-white rather than pure white, and the blue is lighter and softer so it holds contrast without glowing. Muted text keeps at least 4.5:1 on every surface it sits on.

## Typography

Nunito Sans carries every Latin role and Noto Sans Khmer carries Khmer; both are already self-hosted through Fontsource (OFL-1.1) with `font-display: swap`. Nunito's rounded terminals keep the tool friendly without being playful, and its figures are equal-width by default, so number columns line up without a monospace face. Khmer gets line-height 1.7 (titles 1.4 to 1.6), because its stacked vowels and subscripts collide at Latin spacing. Scale: page title 28px heavy, section title 20px, body 16px, labels and metadata 13px. Labels, status words and priority words are sentence case with no letter-spacing ("In progress", "High"; D-105-4): Khmer has no capitals, and both languages should look like the same product.

Since V77.1 the scale is seven CSS tokens, and no component sets a size of its own (CI checks this): `--font-title-page` 28px/800, `--font-title-panel` 20px/700, `--font-title-card` 16px/700, `--font-body` 16px (Tracker keeps 14px), `--font-body-sm` 14px, `--font-meta` 13px, `--font-caption` 12px. Nothing is smaller than 12px, or 13px in Khmer. Text fields use `--font-input` (16px) so iPhone Safari never zooms. Nunito Sans is the default font for every account; other fonts stay in Appearance, and the Text size setting scales every token at once.

**Icons and logo:** one logo, the brand VM mark, at the sizes in `frontend/src/design/sizes.ts` (`LOGO_SIZE`). Each idea of the method (dream, goal, step, task, obstacle, helper, partner and the others) has one drawing in `concept-icons.tsx`, used wherever that idea appears; generic actions keep lucide. Icons come in four sizes (`ICON_SIZE`): 14px beside small text, 16px in controls, 18px in navigation and rows, 20px in bars, plus 40px for empty states. The full map is in [docs/uxui-icons.md](docs/uxui-icons.md).

## Layout

A left sidebar (232px) and one content column, max width about 1180px, on a 4px spacing unit (8, 16, 24, 32, 48). Below 900px the sidebar becomes the bottom bar. Related things sit 8 to 16px apart, sections 32 to 48px apart, so grouping reads without boxes. Tables scroll sideways inside their own frame on small screens; lists stack their status under the title instead.

## Elevation & Depth

Depth comes from the canvas-to-surface step and 1px lines first. Only floating things (menus, dialogs, drawers, the app frame) get a shadow, always with an offset and soft blur. No zero-offset halos.

## Shapes

Radius has three tiers: 4px for small parts (checkbox corners, table head), 8px for controls (inputs, menu rows), 12px for surfaces (panels, dialogs, the next-step block). Buttons have 10px corners and status and priority chips 8px, in every style (V123); progress bars and filter chips are fully round. A nested element's radius is the outer radius minus the gap.

## Components

- **Buttons:** at most one primary (solid blue) per screen, labelled with the outcome ("Plan my day", "Start this task"). Other actions are outline or text buttons. Buttons have 10px corners, are at least 41px tall on a computer and 44px on a phone, and are 14px semibold Inter unless the person picked a font (V123); they show a hover change within 150ms, move 1px when pressed, have a 3px blue focus ring, and are grey but readable when disabled. A button that leads to a permanent delete is red text with a trash icon. Loading labels end with "…".
- **Next step block:** the primary tint panel at the top of Today (and Dashboard) holding the first undone task, its context, and the single primary button.
- **Lists and tables:** rows separated by soft lines; hover tints the row with the canvas colour. The path to the dream stays on one line and truncates, with the full path in a tooltip. Dates read as time to act ("in 3 days", "130 days overdue") and never wrap.
- **Status chips:** an icon and the state word on a tint: In progress blue, Blocked rose, Completed emerald, Waiting amber (V123). Priority chips are slate, violet, orange and crimson with one to three bars or a triangle. Never colour alone.
- **Filter buttons above a list (V143):** an icon, a label and the count in its own badge, 41px tall (44px on a phone), 10px apart. At rest a card surface with the icon and badge in the tone; when on, a tinted button with a coloured edge and a filled badge. The first one is the total: a count, not a button. Blue is a plain count, amber needs attention, red is late or critical, rose is blocked, green is active or done. In Modern the corners are 12px, a named exception, and the type is Inter with the default accent. They stand beside the page's description where both fit; in a window under 600px they stand on one line that scrolls sideways. The colours are `tagTokens`.
- **Notices:** a tinted strip with a bold first phrase and one sentence. One notice area per page; several messages share it.
- **Inputs:** visible label above, hint below; errors say what is wrong and how to fix it, in red text under the field.
- **Dialogs:** An action started in a dialog shows its error in that dialog; the dialog closes only on success.
- **Empty states:** one sentence on what is missing and a link to where to start. No empty chart axes.

## Do's and Don'ts

- Do keep exactly one primary button on each screen.
- Do put status in words on the chip or date, with colour as a second signal.
- Do test every new screen in Khmer at 390px wide.
- Do separate sections with space and a line before reaching for a card.
- Do write button labels as outcomes, in active voice.
- Don't colour whole table rows or add coloured side stripes for status.
- Don't put a card inside a card, or wrap a whole page section in a card.
- Don't use uppercase, letter-spaced labels, also not in status words or chips.
- Don't use emoji in headings, greetings or buttons.
- Don't add a second accent colour (no violet, magenta or cyan banners).

## Motion

- **Approach:** minimal-functional
- **Easing:** ease-out `cubic-bezier(0.16, 1, 0.3, 1)` to enter and exit, ease-in-out `cubic-bezier(0.65, 0, 0.35, 1)` to move, `linear` if constant; never ease-in on UI
- **Duration:** UI 100-150ms press and hover, 150-250ms controls and popovers, 300ms max; 250-400ms dialogs, drawers, sheets, toasts
- **The one authored moment:** ticking the next step. The done row fades and lifts away in 200ms and the following task moves into the next-step block. With reduced motion, it swaps without movement.

## Loading (BRD 120)

- **Content that is shown is never replaced by a placeholder.** A skeleton (`Loading`) is for the first load only.
- **Reading again** keeps the old content; a thin line (`RefreshLine`) shows after 1 second. With reduced motion it does not move.
- **A button that acts** takes `busy`: a spinner beside its words ("Saving…"), and it cannot be pressed again.
- **A row or card that acts** shows it on itself (its menu button or a small spinner); the others stay usable.
- The screen changes only after the server has answered. If reading again fails, the old content stays with **Try again**.
- A renewed sign-in reloads nothing.

## Today (BRD 131)

Today is a dashboard in every style (D-131-1): head, two columns, Close the day across the bottom. The rules above hold; on Today only, these differ. The product owner approved them on 29 Dec 2026 (D-131-1 to D-131-7).

- **Navy banner in Modern too** (D-131-2), with the Orbit waves on `#121E3A`. Classic, Glass, Tracker and Premium have the same parts without a banner. High contrast draws it flat black.
- **Own values in Modern** (D-131-3): blue `#3056CB`, page `#F4F6FB`, text `#182440`, cards `#FFFFFF` with 17px corners, buttons with 9px corners, Inter with Noto Sans Khmer. Dark has its own set (`todayLook` in `design/tokens.ts`). A chosen accent, background tone or High contrast keeps the app's look; a chosen font keeps that font.
- **Columns.** Two when the page content is at least 900px wide: work about two thirds, practice at least 320px, 16 to 18px apart. Otherwise one column.
- **Five indicators** always, icon, number and word; a press shows that group only, with **Show all groups**.
- **One solid button** (D-131-5): Plan my day until a Focus is saved, Close the day from 17:00; the other is outlined.
- **Rows.** A priority chip with a flag and its word, a red late chip with its words, a blue In progress chip. Never colour alone. No coloured rows.
- **Groups** have an icon, a name and a count, and fold.

## Orbit style (BRD 102.2)

Orbit is an opt-in interface style. The rules above still hold for every other style; inside Orbit only, these differ:

- **Own blue and surfaces.** Buttons `#2754F7`, navy current page `#182039`, page `#F5F6FA`; dark mode has its own set. The saved accent and background are kept for the other styles.
- **One dark banner.** (BRD 131 also gives it to Modern.) Today starts with a navy banner with abstract blue and cyan waves, in both modes. It holds the title (`--font-title-hero`, 36px), date, counts and day actions. It is the only gradient and illustration in the app; text sits on a navy wash, never on a bare wave, and High contrast draws it flat black.
- **Reminders and Daily Log** are cards in Today's practice column (BRD 131 replaces the side-by-side pair).
- **Compact sidebar.** 38px rows on a computer (44px on a phone), dark current page.
- **Shape.** Cards 18px, fields and navigation 10px, buttons fully round.

Still true in Orbit: nothing below 12px (13px Khmer), one primary button, 41px / 44px buttons, status in words.

## Liquid Glass — Premium style (BRD 102.3)

An opt-in interface style. The rules above still hold for every other style; inside this one only, these differ:

- **Own blue and surfaces.** Sapphire `#174EC0`, its own neutrals, light and dark. The saved accent and background are kept.
- **Frosted content.** Cards are translucent (72%) with a 24px blur, over a still sky blue, cyan and lavender gradient.
  Cards inside cards have no blur of their own.
- **Glossy primary button** with a blue gradient; the current page is a filled blue.
- **Shape.** Cards and sidebar 24px (18px on a phone), fields 14px, buttons and header fully round.
- **Solid.** The person's Solid choice, High contrast and the system's transparency or contrast settings remove the
  glass and the gradient.

Still true: 4.5:1 text on any part of the backdrop, one primary button, 32px / 44px controls, status in words.

## Vision Map tree (BRD 122)

The tree of one dream is a table-like workspace: `components/vision-map/VisionMapTree.css`. Its layout is the same in
every interface style; colours, corners and fonts come from the style.

- **Columns:** Plan item, Priority, Due date, Status, Progress, actions. Every level has the same column edges. Widths are
  measured on the tree (container `map`), not on the screen: narrower and without codes under 1040 px, priority and date
  under the title under 840 px, the phone form under 600 px.
- **Two colours mark a level:** the light blue goal row (accent 8% on the card) and the teal step icon
  (`--level-step-edge`, one colour with the Timeline since V124). They are not states and are never used for one. The level is also
  shown by its icon, its indent of 26 px and a thin line, so colour is never the only sign.
- **Progress** is the accent, and green at 100%. Lateness has its own word and never colours the bar.
- **Priority** is a flag with its word. The flag is the priority colour mixed with the text colour, so each has 3:1.
- **Round box = complete a task; square box = select a row.** The two never show together.
- **Quiet until used:** the drag handle, the arrows of the values and Custom show on hover or focus. On a touch screen
  nothing waits for hover.
- **Density:** Standard and Compact, chosen in View for the tree only; the default follows Appearance.
- **Dream card:** the one solid button of the page is **Add goal**.

## Timeline (BRD 124)

The Timeline is a planning calendar beside the tree of BRD 122: `components/vision-map/VisionMapTimeline.css`. It uses the
same card, filter row, density and level icons as the tree.

- **Colours of a bar** are the tokens `--level-*` (`bg`, `part`, `edge`, `text`), with values for light, dark and High
  contrast. The first that fits: Completed green, Blocked rose, Waiting amber, else the level: dream lavender, goal blue,
  step teal, task slate. `design/levelColours.v124.test.ts` checks 4.5:1 for text and 3:1 for the edge.
- **Never by colour alone.** Completed, Blocked and Waiting have an icon in the bar, each level its icon in the row, and a
  late bar a red end and the word Late.
- **Rows** are 42 px and bars 25 px (Compact 34 px). The darker part of a bar is its progress; the number always shows, in
  the bar or beside it.
- **Row tints** (dream lavender, goal blue) are no stronger than the goal row of the tree.
- **Today** is a tinted column, a highlighted date and a line behind the bars, so no text is crossed out.
- **The header** has two levels. A label that does not fit is left out or shortened, never cut.

## Management Report (BRD 125)

An executive dashboard: `components/report/report.css`, `health.css`. The same Summary is the page, a saved report, the
reader's preview, a shared link and the coach's view, so its layout follows its own width (container `report`).

- **Order:** summary card, the person's own words, what changed (when compared), five key numbers, what needs attention
  beside goal health, the period, the goals. With something urgent, Needs attention stands left of Goal health, and on a
  phone before the numbers.
- **Summary card:** the one tinted card (accent 6% on the card). Its edge is red with a goal off track, amber with one at
  risk; the headline says the same in words.
- **Health has its own colours** (`--health-*`): green, amber, red, blue for done, grey for done with open work. A badge
  always has an icon and a word; a count has a dot and a word.
- **Key numbers:** icon and label, the number, one line. Red is for overdue and blocked work above zero only. The ring is a
  picture; the number beside it is the text.
- **At most five rows** in Goal health and Needs attention; the rest is one press away.
- **Summary / Details** is a two-part switch on the scope line (full width on a phone). It is a tab list.
- **One solid button:** Prepare a report.

## Assistant (BRD 132)

`components/ai/chat/`: one conversation design in the panel, on the Assistant page, in Build my plan, in the page
assistants and in the weekly review. Values: `assistantTokens` in `design/tokens.ts` and `assistant-panel.css`.

- **Panel:** floats at the right with 12px around it, 532px wide, 745px after Expand. Corners 22px, an exception to the
  12px of surfaces; none on a phone, where it fills the screen. The page behind is dimmed and slightly blurred; no blur in
  High contrast. Head and message box stay; only the messages scroll.
- **Messages:** the person's words in a solid blue bubble at the right; a reply at the left without one. Bubbles, cards and
  the message box have 15px corners. Reply text is 14px with a line height of 1.56 (Khmer 1.7).
- **Groups in a reply** (late, stuck, waiting, due today, done…): a card with an icon, the word and a number in the colours
  of the states. The app counts; the number is never Claude's.
- **Icon:** a blue to violet gradient behind the assistant's icon, the one gradient outside Orbit. One plain colour in High
  contrast. No emoji.
- **One solid button:** Send, or Approve while the message box is empty.

## Record window (BRD 135)

One window for a vision area (V142), dream, goal, step, task, obstacle, helper, partner and message. Values: `recordWindowTokens` and `recordLook`
in `design/tokens.ts`, and `record-window.css`.

- **Shape, in every style:** at most 1170px wide, side column 365px, 14px from the edges, corners 20px, cards 13px, buttons
  9px in Modern. A phone gets the whole screen and one column.
- **Four areas:** top bar (icon, path, copy, expand, more, close), main column, side column of folding cards, foot with
  "Unsaved changes", Cancel and Save changes. The main button is last, at the right.
- **Colour, Modern with its default accent only:** primary #315BD2, text #172640, side column #F5F7FB, Inter; dark values are
  in the tokens. Another style, accent, background tone or High contrast keeps its own.
- **Amber** stands only for something a step still needs. The page behind is blurred 3px, not in High contrast or with reduced
  transparency.
- Other dialogs keep their size and get the same blur, title bar and, in Modern, 20px corners.

## Tasks board and list (BRD 144)

- `components/planning/PlanningLook` and `planning-page.css` style the planning pages: Tasks, and from BRD 145 Goals, Steps,
  Dreams and Vision Areas. Their cards share `PlanCard`. Shared board and table parts change only through props a page passes.
- **In Modern with the default accent and background, High contrast off:** primary `#315AD6`, page `#F6F8FC`, column
  `#EDF1F8`, card `#FFFFFF`, text `#162540` (dark values in `tasksLook`, `design/tokens.ts`), and Inter unless another
  font was chosen. Columns have 14px corners (named exception), cards 12px.
- **Columns:** the colour of the status chip on the icon and the count badge, a thin edge, no side stripes.
- **Table:** 14px text, 12px headers that stay while the rows scroll.

## Serenity style (BRD 146)

An opt-in theme and interface style with a landscape behind the app. The departures below hold **only** in Serenity
(D-146-12); High contrast takes all of them off.

- **Scene:** eight drawn landscapes in five lights (`design/serenity/`), under the whole app, never stretched, hidden from
  screen readers. A gradient of the same colours stands in while there is no picture.
- **Glass:** sidebar 60%, top bar 55%, cards 65%, task cards 78%, fields 75%, windows 85%; blur 28px at the default setting.
  `serenitySurfaces.ts` measures the picture and makes a panel as solid as WCAG AA needs. Rows in a list never blur.
  The scene is blurred once (`frost.ts`) and every panel shows that picture, which moves with the panel; only the top bar, windows, menus and
  side panels, which lie over text, use `backdrop-filter`. Do not add it to anything else: it is redrawn for every frame. Never use
  `background-attachment: fixed`, in any style: it is painted again for every step of a scroll. Use a layer with `position: fixed`.
- **Colours:** `serenityPalettes` in `tokens.ts`: Ocean Blue, Pine or Iris. Links on glass use the accent's deep shade.
  Status and priority have the pastel pairs of the specification in light mode and the app's own in dark.
- **Type:** Lora for the greeting and page titles (Noto Serif Khmer in Khmer), Inter for the rest. A chosen font wins.
- **Shape:** cards 22px, windows 26px, buttons and fields 12px, task cards 16px. The sidebar and the top bar float with a gap from 900px.
- **Today:** the greeting is the heading, 40–48px on a computer, on the open landscape with a soft wash behind the words.
  The three habits are peach, butter and mint.
- **Motion:** clouds 60–120s, petals 15–30s, mist 40–80s, stars 4–8s, water 12–20s, sunlight 15–30s; only `transform` and
  `opacity`, drawn 8 times a second (24 with petals). Off with the setting, Reduce motion, the device's wish and in a hidden tab.
- **Print:** white and solid.

## Decisions Log
| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-12-18 | Initial design system created | Created by /design-consultation from the app's code and the 2026-12-18 design review; memorable thing: "I always know my next step". |
| 2026-12-18 | Restrained palette: one blue accent plus three state colours | The review measured 30 non-grey colours; one meaning per colour makes the next step stand out. |
| 2026-12-18 | Keep Nunito Sans and Noto Sans Khmer; body up to 16px | Already shipped, licensed and bilingual; current body text is about 14px. |
| 2026-12-18 | Cards only for things you open, drag or tick | The review found app screens built from stacked cards. |
| 2026-12-18 | This file describes the default (Modern) style | Classic, Glass and Tracker (V26, V41) change shape and density only; the colour, type and wording rules here hold in every style. |
| 2026-12-20 | Sidebar (V77): sentence-case headings, primary tint for the current page in every style, quiet grey signal numbers | BRD V77.0.0 D-77-5, D-77-8, D-77-10; blue stays for "act", no red counts in navigation. |
| 2026-12-20 | Sidebar width 232 px; Ask the coach is a plain row, not an outlined button | One primary per screen; the rail collapses each group to one icon with a flyout (D-77-6). |
| 2026-12-20 | Sidebar uses the V77 mock's icon set, its blue-disc mark and Nunito Sans whatever font the pages use | Product owner asked to follow the mock; the brand mark stays on sign-in, shared pages and the favicon. |
| 2026-12-20 | V77.1: one logo (brand VM mark) everywhere; the V77 sidebar blue disc is retired | BRD V77.1.0 D-77.1-1; one mark from sign-in to home-screen icon. |
| 2026-12-20 | V77.1: concept icons app-wide, four icon sizes, seven type tokens, Nunito Sans default, 12px minimum (13px Khmer) | D-77.1-3 to D-77.1-8; enforced in no-hardcoded-style.test.ts. |
| 2026-12-22 | V78: one solid button per page, the top bar included; Export is an outline button | BRD V78.0.0 FR-78-08; `e2e/primaryActionV78.e2e.ts` checks every main page. |
| 2026-12-22 | V78: standing notices share one `PageNotices` area above the content; errors stay by their cause | FR-78-05, FR-78-06. |
| 2026-12-24 | V94: a dialog shows the error of its own action and closes only on success; one look, `FormError` | BRD V94.0.0; `src/test/dialogErrorsList.test.ts` fails when a dialog is not listed. |
| 2026-12-24 | V96: in the dream, goal and step tables the title is never cut and its column is at least 320 px; cells have 5 px at the sides | BRD V96.0.0; `.wide-title-table` and `.title-col` in `global.css`, checked by `e2e/titleColumnV96.e2e.ts`. |
| 2026-12-24 | V97: in the Obstacles table the title is at least 320 px too, but shares the free space; its Action column has the next step on the first line and the icons below, at most 160 px. A button that may take several lines uses `--style-radius-button-lines` | BRD V97.0.0; `.wide-title-table--shared` and `.row-action-icons` in `global.css`, checked by `e2e/obstacleTitleV97.e2e.ts`. |
| 2026-12-24 | V99: a form keeps its buttons in view and starts with at most six fields; the rest is behind `MoreDetails` | BRD V99.0.0; `test/saveInView.test.ts` and `e2e/formsV99.e2e.ts`. |
| 2026-12-24 | V99: hints are muted text, and a helper box is the surface colour with a thin line; colour is left for state and action | FR-99-24, FR-99-25; `--hint` and `.coaching-panel` in `global.css`. |
| 2026-12-24 | V99: a create button is never off because something is missing; it says what comes first and leads there (`ParentFirstDialog`), and an empty list shows its explanation instead of filters | BR-99-2, FR-99-23; `useParentFirst` and `emptyList` on `FilterPanel`. |
| 2026-12-25 | New logo supplied by the product owner: mark, "VMap" sidebar lockup and full sign-in lockup, with light and dark colours | Replaces the old VM mark; the logo's violet and teal are used in the logo only. |
| 2026-12-24 | V99: Today has one block for a new person, with the only primary button, until the first task exists | FR-99-12 to FR-99-15; `components/today/FirstPlanBlock.tsx`, checked by `e2e/firstMinutesV99.e2e.ts`. |
| 2026-12-25 | V105: round buttons, 32px on a computer and 44px on a phone (D-105-2); the dark values are the ones in the code (D-105-3); status and priority words in sentence case (D-105-4); moonshot violet, area dots and the priority scale are the only colours that are not states (D-105-5) | BRD V105.0.0, recommended answers, taken because all phases were asked for; `no-hardcoded-style.test.ts` and `e2e/oneLookV105.e2e.ts` guard them. |
| 2026-12-26 | Orbit added as an opt-in style with a navy wave banner on Today, its own blue and a dark current page | BRD V102.2.0, all seven recommended answers; `tokens.ts`, `TodayHero.tsx`, checked by `e2e/orbitV102_2.e2e.ts`. |
| 2026-12-26 | Liquid Glass — Premium added as an opt-in style with frosted content cards and a gradient backdrop, beside the existing Liquid Glass | BRD V102.3.0, all eight recommended answers; `tokens.ts`, `global.css`, checked by `e2e/glassPremiumV102_3.e2e.ts`. |
| 2026-12-26 | V122: the Vision Map tree has columns, a light blue goal row and a lavender step icon as a named exception, and blue progress that turns green when done | BRD V122.0.0, option A of all eight questions, accepted by the product owner; checked by `e2e/visionTreeV122.e2e.ts`. |
| 2026-12-26 | V123: one button and chip design (10px / 8px corners, 41px, Inter, royal blue default, status icons, priority bars), supplied by the product owner; replaces the pill buttons of D-105-2 | BRD V123.0.0, recommended answers; `theme.ts`, `StatusChip.tsx`, `PriorityBadge.tsx`. |
| 2026-12-27 | V124: level colours as tokens for the Timeline; the step icon of the tree changes from lavender to teal, because lavender now means a dream | BRD V124.0.0, option A of all eight questions; checked by `design/levelColours.v124.test.ts`. |
| 2026-12-27 | V125: the Management Report is an executive dashboard: a tinted summary card with a headline, five key numbers, own health colours, a Summary / Details switch | BRD V125.0.0, option A of all eight questions, accepted by the product owner; checked by `e2e/managementReportV125.e2e.ts`. |
| 2026-12-27 | Sidebar (V126): the header button shows or hides it; full width or icon rail has its own quiet button at the sidebar's foot | BRD V126.0.0 D-126-1, D-126-2; one button, one job. |
| 2026-12-27 | Sidebar (V126.1): the header button switches between the full sidebar and its icons; it never leaves the screen | BRD V126.1.0; replaces the V126 row above. |
| 2026-12-27 | V127: a new account and a browser with no saved choice start in Light, as the Light or dark rule says | BRD V127.0.0; the product owner's request. Existing accounts keep their setting. |
| 2026-12-27 | V116: the 44px sizes of a phone are for every device whose main pointer is a finger, at any width (D-116-3) | BRD V116.0.0, option A chosen by the product owner; `src/styles/touchSizes.test.ts` and `e2e/everyPersonV116.e2e.ts` guard it. |
| 2026-12-27 | V118: a save is said beside its control: Saving…, Still saving… after 5 seconds, then Saved or the reason with Try again; the system banner has a green tone for "You are connected again." | BRD V118.0.0, recommended answers; `SaveState`, `StillSaving`, `failureText`, checked by `e2e/stayInformedV118.e2e.ts` and `src/test/errorMessages.test.ts`. |
| 2026-12-29 | V131: Today is a two-column dashboard with five filtering indicators; Modern gets the navy banner and its own values on Today | BRD V131.0.0, D-131-1 to D-131-7 answered with the recommended choice; `TodayPage.tsx`, `TodayLook.tsx`, checked by `TodayPage.v131.test.tsx` and `e2e/todayV131.e2e.ts`. |
| 2026-12-29 | V132: the assistant's panel floats with 22px corners, its cards and bubbles have 15px, and its icon has a gradient, each a named exception | BRD V132.0.0, option A of all seven questions, from the product owner's go-ahead to build; checked by `assistantTokens.v132.test.ts` and `e2e/assistantV132.e2e.ts`. |
| 2026-12-29 | V135: one floating two-column window for every record, with its own blue, Inter and 20px corners in Modern, and one Save changes for all fields | BRD V135.0.0; the product owner's mock and its values; checked by `recordWindow.v135.test.ts` and `e2e/recordWindowV135.e2e.ts`. |
| 2026-12-31 | V143: the tags above the lists are filter buttons with an icon, a label and a count badge; 12px corners in Modern; one scrolling line on a phone | BRD V143.0.0, option A of all seven decisions, accepted by the product owner; checked by `tagTokens.v143.test.ts` and `e2e/tagButtonsV143.e2e.ts`. |
| 2026-12-31 | V144: the Tasks board and list have their own colours and Inter in Modern, 14px column corners, and a quick-create + on every column but Completed | BRD V144.0.0, option A of all ten decisions, accepted by the product owner; checked by `tasksLook.v144.test.ts` and `TasksBoardPage.v144.test.tsx`. |
| 2026-12-31 | V145: Goals, Steps, Dreams and Vision Areas take the Tasks look, with the same colours, Inter and 14px column corners in Modern | BRD V145.0.0, option A of all nine decisions, from the product owner's instruction to build. |
| 2026-12-31 | V146: Serenity added as an opt-in theme and style with landscape scenes, gradients, frosted content, pastel habit cards and larger corners, in Serenity only | BRD V146.0.0, option A of all twelve decisions, accepted by the product owner; checked by `serenitySurfaces.test.ts` and `e2e/serenityV146.e2e.ts`. |
