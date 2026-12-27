# Business Requirements Document

> **Document note:** BRD **V108.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to
> V71.0.0 to [V102.0.0](BRD_VMS_v102.md). Everything in those documents stays in force
> unless a requirement below changes it. V108 is about **looking back, reporting and sharing**: a review leads to
> something in the plan, an old review can be found and compared with today, and a person sees what they share and with
> whom. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 108 for implement UX/UI current System save to
> directory docs/ BRD Sprint2/".
>
> **How the request was read:** the request names no topic. **The coordinator of the work chose this one, not the
> product owner**, so that the BRDs written at the same time do not overlap. Partners, helpers and messages are V106;
> the learning and growth pages are V107.
>
> **Overlap with V110:** another draft, V110 "Looking back and sharing" (pull request 85, open when this was written),
> covers nearly the same area. It says that V108 should leave out what V110 holds, or replace it. V108 is kept to
> **what V110 leaves out**. What both need stands only in section 6.6 and must be built **once**: V110 holds it (D-108-2, option A).
>
> **Checked against** `main` at `0d5a7d3b`, by reading the code and by **using the running app** in a browser, with an
> example plan made for the purpose (1 dream, 3 goals, 9 steps, 18 tasks, 1 obstacle) at 1,280 × 800 and 390 × 844 px.
> Points marked **(code)** come from the code alone. `main` then moved to `656531a8`. Of the review, sharing and
> import pages only Past reviews changed (its filters, when there is no review yet), so the findings stand by the
> code; the browser check was not repeated. No users were asked, and Khmer was not checked on the screen.
>
> **State of V97 to V102.1 at `656531a8`:** V97 to V101 are on `main`, and V102 phase 2. V102 phase 3 was in an open
> pull request (88) when this was written. The decisions of V102.1 (Show and Hide) are answered; building waits for
> the go-ahead.
>
> **Document ID:** BRD_VMS_v108 · **Status:** **Built; Khmer review and UAT to do**. The product
> owner ordered the build of all phases on 27 Dec 2026, without answering D-108-1 and D-108-3 to D-108-7 one by one; the
> recommended options (A) are built. V110 is not built, so the parts of section 6.6 that V108 needs were built here: the
> closing screen of a review, the look before an import and its undo · **Date:** 24 Dec 2026, updated 27 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V108 does |
|---|---|---|
| P-1 | **What I decide in a weekly review stays in the review.** The text in "Next actions" was found on none of the four other pages looked at: Today, Tasks, Dashboard and Weekly Review. It cannot be made into a task | Each next action can become a task or step with a date, with Undo |
| P-2 | **An old weekly review is hard to find and to read.** In Past reviews its summary is "-", because the guided review has no summary to fill. It opens as the form to change it, and nothing compares it with today | A useful line in the list, a page to read a review, and "Then and now" |
| P-3 | **Nobody sees everything they share.** Links to a plan stand on the page of each dream, links to a report on each report | One page, **Shared by me** |
| P-4 | **A plan is shared without a look at it.** The form does not say that the reader always sees the plan of today, with its description, dates and statuses, and there is no preview | "What they will see" before the link is made |
| P-5 | **The page a partner opens leaves questions open.** Dates without a year ("Target date: Oct 20", ten months away), no word on how old the figures are, English only for a new visitor, and "This link has ended or was stopped." when only the connection failed | A page that explains itself, in English or Khmer, with honest messages |
| P-6 | **Bringing back my own export doubles the plan.** 1 vision area, 1 dream, 3 goals, 9 steps, 18 tasks and 1 obstacle became exactly twice as many | Rows that are already there can be left out |

**P-1 is recommended first:** it gives the time spent on a review a result, every week. P-6 does the most harm when it
happens, but its first remedy, a look before the import, is already written in V110.

### Before and after

Measured on the example plan.

| | Today | After |
|---|---|---|
| Next actions of a weekly review that can become a task from there | None | **All** |
| What Past reviews shows about a finished weekly review | "-" | **What moved, and how much of the top 3 was done** |
| Pages to visit to see all open links | 1 for each dream and 1 for each report | **1** |
| Shared plan when the server cannot be reached | "This link has ended or was stopped." | **"The plan could not be loaded." with Try again** |
| Importing my own export of 33 records | 33 more records | **0 more, when I leave out what is there** |

