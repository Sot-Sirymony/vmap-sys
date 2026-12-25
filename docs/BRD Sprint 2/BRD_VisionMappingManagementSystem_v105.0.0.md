# Business Requirements Document

> **Document note:** BRD **V105.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V102.0.0. Everything in those documents stays in force unless a requirement below changes it. V105 finishes
> two things: **one look** on every page, as [DESIGN.md](../../DESIGN.md) describes it, and **settings that are easy to
> find** on the long Appearance and Account pages. It does not remove a setting, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 105 for implement UX/UI current System save to
> directory docs/ BRD Sprint2/".
>
> **How the request was read:** the request names no topic. BRDs 103, 104 and 105 were asked for at the same time, so the
> coordinator gave each its own topic. V103 covers working directly in lists and boards, V104 the coach and admin pages,
> and V105 the look and the settings. Section 11 lists what was considered and left out.
>
> **Checked against** `main` at `4f8e4c5f` by reading the code. The measurements marked **(measured)** were made in a
> real browser (Chromium) at `0d5a7d3b`, two merges earlier, with a small example plan at 1,280 × 800 px and
> 390 × 844 px. The files of the settings pages and the theme did not change between the two commits. The Khmer
> pages were measured, but no Khmer reader judged them. Nothing is built yet.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v105.0.0 · **Status:** Draft for product owner review; decisions
> D-105-1 to D-105-7 are open · **Date:** 25 Dec 2026

---

## 1. Executive Summary

Most of the design review of 18 Dec 2026 is solved: V77.1, V78, V88, V89, V99 and V101 did the large parts. Section 2.1
goes through every item. What is left is small in each place, but it shows on many pages.

| # | Problem found | What V105 does |
|---|---|---|
| P-1 | **Some text is too hard to read.** In dark mode the result of the Energy budget on the Dashboard has a contrast of 2.14 : 1; archived rows in light mode have 3.29 : 1. The rule is 4.5 : 1. Text size **Small** makes captions 10.9 px, below the smallest size of 12 px. **(measured)** | Every text meets the rule, in both modes and at every text size |
| P-2 | **Khmer lines are too tight.** Body text has a line height of 1.5 and captions 1.4 **(measured)**. DESIGN.md asks for 1.7, because Khmer vowels stand above and below the line | 1.7 everywhere, also inside controls |
| P-3 | **Capitals are still there.** Switches and tabs read "BOARD", "LIST", "PEOPLE"; status and priority read "IN PROGRESS", "HIGH" | Sentence case |
| P-4 | **Colours outside the design.** Information boxes are pale turquoise; ten components and two style rules still draw a coloured stripe at the side | Blue or grey boxes, no stripes |
| P-5 | **The settings pages are long.** Appearance is 3,462 px high with 73 buttons and 12 topics; Account is 3,094 px with 9 to 12 topics. Nothing at the top says what is there | A list of topics at the top, one topic open at a time |
| P-6 | **Things are hard to place.** Text size and High contrast stand near the end of Appearance, after 23 accents, 16 backgrounds and 101 fonts. Language is on Account. The Font text names the wrong default | The settings that help people read come first |

**P-1 and P-2 are defects**, and small. They can be corrected without waiting for any decision.

### Before and after

| | Today | After |
|---|---|---|
| Texts below the contrast rule on the 7 pages checked in both modes | 2 kinds | **0** |
| Smallest text, English, at any Text size | 10.9 px | **12 px** |
| Line height of Khmer body text | 1.5 | **1.7** |
| Pages where switches or tabs are in capitals | 9 of the 39 addresses opened | **0** |
| Height of Appearance on opening, computer | 3,462 px | **at most 1,200 px** |
| Height of Account on opening, computer | 3,094 px | **at most 1,200 px** |
| Way to Text size on Appearance, computer | Scroll about 2,900 px | **1 press** |

"After" is what the requirements ask for. It was not tried in the browser.

### Is this the right time?

