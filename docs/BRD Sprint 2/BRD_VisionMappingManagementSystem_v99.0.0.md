# Business Requirements Document

> **Document note:** BRD **V99.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V98.0.0. Everything in those documents stays in force unless a requirement below changes it. V99 improves
> two things: **the first minutes of a new person**, from signing in to a first task, and **the forms** that everybody
> uses to add dreams, goals, steps and tasks. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "please advise write next BRD 99 for recommend improve UX/UI
> on current system".
>
> **How the request was read:** as for V98, this document advises what to improve next. It looks only at what V98 does
> not cover. Section 11 lists what was considered and left out.
>
> **Checked against** `main` at `48e778c`, by **using the running app** in a browser: with new, empty accounts from the
> first sign-in, and with an example plan for the forms, at 1,280 × 800 px and 390 × 844 px. AI was off, as it is until
> an Admin turns it on. Nothing is built yet.
>
> **V97** (wider titles on Obstacles) is a draft, and **V98** (list pages, drafts, search) is approved but not built.
> V99 needs neither of them. See section 9 for the best order.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v99.0.0 · **Status:** Decisions D-99-1 to D-99-5 answered by the
> product owner (each with option A, 24 Dec 2026); not built, waiting for the product owner's go-ahead ·
> **Date:** 24 Dec 2026

---

## 1. Executive Summary

VMS works well for a person who already has a plan. It is hard to **start** one, and adding to one takes more reading and
scrolling than it should.

| # | Problem found | What V99 does |
|---|---|---|
| P-1 | **The first screen does not say how to start.** It says "Your weekly review is due" to a person who joined a minute ago. "Create your first dream" is one small line in the middle of the page, without a button | One welcome block at the top with one blue button, and nothing "due" yet |
| P-2 | **The buttons are off without a reason.** For a new person **Create dream**, **Create goal**, **Create step** and **Create task** are grey, and nothing by the button says why | The button always works, and leads to what is needed first |
| P-3 | **"Create your first dream" leads to a dead end.** It opens the Dreams page, where Create dream is off | It opens the guide that already exists |
| P-4 | **The Save button is out of view** when a form opens. In the dream form it is 1,476 px down on an 800 px screen, and 1,995 px on a phone | Save and Cancel are always in view at the bottom of the form |
| P-5 | **The forms ask for everything at once:** 12 to 14 fields, although the server needs a title and a parent, and for a task a date | The fields that matter first, the rest behind **More details**, as on Obstacles since V80 |

### Before and after

| | Today | After |
|---|---|---|
| Blue buttons that start a plan on the first screen | 0 | **1** |
| Things shown as "due" to a new person | 1 weekly review and 4 Daily Log steps | **0** |
| Fields in view when a form opens: Dream / Goal / Step / Task | 14 / 12 / 12 / 14 | **6 / 5 / 5 / 5** |
| Forms whose Save button is in view at 1,280 × 800 px, out of the 6 measured | 1 (Obstacle) | **6** |
| The same at 390 × 844 px | 0 | **6** |

"After" is what the requirements ask for. It was not tried in the browser.

**The product owner chose option A for every decision on 24 Dec 2026.** If only one part can be built first, phase 2 (the
forms) is recommended: it helps everybody every day.

## 2. Project Background

### 2.1 The first minutes of a new person

A new account was made, and the app was used as a new person would.

| Step | What happens today |
|---|---|
| 1. Sign in | **Today** opens. From top to bottom: "0 to do · 0 late · 0 done", "Your weekly review is due", the Daily Log ("0 of 4 required steps done"), "Nothing is due today", the line "Create your first dream", a check-in, habits, the week, closing the day |
| 2. Press "Create your first dream" | The **Dreams** page opens. Create dream is grey. The page offers three other ways: "Plan a new dream with the Dream Coach", "Take the 2-minute check", and lower down "Create a vision area first" |
| 3. Open **Tasks**, **Goals** or **Steps** | The create button is grey. Below the filters stands "Create a step first" or a similar line |
| 4. Open **Build my plan** | "Guided setup: 0 of 6 done", starting with two assessments, and "Choose a current dream first" |
| 5. Open the **Dream Coach** guide (`/plan/new`) | A good guide in 3 steps: vision area, dream, plan. With AI off, step 2 has no main button; the way on is "Fill in the details myself" |
| 6. Save the dream | **Build my plan** opens at stage 3 of 7, Goals. This is the right place |
| 7. Go back to **Today** | It still says **"Create your first dream"**, and that the weekly review is due |