"After" is what the requirements ask for. It was not tried in the browser.

**An honest word about the order.** V102 advised to write no further BRD before phase 2 of V100, V101 and V102 is in
use, because the next findings should come from people who use VMS. These phases are built now, but have been on `main`
for a day at most. The product owner asked for this document anyway, so it rests on the code and an example plan, not on
experience. For **building** the advice still holds: let people use what is there first. Section 9 gives the order.

## 2. Project Background

### 2.1 A weekly review, from start to finish

The guided weekly review has five sections: what moved, what is stuck, what I learned, next week's top 3, go deeper.

| Part | What it leads to today |
|---|---|
| Next week's top 3 | **Works well.** The chosen tasks or steps stand on Today as "This week's top 3". Only work that already exists can be chosen |
| Next actions (optional) | One text box. The text is saved with the review and stands in the Excel export. Only the review itself shows it, and no task can be made from it |
| Next week's focus (Sunday only) | "One sentence to carry into the week." Apart from the form of the review, no page shows it **(code)** |
| Late | A list such as "T-003 Task 010: was due 2026-12-21". No link and no action |
| Stuck | "Held up by: …" with **Find help**. Without an obstacle there is no way on **(code)** |
| Finish | The window closes and the page behind it is there again, without a message |

The **monthly** review does better: each dream gets Keep, Revise or Pause, Pause acts at once, Revise is offered at the
end, and gaps have links to cover them. Only "What else is missing?" stays text.

VMS already has what the weekly review lacks. From an obstacle, a helper, a partner, a message or a contact, "Convert to
next action" makes a task or step, remembers where it came from, and offers Undo for 8 seconds
(`hooks/useConvertToNextAction.ts`). A review is not among those sources.

### 2.2 Finding and comparing an old review

- **Past reviews** showed the finished weekly review as: type WEEKLY, date Dec 24, 2026, rank "—", summary "-", diligence
  "-". The **Weekly Review** page is better: it takes the first line of what moved when there is no summary.
- The date is the day of writing. The week or month that was reviewed is not in the list **(code)**.
- A review opens in the form for changing it. There is no page for reading, no link to one review, and no print button,
  although `global.css` has rules for printing reviews **(code)**.
- The server knows whether each item of an old top 3 is done (`ReviewResponse.topItems`), but Past reviews does not show
  it **(code)**.

### 2.3 Which page answers which question

| My question | Page today | Where in the menu |
|---|---|---|
| How was my week or month? | Weekly Review, Monthly Review | Look back |
| What did I write in March? | Past reviews | A small link at the bottom of the two pages above |
| What have I learned about this? | Insights | Look back |
| What can I leave out of this goal? | Streamline | Look back |
| Is the plan on track, for my manager or partner? | Management Report | A tab of Vision Map |
| What did I report last time? | Reports | A tab of Vision Map |
| Who can see my plan? | **None** | – |
| How do I get my data out? | Import / Export | Account menu |

Nothing in the app shows this overview.

### 2.4 Sharing, seen by the owner

| | Link to a plan | Link to a report |
|---|---|---|
| Where | On the page of the dream | Tab Sharing of a final report |
| What the reader gets | The plan **as it is today**, on every visit | Fixed figures of one day |
| Choose what is shown | No | Yes, by section |
| Look before sharing | No | Yes, "preview as reader" |
| Ends after | 30, 90 or 365 days; 90 when nothing is chosen | 7, 30 or 90 days; 30 when nothing is chosen |
| Stop | One press, no question, cannot be taken back | The same |
| All links in one place | No | A column and a filter in Reports |

The report side is mature. The plan side is older (V9) and simpler. Its text promises "Your journals and other dreams
stay private", which is right. It does not say what **is** visible: the description, "Success looks like", dates,
statuses and progress, also after later changes. The server can already list all plan links of a person; no page asks
for them **(code)**.

### 2.5 Sharing, seen by the reader

Both pages were opened without an account, in a new browser set to Khmer.

| Found | Shared plan | Shared report |
|---|---|---|
| Language | English, with no choice | English, with no choice |
| Without a connection | "This link has ended or was stopped." | "This report is no longer shared." |
| Dates | Without a year: a target in October 2027 reads "Oct 20" | With a year |
| How old the figures are | Not said | Said: "figures fixed on Dec 24, 2026" |
| Take it along | No download and no print button | **Download PDF** |
| On a phone (390 px) | 1,181 px long; fits the width | 8,443 px long for 18 tasks; fits the width |
| Reason for sharing | "How you can help" with the sender's words; nothing says how to answer | – |