V102 advised not to write another BRD before phase 2 of V100, V101 and V102 is **in use**. The product owner asked for
this one anyway. The honest position is:

- Those three phases are now built and on `main`. Whether people already use them is not known here `[TBC]`.
- Still to build are V98 phases 3 and 4, V99 phase 3, and V102 phases 3 and 4. Three of them have an open pull request
  (90, 89 and 88).
- V103, V104 and several others are being written at the same moment. That is far more approved or proposed work than
  can be tested soon.

**Recommendation:** build phase 2 of V105 (reading) soon, because it corrects defects. Leave the rest until the open
phases above are finished and people have used them.

## 2. Project Background

### 2.1 The open items of the design review

`TODOS.md` lists them as open. Each was compared with the code.

| Item in `TODOS.md` | State | What is there now | Left for V105 |
|---|---|---|---|
| FINDING-002 Dashboard: two greetings, counters above the work | **Done** | V78 and V89: one greeting, "Next up" first | Nothing. Order and height belong to V102 |
| FINDING-007 Obstacles: five notices before the list | **Done** | V78 removed the strip and moved the counts into the heading; a browser test keeps the list within 300 px | Nothing |
| FINDING-009 Targets that read as fractions | **Done** | V78: "0, target 5" | Nothing |
| FINDING-010 Coach button covers content | **Partly** | V78 keeps room at the end of the page, and V86 docks the button in the phone header. On a computer it still covers content while the page is not at its end | FR-105-17 |
| R2-002 Body size | **Done** | V77.1: body 16 px, Tracker 14 px (D-78-4) | Text size Small goes below the smallest size: FR-105-03 |
| R2-005 Eight status colours | **Done** | V78: chips use three states, grey and blue. Charts keep one colour for each status on purpose (D-78-3) | Colours that are not states: D-105-5 |
| R2-004 Capitals | **Partly** | V77.1 removed the style rules. The capitals of switches and tabs come from the library's own default, and those of status words from the text itself | FR-105-07 to FR-105-09 |
| R2-001 One primary button | **Partly** | V78 tests 18 main pages. Other pages are not tested | FR-105-14, FR-105-15 |
| R2-006 Dashboard as sections | **Partly** | V78 removed nested cards; the lower half still uses cards | Belongs to V102 phase 4 |
| R2-003 Overdue wash on Steps | **Done** | V78: Target column in words, no coloured row | A blocked **card** on the Tasks board still has an orange stripe: FR-105-12 |

The two "Growth" items of `TODOS.md` are about content and figures, not about the look, and were not checked.

### 2.2 Reading

| ID | Found | Where in the code |
|---|---|---|
| L-1 | Energy budget, dark mode: dark brown text on a dark card, 2.14 : 1 **(measured)**. The green version of the same text calculates to 2.25 : 1. The colours are made for light mode only | `semanticTints` in `theme.ts`; `EnergyBudgetCard.tsx`, `AttentionPanel.tsx` |
| L-2 | Archived rows use one fixed grey in both modes. In light mode the title and date have 3.29 : 1 **(measured on Tasks)** | `.row-archived` in `global.css` |
| L-3 | Text size Small sets the page to 14.5 px, so captions become 10.9 px and the search field 14.5 px **(measured)**. Below 16 px, Safari on an iPhone enlarges the page when a field is pressed; that is why V77.1 chose 16 px | `data-fontsize="small"` in `global.css` |
| L-4 | Khmer: 16 px text on lines of 24 px, and 13 px captions on 18.2 px **(measured on Account and Appearance)**. The rule of 1.75 in `global.css` is set on the page, but the text component sets its own value and wins. FR-77.1-17 asked for 1.7 in every component | `:root:lang(km)` in `global.css`; `typography` in `theme.ts` |

V101 reported that contrast was right on every page checked, in both modes. L-1 shows only when tasks have an energy
value, and L-2 only with **Show archived** on. This explains why both were missed; it also shows that the checks need
such data.

