# Business Requirements Document

> **Document note:** BRD **V131.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V131 **rearranges and restyles Today** as a modern productivity dashboard. It
> removes no feature, figure, field, address or data.
>
> **Source:** the product owner's request of 29 Dec 2026: "write next BRD Version for improvement UX/UI for today page",
> with a working prototype (`VisionMap-Today.html`), its source (`VisionMap-Today-Source.zip`) and a description of the
> layout, the five indicators, the improvements and a recommended design system.
>
> **How the request was read:** the prototype is the model for **layout and look**. Where it does less than VMS does
> today, or breaks a rule VMS already keeps, VMS keeps what it has (section 2.3). Those points are decisions in 5.3.
>
> **Checked against** `main` at `9f9a497`, by reading the code. The prototype was opened in Chromium at 320, 390, 768,
> 1,024, 1,280 and 1,440 px. The running VMS app was not used, and no user was asked.
>
> **Document ID:** BRD_VMS_v131 · **Status:** Approved; D-131-1 to D-131-7 **answered with the recommended choice** by the
> product owner (29 Dec 2026); **built** (see section 10.1); UAT and Khmer review to do ·
> **Date:** 29 Dec 2026

---

## 1. Executive Summary

Today already holds what a person needs for the day, but in **one column**: the Daily Log, check-in, habits, week and
Close the day sit far below the task list. V131 puts the work on the left, personal practice on the right, and a clear
overview on top.

| Area | What it holds |
|---|---|
| **Top: daily overview** | Date, the five indicators, Tomorrow, Next dream step |
| **Left: main workspace** | Plan my day, hours, Focus, Stuck, Waiting on others, Late, Due today, In progress, Coming up, Done today, requests due, Also today |
| **Right: personal practice** | Daily Log, reminders, check-in, habits, this week |
| **Bottom: daily reflection** | Close the day |

- **Project Name:** Today dashboard.
- **Business Objective:** A person sees the state of the day at once and reaches any daily action with less scrolling.
- **Project Scope:** The Today page of VMS.
- **Key Stakeholders:** Product owner, users, coaches, developer.
- **Timeline:** Four phases.
- **Feasibility:** **Possible** with the current stack. No new table, API, library or AI call is expected: every figure
  in the prototype is one Today already loads. Phase 1 confirms this.

### Sample prototype

[Open the prototype](assets/v131/VisionMap-Today.html) (download it, then open it in a browser). This copy has sample
names and tasks in place of personal ones.

| Desktop, 1,280 px | Phone, 390 px |
|---|---|
| ![Today dashboard on a desktop](assets/v131/today-desktop.png) | ![Today dashboard on a phone](assets/v131/today-phone.png) |

The prototype is a single static page without the VMS sidebar. It saves in the browser only.

## 2. Project Background

### 2.1 Today (read in the code)

| Topic | Found |
|---|---|
| Layout | One column (`TodayPage.tsx`): notices, Next dream step, reminders, Your day, requests, Also today, Check-in, Habits, This week, Close the day |
| Head | A title and a text summary. The navy banner with waves and clickable counts exists **in the Orbit style only** (V102.2, `TodayHero`) |
| Counts | To do, late, done today, stuck, waiting (`dayCounts`). In the banner, stuck shows only above 0, and a press **scrolls** to the group |
| Groups | Focus, Stuck, Waiting, Late, Due today, In progress, Coming up, Done today. Each item shows **once** (FR-55-03). Only the last three fold |
| Already there | Daily Log card with streak, 5-step check-in, habits with seven-day dots and streak, week strip, hours planned, Close the day, Customise Today, Tomorrow panel |
| Phone | Focus first; reminders fold into one line under it (V86) |

### 2.2 Problems addressed

| # | Problem |
|---|---|
| P-1 | On a computer, the right half of the screen is unused while the practice blocks are far down |
| P-2 | Head, notices, lists and practice look alike, so the eye has no order to follow |
| P-3 | Dates, priority and status of a row do not stand in one column, so rows are slow to compare |

These are **Assumptions** drawn from the request and the code. No user was asked.

### 2.3 Where the prototype differs from VMS (seen or measured)

