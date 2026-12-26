# Business Requirements Document

> **Document note:** BRD **V113.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to [V102.1.0](BRD_VisionMappingManagementSystem_v102.1.0.md). Everything in those documents stays in force
> unless a requirement below changes it. V113 is about **help with making and improving a plan**: Build my plan, the
> Dream Coach, the AI suggestions and Streamline keep what a person began, say honestly what happened, and speak with one
> voice. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request: "Write new BRD 113 for implement UX/UI current System save to directory
> docs/ BRD Sprint2/".
>
> **How the request was read:** the request names no topic. The topic was **chosen by the coordinating assistant, not by
> the product owner**, so that V112, V113 and V114, written at the same time, do not overlap. As for V98 to V102, this
> document advises what to improve next. Section 11 lists what was considered and left out.
>
> **Checked against** `main` at `656531a8`, by **using the running app** in a browser with an example plan (2 dreams,
> 3 goals, 3 steps, 3 tasks) at 1,280 × 800 px, and by reading the code. **No real AI was used:** the test app has no
> key. Where AI had to answer, be used up or fail, the test put a made-up answer in the place of the server's. Such
> results are marked **(made-up answer)**. Points marked **(code)** come from reading alone. Nothing is built yet.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v113.0.0 · **Status:** Decisions D-113-1 to D-113-5 are
> **answered: option A for each** (25 Dec 2026); building is not approved; **not built** · **Date:** 25 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V113 does |
|---|---|---|
| P-1 | **A plan that was begun can disappear without a word.** An unfinished plan in Build my plan is deleted 14 days after its last change **(code)**. No page says so. The Build my plan page does not mention unfinished plans, and opens the builder only for the current dream | The page lists unfinished plans, says until when they are kept, and warns before |
| P-2 | **"AI suggestions are off" is said for four different reasons.** A person who only has to give consent, or to wait until tomorrow, reads the same words as when AI is switched off. Streamline explains all four correctly | One set of texts, used everywhere, with the way on |
| P-3 | **Words and suggestions get lost.** Leaving the guide after typing a dream loses the words, without a question. Closing the assistant loses the typed message and, by the code, the suggestions that already used up a request | What was typed and what was suggested stays |
| P-4 | **A failure looks like "nothing here".** When the suggestions for Streamline cannot be loaded, the page does not show them and does not say so. The assistant's plan check says "Checking…" for ever. "Not now" on a suggestion has no Undo | Each failure says so, with Try again; Undo for "Not now" |
| P-5 | **The helper has many names, and spends requests unasked.** One screen showed "Ask the coach", "Ask the assistant", "Plan assistant" and "Dream Coach". Streamline asks AI by itself at each stage, also when its panel is closed | One name; a request only on a press; one clear count |

**P-1 is the most serious.** V11 decided the 14 days, and the User Guide names them, but a person who takes a two-week
holiday in the middle of a plan learns it only when the work is gone.

### Before and after

| | Today | After |
|---|---|---|
| Unfinished plans named on Build my plan (test: 1 unfinished plan, not for the current dream) | 0 of 1 | **1 of 1** |
| Reasons for "no AI" that the builder and the guide tell apart | 1 of 4 | **4 of 4** |
| Words typed in the guide, after going to Today and back | Gone | **Offered again** |
| AI requests sent by Streamline while its panel is closed, first two stages | 2 | **0** |
| Requests sent after the first one failed, "Suggest steps for all 3 goals" | 2 more | **0** |
| Solid blue buttons on a Streamline stage with 3 suggestions open | 7 | **1** |

"After" is what the requirements ask for. It was not tried.

**About V102's advice.** V102 advises not to write a V103 before phase 2 of V100, V101 and V102 is in use. Those phases
are on `main` now, but nobody has reported yet how they work in daily use. The product owner asked for this document
all the same. So V113 is small, its first phase repairs and adds no new page, and section 9 places it after V102
phase 3 and a round of UAT.

## 2. Project Background

### 2.1 An unfinished plan

Build my plan saves by itself while the person works and carries on where they stopped. That works well. Around it:

| Where | What was found |
|---|---|
| Server | A draft goes 14 days after its last change, by a daily clean-up **(code)** |
| Build my plan, the page in the menu | With an unfinished plan for a second dream, the page named neither the plan nor the dream |
| The same page | It opens the builder for the current dream only. For another dream the way leads through its own page or the Plan checklist |
| The same page, set-up finished | "Guided setup: 6 of 6 done" with six ticked lines stays above the button "Open the plan builder" |
| The builder | "Picked up where you left off.", without a date and without the 14 days |
| Plan checklist | "Continue Build my plan" and "Draft saved {date}", without the 14 days **(code)** |
| Translations | "Draft saved {date}. It is kept for 14 days after its last change." is still in the Khmer list, but no page uses it: the sentence was there once **(code)** |
| Discard draft | A question with the right numbers, then no Undo **(code)** |

In the guided set-up, "Add goals to the current dream" and "Add steps to those goals" lead to the Goals and Steps pages,
not to the same stages of the builder **(code)**.

### 2.2 Why is there no AI?

The server knows four reasons. The test gave each page each of them **(made-up answer)**:

| Reason | Builder, stage Goals, and the guide | Streamline | Dream Coach page |
|---|---|---|---|
| No consent yet | "AI suggestions are off." | Says it, names Account settings | Shows the consent card |
| Today's requests used | "AI suggestions are off." | "Suggestions come back tomorrow" | "They reset tomorrow" |
| The month's budget used | "AI suggestions are off." | "Suggestions come back next month" | "temporarily unavailable" |
| Switched off | "AI suggestions are off." | "switched off for now" | "temporarily unavailable" |

- V99 made the sentence short and said once a page. That stays. Only the reason and the way on are missing.
- The builder asks for the state once, when it opens. When the limit is reached in the middle, the Suggest buttons stay
  and each press gives an error **(code)**.
- With AI switched off, Streamline still shows a card "AI picks" that holds only the sentence that AI is off. At the end
  of a review "Get AI advice" is offered too **(code)**.

### 2.3 What gets lost

| Action | Result |
|---|---|
| Guide "Start my first dream": type the dream, press Today, go back | No question. The guide starts at step 1 again, and the words are gone **(made-up answer)** |
| The same after the AI's questions were answered | By the code, the answers and the AI's wording go too **(code)** |
| Assistant in the builder: type a question, close, open | The field is empty **(made-up answer)** |
| Assistant on Today: the same | The field is empty **(made-up answer)** |
| Assistant in the builder: get suggested changes, then close it or go to another stage | The cards are gone, and the request was used **(code)** |

V98 phase 3 keeps the text of nearly every form. The guide and the assistants are not among them.

### 2.4 Failures that look like something else

| Test | What the person sees |
|---|---|
| The list "worth streamlining" cannot be loaded **(made-up answer)** | "No Streamline reviews yet" and nothing about the list |
| "Not now" on a suggestion, and saving it fails **(made-up answer)** | It vanishes without a word; next time it is back. When saving works, it is hidden for 90 days, also without a word or Undo |
| The assistant's "Plan check for this section" fails **(made-up answer)** | "Checking…", still after 10 seconds |
| "Suggest steps for all 3 goals" when AI fails **(made-up answer)** | All three requests are sent, one after another. No progress, no Cancel. Stage Tasks has both for the same action |
| The builder cannot load **(made-up answer)** | The error, without **Try again** |

### 2.5 One helper, many names

| Place | Name |
|---|---|
| Side menu | Ask the coach |
| Its page, and the round button on most pages | Dream Coach, or Assistant when the tools of V83 are on |
| Builder and Plan checklist, button | Ask the assistant |
| Builder and Plan checklist, panel and round button | Plan assistant; while it works: "The Dream Coach is thinking…" |
| Cards on Vision Areas, Dreams and a dream's page **(code)** | Plan assistant |
| The guide for a first dream | Dream Coach, also when no AI is there |

Two things make it worse. Some people have a **human** coach, so "Ask the coach" can be read as a message to that person.
And the "Plan assistant" on a dream's page saves straight into the plan, while the one in the builder changes a draft.

### 2.6 What a request costs

A person has 20 AI requests a day unless an admin changes it, and 15 for one draft in the builder **(code)**. The builder
shows only what is left in the draft. Streamline sends one request by itself the first time a stage is opened in a
session, unless saved suggestions still fit (D-30-5). In the test **(made-up answer)** two stages sent two requests while
the panel was closed. By the code, a review of five stages can so use 5 of the 20.

### 2.7 Small mistakes

| ID | Found |
|---|---|
| S-1 | Deleting one or all conversations uses the browser's own question box, in the browser's language, not the app's **(code)** |
| S-2 | Seven solid blue buttons on one Streamline stage with three suggestions open **(made-up answer)**. DESIGN.md allows one |
| S-3 | On the Plan checklist, Try again after a failed list of dreams loads the whole app again **(code)** |

### Strengths (keep)

- The builder saves by itself, shows "Saved 07:35 AM", and asks before leaving while something is not saved.
- Nothing from AI enters the plan without a press, and an added plan can be undone for 7 days.
- Every stage works without AI, with good questions of its own.
- Plan checklist: "Core plan 4 of 4", one next action, and a way straight to the right stage.
- Streamline shows a preview with the size and the time before a review starts, and explains every reason for "no AI".

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-113-1 | No plan is lost by surprise | Every page that shows a draft names the day it goes; none is deleted without a notice on Build my plan in the 14 days before |
| BO-113-2 | People know what they can do about missing AI | In a test, 4 of 5 people say correctly why there is no AI and what they can do, for each of the four reasons |
| BO-113-3 | Typed words and paid suggestions stay | The five tests of 2.3 keep everything |
| BO-113-4 | A failure is never silent | The five tests of 2.4 show a message with a way on |
| BO-113-5 | A request is the person's choice | 0 AI requests without a press |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Build my plan (the page and the builder) and the Plan checklist, as far as sections 2.1 to 2.7 name them.
- The guide for a new dream, the Dream Coach or Assistant, the plan assistant, and the AI cards for the plan.
- Streamline: list, suggestions, AI panel and the end of a review.
- What all of these say when AI is missing, used up or failing.

**Out of scope**

- What the AI is asked and what it answers, the model, the budget and the limits themselves.
- The seven stages of the builder and the five of Streamline, and what they ask.
- The first minutes of a new person and the forms (V99, built).
- The look and the solid buttons of Build my plan, and the Account and AI settings pages (V105).
- Today and the week (V111); dates, timeline and reminders (V112); sign-in, language and connecting Claude (V114).
- The pages of coaches (V104), learning and growth (V107), reviews and sharing (V108 and V110).
- All versions named here from V104 on are documents whose decisions are open.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-113-1 | Build my plan with unfinished plans, a choice of dream, and the day a draft goes |
| DL-113-2 | Kept words and suggestions in the guide and the assistants |
| DL-113-3 | One set of texts for "no AI", used by all pages |
| DL-113-4 | One name for the helper, one count of requests, no request without a press |
| DL-113-5 | Honest failures, Undo for "Not now", S-1 to S-3 |
| DL-113-6 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v113.csv`), `docs/UAT_V113.md` |

## 5. Assumptions & Constraints

### 5.1 Assumptions

- Some people stop for more than two weeks while making a plan. How often a draft is deleted is not known. The server
  writes the number to its log at each clean-up, so it can be counted before phase 2.
- Fewer automatic requests also cost less. How much is not known.

### 5.2 Constraints

- The stack does not change. No new library.
- **No migration is expected:** the day a draft goes is stored already. This is to be confirmed when building.
- **Privacy stays as it is.** A draft is seen only by its owner, not by a coach, a report or an export. Nothing goes to AI
  before consent. The box "Also look at my fear journal" stays unticked and counts for one request only. Kept words
  follow the rules of V98: they stay in the browser tab and go at sign-out.
- Existing calls of the API go on working (API version 1).
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-113-1 | How much of this to build? | **A.** All, in three building phases, repairs first. **B.** Only phase 2 (nothing lost, nothing silent) | **A** | **A** (recommended; chosen by the product owner) |
| D-113-2 | How long is an unfinished plan kept? | **A.** 90 days after the last change, with the day shown. **B.** 14 days as today, with the day shown | **A**: 90 days is the span Streamline already uses, and covers holidays and illness. If less stored text is wanted, B is enough, as long as the day is shown | **A** (recommended; chosen by the product owner) |
| D-113-3 | What is the AI helper called? | **A.** "Assistant" everywhere. **B.** "Dream Coach" everywhere. **C.** Two names, as today | **A**: V83 and V84 already moved to it, and it cannot be taken for the human coach | **A** (recommended; chosen by the product owner) |
| D-113-4 | May Streamline ask AI by itself? | **A.** Only on a press; saved suggestions still show at once. This changes D-30-5. **B.** As today, but the page says that it uses a request | **A**: the person decides what the day's requests are for | **A** (recommended; chosen by the product owner) |
| D-113-5 | What happens to the AI cards that save straight into the plan? | **A.** They stay, say so, and offer the builder beside them. **B.** They go, and a link to the builder takes their place | **A**: quick help for one goal stays | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

The requirements are written for option A of every decision, which the product owner chose on 25 Dec 2026.

### 6.1 WP1 Nothing begun is lost

| ID | Requirement |
|---|---|
| FR-113-01 | An unfinished plan is kept for 90 days after its last change (D-113-2). Drafts that exist at the release get the longer time too. |
| FR-113-02 | Build my plan shows **Plans in progress** first: the dream, the stage, the day of the last change, "Kept until {date}" and **Continue**. The current dream comes first, then the newest. With none, nothing is shown. Archived dreams are left out, and hidden ones follow V102.1. |
| FR-113-03 | In the last 14 days before a draft goes, its line says "Will be deleted on {date}" and offers **Keep it**, which starts the 90 days again. |
| FR-113-04 | The builder's notice and the Plan checklist name the same day: "Picked up where you left off on {date}. Kept until {date}." |
| FR-113-05 | Build my plan offers a choice of dream, with the current dream chosen first. The choice opens the builder and does not change the current dream. Without a current dream the choice still works. |
| FR-113-06 | In the guided set-up, "Add goals" and "Add steps" open the builder at that stage. When all six are done, the list folds into one line below the builder. |
| FR-113-07 | After **Discard draft** the message has **Undo**, as long as the page is open. It brings back the content and the number of requests already used. |
| FR-113-08 | The guide for a new dream keeps the area, the words, the answers and the fields, by the rules of V98 (FR-98-13 to FR-98-18), and offers **Restore what you typed**. |
| FR-113-09 | A message typed to the helper stays when its panel is closed, until it is sent, cleared, or the person signs out. |
| FR-113-10 | Suggested changes that were neither applied nor dismissed stay when the panel is closed or the stage changes. They show again at the same place, with no new request, until the person leaves the builder or asks again. A card whose item is gone is left out. |

### 6.2 WP2 Say why there is no AI

| ID | Requirement |
|---|---|
| FR-113-11 | All places use the texts of the table "What VMS says" below. No place says "off" when AI is not switched off. |
| FR-113-12 | Without consent the line has **Allow AI**, which opens the consent card of today on the spot. Its text stays as it is. After consent the Suggest buttons appear without a new start. A person who does not want AI can hide the line. |
| FR-113-13 | The sentence stands once on a page, small, and only where AI would do something (FR-99-18 stays). With AI switched off, Streamline shows no card "AI picks" and no "Get AI advice". |
| FR-113-14 | The state is read again after every failed request, and when the person comes back to the tab. When a limit is reached in the middle, the buttons give way to the sentence. |
| FR-113-15 | When a request fails, the message says that nothing in the plan changed, and offers **Try again**. |

### 6.3 WP3 One helper, on request

| ID | Requirement |
|---|---|
| FR-113-16 | The helper is called **Assistant** in the menu, on its page, on every button and panel, and while it works (D-113-3). The search window still finds it by "Dream Coach" and "coach". The address `/dream-coach` keeps working. |
| FR-113-17 | The guide for a new dream is called "Start a dream", with or without AI. |
| FR-113-18 | The cards on Vision Areas, Dreams and a dream's page are called **AI suggestions**. They say "Saves straight to your plan", and the one on a dream's page also offers **Build it step by step** (D-113-5). |
| FR-113-19 | Where a request can be sent, one line says how many are left: the smaller number of "in this draft" and "today", and on a press both. |
| FR-113-20 | A button that sends more than one request says so before: "Suggest steps for all 3 goals · uses up to 3 requests". |
| FR-113-21 | Streamline sends a request only on a press (D-113-4). The closed line says "3 suggestions" when saved ones exist, or else "Ask AI for this stage · uses 1 request". |

### 6.4 WP4 Honest failures and small mistakes

| ID | Requirement |
|---|---|
| FR-113-22 | "Suggest steps for all goals" works like the same action for tasks: it shows "1 of 3 goals", has **Cancel**, and stops at the first error. What has arrived stays. |
| FR-113-23 | When suggestions, picks, saved results or the plan check cannot be loaded, the place says so with **Try again**. "Checking…" ends with an answer or with that message. |
| FR-113-24 | The builder, the guide, the Dream Coach page, the Streamline list and its preview offer **Try again** when they cannot load. No page loads the whole app again for it (S-3). |
| FR-113-25 | "Not now" on a Streamline suggestion says "Hidden for 90 days." with **Undo**. When saving fails, the suggestion comes back with the error. |
| FR-113-26 | Deleting conversations uses the app's own dialog (S-1). It names the conversation, or says how many go, and shows its own error (V94). It still cannot be undone, and says so. |
| FR-113-27 | A Streamline stage has one solid button: **Done, next stage**. Apply, Apply selected, Delete and the others are outline buttons (S-2). |

### What VMS says

| State | Text | Way on |
|---|---|---|
| No consent yet | "AI can suggest here if you allow it." | **Allow AI** |
| The draft's requests used | "This draft has used its {limit} AI requests. Go on with the questions here." | – |
| Today's requests used | "You have used today's AI requests. They come back tomorrow." | – |
| The month's budget used | "AI is used up for this month. It comes back on {date}." | – |
| Switched off, for all or for the group | "AI suggestions are off." | – |
| The state cannot be read | "We could not check if AI is available." | **Try again** |
| A request failed | "AI could not answer. Nothing in your plan changed." | **Try again** |

The texts are proposals. The Khmer texts are drafts for review.

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-113-01 | Build my plan with 20 dreams and 5 unfinished plans is usable as fast as today; the list of drafts does not carry their content. |
| NFR-113-02 | A person reads, extends and deletes only their own drafts. A test checks this with two people. |
| NFR-113-03 | Kept words, answers and suggestions never go to a log, a statistic or the address of a page. |
| NFR-113-04 | WCAG 2.2 AA: states, progress and errors are read out; after a panel closes, the focus is back on its button. |
| NFR-113-05 | At 390 px, in English and Khmer, nothing scrolls sideways and buttons are at least 44 px high. |
| NFR-113-06 | Light and dark mode and all interface styles follow DESIGN.md. |
| NFR-113-07 | All new texts exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-113-1 | Nothing a person wrote is deleted by a date that VMS did not show them. |
| BR-113-2 | An AI request is sent only after a press that says what it does. |
| BR-113-3 | What a request has brought is not asked for again only because a panel was closed. |
| BR-113-4 | "Nothing found" is said only when the server has answered that there is nothing. |

### Data and API

| Item | Change |
|---|---|
| Database | None expected. The time a draft is kept is one value on the server; existing drafts get a new last day at the release |
| Server, existing calls | A draft's answer already names the day it goes; the pages only have to show it. Nothing is removed |
| Server, new calls | A list of a person's own drafts without their content (shared with V111); a call to keep a draft longer; a call to take back "Not now" |
| Browser | The pages and components of section 9 |
| Connector for Claude | No change |
| Baselines | `openapi.json` and the contract snapshot are made again |

### Example: Build my plan

> **Plans in progress**
> Open a small library · Goals · changed 25 Dec · kept until 25 Mar **[Continue]**
>
> **Plan a dream**
> Dream: Become a public health researcher (current) ▾ **[Open the plan builder]**
>
> Guided setup: 6 of 6 done ▸

## 8. User Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-113-01 | I begin a plan for a dream that is not my current one. Build my plan names it with the day it is kept until, and Continue opens it at the same stage. | FR-113-01, FR-113-02 |
| AC-113-02 | A draft that goes in 10 days says so. I press Keep it, and the day moves. | FR-113-03 |
| AC-113-03 | The builder and the Plan checklist name the same day. | FR-113-04 |
| AC-113-04 | I choose another dream and open its builder. My current dream is the same as before. | FR-113-05 |
| AC-113-05 | "Add goals" in the guided set-up opens the stage Goals. With all six done, the builder comes first. | FR-113-06 |
| AC-113-06 | I discard a draft and press Undo: my goals are back, and so is the number of requests used. | FR-113-07 |
| AC-113-07 | In the guide I type my dream, go to Today and come back: my words are offered. After signing out they are gone. | FR-113-08 |
| AC-113-08 | I type a question to the Assistant, close it and open it: the question is there. | FR-113-09 |
| AC-113-09 | I get three suggested changes for Goals, look at Steps and come back: they are still there, and no request was used. | FR-113-10 |
| AC-113-10 | For each state of "What VMS says", the builder, the guide, Streamline and the Assistant say the same sentence. | FR-113-11 |
| AC-113-11 | Without consent I press Allow AI on the stage Goals, agree, and can press Suggest goals at once. | FR-113-12 |
| AC-113-12 | With AI switched off I read it once on a page, and find no AI card or button on Streamline. | FR-113-13 |
| AC-113-13 | My last request of the day is used in the builder: the buttons give way to "They come back tomorrow". | FR-113-14 |
| AC-113-14 | From the menu to the panel I read one name for the helper. Searching for "Dream Coach" finds it. | FR-113-16, FR-113-17 |
| AC-113-15 | On a dream's page I can tell that a suggestion saves straight to my plan. | FR-113-18 |
| AC-113-16 | With 9 requests left in the draft and 4 today, I read 4. | FR-113-19 |
| AC-113-17 | I go through all five stages of Streamline without pressing an AI button: my count for the day is the same. | FR-113-21 |
| AC-113-18 | The button for three goals says "uses up to 3 requests". AI fails on the second: I see the steps of the first, an error that says nothing in my plan changed, and no third request is sent. | FR-113-15, FR-113-20, FR-113-22 |
| AC-113-19 | With the server's answers cut off, each of the pages of FR-113-24 says so, and Try again works when it is back. | FR-113-23, FR-113-24 |
| AC-113-20 | I press Not now and then Undo: the suggestion is back, also on my phone. | FR-113-25 |
| AC-113-21 | The question before deleting a conversation is in my language and names it. | FR-113-26 |
| AC-113-22 | On a Streamline stage with suggestions open, only Done, next stage is solid blue. | FR-113-27 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-113-1 to D-113-5: answered, option A. Still to do: count the deleted drafts in the server's log | – |
| 2 Nothing lost, nothing silent | FR-113-01 to FR-113-04, FR-113-08 to FR-113-10, and FR-113-22 to FR-113-25 | Medium |
| 3 Why there is no AI | WP2, and FR-113-19 to FR-113-21 | Medium |
| 4 One name, calmer pages | FR-113-05 to FR-113-07, FR-113-16 to FR-113-18, FR-113-26 and FR-113-27 | Small |

### Order with the open phases of earlier BRDs

On `main` at `656531a8`, V97, V98, V99, V100 and V101 and phase 2 of V102 are built. V102.1 (show and hide) was merged
after that check. Open are V102 phases 3 and 4. This is a recommendation; the place among V103 to V116 is
for the product owner.

| Order | Build | Why |
|---|---|---|
| 1 | V102 phase 3 (one truth) | Finish what was begun |
| 2 | A short round of UAT on V98 to V102 | V102's own advice: the next findings should come from people |
| 3 | **V113 phase 2** | People lose work without knowing it, and the change is small |
| 4 | V102 phase 4 (Dashboard) | As that document has it |
| 5 | **V113 phase 3** | Best before AI is switched on for many people |
| 6 | **V113 phase 4** | Many texts change. Together with V105, once its decisions are answered, so that the Khmer review happens once |

If only one part of V113 is built, it should be phase 2. If even that is too much, FR-113-01 to FR-113-04 stop the worst.

**Other drafts.** V103 to V112 and V114 to V116 are drafts for the product owner; V105 and V108 are on `main`, the
others are open pull requests. They touch V113 here:

| Draft | Point of contact | How V113 deals with it |
|---|---|---|
| V111 (day and week) | It asks for the same list of plans in progress (FR-111-24, FR-111-25) and the same kept words in the guide (FR-111-26). It does not name the 14 days | **Built once**, by the version that comes first. FR-113-02 and FR-113-08 are written to fit. V113 adds the day a draft goes, the longer time and Keep it |
| V105 (look, settings) | One solid button on Build my plan; a helper button that covers nothing | Left to V105 |
| V104 (coaches) | What a coach sees of Streamline | Left to V104 |
| V108, V114 | The dates in the Streamline list | Left to them |

### Where the work goes

| Phase | Files |
|---|---|
| 2, server | `PlanBuilderDraftService` and `AiPlanController` (time kept, list, keep longer); `StreamlineReviewController` and its service (take back "Not now") |
| 2, browser | `BuildMyPlanPage.tsx`, `PlanBuilderPage.tsx`, `PlanPage.tsx`, `DreamCoachStartPage.tsx` with `useFormDraft.ts` as it is; `DreamCoachChat.tsx`, `plan-assistant/PlanAssistant.tsx`; `StepsStage.tsx`, `useAiAction.ts`; `StreamlineListPage.tsx`, `StreamlineStart.tsx`, `StreamlineSuggestionsPanel.tsx` |
| 3 | One shared part for the state of AI, in place of `AiStatusNotice.tsx`, `aiUnavailableMessage` and the single sentences in the builder, the guide, `AiPlanAssistant.tsx` and `AiStartAssistant.tsx`; `common/AiConsentCard.tsx` as it is; `StreamlineAiPicks.tsx`, `GroundSuggestions.tsx`, `StreamlineReviewPage.tsx`; `BuilderNav.tsx` |
| 4 | `nav-items.ts`, `Sidebar.tsx`, `config/pageNames.ts`, `CommandPalette.tsx`, `DreamCoachLauncher.tsx`, `DreamCoachPage.tsx`, the AI cards; the server's set-up links in `GrowthSummaryService` |

### Tests to add

- Backend: the day a draft goes, before and after a change and after Keep it; the clean-up; the list and the calls with two
  people; taking back "Not now".
- Unit: each state of "What VMS says" in each place; kept message and cards; stop at the first error and on Cancel; no
  request without a press; one solid button.
- Browser: the tests of 2.1 to 2.4 again, with made-up answers for AI; Build my plan with 0, 1 and 5 unfinished plans, in
  English and Khmer, at 390 px.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| More private text is stored for longer | Only the owner can read a draft; the day is always shown; Discard stays one press away |
| An old draft no longer fits the plan | The builder already compares a draft with the plan when it opens; a test covers a draft of 80 days |
| People miss the automatic suggestions in Streamline | The closed line offers them in words; saved suggestions still show at once |
| A new name confuses people who know "Dream Coach" | The search still finds the old name, the address stays, and the CHANGELOG and User Guide say it |
| Kept suggestions no longer fit after the person changed something | A card whose item is gone is left out, and applying a card is still checked as today |
| "Allow AI" is felt as pressure | A quiet line, not a box; the consent card keeps its full text; the line can be hidden |
| The tests used made-up AI answers | Phase 3 ends with a round of UAT in a system with real AI |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answered D-113-1 to D-113-5; approves building and accepts each phase |
| Coach | Says whether people take "Ask the coach" for a message to them |
| UAT testers | One person in the middle of a plan; one without AI consent; one who uses Streamline |
| Khmer reviewer | Checks the new texts and the one name for the helper |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V113

| Candidate | Why not now |
|---|---|
| Fewer stages in Build my plan | V53 to V58 and V76 shaped them; it needs to be seen in use, not read |
| One helper with tools in the builder too | D-84-5 keeps the draft cards there on purpose |
| Search and names for old conversations | Useful only with many conversations; how many people have is not known |
| Undo for deleted conversations | Deleting private talk should be final |
| A smaller advice for tiny goals in Streamline | For a new goal with one step and one task the preview said "Worth boiling it down first". That follows V82's rule for new work; people who use it should say whether it helps |
| A reminder by e-mail before a draft goes | Reminders belong to V112 |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-113-1 to D-113-5: option A; building not approved | 25 Dec 2026 |