So there are **four different starts** (Create dream, Dream Coach, Build my plan, the 2-minute check), and the one that
works best, the guide in step 5, is the hardest to find.

### 2.2 The forms

| Form | Fields | Needed for saving* | Height of the form | Save button from the top, 1,280 px | Save button, phone |
|---|---|---|---|---|---|
| Dream | 14 | 2 | 2.2 screens (phone 2.8) | 1,476 px | 1,995 px |
| Task | 14 | 5 | 1.7 (2.2) | 1,152 px | 1,584 px |
| Message | 5 | 0 | 1.6 (1.8) | 1,111 px | 1,248 px |
| Goal | 12 | 2 | 1.4 (1.8) | 967 px | 1,306 px |
| Step | 12 | 5 | 1.2 (1.8) | 869 px | 1,251 px |
| **Obstacle** (V80) | **5** | 1 | 1.0 (1.1) | **665 px, in view** | 783 px |

\* Marked "Required" in the form. Some of these are filled in already, such as the owner.

The Obstacle form is the good example: five fields, then **More details**. V80 made it that way; the other forms are
older.

Also seen in the forms:

- **Rank** explains itself in four lines ("Optional. A, B, C… assigned after listing everything…") on every new dream,
  goal and task, before there is anything to rank.
- A new task asks for **Progress** and **Actual hours**, which are always empty at that moment.
- The dream form asks for its two most important answers, **Why important** and **Success definition**, after eight other
  fields.
- Hints are **green**. DESIGN.md keeps green for "done".
- Helper boxes are bright turquoise with a blue stripe at the side. DESIGN.md has no such colour and asks for no side
  stripes.

### 2.3 Small mistakes on the way

| ID | Found | Effect |
|---|---|---|
| S-1 | On **Build my plan** the round assistant button covers the **Next** button at 1,280 × 800 px | A press on Next can open the assistant |
| S-2 | The Dream Coach guide lights up **Plan checklist** in the menu and names it in the top bar; Build my plan for a dream lights up **Vision Map** and names **Dreams** | People lose their place |
| S-3 | "AI suggestions are off" is said on the guide, and twice on the Goals stage | A new person reads about something missing before anything else |
| S-4 | In Khmer, "Captured" and "Reflected" on the Daily Log are in English | Unfinished look |

### Strengths (keep)

- The guide, the seven stages of Build my plan and their hints exist and save as you go.
- The empty pages explain in one sentence what a dream, goal, step or task is.
- The questions that make a dream clearer are the heart of the method.
- Quick add, "Save & add another" and the error rules of V94.
- Khmer pages: on the 7 pages opened in Khmer, no text of the app was cut off.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-99-1 | A new person knows what to do first | In a test, 5 of 5 new people start their first dream without help |
| BO-99-2 | A first plan soon | From the first sign-in to a first task in at most 10 minutes for 4 of 5 people |
| BO-99-3 | Forms that can be read at a glance | At most 6 fields in view when a form opens |
| BO-99-4 | Saving never needs scrolling | Save is in view in every form in scope, at both screen sizes |
| BO-99-5 | No dead ends | No main button is off without a reason and a way on |

The times in BO-99-1 and BO-99-2 were not measured for today's app; the first round of the test gives the numbers to
compare with.

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Today, for a person without a dream or with a first plan that is not complete.
- The empty state of Dreams, Goals, Steps, Tasks and the Vision Map, and their create buttons.
- The way through the Dream Coach guide to Build my plan, with AI on and off.
- The create and edit forms of dreams, goals, steps, tasks and messages. Save in view for all forms in dialogs.
- The look of hints and helper boxes; S-1 to S-4.

**Out of scope**