### 2.3 Capitals and colours

- **Switches and tabs.** `ToggleButton` and `Tab` keep the library's capital letters, because `theme.ts` never turns
  them off. Appearance, Work Style and parts of Build my plan turn them off by themselves. V98 names this as S-4 and
  plans to correct it on its pages in phase 4 (FR-98-30).
- **Status and priority words.** `StatusBadge` and `PriorityBadge` show the stored value in English: "NOT STARTED",
  "CRITICAL". On the Dashboard the same values read "Blocked" and "High". Khmer is not affected.
- **Information boxes.** Boxes of the kind "info" are pale turquoise, `#EFFDFD`, with a bright turquoise icon
  **(measured)**. The code uses them in 104 places. The bar for selected rows has a stronger turquoise. DESIGN.md says
  no cyan banners, and V99 already made the helper boxes calm.
- **Stripes at the side** remain in ten components (such as `NextStepCard`, `SlippingStepsCard`, `ReportSummary`,
  `CoachCommentsCard`, `BuilderNav`), in `AttentionPanel`, on blocked cards and on short messages (`.toast`).
- **Sign-in** has a soft colour glow in two corners (`.auth-card-glow`). DESIGN.md says no gradients or glows, and that
  sign-in is as plain as the app.

### 2.4 Where the code and DESIGN.md differ on purpose

These are not mistakes to correct quietly. Either the code or DESIGN.md must change, so they are decisions.

| Topic | DESIGN.md | Code |
|---|---|---|
| Shape of buttons | Corners of 8 px | Fully round in Modern, Classic and Liquid Glass (`BUTTON_RADIUS`) |
| Height of buttons | At least 44 px everywhere | 32 px on a computer **(measured)**, 44 px on phones |
| Dark mode | Canvas `#101317`, surface `#171B20`, text `#E3E6EA` | `#0E1014`, `#171A1F`, `#E8EAED` |
| Colours that are not states | None but blue | Violet for moonshots, 8 colours for vision area dots, a scale of 4 for priority |

### 2.5 More than one solid button

39 addresses were opened **(measured)**. 31 of them are not in the V78 test. These showed more than one solid button:

| Page | Solid buttons |
|---|---|
| Chain Plans | 6 × **Save plan** |
| Build my plan, first stage | Plan anyway, Next, and the marker of the present stage |
| Import / Export | Choose workbook, Export workbook |
| Security | Change password, Set up an authenticator app |
| Account | Join, and the red Permanently delete my account |

The Daily Log had four; V101 phase 3 has solved that since.

### 2.6 The coach button

With the answer "AI is on" simulated, the button was checked at the **top** of 8 pages at 1,280 × 800 px. It covered the
status and the row menu of a task on Tasks, a button on Obstacles, and two buttons on Build my plan (V99 reported the
last one as S-1; its phase 3 is in pull request 89). The V78 test looks only at the **end** of a page.

### 2.7 The settings pages

Heights as already reported by V99 to V102 (3,462 and 3,094 px; Appearance on a phone 5,414 px in V101). The new
measurement gave the same numbers, and 3,550 px for Account on a phone.

**Appearance**, from top to bottom on a computer:

| Topic | Choices | Starts at |
|---|---|---|
| Theme; Interface style | 8; 4 | 167 px |
| Mode; Accent | 3; 23 | 935 px |
| Background | 16 | 1,190 px |
| Background image; Density | one picture with two sliders; 2 | 1,952 px |
| Font | 101, of which 12 show at first | 2,187 px |
| **Text size** | 3 | **2,883 px** |
| **Accessibility:** High contrast, Reduce motion | 2 | **2,995 px** |
| Growth tools, Sidebar | 2 | 3,189 px |

- The Preview stands at the right and stays in view on a computer. On a phone it is the **last** thing, at 4,808 px, so
  nobody sees it while choosing.
