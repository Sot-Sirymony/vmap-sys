# Business Requirements Document

> **Document note:** BRD **V107.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the
> later BRDs. Everything in those documents stays in force unless a requirement below changes it. V107 makes the
> **learning and growth pages one path**: what a person writes there is safe, leads to something in the plan, and the
> next thing to do is easy to see. It does not remove a page, a feature, a field or any data (D-66-1).
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 107 for implement UX/UI current System save to
> directory docs/ BRD Sprint2/".
>
> **How the request was read:** the request names no topic. Several BRDs are being written at the same time, so the
> coordinator gave each one its own topic, and this one the learning and growth pages. The product owner may choose
> another topic. "Implement" was read as "write down what to build"; nothing is built with this document. Section 11
> lists what was considered and left out.
>
> **Checked against** `main` at `8be2bda3`, by **reading the code** only. No browser was used and nothing was measured.
> Sizes, times and what people think about these pages are therefore not known.
>
> **Order of building:** V102 advised not to write a further BRD before phase 2 of V100, V101 and V102 is in use. The
> product owner asked for this one anyway. That does not make it urgent: see section 9.
>
> **Document ID:** BRD_VMS_v107 · **Status:** Built; Khmer review and UAT to do. The product owner asked for
> all phases on 27 Dec 2026; D-107-2 to D-107-6 follow the recommended option A · **Date:** 24 Dec 2026

---

## 1. Executive Summary

VMS has more than ten pages for learning and growing. Each works alone. Together they have five problems:

| # | Problem found | What V107 does |
|---|---|---|
| P-1 | **Archived entries cannot be brought back.** In Setbacks, Criticism, Character and Relationship Log, one press on **Archive** removes an entry: no question, no Undo, no list of archived entries. Verses ask first, but cannot be brought back either | Undo and Restore, as for the plan since V102 |
| P-2 | **Text and answers are easily lost.** None of the 12 pages with a form keeps what was typed. The checks ask for 50 answers in all, and leaving the page loses those not saved | Unsaved text and answers are kept, as V98 now does for the forms of the plan |
| P-3 | **What people learn stops in the log.** "Next try", "The change I will make", "One action this week" and "First test" are plain text. None can become a task. Two of them can be ticked as done on the server, but no page offers it | **Add to my plan**, and a tick for done |
| P-4 | **Two checks on one page point in opposite directions.** In the quick check 5 is good; in the full check 10 is bad. Both show the same six names with a number | One wording for both: "holds you back a lot, some or little" |
| P-5 | **There is no path.** The pages stand in four groups of the menu. Five of them (Setbacks, Criticism Log, Character Log, Passion Check, Work Style) have no link from any other page. After a module, no button leads to the next one | "Where I am" at the top of the learning page, and a way on after each step |

**P-1 and P-3 matter most.** P-1 is a gap that V102 closed for the plan, and that is still open for the most personal
texts in VMS. P-3 is why these pages feel like homework (**Assumption**): the writing has no effect on the plan.

### Before and after

| | Today | After |
|---|---|---|
| Kinds of private entry that can be restored in the app, of the four logs and verses | 0 of 5 | **5 of 5** |
| Pages with a form or questions that keep unsaved text or answers | 0 of 12 | **12 of 12** |
| Written next actions that can become a task (setback, criticism, chain plan, fear) | 0 of 4 | **4 of 4** |
| Directions of the scale for the same six barriers | 2 | **1 in words** |
| Presses from a finished module to the next one | 2 (Back to modules, then the module) | **1** |
| Growth pages of section 2.1 missing from the Khmer and phone tests | 8 | **0** |

"Today" was counted in the code. "After" is what the requirements ask for. It is a target, not a result.

**What is asked now:** answers to six decisions (section 5.3). If only one phase is built, it should be **phase 2**: it is
the smallest, needs no migration, and protects private text.

## 2. Project Background

### 2.1 The pages