| # | Finding | Answered by |
|---|---|---|
| F-1 | It has **two solid buttons** (Plan my day, Close the day). VMS keeps one (V78) | D-131-5 |
| F-2 | 54 to 58 buttons, links and fields are lower than 44 px at every width, also on a phone (V116 asks for 44) | BR-131-3 |
| F-3 | 12 pieces of text are under 12 px at 320 to 768 px; 7 from 1,024 px | BR-131-3 |
| F-4 | Navy gradient, waves, Inter, blue `#3056CB`, 17 px cards: `DESIGN.md` has Nunito Sans, `#2855D9`, 12 px, and allows the banner in Orbit only | D-131-2, D-131-3 |
| F-5 | "3 in progress" repeats items already listed under Late | BR-131-2 |
| F-6 | No Focus group, week's top three, Also today, requests due, time zone notice, Customise Today or first-plan block | BR-131-1 |
| F-7 | On a phone, Next dream step stands above Your day. V86 puts Focus first | D-131-6 |
| F-8 | Light colours only, English only | NFR-131-02, NFR-131-04 |
| F-9 | It has no sidebar. With the 232 px sidebar, a 1,280 px screen leaves about 1,000 px for the page | FR-131-02 |
| F-10 | "Reset preview" and saving in the browser are for the demonstration | Out of scope |

No sideways scroll and no script error was found at the six widths. Keyboard, screen reader and contrast were not tested.

## 3. Business Objectives

| ID | Objective | Measure | Today | Target |
|---|---|---|---|---|
| BO-131-1 | Daily practice is reachable without a long scroll | At 1,280 × 800, the Daily Log starts on the first screen | Already visible: it sat above the task list, at 588 px (corrected in the build) | **Visible without scrolling** |
| BO-131-2 | A shorter page | Page height for the same plan at 1,280 px | 3,046 px (measured in phase 1) | **At least 25% less** |
| BO-131-3 | The state of the day is read at once | All five indicators on the first screen, 390 and 1,280 px | Stuck hidden at 0; text only outside Orbit | **5 of 5** |
| BO-131-4 | Nothing is lost | Actions and figures of today's page present after the change | — | **All** |

The targets are proposals.

## 4. Project Scope & Deliverables

**In scope:** layout, head, indicators, task rows and groups, the practice blocks, Next dream step, Close the day; phone,
tablet, desktop; light, dark, high contrast; English and Khmer.

**Out of scope:** other pages; the sidebar and top bar; new figures or features; changes to what a row can do; the
server rules that decide which group an item is in; storing data in the browser; a demonstration reset.

| ID | Deliverable |
|---|---|
| DL-131-1 | The two-column Today page and its head |
| DL-131-2 | New row, group and card design |
| DL-131-3 | A Today section in `DESIGN.md` recording each exception that is approved |
| DL-131-4 | Tests, `CHANGELOG.md`, `USER_GUIDE.md`, Khmer drafts (`docs/km-review-v131.csv`), `docs/UAT_V131.md` |

## 5. Assumptions, Constraints & Decisions

### 5.1 Assumptions

- "Make this the default Today dashboard" means it replaces the present layout for everyone, with no old-layout switch.
- The figures in the request (0.3 h, 7 without estimate, 121 steps without date, 15 done this week and so on) are one
  day's sample, not values to build in.

### 5.2 Constraints

- The stack in `CLAUDE.md` stays. No new library; no font or image from another site.
- The Today limits of `pageBudget.e2e.ts` (20 requests, 12 KB data, 370 KB app files) are not raised without approval
  (FR-130-21).
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

**Answered on 29 Dec 2026:** the product owner took every recommended choice (D-131-1 to D-131-7).

| ID | Question | Choices | Recommended |
|---|---|---|---|
| D-131-1 | Which interface styles get the new layout? | **A.** All; colours and shapes follow each style. **B.** Modern only | **A**: one page to keep and test |
| D-131-2 | The navy banner | **A.** On Today in Modern too; Orbit keeps its own. **B.** Orbit only, plain head elsewhere | **A**: it is in the request; recorded in `DESIGN.md` |
| D-131-3 | The sample's design values | **A.** Used on Today in Modern only. **B.** The app's colours and fonts stay; only layout, spacing and banner change. **C.** Changed for the whole app (a later BRD) | **A**, as requested. Today's blue then differs slightly from other pages |
| D-131-4 | A press on an indicator | **A.** Shows that group only, with **Show all groups**. **B.** Scrolls to the group, as Orbit does | **A**, as in the prototype |
| D-131-5 | Two solid buttons | **A.** One at a time: Plan my day until a Focus is saved, Close the day from 17:00; the other is outlined. **B.** Both, as drawn | **A**: keeps V78 |
| D-131-6 | Order on a phone | **A.** Head, Focus, Next dream step, reminders line, other groups, practice, Close the day. **B.** As drawn | **A**: keeps the first task near the top (V86) |
| D-131-7 | Folded groups | **A.** Every group folds; the choice is remembered on the device for the day. Focus, Stuck, Waiting, Late, Due today start open. **B.** As today | **A** |