On a phone the **Timeline** of a shared plan shows every goal and step as an underlined link. Pressing one does nothing.

### 2.6 Import and export

- Choosing a file imports it at once. V110 describes this in detail.
- Bringing back the workbook just exported gave "Records created 33, errors 0" and doubled every kind of record in the
  plan. Nothing warned about it.
- The Reviews sheet of the export has seven columns, among them Summary and Next Actions. What moved, what is stuck, the
  lessons and the top 3 are **not** in the file, and the summary of a guided weekly review is empty **(code)**. The page
  promises "all current Vision Mapping data".

### 2.7 Small mistakes

| ID | Found | Where |
|---|---|---|
| S-1 | A failed copy of a link says nothing **(code)** | Link to a plan |
| S-2 | The choice List or Timeline is 39 px high; DESIGN.md asks for 44 px | Shared plan |
| S-3 | Dates in the Streamline list do not follow the date style of the other pages **(code)** | Streamline |

### Strengths (keep)

- The weekly review is filled from the plan, goes one section at a time, and can be saved and finished later.
- The four steps of Prepare a report, the trend over several reports, and the download history.
- "Who can see this" on a report, and the preview as reader.
- Streamline saves as you go, has Undo, and leads on to the goal at the end.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-108-1 | A review changes the plan | Every line under Next actions can become a task or step without leaving the review |
| BO-108-2 | An old review is found and understood quickly | Each review in the list has a line that says something, and opens for reading |
| BO-108-3 | People know who can see what | One page lists every open link, with what it shows and when it ends |
| BO-108-4 | A partner understands a shared plan alone | A reader without an account can say whose plan it is, how old it is and what is asked of them (UAT) |
| BO-108-5 | Nobody doubles a plan by accident | Importing one's own export can add nothing |

These are targets. None has been measured with users.

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Weekly Review, Monthly Review and Past reviews.
- Link to a plan on the page of a dream; the pages behind a shared plan and a shared report.
- A new page Shared by me.
- What the export contains, and rows that are already there on import.

**Out of scope**

- Questions of the reviews, the diligence checkup, and the step-by-step form (V81, V100).
- Changing dates, priority or status in lists and boards (V103); the coach's workspace (V104); looks and settings (V105).
- Partners, helpers and messages (V106); learning and growth pages (V107).
- Toolbars, list memory, drafts and search (V98); names of browser tabs (V101); Restore and the agreement of Dashboard
  and report (V102).