| Page | Address | Place in the menu | What it holds |
|---|---|---|---|
| Session Path | `/modules` | Super-achiever | 15 lessons in order; 5 have an exercise form, 10 are done on another page |
| Profile Assessment | `/profile-assessment` | Super-achiever | 10 statements, 1 to 5; again after 90 days |
| Strengths & gaps | `/strengths` | Super-achiever | Made easier in V79 |
| Setbacks & Attempts | `/setbacks` | Super-achiever | Log |
| Work Style | `/work-style` | Super-achiever | 16 pairs of statements |
| Chain Assessment | `/assessment` | Dream conversion | Quick check (6), full check (18), results, My inner blockers |
| Chain Plans | `/chain-plans` | Dream conversion | One plan for each of six chains |
| Criticism Log | `/criticism-log` | Dream conversion | Log |
| Passion Check | `/passion-check` | Dream conversion | One question a week |
| Character Log, Relationship Log | `/character-log`, `/relationship-log` | Wisdom | Logs |
| Verse Library | `/verses` | Wisdom | Saved verses |
| Journal | `/journal` | Look back | Fear log, and attitude check-ins made on Today |
| Module content | `/settings/module-content` | None; a button on Session Path, for editors | Text and order of the lessons |

The Daily Log also stands under Wisdom; V101 covers it. The Dashboard shows gratitude and the figures of the three
frameworks; V102 covers it.

### 2.2 The logs: alike, and not alike

Four logs share one component (`components/growth/LogPage.tsx`). The others were built one by one.

| | Four logs | Fear log | Verses | Strengths |
|---|---|---|---|---|
| Question before archiving | No | No | Yes | Only when a linked record exists |
| Message or Undo after it | No | No | No | No |
| Show archived and restore | **No** | Yes | **No** | Yes |
| Button | "Archive" | "Remove" (X) | "Archive" | "Remove" (X) |
| Form | Hidden until needed | Always open, above the list | Hidden | One line, then a window |
| Edit brings the form into view | **No** | Yes | **No** | Yes, a window |
| Search or filter | None | None | Search and life area | By dream |

- An archived log entry or verse stays in the database and in the person's export. On the server there is a way to
  archive it, but none to list or restore it. For fears there is.
- In the four logs and in Verses the form opens at the top of the page. Someone who presses **Edit** on an entry far down
  sees nothing happen. In the logs the form also does not say whether it adds or changes an entry.
- When archiving a verse fails, nothing is shown (`VersesPage.tsx`: the call has no error handling).

### 2.3 Criticism has three homes

| Place | What is written |
|---|---|
| Criticism Log (V66) | Who, what was said, the useful part, the change |
| Obstacles, conflict worksheet | What was overstated, the way it was said, the useful point; can already become a task |
| The lesson "Learn From Criticism" | Who, the valid point, the response, the action |

The button **Criticism log** on the Journal opens **Obstacles**, not the Criticism Log. The weekly practice for "Avoiding
criticism" also sends people to Obstacles. Both were right before V66 and were not changed when the log came.

### 2.4 Learning does not reach the plan

| Written on | Field | What happens to it |
|---|---|---|
| Setbacks | Next try | Shown on the entry. The entry can name a goal, but the page of the goal does not mention it |
| Criticism Log | The change I will make | Shown. The server can store "change made on" (`PUT /growth/criticism-entries/{id}/change-made`); no page uses it |
| Chain Plans | One action this week | The server keeps one action for each week, with a done tick, last week's text and earlier weeks. The page shows only the box. In a new week the box is **empty without a word** |
| Fear log | A low-risk first test | Shown. An entry can hold a dream on the server; the form does not offer it |

The server part of the second and third row was built for BRD V69; the pages were not. TODOS.md keeps two other parts of
V69: prompts on Chain Plans, which wait for the content advisor's texts, and figures on Growth metrics.

### 2.5 The checks

| Check | Statements | Scale | A high number means | Again after |
|---|---|---|---|---|
| Quick check | 6 | 1 to 5 | **Good** | Any day |
| Full check | 18 | 1 to 10 | **The chain holds you back** | 30 days |
| Profile Assessment | 10 | 1 to 5 | Good | 90 days |
| Work Style | 16 pairs | A or B | – | Any day |

- Quick and full check stand on **one page**. "Fear of failure 5" is the best result in the table at the top, and "Fear
  of failure: 8" is a bad one in the chips at the bottom. The subtitle, "See how much each of six
  common barriers holds you back", fits only the full check.
- The page uses three words for the same six things: barrier, chain and, close to them, inner blocker.
- The full check must be answered in one go; the page counts the answers but does not show which one is missing.
- V69 also asked for one calm line that the checks are a planning tool and not therapy, and for a help line beside a very
  high score. The server sends the help lines with the full check. The page does not show them.