- The seven stages of Build my plan and what they ask.
- The full pages of a goal, step and task.
- Keeping typed text, the filters, search, page names and the sidebar notice (V98).
- The rules of the method, and which fields exist.
- A tour with pop-up bubbles, and videos.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-99-1 | A form frame with Save always in view, used by all form dialogs |
| DL-99-2 | Shorter forms for dreams, goals, steps, tasks and messages |
| DL-99-3 | A welcome block on Today that follows the first plan |
| DL-99-4 | Create buttons that lead on, and one start for a first dream |
| DL-99-5 | One quiet look for hints and helper boxes |
| DL-99-6 | Tests, CHANGELOG, User Guide, Khmer drafts (`docs/km-review-v99.csv`), `docs/UAT_V99.md` |

## 5. Assumptions & Constraints

### Assumptions

- Most new people start with AI off, or do not know that it exists.
- People who add many records use quick add; the full form is for one record with some detail.
- Which fields people really fill in was not measured. The choice in FR-99-03 follows the method and the server's rules.

### Constraints

- The stack does not change. **No new library, no migration, no new endpoint.** What the welcome block needs (number of
  dreams, goals, steps and tasks) the app can already read.
- No rule of the server changes. A field behind More details keeps its starting value.
- An error on a hidden field must open More details and go to that field (V94).
- `TasksBoardPage`, `GoalsPage`, `StepsPage` and `DreamsPage` are long; form parts move to files of their own where
  that is practical.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-99-1 | How much of this to build? | **A.** All, in three phases, each with its own pull request. **B.** Only the forms (phase 2). **C.** Only the start for new people (phase 3). | **A**. With little time, **B** first: it helps everybody | **A** (recommended; chosen by the product owner) |
| D-99-2 | Which fields are in view in a form? | **A.** The short list in FR-99-03, the rest behind **More details**. **B.** All fields, as today, but in a better order and with Save in view. | **A**: it is the V80 pattern, and nothing is lost. **B** keeps long forms | **A** (recommended; chosen by the product owner) |
| D-99-3 | What does a new person see on Today? | **A.** The welcome block, and below it "Your day". The Daily Log, check-in, habits and week appear after the first dream is saved. **B.** The welcome block above everything that is there today. | **A**: one thing to do first. The other blocks can still be opened from the menu | **A** (recommended; chosen by the product owner) |
| D-99-4 | Which way starts the first dream? | **A.** The guide in 3 steps, everywhere. The two assessments are offered after the dream. **B.** The assessments first, as in "Guided setup" today. **C.** The plain dream form. | **A**: it is the only way that ends in a plan. **B** puts long questionnaires before the first result. This order touches the method, so it needs the product owner's word | **A** (recommended; chosen by the product owner) |
| D-99-5 | When is a weekly review due for the first time? | **A.** 7 days after the first dream is saved. **B.** As today, at once. | **A**: there is nothing to review before that | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

The requirements are written for option A of every decision.

### 6.1 WP1 Forms

| ID | Requirement |
|---|---|
| FR-99-01 | In every form dialog the buttons Save, Save & add another and Cancel stay in view at the bottom, while the fields scroll behind them. On a phone they stay above the keyboard when the browser allows it. |
| FR-99-02 | The buttons keep their order and names. The error of a failed save shows directly above them (V94). |
| FR-99-03 | These fields are in view, in this order: **Dream:** title, vision area, why important, success definition, target date, priority. **Goal:** title, dream, how you'll know it's done, target date, priority. **Step:** title, goal, target date, owner, priority. **Task:** title, step, due date, owner, priority. |
| FR-99-04 | All other fields stand behind **More details**, with a line that names them, as on Obstacles. The choice open or closed is not remembered: a new form starts short. |
| FR-99-05 | When a record is edited, More details starts open if one of its fields holds something other than the starting value. |
| FR-99-06 | Progress and actual hours are not shown when a task is created. They stay when it is edited. |
| FR-99-07 | The Rank hint is one line; the full text stands behind a small "What is this?". |
| FR-99-08 | The questions that make a dream clearer stand beside or below the fields they belong to, and tick themselves off as today. They do not push Save away. |
| FR-99-09 | The message form shows To, what you are asking for, why it would help them, subject and message, with smaller boxes that grow while typing. Its helpers stand in one line. |
| FR-99-10 | When a save fails because of a field behind More details, that part opens and the field gets the focus. |
| FR-99-11 | A complex step still asks "What is missing, and who or what could supply it?" as soon as it is marked complex. |

### 6.2 WP2 One start