## 6. Functional Requirements

Written for the recommended choice of each decision.

### 6.1 WP1 Layout

| ID | Requirement |
|---|---|
| FR-131-01 | Today has four areas as in section 1: head, main workspace, practice column, Close the day across the full width. |
| FR-131-02 | Two columns show when the **page content**, not the screen, is at least 900 px wide: workspace about two thirds, practice column at least 320 px. Narrower, one column in the order of D-131-6. |
| FR-131-03 | The keyboard and a screen reader meet the parts in the order shown. |
| FR-131-04 | A block hidden in **Customise Today** leaves no gap. When every practice block is hidden, the workspace takes the full width. |
| FR-131-05 | The space between cards is 16 to 18 px. |
| FR-131-06 | A person without a dream or a task sees the V99 welcome or next line across the full width, and no practice blocks until the first dream is saved (V99). |
| FR-131-07 | Urgent messages (load error, coach alert, Catch up, new day, time zone) stand above both columns. Other reminders are in the Reminders card. |

### 6.2 WP2 Head and indicators

| ID | Requirement |
|---|---|
| FR-131-08 | The head shows **Today**, the date, the Customise Today button and **Tomorrow**, on a navy background with a still, decorative wave. |
| FR-131-09 | Five indicators always show, each with icon, number and word: **To do, Late, Done today, Stuck, Waiting**. A zero shows as 0. The figures are those of `dayCounts`. |
| FR-131-10 | A press shows only that group, opened; the indicator reads as pressed. A second press or **Show all groups** brings all back. An indicator at 0 shows one line saying there is nothing. |
| FR-131-11 | Next dream step is a highlighted card under the head with the dream, the step and the actions it has today (Done with Undo, Choose another, add the first step). |
| FR-131-12 | The banner is flat in high contrast, is hidden from screen readers where decorative, and causes no jump when figures arrive. |

### 6.3 WP3 Tasks

| ID | Requirement |
|---|---|
| FR-131-13 | A row is compact: tick box, title, then code and path under it; priority, date or late words, status and ⋮ aligned at the right. |
| FR-131-14 | Priority is a flag with its word. Late is a red label with the words of today (FR-52-05). In progress is a blue label. Colour is never the only sign. |
| FR-131-15 | Stuck keeps **Get help** and **Unblock** (and Break into smaller tasks for a task); Waiting keeps **Follow up** and its move action. |
| FR-131-16 | Each group has a heading with icon, name and count, and folds (D-131-7). A fold never changes a count. |
| FR-131-17 | Plan my day, hours planned, items without estimate, hours a week, the week's top three, **Add to today** and **Help me choose** (when AI is on) stand at the head of the workspace. |
| FR-131-18 | On a phone, priority and status go under the title, and each dream shows once over its rows, as today (V86). |

### 6.4 WP4 Practice column and reflection

| ID | Requirement |
|---|---|
| FR-131-19 | Daily Log shows four segments for read, capture, plan and reflect, the words "n of 4", the streak, **Mark as read**, **Capture a verse** and **Open the Daily Log**. |
| FR-131-20 | Reminders lists each notice with its action and **Hide for today**. With none, the card is not shown. |
| FR-131-21 | Check-in shows five choices, number and word, with the optional note. |
| FR-131-22 | Each habit shows its tick box, seven dots with their text for screen readers, the streak and ⋮. |
| FR-131-23 | This week shows seven days with their counts and the closed mark; a past day lists what was done, a coming day opens its panel (V111). |
| FR-131-24 | Close the day is its own card across the bottom, with its sheet unchanged. Once closed it says so and offers Edit and Tomorrow. |

### 6.5 WP5 Design values (D-131-3 A)

| Property | Value | Note |
|---|---|---|
| Primary blue | `#3056CB` | App: `#2855D9` |
| Navy head | `#121E3A` | |
| Page / card | `#F4F6FB` / `#FFFFFF` | App page: `#F6F7F9` |
| Main text | `#182440` | App: `#1B1F24` |
| Font | Inter; Noto Sans Khmer for Khmer | A font the person chose in Appearance wins |
| Card / button radius | 17 px / 9 px | App: 12 px / 10 px |
| Spacing | 16 to 18 px | |
| Density | Comfortable by default | The Density setting still works |