- The Font text says "The default is your device's own font". Since V77.1 the default is Nunito Sans.
- Three sentences are never translated: the one after a failed save, "Image visibility", and the warning about a
  visible picture.
- **Reset to defaults** acts at once, without a question and without Undo.
- The Appearance menu in the top bar repeats nearly all of this in a list 268 px wide that scrolls: themes, mode, 23
  accents, 16 backgrounds, styles, density, fonts, text size and accessibility.

**Account** shows Language, Your role, Sign-in methods, Cohort and coach, AI help, What the assistant may do, Changes
made together, Connected apps, Time for your plans, Reminders, Export your data and Delete your account. Three of them
show only when they apply. **Reminders** starts at 1,397 px and is the longest part.

- How to sign in is on two pages: Sign-in methods on Account, password and two-step sign-in on **Security**.
- **Delete your account**, with its password field, is always open.
- Search (Ctrl K) finds the pages Account, Security and Appearance, but not "dark mode", "reminders" or "export".

### Strengths (keep)

- Every choice on Appearance works at once and is saved to the account; the Preview uses real parts of the app.
- Sizes of text and icons, corners and shadows come from tokens, and a test stops new exceptions
  (`no-hardcoded-style.test.ts`).
- Status is always a word, never a colour alone.
- Links such as `/settings/account#reminders` open the right part of the page.
- On the seven pages checked in both modes, L-1 and L-2 were the only contrast findings.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-105-1 | Everybody can read every text | 0 contrast findings on all pages in light and dark mode, with archived, late, blocked and energy data |
| BO-105-2 | Khmer reads as well as English | Line height 1.7 on every page; a Khmer reader finds no cut or touching signs on the ten most used pages |
| BO-105-3 | One look | 0 capitals, stripes and turquoise boxes, checked by a test |
| BO-105-4 | Any setting in seconds | 4 of 5 people find Text size and the time of reminders within 15 seconds each |
| BO-105-5 | DESIGN.md is true | Each row of section 2.4 is the same in the code and in DESIGN.md |

How long people need today (BO-105-4) was not measured. The first round of the test gives the number to compare with.

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Contrast, smallest text and Khmer line height on all pages, in the four interface styles, light and dark.
- Capitals, information boxes, stripes and the sign-in glow in shared parts of the app.
- One solid button on pages outside the V78 test; the place of the coach button on a computer.
- The Appearance and Account pages, the Appearance menu, and a way to settings through Search.
- `DESIGN.md` and `TODOS.md` brought up to date when V105 is built.

**Out of scope**

- The Dashboard's order, height and charts (V102 phase 4).
- Editing in lists and boards (V103), and the layout of coach and admin pages (V104). Shared changes to colour and
  letters reach those pages too, without changing how they work.
- New themes, fonts, accents or interface styles, and removing any.
- The content of the Security page. Only its second solid button changes.
- Exported PDF, Excel and email layouts.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-105-1 | Corrected contrast, smallest text and Khmer line height |
| DL-105-2 | Shared switches, tabs, chips, boxes and cards in one look |
| DL-105-3 | Appearance and Account with a list of topics |
| DL-105-4 | A short Appearance menu; settings in Search |
| DL-105-5 | Wider automatic checks: contrast with real data, capitals, stripes, solid buttons |
| DL-105-6 | DESIGN.md, TODOS.md, CHANGELOG, User Guide, Khmer drafts (`docs/km-review-v105.csv`), `docs/UAT_V105.md` |

## 5. Assumptions & Constraints

### Assumptions

- **Assumption:** most people open the settings rarely, as V99 to V102 say, but those who need larger text or more
  contrast need it at once.
- **Assumption:** nobody relies on capitals to recognise a status. The word stays the same.
- How many people use Small text, a background picture or a second language is not known `[TBC]`.

### Constraints