| ID | Requirement |
|---|---|
| FR-99-12 | A person without a dream sees a welcome block at the top of Today: one sentence about what VMS does, the three steps of the guide, and the one blue button **Start my first dream**. |
| FR-99-13 | Until the first dream is saved, Today shows no Daily Log, check-in, habits, week or "Close the day", and nothing is called due (D-99-3, D-99-5). |
| FR-99-14 | After the dream is saved the block becomes **Your first plan**, with four lines: dream, goals, steps, first task. Done lines have a tick. The blue button opens Build my plan at the first line that is not done. |
| FR-99-15 | The block goes away when the first task exists, or when the person chooses **Hide**. It never appears for a person who already has a task. |
| FR-99-16 | Every "Create your first dream" link, and the empty pages of Dreams, the Vision Map, Plan checklist and Build my plan, open the guide (D-99-4). The plain form stays available as "Use the form instead". |
| FR-99-17 | With AI off, step 2 of the guide shows the fields directly, with one blue button to save. |
| FR-99-18 | "AI suggestions are off" is said at most once on a page, in small text, and only where AI would do something. |
| FR-99-19 | The assessments and the 2-minute check are offered after the first dream, on Build my plan, where they stand today. |

### 6.3 WP3 No dead ends

| ID | Requirement |
|---|---|
| FR-99-20 | Create dream, Create goal, Create step and Create task are never off only because a parent is missing. |
| FR-99-21 | When a parent is missing, the button opens a short dialog: what is needed first, in one sentence, and a button that leads there, such as "A task belongs to a step. Create a step first." With no dream at all, it leads to the guide. |
| FR-99-22 | After the parent is made this way, the person comes back and the form they wanted opens. |
| FR-99-23 | An empty list without filters shows no filter panel. The explanation and its button come first. |

### 6.4 WP4 Look and small mistakes

| ID | Requirement |
|---|---|
| FR-99-24 | Hints use the muted text colour. Green stays for "done" (DESIGN.md). |
| FR-99-25 | Helper boxes use the surface colour and a thin line, without a side stripe, in all three interface styles, light and dark. Warnings keep the warning colour. |
| FR-99-26 | S-1 to S-4 are corrected: the assistant button never covers another button; the menu and top bar name the guide and Build my plan as **Build my plan**; the two Khmer texts are added. |
| FR-99-27 | Five people new to VMS try the first minutes before phase 3 and after it. The time to the first dream and the first task is noted, and where they stop. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-99-01 | Save is in view in every form in scope at 1,280 × 800, 390 × 844 and 360 × 640 px, and with the text enlarged to 200%. |
| NFR-99-02 | WCAG 2.2 AA: the buttons at the bottom never hide the field that has the focus (2.4.11); More details tells a screen reader whether it is open; ticks are also said in words. |
| NFR-99-03 | Light and dark mode and all three interface styles follow DESIGN.md. |
| NFR-99-04 | Today does not load slower. The welcome block uses data that is already loaded, or one small request. |
| NFR-99-05 | No page scrolls sideways, at any width from 360 px. |
| NFR-99-06 | All new texts exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-99-1 | A create form shows at most 6 fields when it opens. A new field goes behind More details, unless a record cannot be saved without it. |
| BR-99-2 | A button that needs something first says so and leads there. |
| BR-99-3 | Nothing is called due or late before the person has a dream. |

### Data and API

| Item | Change |
|---|---|
| Database | None |
| Server | One rule: the weekly review of D-99-5, on Today, in the sidebar count and in reminders. No new endpoint |
| Browser | A shared form frame, shorter forms, the welcome block, create buttons that lead on |

### Example: the first screen

Today:

> 0 to do · 0 late · 0 done
> Your weekly review is due: steps done, blockers, and next week's priorities. [Start review]
> Daily Log: 0 of 4 required steps done …
> Nothing is due today. Create your first dream

After V99:

> **Welcome. Let's turn one dream into a plan.**
> 1 Choose a part of your life · 2 Describe the dream · 3 Add goals and first tasks
> **[Start my first dream]**

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-99-01 | When I open any create or edit form, I see Save without scrolling, on a laptop and on a phone. |
| AC-99-02 | A new dream shows 6 fields, a new goal, step and task 5 each. |
| AC-99-03 | I find every other field behind More details, and it is saved as before. |
| AC-99-04 | When I edit a task with estimated hours, More details is already open. |
| AC-99-05 | When a hidden field has an error, it opens and I am taken to it. |
| AC-99-06 | As a new person I see one blue button on Today, and nothing is due. |
| AC-99-07 | With AI off, I can go from that button to a saved dream, goal, step and task without looking for the next button. |
| AC-99-08 | After my first dream, Today shows what comes next and no longer says "Create your first dream". |
| AC-99-09 | After my first task, the block is gone and Today looks as it does now. |
| AC-99-10 | Without any step, Create task tells me what is needed and takes me there; afterwards the task form opens. |
| AC-99-11 | My first weekly review is due 7 days after my first dream, not before. |
| AC-99-12 | As a person with an existing plan, I see no welcome block, and Today has not changed. |
| AC-99-13 | On Build my plan, Next is never covered. |
| AC-99-14 | Hints are grey, and helper boxes are calm, in light and dark mode. |
| AC-99-15 | Quick add, "Save & add another", editing and the errors in dialogs work as before. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-99-1 to D-99-5; first round of FR-99-27 | – |
| 2 Forms | WP1, and the hints and helper boxes of WP4 (FR-99-24, FR-99-25) | Medium |
| 3 First minutes | WP2, WP3, S-1 to S-4; second round of FR-99-27 | Medium |

### Order with V97 and V98

| Order | Build | Why |
|---|---|---|
| 1 | V98 phase 2 (lists) | Approved, and used every day |
| 2 | V98 phase 3 (typed text) **together with** V99 phase 2 (forms) | Both change the same form dialog; doing them together avoids work done twice |
| 3 | V99 phase 3 (first minutes) | Best before new people are invited |
| 4 | V98 phase 4 (search, phone pages) | Larger, with a server change |

V97 is small and fits anywhere after its decisions.

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `components/common/CrudModalForm.tsx` and `Modal.tsx` (Save in view); the forms in `DreamsPage`, `GoalsPage`, `StepsPage`, `TasksBoardPage` and `CommunicationBuilderPage`; `styles/global.css` (`--hint`, `.coaching-panel`) |
| 3 | `pages/TodayPage.tsx` with a new welcome block; `pages/PageSection.tsx` (create button); `DreamCoachStartPage`; `nav-items.ts`; `DailyPlanService.java` (weekly review rule); `i18n/km.ts` |

### Tests to add

- Unit: fields in view and behind More details; open when needed; an error opens it; the welcome block in each state; the
  create button without a parent.
- Backend: the weekly review without a dream, after 6 days, after 7 days, and for existing people as before.
- Browser: Save in view for each form at three sizes; a new account from sign-in to the first task with AI off, on a
  laptop and a phone; nothing covers Next.
- The browser tests of V78, V86 and V94 still pass.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Someone misses a field that was in view before | More details names its fields; it is open when they are in use; the CHANGELOG and User Guide say it |
| Dreams become vaguer with a shorter form | Why important and success definition move **up**, and the clarity questions stay |
| The welcome block bothers people with a plan | It never shows once a task exists, and it can be hidden |
| Starting with the dream weakens the method's order | It is a separate decision (D-99-4); the assessments are offered right after |
| V98 and V99 change the same dialog at the same time | Build them in the order of section 9 |
| Few new people to test with | Five are enough to find the large problems; a colleague who never used VMS is fine |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-99-1 to D-99-5; accepts each phase |
| Content advisor | Checks the welcome text and D-99-4 against the method |
| Test participants | Five people new to VMS, at least two who read Khmer first |
| Khmer reviewer | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V99

| Candidate | Why not now |
|---|---|
| Khmer review inside the app | The review files hold 3,880 rows, and none has a corrected text filled in. Valuable, but it needs a reviewer first; when one is found, it is the best V100 |
| A tour with pop-up bubbles | People close it and forget it; a first screen that is clear needs no tour |
| An example plan to look at | Useful, but example records mix with real ones and must be removed again |
| Shorter weekly and monthly reviews | Proposed since V80; used once a week, and only after a plan exists |
| Shorter Appearance page (3,462 px high on a computer) | Visited rarely |
| Checking the email address at sign-up | Security; proposed in V93 as its own small BRD |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-99-1 to D-99-5: option A; building not started yet | 24 Dec 2026 |