| ID | Requirement |
|---|---|
| FR-131-25 | The values are tokens in `design/tokens.ts` with dark and high-contrast counterparts; no component writes its own. |
| FR-131-26 | A button has the same height, spacing and hover, focus, pressed, disabled and busy states across the page. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-131-01 | No sideways page scroll at 320, 390, 768, 1,024, 1,280 and 1,440 px, or at 200% zoom. |
| NFR-131-02 | Contrast 4.5:1 for text and 3:1 for focus and control edges, in light, dark and high contrast, on the banner too. |
| NFR-131-03 | Every action works by keyboard with a visible focus. Fold and filter states are announced. |
| NFR-131-04 | Every part works in Khmer at 390 px. |
| NFR-131-05 | Today stays within the page limits of 5.2; the banner artwork adds at most 30 KB. |
| NFR-131-06 | Content on screen is never replaced by a placeholder when it is read again (V120). |
| NFR-131-07 | Motion follows `DESIGN.md`; reduce motion is honoured. |

## 8. Business Rules

| ID | Rule |
|---|---|
| BR-131-1 | Every action, figure and block of today's page stays, including those the prototype leaves out. |
| BR-131-2 | Each item shows once, in the first group that fits (FR-55-03). |
| BR-131-3 | Text is at least 12 px (13 px in Khmer). Buttons are at least 41 px on a computer and 44 px on a phone or touch screen. |
| BR-131-4 | Ticking, unblocking, moving and check-in save to the server with the Undo and error behaviour of today. Nothing is kept only in the browser except view choices. |
| BR-131-5 | A person sees only their own data; no access changes. |

## 9. User Acceptance Criteria

| ID | As a user… | Covers |
|---|---|---|
| AC-131-01 | On a 1,280 px screen I see my tasks on the left and my Daily Log on the right | FR-131-02 |
| AC-131-02 | On a phone I see one column with no sideways scroll, and my Focus near the top | NFR-131-01, D-131-6 |
| AC-131-03 | I press **Late** and see only late items; **Show all groups** brings the rest back | FR-131-10 |
| AC-131-04 | The five numbers agree with the groups and change when I tick a task | FR-131-09 |
| AC-131-05 | I fold a group, and it is still folded after I reload | FR-131-16 |
| AC-131-06 | I can unblock, follow up, get help, move, record a verse, check in and tick a habit from Today | BR-131-1, BR-131-4 |
| AC-131-07 | No item is listed twice | BR-131-2 |
| AC-131-08 | I hide Habits in Customise Today and no empty space is left | FR-131-04 |
| AC-131-09 | In Khmer, dark mode or high contrast, everything can be read | NFR-131-02, NFR-131-04 |

## 10. Project Timeline and Deliverables

| Phase | Work | Size |
|---|---|---|
| 1 Confirm | Measure the present page (BO-131-2); confirm no API change | Small |
| 2 Layout and head | WP1, WP2, WP5 | Medium |
| 3 Tasks | WP3 | Medium |
| 4 Practice, reflection, checks | WP4, tests, documents, UAT | Medium |

### 10.1 Build notes (29 Dec 2026)

- **Measured** with the same sample plan at 1,280 px: the page went from 3,046 px to 2,046 px (33% shorter); the Daily Log starts at 554 px.
- **No API or database change.**
- **Checked** in Chromium at 320, 390, 768, 1,024, 1,280 and 1,440 px with no sideways scroll, and by screenshot in dark mode, High contrast, Orbit and Classic.
- **Differences from the text above:** the sticky one-line summary is gone and the indicators do not stay on screen while scrolling; Orbit's side-by-side Reminders and Daily Log (FR-102.2-16) are replaced by the practice column; the catch-up offer and coach wellbeing alert are the notices kept above both columns.
- **Not checked:** a screen reader, real phones, and the Khmer draft by a Khmer reader.

## 11. Risks and Mitigation

| Risk | Mitigation |
|---|---|
| A feature is dropped because the prototype lacks it | BR-131-1; list today's actions in phase 1 and test each |
| Existing tests depend on the one-column order (V71, V78, V86, V99, V102.2, V111) | Run them in each phase; change a test only where a requirement here changes the behaviour |
| Today's blue and font differ from other pages | D-131-3; decide on the screenshots before phase 2 is merged |
| Two columns are cramped beside the sidebar | Break on content width (FR-131-02) |
| Filtering hides urgent work | The indicator stays pressed, and **Show all groups** is always in view |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
|  | Product owner |  |  |