- The stack does not change. **No new library, no migration, no new endpoint.** All settings are stored as today.
- DESIGN.md is the source of truth; a departure needs the product owner's word (D-105-2 to D-105-5).
- Every accent, background and interface style must go on working with High contrast.
- Addresses and links with `#reminders` and `#assistant` keep working.
- `global.css` has about 8,900 lines and is changed by many branches. V105 changes tokens and shared rules, not single
  pages, where it can.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

All are open. The requirements in section 6 are written for the recommended option.

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-105-1 | How much of this to build? | **A.** All, in three building phases. **B.** Only reading (phase 2). **C.** Reading and settings (phases 2 and 4). | **A**, with phase 2 first and the rest after the open phases of V98, V99 and V102 | Open |
| D-105-2 | Buttons: which shape and height? | **A.** Keep round buttons, 32 px on a computer and 44 px on phones, and write that into DESIGN.md. **B.** Change the code to 8 px corners and 44 px everywhere, as DESIGN.md says. | **A**: people know this look, and tables such as Obstacles (V97) are built around the lower buttons. **B** makes every table row and toolbar taller | Open |
| D-105-3 | Dark mode: which values? | **A.** Keep those in the code and correct DESIGN.md. **B.** Change the code. | **A**: they differ very little, and tests already check the ones in the code | Open |
| D-105-4 | How are status and priority written in English? | **A.** Sentence case: "In progress", "High". **B.** Capitals, as today. | **A**: DESIGN.md asks for it, and the Dashboard already does it | Open |
| D-105-5 | Colours that are not states: moonshot violet, vision area dots, priority | **A.** Keep them, only as small marks and chips, and name them in DESIGN.md as the only exceptions. **B.** Make them grey, told apart by icon and word. | **A**: a dot helps to find an area quickly. **B** is calmer and closer to DESIGN.md, but takes away something people use | Open |
| D-105-6 | How are the settings pages arranged? | **A.** A list of topics; one topic is open at a time. **B.** All stays open, with a list of links at the top (the idea in V102). **C.** A page of its own for each topic. | **A**: short, and nothing to scroll past. **B** is less work, but the page stays as long. **C** adds many addresses | Open |
| D-105-7 | What stays in the Appearance menu of the top bar? | **A.** Mode, Text size, High contrast, and **All appearance settings**. **B.** Everything, as today. | **A**: these are what people change during the day. The rest is one press further | Open |

## 6. Functional Requirements

### 6.1 WP1 Reading

| ID | Requirement |
|---|---|
| FR-105-01 | The colours for good, warning and critical tiles and texts have their own values for dark mode. The result line of the Energy budget and the marks in "Needs your attention" meet the contrast rule in both modes (L-1). |
| FR-105-02 | Archived rows and cards use the muted text colour of the present mode and the word "Archived". Their text has at least 4.5 : 1 (L-2). |
| FR-105-03 | No text is smaller than 12 px in English or 13 px in Khmer, at any Text size. Text fields are never below 16 px (L-3). |
| FR-105-04 | Khmer body text, captions, chips and table cells have a line height of 1.7, and titles 1.5, set in one place for all components (L-4). Rows and chips grow with the text and cut nothing. |
| FR-105-05 | The automatic accessibility check opens the main pages and the settings in light and dark mode, with records that are archived, late, blocked and have an energy value, in English and Khmer. |
| FR-105-06 | A test fails when a colour made for one mode is used as text in both. |

### 6.2 WP2 One look

| ID | Requirement |
|---|---|
| FR-105-07 | Switches and tabs use sentence case without letter-spacing. The theme sets it once; the exceptions in single pages go. If V98 phase 4 is built first, this covers only the pages it left out. |
| FR-105-08 | Status and priority chips and lozenges show "In progress", "Not started", "High" in English (D-105-4). The words are the same as in filters, forms and on the Dashboard. |
| FR-105-09 | A test opens the pages and finds no visible text in capitals by style, except codes, names and abbreviations. |
| FR-105-10 | Information boxes use the surface colour, a thin line, normal text and a blue icon, in both modes and all styles. Warning, error and success keep their colour. |
| FR-105-11 | The bar for selected rows uses the primary tint. |
| FR-105-12 | No card, box or message has a coloured stripe at the side. What the stripe said stands in words, such as "New", "Blocked" or "From the coach". A box inside a box becomes a list with thin lines. |
| FR-105-13 | The sign-in page has no glow. |
| FR-105-14 | Chain Plans, Build my plan, Import / Export, Security and Account have at most one solid blue button. On Chain Plans only the plan being changed has it. A marker of the present stage is not drawn as a button of this kind. |
| FR-105-15 | The test of V78 covers every page of a signed-in person, in English and Khmer, at 1,366 and 390 px. |
| FR-105-16 | A red button that deletes for good is outlined until the last step, where it is solid. |
| FR-105-17 | On a computer the coach button never covers a control or a status, at any scroll position. It has a fixed place in the top bar, as on a phone since V86. Its ring of progress (V90) stays. |

### 6.3 WP3 Settings that are easy to find

| ID | Requirement |
|---|---|
| FR-105-18 | Appearance and Account show a list of their topics: at the left on a computer, as a list of rows at the top on a phone. Each row has a name and the present choice, such as "Text size: Medium" or "Reminders: off". |
| FR-105-19 | Choosing a topic opens it, and only it. On a phone, **Back** returns to the list. The address names the topic, so that links, reload, Back and bookmarks work. |
| FR-105-20 | Topics of **Appearance**, in this order: **Reading** (Text size, High contrast, Reduce motion, Density), **Theme and mode**, **Colours** (Accent, Background, Background image), **Font**, **Interface style**, **Menu and tools** (Sidebar, Hide the wisdom tools). |
| FR-105-21 | Topics of **Account**, in this order: **Language**, **Reminders**, **Time for your plans**, **Role and cohort**, **AI and connected apps**, **Sign-in**, **Your data** (Export), **Delete your account**. A topic without content for the person does not show. |
| FR-105-22 | Without a topic in the address, a computer opens the first topic. A phone shows only the list. |
| FR-105-23 | The Preview stands beside the choices on a computer. On a phone it is a small bar at the top that stays in view and can be closed. |
| FR-105-24 | Background and Accent show their first choices in one row and **Show all**. The present choice is always in view. |
| FR-105-25 | **Reset to defaults** says what it changes and has **Undo**, which brings back every choice, also the background picture if it was changed. |
| FR-105-26 | The Font text names Nunito Sans as the default. All sentences of both pages go through the translation. |
| FR-105-27 | **Sign-in** on Account shows the present ways to sign in and leads to **Security** for password, two-step sign-in and devices. Security leads back. |
| FR-105-28 | Delete your account shows its fields only after its topic is opened. The checks of today stay: password or code, and the word DELETE. |
| FR-105-29 | The Appearance menu holds what D-105-7 says. |
| FR-105-30 | Search (Ctrl K) finds each topic by its name and by common words, such as "dark mode", "font", "language", "reminders", "export". |
| FR-105-31 | Text typed in a topic, such as a new email address for reminders, is not lost without a word when another topic is chosen: VMS asks first. Passwords are never kept. |

### 6.4 WP4 Documents and a test with people

| ID | Requirement |
|---|---|
| FR-105-32 | DESIGN.md records the answers to D-105-2 to D-105-5, and its note "The app's CSS has not been migrated to this file yet" is corrected. The items of section 2.1 move to "Completed" in `TODOS.md`, with the version that solved them. |
| FR-105-33 | Five people, two of whom read Khmer first, look for Text size, the time of reminders, the language and the export of their data, before phase 4 and after it. The time and the wrong turns are noted. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-105-01 | WCAG 2.2 AA: contrast (1.4.3, 1.4.11), text at 200% (1.4.4), text spacing (1.4.12), focus not covered (2.4.11). |
| NFR-105-02 | The list of topics works with the keyboard and a screen reader, which reads the name, the present choice and which topic is open. |
| NFR-105-03 | Every requirement holds in Modern, Classic, Liquid Glass and Tracker, light and dark, with each accent and background, and with High contrast. |
| NFR-105-04 | Nothing scrolls sideways from 360 px, in English and Khmer, also with the higher Khmer lines. |
| NFR-105-05 | The rows of the lists of V98 stay within 500 px at 1,280 × 800 px in English. In Khmer the start is measured before and after and written in the CHANGELOG. |
| NFR-105-06 | The settings pages load no slower than today. Fonts load only when their topic is open and they are in view. |
| NFR-105-07 | All new texts exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-105-1 | A person's own choice of theme, font and size always wins over a default, but never goes below the smallest text size. |
| BR-105-2 | A coloured box means a state. Information without a state has no colour of its own. |
| BR-105-3 | A new setting gets a topic, a place in Search and a present value in the list. |
| BR-105-4 | When the code and DESIGN.md differ, one of them is changed in the same pull request. |

### Data and API

| Item | Change |
|---|---|
| Database | None |
| Server | None. The settings are saved through the present calls |
| Browser | Theme, shared chips, boxes and switches, two settings pages, the Appearance menu, Search |
| Baselines | None expected; screenshots of the interface styles are made again |

### Example: Appearance on a computer

> **Appearance** · Changes apply at once and are saved to your account · [Reset to defaults]
>
> | Topics | Reading | Preview |
> |---|---|---|
> | **Reading:** Medium text | Text size: Small · **Medium** · Large | (real parts of the app) |
> | Theme and mode: System | High contrast: off | |
> | Colours: Blue, Neutral | Reduce motion: off | |
> | Font: Nunito Sans | Density: **Comfortable** · Compact | |
> | Interface style: Modern | | |
> | Menu and tools | | |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-105-01 | In dark mode I can read every line on the Dashboard, also when my week leans to draining or charging work. |
| AC-105-02 | With **Show archived** on, I can read archived rows in light and dark mode, and they say that they are archived. |
| AC-105-03 | With Text size Small, captions are 12 px and text fields 16 px. |
| AC-105-04 | In Khmer, no sign above or below a line touches the next line or is cut, in tables, chips, menus and dialogs. |
| AC-105-05 | I read "Board", "List" and "People", never "BOARD", on every page. |
| AC-105-06 | A status reads "In progress" in the list, on the board, in the filter and on the page of the record. |
| AC-105-07 | I see no turquoise box and no coloured stripe on any page, in the four styles. |
| AC-105-08 | On Chain Plans, Import / Export, Security, Account and Build my plan I see at most one solid blue button. |
| AC-105-09 | With the assistant on, I can press every button and row menu on Tasks, Obstacles and Build my plan on my laptop, wherever the page is scrolled. |
| AC-105-10 | I open Appearance and see all topics with my present choices without scrolling, on a laptop and on a phone. |
| AC-105-11 | I change Text size with one press after opening Appearance. |
| AC-105-12 | On a phone I see the preview while I choose a colour. |
| AC-105-13 | The line "Reminders: off · Change" on the Dashboard opens the topic Reminders. |
| AC-105-14 | I type "dark mode" in Search and get to the right topic. |
| AC-105-15 | I press Reset to defaults by mistake and press Undo: everything is as before. |
| AC-105-16 | Every setting of today is still there, and my choices are unchanged after the update. |
| AC-105-17 | Deleting my account asks for the same proofs as before. |
| AC-105-18 | DESIGN.md and the app say the same about buttons, dark mode and colours. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-105-1 to D-105-7; first round of FR-105-33 | – |
| 2 Reading | WP1 | Small |
| 3 One look | WP2 and FR-105-32 | Medium: few files, but seen on every page |
| 4 Settings | WP3; second round of FR-105-33 | Medium |

### Order with the other versions