- Insights, Import / Export and reports as far as V110 covers them; the Management report itself.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-108-1 | A weekly review that ends in the plan |
| DL-108-2 | Reading view, "Then and now" and a better list of past reviews |
| DL-108-3 | Shared by me, and "What they will see" |
| DL-108-4 | Shared pages that explain themselves, in English and Khmer |
| DL-108-5 | A complete Reviews sheet; import that leaves out what is there |
| DL-108-6 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v108.csv`), `docs/UAT_V108.md` |

## 5. Assumptions & Constraints

### Assumptions

- **Assumption:** people write next actions in a review because they want to do them. How many write any was not measured.
- **Assumption:** most readers of a shared plan open the link on a phone, from a message.
- **Assumption:** some people keep their export as a safety copy and will one day bring it back.

### Constraints

- The stack does not change, and there is no new library.
- One small migration: a review becomes an allowed source of a next action. Everything else uses existing tables.
- A link's address is shown once. **Shared by me** therefore lists links but cannot copy an old one, and says so.
- Links that are open now go on working.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

The requirements in section 6 are written for the recommended options. Another answer changes them.

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-108-1 | How much of this to build? | **A.** All, in four building phases. **B.** Only phase 2 (reviews lead to the plan) and phase 3 (sharing). **C.** Nothing until people have used V100 to V102 for some weeks. | **A**, one phase at a time. With little time, **B** | Built as A (27 Dec 2026) |
| D-108-2 | V108 and V110 overlap. Which one holds the shared requirements in section 6.6? | **A.** V110 holds them; V108 adds the rest. **B.** V108 holds them; V110 drops them. **C.** One new document replaces both. | **A**: V110 describes them in more detail. If V110 is not accepted, V108 takes them over as written in 6.6 | **A** (recommended; chosen by the product owner) |
| D-108-3 | How does a next action become a task? | **A.** Each line has **Make a task**; nothing is made unasked. **B.** All lines become tasks on Finish. | **A**: some lines are only thoughts, and B fills the plan with them | Built as A (27 Dec 2026) |
| D-108-4 | What does "Then and now" compare? | **A.** The review with the plan of today: its top 3, late work and next actions. **B.** Two reviews side by side. | **A**: it answers "Did I do it?". B can follow when asked for | Built as A (27 Dec 2026) |
| D-108-5 | Where does Shared by me stand? | **A.** In the account menu, beside Import / Export, with links from the dream and from Reports. **B.** As a new entry under Look back. **C.** In Settings → Security. | **A**: it is about all of the person's data, and the main menu is long already | Built as A (27 Dec 2026) |
| D-108-6 | What does the reader of a shared plan see? | **A.** As today, the plan of today; the form and the page say so. **B.** The owner also chooses whether description, success definition and dates show. | **A** first: it is honest and small. B needs new fields | Built as A (27 Dec 2026) |
| D-108-7 | Import of rows that are already in the plan? | **A.** VMS finds them and offers **Leave them out** (chosen at first) or **Add them again**. **B.** Only a warning, as in V110. | **A**: only this makes an export a useful safety copy | Built as A (27 Dec 2026) |

## 6. Functional Requirements

### 6.1 WP1 A review leads to the plan

| ID | Requirement |
|---|---|
| FR-108-01 | **Next actions** in the weekly and monthly review is a list: one line for each action, Enter for the next line. Text of older reviews shows as its lines, unchanged. |
| FR-108-02 | Each line has **Make a task**. It opens a small form with the title filled in, a date (the end of next week at first) and the place in the plan, and uses the way that exists for obstacles and partners, with its Undo. |
| FR-108-03 | A line that became a task shows the code and state of the task, with a link. The task shows "From your weekly review of 21 to 27 Dec 2026". |
| FR-108-04 | A task made in this way can be chosen for the top 3 at once. |
| FR-108-05 | In **What is stuck**, each late item is a link and has **New date** and **Done**. Both act at once, with the Undo that V100 gave the lists. |
| FR-108-06 | A stuck item without an obstacle offers **Name the obstacle**. |
| FR-108-07 | **Next week's focus** stands above "This week's top 3" on Today until the week ends. Without a focus nothing shows. |
| FR-108-08 | The closing screen of a review (6.6) names what came out of it: tasks made, dates changed, top 3 chosen. Lines that stayed text are listed there once more with **Make a task**. |
| FR-108-09 | The next weekly review starts with last week's next actions and top 3, and whether they are done. An open one can be taken into the new week with one press. |

### 6.2 WP2 Past reviews

| ID | Requirement |
|---|---|
| FR-108-10 | The list shows the **time reviewed** ("21 to 27 Dec 2026", "December 2026") and sorts by it. The day of writing moves to the reading view. |
| FR-108-11 | When a review has no summary, the list shows the first line of what moved, else of the lessons, as the Weekly Review page does, and "2 of 3 done" for its top 3. "-" shows only for an empty review. |
| FR-108-12 | A review opens for **reading**, at an address of its own. **Change** leads to the form. An unfinished review opens in the form as today. The reading view shows only answers that were given, with links to the items named in it. |
| FR-108-13 | **Then and now** in the reading view sets the plan of today beside the review: each item of the top 3 and each next action that became a task, with its state now; and, for a monthly review, the decision on each dream and the state of the dream now. |
| FR-108-14 | **Print** in the reading view gives a clean page without menu and buttons. |
| FR-108-15 | At the top of Past reviews a closed line "Looking for something else?" opens the table of section 2.3 in short: question and link. The same table stands in the User Guide. |

### 6.3 WP3 Sharing, for the owner

| ID | Requirement |
|---|---|
| FR-108-16 | **Shared by me** lists every link of the person, to plans and to reports, and reports shared with a coach: what is shared, for whom (when it was given), since when, until when, how often it was opened and the last time. |
| FR-108-17 | Open links stand first. Ended and stopped ones stand behind **Show ended**. |
| FR-108-18 | Each row can be stopped there and leads to the dream or report. Making a new link stays where it is today. With no open link the page says "Nothing is shared by a link now." |
| FR-108-19 | Before a link to a plan is made, **What they will see** opens the page as the reader will see it. |
| FR-108-20 | The form says in one sentence what is visible: the description, what success looks like, goals and steps with their dates and progress. A second sentence says "They always see the plan as it is on that day, also after you change it." Once V102.1 is built, it also says that hidden items are left out there (D-102.1-4). |
| FR-108-21 | **Stop** on a link to a plan asks first, says that people lose access at once and that a new link has another address. |
| FR-108-22 | The count reads "Opened 3 times, by you or others", because every opening counts, also one's own. |
| FR-108-23 | Archiving a dream with open links says that its links stop working while it is archived. |

### 6.4 WP4 The pages a reader opens

| ID | Requirement |
|---|---|
| FR-108-24 | The shared plan offers **English** and **ខ្មែរ** at the top. It opens in the language of the reader's browser when that is one of the two, else in English. The words of the owner are not translated. For the shared report the rule of V110 holds. |
| FR-108-25 | Below the title stands: "Read only · as of 24 Dec 2026, 10:15 · this link works until 24 Mar 2027". |
| FR-108-26 | All dates on the shared plan have a year. |
| FR-108-27 | Under "How you can help" stands "Answer {first name} in the way you got this link." The page itself sends nothing. One line at the bottom says what Vision Map is. |
| FR-108-28 | "This link has ended or was stopped." shows only when the server says so. No connection, too many requests and a server error each have their own sentence and **Try again**. |
| FR-108-29 | **Print or save as PDF** on the shared plan prints the list with title, date and all goals, without buttons. Names in its Timeline no longer look like links. |
| FR-108-30 | On a phone the task table of a shared report is closed at first and shows its number: "Show all 18 tasks". Summary, commentary and goal health stay open. |

### 6.5 WP5 Files, and small mistakes

| ID | Requirement |
|---|---|
| FR-108-31 | The check before an import finds rows that are already in the plan: same kind, same title and same place in the plan. It says how many, and offers **Leave them out** or **Add them again** (D-108-7). |
| FR-108-32 | New rows below a row that was left out go under the record that is already there. |
| FR-108-33 | Undo of an import stays on the Import page for 7 days, as for a plan added by the assistant (V76), and not only until the page is left. |
| FR-108-34 | Reasons for skipped rows are sentences in the language of the person, with sheet and row, such as "Tasks, row 5: the name is too long." |
| FR-108-35 | The Reviews sheet of the export also has: time reviewed, what moved, what is stuck, lessons, top 3 with their state, next week's focus. New columns come last, so older files still work. |
| FR-108-36 | S-1 to S-3 are corrected. Other dates on these pages are corrected by V110. |

### 6.6 Requirements that V110 also has

These are needed for V108, and V110 (draft) already describes them. They are **built once**, by V110 (D-108-2, option A). If V110 is not
accepted, V108 takes them over in this short form.

**27 Dec 2026:** V110 was not built when V108 was. Built with V108: the look before an import, the undo of an import and
the closing screen of a review. The other four rows stay with V110.

| Needed | In V110 | Short form |
|---|---|---|
| Look before an import | FR-110-06 to 09 | Choosing a file only checks it. The page shows what will be added and skipped, and waits for a button |
| Undo of an import | FR-110-10 | Archives exactly what was added; asks first when something was added below it since |
| Closing screen of a review | FR-110-18, 19 | "Review finished", what came out of it, and **Done** |
| Insights opens the record it names | FR-110-03 to 05 | The one review or obstacle, or a sentence that it is gone |
| Honest messages and language on a shared report | FR-110-14 to 16 | As FR-108-28; the page opens in the language of the report |
| Copy and Stop of a link to a report | FR-110-30 to 32 | A failed copy is said; Stop asks first |
| Toolbar and memory of Past reviews and Reports | FR-110-23, 33 | As V98 phase 2, with a filter for unfinished reviews |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-108-01 | A shared page shows nothing that is not on it today, apart from the date and the explanations asked for here. |
| NFR-108-02 | No message on a shared page tells whether a link ended, was stopped or never existed. |
| NFR-108-03 | Shared by me shows only the person's own links. A test signs in as a second person and finds none of them. |
| NFR-108-04 | The preview of a plan does not count as an opening and makes no link. It says "Preview: nothing is shared yet". |
| NFR-108-05 | WCAG 2.2 AA. States such as done or late are said in words, not only by colour; results of Make a task are read out. |
| NFR-108-06 | Nothing scrolls sideways from 360 px; controls are at least 44 px high; all themes follow DESIGN.md. |
| NFR-108-07 | Every list has a loading state, an empty state with a next step, and an error with **Try again**. |
| NFR-108-08 | All new texts exist in English and as Khmer drafts, and are looked at in Khmer at 390 px. |
| NFR-108-09 | The check for rows that are already there works for the largest file allowed today (5,000 rows on a sheet). Its time is measured and written in the pull request; a target is set then: `[TBC]`. |

### Business rules

| ID | Rule |
|---|---|
| BR-108-1 | A review never makes or changes anything in the plan unasked. |
| BR-108-2 | A finished review stays as it was written. "Then and now" is worked out when it is read and is not stored. |
| BR-108-3 | Journals, Daily Log and the answers of a review never appear on a shared page. |
| BR-108-4 | A link that was stopped is never opened again. |
| BR-108-5 | Import never changes an existing record, also when a row is recognised. |

### Data and API

| Item | Change |
|---|---|
| Database | One migration: `REVIEW` as an allowed source type of `follow_up_actions` and, if needed, `follow_up_events`. The next free number is used at the time of building |
| Next actions | Stay one text on the review, a line for each action. The link from a line to its task is the follow-up |
| Server, reviews | The answer for one review also names its follow-ups and their state |
| Server, sharing | `GET` of plan links without a dream exists. One call for the links to all reports of a person is new |
| Server, shared plan | The answer also has the time it was made |
| Server, import | The check of V110 also names rows that are there; the import takes the choice to leave them out |
| Export | New columns at the end of the Reviews sheet |

## 8. User Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-108-01 | I write two next actions, press Make a task on one, and find that task under Tasks with its date and "From your weekly review". The other stays text. After Undo the task is gone. | FR-108-01 to 03 |
| AC-108-02 | I choose the new task for my top 3 without leaving the review, and give a late task a new date there. | FR-108-04 to 06 |
| AC-108-03 | My focus of Sunday stands on Today on Monday, and is gone a week later. | FR-108-07 |
| AC-108-04 | The closing screen names what I made and what stayed a note. | FR-108-08 |
| AC-108-05 | A week later the review starts with my last next actions and top 3, and I take one over with one press. | FR-108-09 |
| AC-108-06 | In Past reviews I find the review of a week by its dates, and read what moved instead of "-". | FR-108-10, 11 |
| AC-108-07 | A finished review opens for reading. I send myself its address, and it opens the same review after signing in. | FR-108-12 |
| AC-108-08 | Then and now shows which of the three things I planned are done. Printed, the review has no menu and no buttons. | FR-108-13, 14 |
| AC-108-09 | From Past reviews I find the page for "What did I report last time?". | FR-108-15 |
| AC-108-10 | I share two dreams and one report: Shared by me lists all three with their end. I stop one there, and its page no longer opens. | FR-108-16 to 18, 21 |
| AC-108-11 | Before I make a link I see the page as my partner will. The number of openings stays 0. | FR-108-19, 20, 22 |
| AC-108-12 | I archive a dream with an open link and am told that the link stops working. | FR-108-23 |
| AC-108-13 | With a phone in Khmer and no account I open a shared plan: it is in Khmer, and I can say whose plan it is, of what day, until when the link works and what is asked of me. | FR-108-24 to 27 |
| AC-108-14 | Without a connection I am not told that the link has ended. Try again opens the plan when the connection is back. | FR-108-28 |
| AC-108-15 | I print the shared plan and see all goals. Nothing in its Timeline looks like a link. | FR-108-29 |
| AC-108-16 | On my phone I see summary and goal health of a shared report before a long list of tasks. | FR-108-30 |
| AC-108-17 | I export and import the same file with Leave them out: 0 records are added. With one new task in the file, 1 is added, under the step I have. | FR-108-31, 32 |
| AC-108-18 | The next day I can still undo an import. | FR-108-33 |
| AC-108-19 | In Khmer, a row that is too long is explained in Khmer, with sheet and row. | FR-108-34 |
| AC-108-20 | The exported Reviews sheet holds what I wrote in my weekly review. An older export still imports. | FR-108-35 |
| AC-108-21 | The points S-1 to S-3 are gone. | FR-108-36 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-108-1 and D-108-3 to D-108-7 (D-108-2 is answered) | – |
| 2 Reviews lead to the plan | WP1 and the closing screen (6.6) | Medium, one small migration |
| 3 Sharing, both sides | WP3 and WP4; S-1, S-2 | Medium |
| 4 Past reviews | WP2 | Medium |
| 5 Files | WP5, after or together with the import of V110 | Medium |

### Recommended order with the open phases

| Order | Build | Why |
|---|---|---|
| 1 | V102 phase 3 (pull request 88), then V102 phase 4, and V102.1 after its go-ahead | Finish what was begun and decided |
| 2 | A few weeks of use, with short talks with three to five people | The advice of V102. It also shows whether P-1 to P-6 are in the right order |
| 3 | The small corrections of V110, and the look before an import | They stop wrong messages and doubled plans |
| 4 | **V108 phase 2** | The Undo for status it uses is built (V100 phase 4) |
| 5 | **V108 phase 3** | Needs nothing from other phases |
| 6 | **V108 phases 4 and 5** | Build on the toolbar of V98 and the import of V110 |

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `components/reviews/WeeklyReviewSections.tsx`, `weeklyReviewModel.ts`, `GuidedWeeklyReview.tsx`, `MonthlyReviewSections.tsx`; `hooks/useConvertToNextAction.ts`, `useStatusUndo.ts`; `pages/TodayPage.tsx`; the follow-up service and one migration; `ReviewLinks.java` |
| 3 | `components/vision-map/PlanShareCard.tsx`; `pages/SharedPlanPage.tsx`, `SharedReportPage.tsx`; `components/report/SharedReportView.tsx`; a new page Shared by me; `PlanShareService.java`, the service for report links; `styles/global.css` (print) |
| 4 | `pages/ReviewsHistoryPage.tsx`, a new reading view, `App.tsx` |
| 5 | `pages/ImportExportPage.tsx`, `api/excelApi.ts`; `ExcelService.java`, `HierarchyImport.java` |

### Tests to add

- Backend: a follow-up from a review and its Undo; the links of one person only; the preview counts nothing; an export
  brought back adds nothing; one new row goes under the right record; an older workbook still imports.
- Unit: next actions from older text; the line shown for each kind of review; Then and now for done, late and archived
  items; each kind of failure on the shared plan; dates with a year.
- Browser: a weekly review from a next action to Today; share, preview, stop; a shared plan at 390 px in Khmer; print.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| V108 and V110 ask for the same thing in two ways | D-108-2 is answered: V110 holds the shared points; section 6.6 lists every shared point |
| A review becomes longer and is done less often | Make a task is optional; the number of sections stays five. UAT asks someone who writes reviews every week |
| Reviews fill the plan with small tasks | Nothing is made unasked (BR-108-1) |
| A row is recognised by mistake because two tasks have the same title | Kind, title and place must all be the same; the check lists them, and Add them again is there |
| More documents than the team can build | One phase at a time; D-108-1 B and C are real choices |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Confirms the topic; answers D-108-1 to D-108-7; accepts each phase |
| UAT testers | One person who writes a review every week; one who shares a plan; one partner without an account, on a phone |
| Khmer reviewer | Checks the new texts and both shared pages |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V108

| Candidate | Why not now |
|---|---|
| A guided quarterly review filled from the plan | V81 named it for later. First see whether people use the weekly and monthly ones to the end |
| Lessons of the reviews in the commentary of a report | Useful, but reviews are private: it needs a clear choice by the person each time |
| An answer box on the shared plan | Opens the app to unknown writers; needs its own security review |
| Import of partners, messages and reviews | A feature; ask first who needs it |
| An empty workbook to fill in for the import | Nobody asked yet; an exported file can serve as one |
| A new layout for Streamline | Works well; only a date is corrected (S-3) |

## 12. Project Sign Off Sheet

### Signatories

D-108-2 was answered on its own. For the others the product owner ordered the build of all phases.

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-108-2: option A | 25 Dec 2026 |
| | Product owner | Build of all phases ordered; option A of D-108-1 and D-108-3 to D-108-7 is built | 27 Dec 2026 |