### 2.6 The lessons

- Exactly one lesson is open at a time, because each opens the next. The button **Which module should I do next?** can
  therefore only name the one that the list already shows.
- A lesson can be finished in two ways: tick the action step, or save the exercise. Both are solid buttons on the same page,
  and no text says that one is enough.
- After the action step the page says "The next module is open", without a link. After the exercise it offers **Back to modules**.
- For the 10 lessons done elsewhere there are two buttons to the same place, "Open Dreams" and "Go there". On the other
  page nothing says why one is there, and there is no way back. The assessment already has such a way back when it is
  opened from Build my plan (V57).
- Long answers, such as the pitch in "Make a Clear Ask", are typed into a field of one line, and an
  exercise with an empty field cannot be saved.

### 2.7 Who can read it

| Kind | Coach | Claude or the assistant |
|---|---|---|
| Fears, attitude, inner blockers | Only when the person shares journals (Account) | Fears and attitude help the Dream Coach when the person allowed AI |
| Setbacks, Character, Relationship Log | Never | Only with the permission "private reflections" (V73) |
| Criticism Log | Never | Only with a permission of its own (V74) |
| The pitch in "Make a Clear Ask" | Yes, once it is saved | When the person asks for help there |

The rules are right and strict. **The texts are not:** the four logs always say "Your coach and the AI never read them",
also to people who gave that permission. The page "Connect Claude" says "Your criticism journal is never shared", while
the connection offers a box for it. The Journal says "Private", but not whether it is shared at the moment.
The page of "Make a Clear Ask" does not say that the coach can read the pitch.

### Strengths (keep)

- Every page has a sentence that says what it is for, and an empty state in words.
- Chain Plans puts the focus chain first; Setbacks asks for a lesson before "Complete".

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-107-1 | A private text is never lost by one press | In tests, every kind of entry comes back with Undo and with Restore |
| BO-107-2 | People go on where they stopped | In tests, text and answers are still there after leaving the page and after a reload |
| BO-107-3 | Learning changes the plan | Share of people with an entry in a month who make at least one task from it, counted only as a total and without reading any text. No target yet: `[TBC]` after one month of use |
| BO-107-4 | People know what to do next | 4 of 5 people name their next learning step within 10 seconds of opening the page |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The pages of section 2.1, except the Daily Log.
- The way from a private entry to a task.
- The sentences about who can read an entry, on these pages and on "Connect Claude".

**Out of scope**

- The Daily Log (V101) and the Dashboard (V102, D-102-4).
- Weekly and monthly summaries, Insights, reports, export and sharing (planned for V108). What coaches and admins see (planned for V104).
- New lessons, statements, examples or prompts. The content advisor writes them; the 18 statements and the action steps
  still wait for the content review of V66 (Q-66-1).