| Order | Build | Why |
|---|---|---|
| 1 | The open pull requests: V102 phase 3 (88), V99 phase 3 (89), V98 phase 3 (90) | Already built; they change many of the same pages |
| 2 | **V105 phase 2** (reading) | Defects, small, and needs no decision |
| 3 | V98 phase 4 and V102 phase 4 | Approved earlier. V98 phase 4 also changes Search and capitals |
| 4 | A short round of UAT | People have not yet tried most of what was built since V78 |
| 5 | **V105 phase 3** (one look) | Best when no other large branch changes the same styles. Ideally before new screens of V103 and V104 are drawn |
| 6 | **V105 phase 4** (settings) | Useful, but these pages are visited rarely |

Where V103, V104 and the later BRDs fit is for the product owner to say once they are read together.

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `theme.ts` (`semanticTints`, `typography`), `styles/global.css` (Khmer rules, Text size, `.row-archived`), `design/tokens.ts`, `components/dashboard/EnergyBudgetCard.tsx`, `AttentionPanel.tsx`, `GettingStarted.tsx` |
| 3 | `theme.ts` (`MuiToggleButton`, `MuiTab`, `MuiAlert`); `StatusBadge.tsx`, `PriorityBadge.tsx`, `Lozenge.tsx`; the components with stripes named in 2.3; `AuthLayout.tsx`; `ChainPlansPage`, `ImportExportPage`, `SecuritySettingsPage`, the frame of Build my plan; `DreamCoachLauncher.tsx`, `PlanAssistant.tsx`, `PageAssistant.tsx`, `Header.tsx`; `DESIGN.md`, `TODOS.md` |
| 4 | `AppearanceSettingsPage.tsx` and `AccountSettingsPage.tsx`, with their topics moved to files of their own; a shared list of topics; `AppearanceMenu.tsx`; `ThemeModeContext.tsx` (Undo of Reset); `CommandPalette.tsx`; `hooks/useScrollToSection.ts`; `i18n/km.ts` |

### Tests to add

- Unit: the dark values against the contrast rule; smallest sizes for each Text size; one topic open; old links; Undo of
  Reset; no lost text between topics; words of status and priority.
- Style: `no-hardcoded-style.test.ts` also stops stripes at the side and capitals.
- Browser: `e2e/primaryActionV78.e2e.ts` on all pages; the accessibility check of FR-105-05; the line height in Khmer; the
  coach button at the top, the middle and the end of a page; the settings at 1,280, 390 and 360 px.
- Tests that look for "IN PROGRESS" and similar words are updated.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Changes of style reach pages nobody looked at | Screenshots of the main pages in four styles before and after; phase 3 is a pull request of its own |
| Other branches change `global.css` and `theme.ts` at the same time | Build phase 3 when few large branches are open; merge `main` first (CLAUDE.md) |
| Higher Khmer lines push lists and buttons down | NFR-105-05; the toolbars of V98 are checked in Khmer at 390 px |
| Small text gets larger for those who chose it | Only captions and fields change; the CHANGELOG says so |
| People do not find a setting in its new place | Names stay the same, Search finds them, the User Guide shows the new places |
| Without a stripe something important is missed | What it said is written in words (FR-105-12) |
| Two versions correct the same capitals | FR-105-07 names V98 phase 4; whoever is second takes only what is left |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-105-1 to D-105-7; accepts each phase |
| Khmer reviewer `[TBC]` | Checks the line height on ten pages, and the new texts |
| Test participants `[TBC]` | Five people, at least two who read Khmer first |
| UAT testers | One person who uses dark mode every day; one who uses large text or high contrast |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V105

| Candidate | Why not now |
|---|---|
| Changing priority, dates and status in lists | V103 |
| Coach and admin pages | V104 |
| A shorter Dashboard | V102 phase 4 |
| Fewer themes, accents, backgrounds and fonts | It would take something away, and nobody knows yet which are used. Count first |
| One settings page for Account, Security and Appearance together | Larger, and the security pages have their own rules. The list of topics makes it possible later |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-105-1 to D-105-7: open | |