- Merging logs, or moving old entries.
- The rules of the checks: number of statements, points, bands, days until the next take.
- The look of the pages beyond what a requirement needs (planned for V105).

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-107-1 | Undo, Restore and kept text on all growth pages |
| DL-107-2 | True privacy lines |
| DL-107-3 | **Add to my plan** and done ticks |
| DL-107-4 | One reading of the checks, and answers that wait |
| DL-107-5 | "Where I am", and a way on and back for lessons |
| DL-107-6 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v107.csv`), `docs/UAT_V107.md` |

## 5. Assumptions & Constraints

### Assumptions

- **Assumption:** people write in these pages on a phone in short moments, and are interrupted. It was not measured.
- **Assumption:** most people have fewer than 100 entries in one log. `[TBC]` before building FR-107-06.

### Constraints

- The stack does not change. No new library.
- Private text stays private: a coach, a shared plan, a reminder and Search never show it (BR-107-1).
- Unsaved private text stays in the browser tab and goes at sign-out, as V98 decided for the plan (D-98-5, FR-98-16).
- Phase 3 needs **one small migration** with optional columns. Its number is the next free one at the time of merging
  (the highest today is V181).
- The method's texts are original wording and stay so.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-107-1 | How much of this to build? | **A.** All, in four building phases. **B.** Only phases 2 and 3 (safe entries, and from learning to the plan). **C.** Only phase 2. | **A**, and stop after each phase to see whether the next is still wanted | **A** (27 Dec 2026) |
| D-107-2 | What does **Add to my plan** do? | **A.** It opens the task form with the text filled in. The person chooses the step, may change the words, and saves. The entry then shows the task and its state. **B.** The same, but the entry does not remember the task. No migration. **C.** VMS makes the task by itself. | **A**: the entry shows what came of it. **C** would put private words into the plan, which a coach can read, without a look at them | **A** (27 Dec 2026) |
| D-107-3 | Where does a person see the path? | **A.** At the top of the Session Path page, with the menu as it is. **B.** On a new page "My growth". **C.** By putting all growth pages into one group of the menu. | **A**: no new page, and the menu of V77 was chosen by the product owner. **C** can follow if the test shows that people still search | **A** (27 Dec 2026) |
| D-107-4 | How are the two checks made to agree? | **A.** Show both in words that go the same way ("holds you back a lot, some, little"), with the number behind them. Points and history stay. **B.** Turn the numbers of the quick check around on the screen. **C.** Offer only the full check. | **A**: the same number never changes its meaning for people who remember their old score | **A** (27 Dec 2026) |
| D-107-5 | Where does criticism belong? | **A.** The Criticism Log is its home: the Journal and the weekly practice lead there. The worksheet on Obstacles stays for a conflict that blocks work. **B.** Leave the links as they are. | **A** | **A** (27 Dec 2026) |
| D-107-6 | Where do half-finished answers of a check wait? | **A.** In the browser tab, like other unsaved text. They go at sign-out and when the tab is closed. **B.** On the server, so that a check started on the phone can be finished on a computer. | **A**: no half-finished private answers are stored. **B** is more useful for the 18 statements, but needs a table and a rule for how long | **A** (27 Dec 2026) |

## 6. Functional Requirements

The requirements are written for the recommended option of every decision. They change if the product owner chooses otherwise.

### 6.1 WP1 Safe entries that behave alike

| ID | Requirement |
|---|---|
| FR-107-01 | Archiving an entry in the four logs, the fear log, the verses and the strengths shows "Archived." with **Undo**. No question comes first, except where a linked record is affected, as today in Strengths. |
| FR-107-02 | The four logs and the Verse Library have **Show archived** and **Restore**, with the same control as the fear log. An entry comes back as it was. The word is **Archive** on every page of section 2.1. "Remove" stays only for a row in a form. |
| FR-107-03 | **Edit** brings the form into view, puts the focus on its heading, and the heading says "Edit this entry". After Save or Cancel the person is back at the entry. |
| FR-107-04 | Unsaved text is kept and offered again, with the bar and the rules of V98 (FR-98-13 to FR-98-17), on: Journal, the four logs, Verses, Chain Plans, Passion Check and the exercises of the lessons. |
| FR-107-05 | An error of Archive, Restore or Save names what failed and stands beside it. The list stays in view. This includes a verse that could not be archived. Work Style has **Try again** when it cannot be loaded. |
| FR-107-06 | Logs use the toolbar of V98 (search and **Filters**): Setbacks by goal and state, Relationship by state, Character by quality, Criticism by "change made". The toolbar shows from 10 entries on. The latest 30 entries show first, with **Show more**. |
| FR-107-07 | On the Journal the list comes first and the form opens with **Write down a fear**, as in the other logs. A link that asks for a new fear still opens the form at once. |

### 6.2 WP2 True words about privacy

| ID | Requirement |
|---|---|
| FR-107-08 | Each private page has one line that says who can read it **now**, built from the person's own settings: nobody else, the coach, or the connected apps by name. The line links to the place where it can be changed: Account for the coach, Connected apps and AI settings for Claude and the assistant. |
| FR-107-09 | "Make a Clear Ask" says "Your coach can read this pitch and rate it" before the pitch is saved, when the person has a coach. |
| FR-107-10 | "Connect Claude" says that the Criticism Log is shared only when its own box is ticked, and that names of people who criticised are not sent. |

### 6.3 WP3 From learning to the plan

| ID | Requirement |
|---|---|
| FR-107-11 | "Next try", "The change I will make", "This week's action" and "First test" have **Add to my plan** once they are saved and not empty. |
| FR-107-12 | It opens the task form of V99 with the text as the title and the date of today plus 7 days. If the entry names a goal, the steps of that goal are offered first; otherwise those of the current dream. Hidden goals and steps are not offered (V102.1). Nothing is saved until the person saves. A person without a dream or a step is told what is missing, with the way to it. The text of the entry is safe. |
| FR-107-13 | Above the form stands: "Tasks can be read by your coach and in plans you share. Change the words if you need to." The first part shows only to people with a coach. |
| FR-107-14 | After saving, the message has **Open the task** and **Back to the entry**. The entry shows the task's title and state. If the task is archived, the entry says so, and **Add to my plan** is offered again. |
| FR-107-15 | The task holds no sign of where it came from: not for the coach, not in a shared plan, not in an export of the plan. |
| FR-107-16 | Criticism entries have the tick **I made this change**, with "Made on {date}". |
| FR-107-17 | Chain Plans shows **This week's action (Week of {date})** with a tick **Done**. In a new week it says "Last week: {action}" with **Use again**. Earlier weeks are folded below, with Done or Not done. |
| FR-107-18 | Chain Plans opens one plan, the focus chain or the first in progress. The others are one line each with their state and this week's action, and open with a press. Only the open plan has a solid button. Chain Plans has room for a hint and **Show an example** at each field. They stay hidden until the content advisor's texts exist (TODOS.md, DC-FR-03). |
| FR-107-19 | The button on the Journal and the practice for "Avoiding criticism" lead to the Criticism Log (D-107-5). The worksheet on Obstacles stays as it is. |
| FR-107-20 | The page of a goal has one line, "Setbacks and attempts: 3, 1 open", that opens the log filtered by this goal. Only the owner sees it, and only when there is one. |

### 6.4 WP4 Checks that can be finished and understood

| ID | Requirement |
|---|---|
| FR-107-21 | Answers of the quick check, full check, Profile Assessment and Work Style are kept when the person leaves the page or reloads (D-107-6). Coming back shows "You answered 7 of 18" with **Go on** and **Start again**. |
| FR-107-22 | The number answered stays in view. When some are missing, **Save** is off, a line says which, and a press goes to the first of them. Each scale has its two ends in words beside the first and the last button, also on a phone. |
| FR-107-23 | Results of both chain checks read "holds you back a lot, some or little", in the same words and order, with the points behind them. The ranges are `[TBC]` with the content advisor; proposal: quick check 1–2, 3, 4–5; full check 8–10, 4–7, 1–3. |
| FR-107-24 | The Chain Assessment page has two parts with their own headings, **Quick check: 2 minutes** and **Full check**, each with its result beside it, its last date and when it opens again. One sentence says what each is for. |
| FR-107-25 | One word is used for the six on all pages. Proposal: "barrier" in the texts for people; the names of the pages stay. "Inner blocker" is explained once: something in your own words. `[TBC]` with the content advisor. |
| FR-107-26 | Below the checks and Chain Plans stands one calm line: "This is a planning tool, not therapy." When a chain of the full check scores 9 or 10, the help lines set by the Admin show above the result, with **Close** (V69, D-69-2). |
| FR-107-27 | After a check there is one way on: from the full check to the plan of the focus chain, from the quick check to its weekly practice, from the profile to Session Path, from Work Style to Strengths & gaps. |

### 6.5 WP5 One path

| ID | Requirement |
|---|---|
| FR-107-28 | The Session Path page starts with **Where I am**, at most four lines, each with one way on: the next lesson; this week's action of the focus chain; what is still open in the logs, as numbers; a check that can be taken again. Lines without content are left out. |
| FR-107-29 | The next lesson is the one solid button of that page, "Open: Write Your Plan". It replaces **Which module should I do next?**; with AI on, "Why this one?" gives the reason that the AI gives today. **How far have I come?** stays. |
| FR-107-30 | A lesson says at the top "Do one of these to finish: the action step or the exercise". When both exist, the exercise has the solid button and the action step an outlined one. |
| FR-107-31 | A finished lesson offers **Next lesson: {title}** and **Back to all lessons**. |
| FR-107-32 | A lesson done on another page has one button. The other page then shows a bar at the top: "Lesson: Test Your Fears. {what to do}", with **Back to the lesson**. The bar changes to "Done" when the plan shows it, and can be closed. |
| FR-107-33 | A lesson that the plan already proves is marked "Your plan already shows this" in the list, and is finished with one press there. |
| FR-107-34 | Long answers of an exercise are typed into fields that grow. An exercise with empty fields is kept as unsaved text; to finish the lesson all fields are needed, as today. |
| FR-107-35 | Each page of section 2.1 has a closed line **When do I use this?** with at most three sentences: when, how long, and what comes after. The content advisor approves the texts. |

The titles of these pages follow the menu since V98 (FR-98-30): Session Path, Chain Assessment, Chain Plans. V107 keeps
these names. The word "lesson" in this section stands for what the pages themselves still call "module".

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-107-01 | Nothing private reaches the browser name (BR-101-1), Search, a reminder, a log of errors or a shared page. |
| NFR-107-02 | WCAG 2.2 AA. Scales, ticks and folded parts work with the keyboard and are read with their state. |
| NFR-107-03 | At 360 px and 390 px nothing scrolls sideways. The ten buttons of the full check keep a press area of at least 24 × 24 px, 44 px high on a phone. Edit and Archive of a log entry stand below its text on a phone. |
| NFR-107-04 | **Where I am** comes from one request, and the list of lessons does not wait for it. If it fails, the lessons still work. |
| NFR-107-05 | All new texts exist in English and as Khmer drafts for review. Eight pages that the Khmer and phone tests leave out today are added: Verses, Profile Assessment, Chain Plans, Passion Check and the four logs. |
| NFR-107-06 | Light and dark mode and all three interface styles follow DESIGN.md, with one solid button on each page. |

### Business rules

| ID | Rule |
|---|---|
| BR-107-1 | Words from a private entry enter the plan only when the person has seen and saved them there. |
| BR-107-2 | A sentence about who can read something must be true for this person at this moment. |
| BR-107-3 | Changing or archiving a task never changes the entry it came from, and the other way round. |

### Data and API

| Item | Change |
|---|---|
| Database | Phase 2: none, the entries already have an archive mark. Phase 3: one optional column for the task on setbacks, criticism entries, weekly chain actions and fears. Existing rows stay empty |
| Server, new calls | List archived entries and restore them, for the four logs and verses; set or clear the task of an entry; one call for **Where I am** |
| Server, existing calls that get a page | Change made on a criticism entry; done on a weekly action; earlier weeks; help lines |
| Export | Nothing new. If the task of an entry is included, only in the person's own file `[TBC]` |
| Baselines | `openapi.json` and the contract snapshot are made again. Whether Claude may restore log entries is `[TBC]`; V107 does not ask for it |

### Examples (invented)

> **Asked for feedback too late** · 12 Dec · Goal: Prepare one concept note
> Next try: Send the outline before writing the text. **[Add to my plan]**

After saving the task:

> Next try: Send the outline before writing the text.
> In your plan: "Send the outline to the mentor" · Not Started · due 31 Dec **[Open]**

**Where I am:**

> **Next lesson:** Write Your Plan **[Open]**
> **This week:** "Ask one question in the meeting" · not done · Chain Plans
> **Still open:** 1 setback without a next try, 2 changes not made yet
> **Ready again:** full check, since 3 Dec

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-107-01 | I archive an entry in each log and press Undo: it is back, with every field as before. |
| AC-107-02 | I find an entry that I archived before V107 with **Show archived**, and restore it. |
| AC-107-03 | I type a fear, open another page and come back: my text is offered. After I sign out it is gone. |
| AC-107-04 | I answer 7 of 18 statements, reload, and go on at the eighth. |
| AC-107-05 | Without any sharing, the Criticism Log says that only I can read it. After I allow Claude to read it, the line says so. |
| AC-107-06 | I turn a "Next try" into a task, change the words, and save. My coach sees the task with the new words, and nothing about the setback. |
| AC-107-07 | I tick this week's action. Next week I see it as last week's action and can use it again. |
| AC-107-08 | I tick **I made this change** on a criticism, and see the date. |
| AC-107-09 | I read the results of both checks and can say which barrier holds me back most, without knowing the scales. |
| AC-107-10 | I finish a lesson and am in the next one with one press. |
| AC-107-11 | I open Session Path and know my next step without scrolling, on a computer and on a phone. |
| AC-107-12 | All of this works in Khmer, on a phone, and with the keyboard alone. |
| AC-107-13 | Every old entry, score and finished lesson is still there and unchanged. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-107-1 to D-107-6; texts to the content advisor | – |
| 2 Safe entries and true words | WP1, WP2, FR-107-19 | Medium, no migration |
| 3 From learning to the plan | The rest of WP3 | Medium, with a migration |
| 4 Checks | The rest of WP4 | Medium |
| 5 One path | WP5 | Medium |

### Where V107 stands in the order

V102 asked to build before writing more. Much of that is done: V98 to V101 are built completely, and so are phase 2 of
V102 and V102.1.0 (show and hide). All of it is on `main`, but by the CHANGELOG the UAT, the Khmer review and the tests with people are still to do. So
the condition of V102, "in use", is not shown to be met yet.

| Order | Build | Why |
|---|---|---|
| 1 | What is open of V102, and the UAT of V98 to V102.1.0 | Approved, and used every day |
| 2 | **V107 phase 2** | The smallest phase, and the only part of V107 that protects people's texts. V98 phase 3, whose way of keeping text it uses, is built |
| 3 | V107 phases 3 to 5 | Only after phase 2 was tried by a few people who use these pages |

Phase 2 may go first if the product owner wants one thing now. The place among V103 to V108 can be decided only when
those documents are complete. Nothing in V107 depends on them.

### Where the work goes

| Phase | Files |
|---|---|
| 2, browser | `components/growth/LogPage.tsx`; `JournalPage`, `VersesPage`, `StrengthsPage`, `ChainPlansPage`, `PassionCheckPage`, `ModuleDetailPage`, `ConnectClaudeHelpPage`; `useFormDraft.ts`, `DraftRestoreBar.tsx`, `ListToolbar.tsx`; `utils/assessmentContent.ts` |
| 2, server | `GrowthLogController`, `GrowthLogService`, `VerseController`, `VerseService` |
| 3 | A migration; `SetbackAttempt`, `CriticismEntry`, `ChainWeekAction`, `FearEntry` and their services; `ChainPlansPage`, `CriticismLogPage`, `SetbacksPage`; the task form of `TasksBoardPage`, which already accepts a title from an address; `RecordDetail.tsx` |
| 4 | `AssessmentPage`, `FullChainCheck.tsx`, `ScaleButtons.tsx`, `ProfileAssessmentPage`, `WorkStylePage` |
| 5 | `ModulesPage`, `ModuleDetailPage`, `ModulesListHelpers.tsx`, `ModuleElsewhereCard.tsx`; a bar in the page frame; one new call beside `ModuleJourneyService` |

### Tests to add

- Backend: list archived, restore, and another person's entry for each kind; the task of an entry, with a foreign, archived
  and missing task; nothing about the entry in the coach's view, a shared plan or the plan export.
- Unit: Undo and errors in each log; kept text and its end at sign-out; each case of the privacy line; words for every
  score of both checks; a new week on Chain Plans; the lines of **Where I am** with nothing, one and all.
- Browser: one path from a setback to a task and back; a check broken off and finished; a lesson to the Journal and back;
  the eight missing pages in Khmer at 390 px with the accessibility check.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Private words reach the coach through a task | The person sees and saves the words first (BR-107-1), with a line above the form (FR-107-13); the task has no sign of its origin |
| People feel pushed to turn every feeling into a task | **Add to my plan** is a quiet button, never a question; no count of "not added" is shown |
| The path becomes one more list of duties | At most four lines, no red, no missed days; empty lines are left out |
| Someone in distress reads a hard result | FR-107-26; words describe and do not judge; the content advisor checks them |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-107-1 to D-107-6; accepts each phase |
| Content advisor | Words for results and barriers, "When do I use this?", prompts on Chain Plans; checks that wording is original |
| Coach | Confirms that the coach's view shows nothing new |
| UAT testers | Two people who use the logs; one who is new to them; one of them in Khmer on a phone |
| Khmer reviewer | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V107

| Candidate | Why not now |
|---|---|
| One log for everything, with a kind for each entry | D-66-1: keep every page. Each log asks different questions |
| One group in the menu for all growth pages | The menu of V77 was chosen by the product owner; option C of D-107-3 |
| Copying text between the exercises of the lessons and the Chain Plans, Criticism Log and gaps | They overlap, but it is not known whether people fill in both. Ask first |
| Links from the weekly summary to setbacks and criticism | The summary belongs to reviews (planned for V108) |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | | |
