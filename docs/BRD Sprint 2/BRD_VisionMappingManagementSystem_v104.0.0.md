# Business Requirements Document

> **Document note:** BRD **V104.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V102.0.0. Everything in those documents stays in force unless a requirement below changes it. V104 improves
> the pages of **coaches and admins**: a coach sees first who needs them and moves quickly from person to person, and an
> admin changes accounts and cohorts without surprises. It does not remove a feature, a field or any data, and it gives
> nobody access to more plan data than today.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 104 for implement UX/UI current System save to
> directory docs/ BRD Sprint2/".
>
> **How the request was read:** the request names no topic. Three documents were asked for at once, so each got a topic of
> its own. V104 takes the coach and admin pages, because V97 to V102 looked almost only at the person's own plan. V103
> covers editing in place and on several rows in plan lists and boards. V105 covers consistency with DESIGN.md and the
> settings pages. Section 11 lists what was considered and left out.
>
> **Checked against** `main` at `0d5a7d3b`, mainly by **reading the code**. The pages were also opened in Chrome at
> 1,280 × 800 px and 390 × 844 px, in English and Khmer, with **made-up example answers in place of the server**
> (24 participants in 2 cohorts, 25 accounts, 6 cohorts). Positions and widths below come from there and depend on that
> example. No action was carried out against a real server, and no coach or admin was asked. Nothing is built yet.
> The code statements were **rechecked at `656531a8`** (V98, V99, V100 and V101 merged): nothing changed between the two in
> the coach and admin pages or in their services. The phone pages of V98 phase 4 are pages of the plan, not these. The
> browser check was not repeated. V102.1 (the eye icon) was merged after that; its change to the coach's service was read at
> `8be2bda3`: hidden dreams, goals, steps and tasks no longer reach the page of a participant. V102 phase 3 was merged last; what it changed on these pages was read at `b7f0d92b`:
> "1 item" instead of "1 item(s)", and one short date form on Users.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v104.0.0 · **Status:** Draft for product owner review; decisions
> D-104-1 to D-104-6 are open · **Date:** 24 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V104 does |
|---|---|---|
| P-1 | **The coach's list is sorted by quiet days only.** Someone who was active today but has 7 overdue items and steps that slipped again stands near the end: place 23 of 24 in the example. The switch "At risk only" hides them completely | People who need the coach come first, whatever the reason, with the reason in words |
| P-2 | **The reason is lost on the way.** The list says "7 items overdue."; the page of that person does not repeat it. The comment box is the last of up to 11 parts, 1,739 px down | The reason and the comment box stand at the top |
| P-3 | **A wellbeing alert can be missed.** It shows only on the Coaching page. When it cannot be loaded, the page shows nothing at all, as if there were none | A failure is said, and an open alert is announced outside that page too |
| P-4 | **There is no way from one participant to the next.** Back to the list, find the place, choose again; the filter is lost | Previous and Next, in the order of the list |
| P-5 | **On Cohorts, three actions happen at one press, without a question or a message:** New join code, Archive and Remove a member | A question that says what will happen, and a message that says what did |
| P-6 | **Two admin pages do not fit a phone.** Users is 910 px wide on a 390 px screen. On Two-step sign-in the **Reset** button is cut off and cannot be reached | Cards on a phone, as on the plan lists since V86 |
| P-7 | **The security log is hard to use.** 12 of 91 kinds of events cannot be chosen, people are shown only as numbers, and most of the page is in English when the language is Khmer | All events, dates, names where allowed, and Khmer |

**P-3 comes first.** It is about a person who may be in crisis.

### Before and after

| | Today | After |
|---|---|---|
| Place of a participant with 7 overdue items who was active today, 24 participants | 23 | **in the first group** |
| Presses from one participant to the next | 2, and finding the place again | **1** |
| Cohort actions at one press that end somebody's access or a code, without a question | 3 | **0** |
| Width of Users on a phone of 390 px | 910 px | **390 px** |
| First account on Users, computer | 498 px | **at most 400 px** |
| Kinds of events that can be chosen in the security log | 79 of 91 | **91 of 91** |

"After" is what the requirements ask for. It was not tried in the browser.

**About the order of work.** V102 advised to write no further BRD before phase 2 of V100, V101 and V102 is in use. The
product owner asked for this document anyway, and that is their decision. The state on `main` at `656531a8`: V97 to
V101 are built, and phase 2 of V102. V102.1 and V102 phase 3 were merged after that check. Their acceptance tests are still to do, so the advice of V102 is not met yet. V104 does not ask to go ahead of that work, with one exception: its phase 2
(wellbeing alerts and the coach's list) is worth building early, and shares almost no page with the open phases.

## 2. Project Background

### 2.1 What exists already

Much of what a coach and an admin need is there, and V104 does not ask for it again:

| Area | Already built |
|---|---|
| Coaching (`CoachPage.tsx`) | Participants of the coach's active cohorts, "At risk" after 7 quiet days, risk reasons, cohort filter, wellbeing alerts, AI summary for each cohort |
| Participant (`CoachParticipantPage.tsx`) | Read-only plan, objectives, next actions, helpers, shared reports, Streamline reviews and results, comments, pitch rating, journals only when shared |
| Users (`UsersPage.tsx`, `UserDetailPanel.tsx`, `UserDialogs.tsx`) | Search, five filters or sorts, a panel for each person, and for role change, block and delete: a reason, a code by email, and a check on the server |
| Roles and Security access (`RoleEditor.tsx`, `SecurityAccessPage.tsx`) | What a change does is said in words before saving |

### 2.2 The Coaching page

- `CoachPage.tsx` sorts by `daysInactive` alone. "At risk" means 7 or more quiet days. The other reasons (overdue work, steps
  that slip again, fewer finished items, a falling attitude when journals are shared) give a second chip, **Needs
  attention**. It changes neither the order nor the warning at the top.
- The warning says "10 participants **have done nothing** for 7 days or more." The server counts only changes to steps
  and tasks, and attitude check-ins (`ActivityService.java`). Somebody who wrote dreams and goals all week can stand there
  as having done nothing. Somebody who joined 8 days ago and never started looks the same as somebody who stopped.
- There is no search, although V70 aims at up to 40 participants for one coach (BO-10). With 24 the page is 3,377 px long.
- With AI on, one summary card for each cohort stands above the list.
- The page does not show when the coach last wrote to somebody.
- Filters are not in the address, so Back opens the full list from the top.

**Wellbeing alerts** (`SafetyAlertsCard.tsx`, `AiSafetyAlertService.java`):

| ID | Found | Effect |
|---|---|---|
| W-1 | When the alerts cannot be loaded, the card is left out, without a message | "No alerts" and "alerts could not be loaded" look the same |
| W-2 | Nothing outside the Coaching page tells the coach: no number in the menu, no notice on Today, no email was found in the code | The coach sees it at the next visit, whenever that is |
| W-3 | The card shows the 10 newest alerts, checked in or not | An older open alert can drop out behind newer ones that are done |
| W-4 | An alert stays with the coach of that moment | When the cohort gets a new coach, the new coach does not see an open alert |

### 2.3 The page of a participant

- The order is: objectives, AI summary, shared reports, Streamline reviews, Streamline results, plan, journals, helpers,
  next actions, pitch, comments. In the example **Plan** starts at 614 px and **Comments** at 1,739 px, with three of the
  cards missing. A real page is longer.
- The heading says **"Your objectives"**, although they are the participant's.
- Steps show their date as `2026-12-18`, without a sign that it is late. Tasks appear only as "1 of 3 tasks done".
- After **Send comment** the box empties and the comment appears below; no message confirms it. Text typed before leaving
  the page is lost.
- Three parts disappear without a word when they cannot be loaded: next actions, Streamline reviews and Streamline
  results.
- On a shared report the way back is called "Participant" instead of the person's name.

### 2.4 Accounts and cohorts

| Action | Question first? | Says what will happen? | Message after? |
|---|---|---|---|
| Users: change role, block, unblock, delete | Yes, with reason and code | Yes | Yes |
| Users: block **a coach** | Yes | No word about the cohorts they lead | Yes |
| Cohorts: **New join code** (the old code stops working) | **No** | **No** | **No** |
| Cohorts: **Archive** (the coach loses sight of all members; the code stops) | **No** | **No** | **No** |
| Cohorts: **Remove** a member | **No** | **No** | **No** |
| Cohorts: name a coach (gives that account the Coach role) | A code by email | One general line at the top | **No** |
| Two-step sign-in: Reset, Remove devices | A plain browser box for the reason | Partly | Yes |

So the most careful page (Users) and the least careful one (Cohorts) stand in the same menu. Other points on Cohorts:

- The form for a new cohort is always open at the top, though it is needed rarely.
- Every cohort shows its AI switch and 8 tick boxes all the time. Six cohorts are 2,327 px, on a phone 3,680 px.
- The coach is typed as an email address, without a choice of people.
- Archived cohorts stand in the same list. Without any cohort the page shows only the form, without an explanation.

### 2.5 Lists, the log and the phone

| Page | Search and filters | Remembered? | On a phone |
|---|---|---|---|
| Plan lists since V98 | One line, chips | Yes, in the address | Cards |
| Users | 6 fields, always open | No | 910 px wide, scrolls sideways; first account at 796 px |
| Security log | 3 fields, always open | No | 745 px wide, scrolls sideways |
| Two-step sign-in | None | – | Table cut off; **Reset** out of reach |
| Issue reports | 3 filters on "All reports", no search | No | Fits |

More about the security log and small mistakes:

| ID | Found |
|---|---|
| S-1 | 12 kinds of events exist on the server but not in the filter: 8 for the Claude connector and 4 for the behaviour check |
| S-2 | A person can be found only by "Account number", which neither Users nor the panel of a person shows |
| S-3 | The server can filter by dates (`from`, `to`), but the page does not offer it |
| S-4 | In Khmer the page text, the filters and most names of events are in English |
| S-5 | Dates have several forms: as the browser likes in the log, the short form of V102 on Users, always American on Issue Reports, `2026-11-24` on Cohorts |
| S-6 | The reason for resetting two-step sign-in may have 300 characters by the dialog on Users, but only 200 by the server |
| S-7 | Growth metrics shows internal codes, and the same code for different figures: "BO-1 Habit" and "BO-1 Quick start" |
| S-8 | "Load more" in the log is a solid blue button, although it is not the main action of the page |
| S-9 | Someone who handles support opens Issue Reports at "My reports" and must switch to the queue each time |
| S-10 | Most of these pages show an error without **Try again** |
| S-11 | V70 (FR-ADM-03) and its status "Implemented" name a CSV download of accounts. No such download was found in the code |

### Strengths (keep)

- Risk reasons are plain rules and say why. They need no AI.
- The dialogs of Users, Roles and Security access. They are the model for Cohorts and Two-step sign-in.
- Sentences that explain privacy, such as "nobody here sees what people wrote in their plans".
- "Nothing is sent until you click Send comment" under an AI draft.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-104-1 | A coach knows at once who needs them | In a test with an example of 24 participants, 4 of 5 people name the three most urgent within 30 seconds |
| BO-104-2 | No wellbeing alert is missed because of the app | Every open alert is shown; a failure to load is always said |
| BO-104-3 | A round through a cohort is quick | One press from person to person. Supports BO-10 of V70 (fewer coach minutes) |
| BO-104-4 | No action on a person or cohort is a surprise | Every such action says before what will happen, and after what did |
| BO-104-5 | Admin work is possible on a phone and in Khmer | No sideways scrolling at 360 px; no English text of the app in Khmer on the pages in scope |

How long a round takes a coach today was not measured `[TBC]`. The first test (FR-104-41) gives the number to compare with.

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Coaching, the page of a participant, a shared report as the coach sees it, and wellbeing alerts.
- Users, Roles, Cohorts, Two-step sign-in, Security log, Growth metrics and Issue Reports (the queue).
- Loading, empty and error states, phone layout and Khmer on these pages.

**Out of scope**

- Any change to who may see what. The rules for "at risk" and the risk reasons stay as they are.
- Editing in place and bulk actions in plan lists and boards (V103). DESIGN.md as a whole, Appearance and Account (V105).
- What the switches on Security access and AI settings do, and the layout of those two pages.
- Messages from the participant back to the coach, meetings and a calendar.
- The CSV download of S-11: it takes personal data out of VMS, so it needs its own decision.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-104-1 | A Coaching page that starts with who needs the coach; alerts that cannot be missed silently |
| DL-104-2 | A participant page with the reason and the comment first, and Previous and Next |
| DL-104-3 | Clear questions and messages on Cohorts, Two-step sign-in and when blocking a coach |
| DL-104-4 | The shared toolbar and phone cards on the admin lists; a security log that can be searched |
| DL-104-5 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v104.csv`), `docs/UAT_V104.md` |

## 5. Assumptions & Constraints

### Assumptions

- **Assumption:** coaches look at VMS about once a week for each participant, and now and then on a phone.
- **Assumption:** few people are admins, and not every day. Clear words matter more to them than speed.
- How many coaches, cohorts and accounts exist in production is `[TBC]`.

### Constraints

**Privacy rules that V104 may not change** (CLAUDE.md, business rule 14; V70, FR-COA-02 and D-23-3):

| Rule | What it means here |
|---|---|
| A coach reads and never changes participants' data | No status, date or tick box can be changed on the participant page. Comments and the pitch rating stay the only things a coach writes |
| Only participants of the active cohorts they coach | Previous and Next never lead outside this list |
| Fear and attitude journals and inner blockers only when the participant shares them | Shared or not is said in one line. The order of the list never hints at private text |
| Private logs are seen by the owner only | They are not mentioned, not even as "hidden" |
| An admin never sees another user's plan data | Users, Cohorts and the log show accounts only. Counts stay counts |
| Every look at a participant is in the security log | One entry for each page really opened. No page is loaded in advance |

**Technical**

- The stack does not change. **No new library and no migration are expected.**
- V104 uses what V98 and V86 built: `ListToolbar`, `useListAddress`, the phone cards; and the dialogs in `UserDialogs.tsx`.
- Reasons, codes by email and the checks of the server stay on every action that has them today.
- V101 gave every page its name in the browser tab (`config/pageNames.ts`). The name or email of a participant never stands there
  (BR-101-1).
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

**Answers.** The request was to implement all phases of this document, and it did not answer D-104-1 to D-104-6 one by
one. Phases 2 to 4 were therefore built on the recommended option **A** of each. These are assumptions of the developer,
for the product owner to confirm. The same holds for the assumption in FR-104-11 (safeguarding), which is built and not
yet confirmed. FR-104-41 (trials with real coaches and an admin) is not done.

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-104-1 | How much of this to build? | **A.** All, in three building phases. **B.** Only the coach pages (phase 2). **C.** Only the admin pages (phases 3 and 4). | **A**, with phase 2 first in any case. Each phase is useful alone | A (assumed) |
| D-104-2 | How is the Coaching page ordered? | **A.** Two groups: **Needs you** (quiet for 7 days, or any risk reason), then **Everyone else**. **B.** One list by quiet days, as today, and the switch also finds the other reasons. | **A**: the coach reads from the top and can stop. **B** is smaller, but urgent people stay far down | A (assumed) |
| D-104-3 | What announces an open wellbeing alert outside the Coaching page? | **A.** A number beside **Coaching** in the menu and one line on Today, without a name. **B.** The same, and an email without any detail. **C.** Nothing, as today. | **A**. **B** reaches a coach who is not in VMS, but email can be read by others, and the wording needs the safeguarding policy | A (assumed) |
| D-104-4 | How are the one-press actions on Cohorts made safe? | **A.** A question that names the effect, then a message; **Undo** for Archive and Remove. **B.** No question, only a message with Undo. | **A**: a new join code cannot be undone, and the other two change what a coach can see at once | A (assumed) |
| D-104-5 | How does the coach move between participants? | **A.** Previous and Next, in the order and with the filters of the list. **B.** Only a better way back: the list opens at the same place. | **A**, which includes **B** | A (assumed) |
| D-104-6 | Does the security log show names? | **A.** Yes, beside the number, for viewers who also have *View users*; the names are looked up when shown and never stored in the log. **B.** Only numbers, as today, with a link from the panel of a person. | **A**: "Account 214" tells nobody anything. **B** is the careful choice when the log is read by people outside the team | A (assumed) |

## 6. Functional Requirements

The requirements are written for the recommended option of every decision. They change if another option is chosen.

### 6.1 WP1 Who needs me?

| ID | Requirement |
|---|---|
| FR-104-01 | The Coaching page starts with open wellbeing alerts, then **Needs you**, then **Everyone else** (D-104-2). |
| FR-104-02 | **Needs you** holds everyone with 7 or more quiet days or at least one risk reason. More reasons come first, then more quiet days. The number stands in the heading: "Needs you: 9 of 24". |
| FR-104-03 | Each person is one compact row: name, cohort, every reason in words, last activity, and when the coach last wrote ("You wrote 3 days ago" or "No comment yet"). The email address moves to the participant page. |
| FR-104-04 | "At risk" and "Needs attention" become one word with one meaning. Status is never shown by colour alone. |
| FR-104-05 | Texts say what is counted: "No change to steps or tasks for 9 days", not "have done nothing". Attitude check-ins are named as a source only when journals are shared. Somebody who never started reads "Not started yet, joined 8 days ago". |
| FR-104-06 | The shared toolbar offers a search by name and the filters cohort and reason, with chips, as on the plan lists. |
| FR-104-07 | The AI summaries of the cohorts stand below **Needs you**, one closed line for each cohort. |
| FR-104-08 | When alerts, the list or a summary cannot be loaded, the page says which part is missing and offers **Try again**. It never looks as if there were no alerts. |
| FR-104-09 | All open alerts are shown, the oldest first. Alerts already checked in are behind "Show earlier alerts". |
| FR-104-10 | An open alert is announced as chosen in D-104-3. The announcement holds no name and no text, and goes away when the last open alert is checked in. |
| FR-104-11 | When a cohort gets a new coach, open alerts of its members go to the new coach. **Assumption:** the safeguarding policy agrees; to be confirmed before building. |

### 6.2 WP2 One participant

| ID | Requirement |
|---|---|
| FR-104-12 | At the top of the page stand the same reasons as in the list, and **Write a comment**. |
| FR-104-13 | Then follow: plan, next actions, AI summary, shared reports, Streamline, pitch, helpers, objectives, journals, and all comments. |
| FR-104-14 | **Previous** and **Next** stand beside the title with the place in the list, such as "3 of 9". They follow the order and filters of the list the coach came from, and stop at its ends. Without such a list, for example after opening a bookmark, only **All participants** shows. |
| FR-104-15 | While the next person loads, nothing of the previous one stays on the screen. Typed text, a chosen target and a rating never move to another person. |
| FR-104-16 | Only the page the coach opens is asked from the server, so that the security log stays true. |
| FR-104-17 | Each goal and step has a small **Comment** button that fills in what the comment is about. The plan itself stays read-only. |
| FR-104-18 | After sending: "Comment sent. {name} sees it on Today." A typed comment is kept when the coach leaves the page by mistake, by the rule for drafts of V98 (FR-98-13 to FR-98-16). |
| FR-104-19 | Each comment names who wrote it, because a cohort can have had an earlier coach. |
| FR-104-20 | Steps show status and date as in the plan lists: "3 days overdue", "in 5 days". Late and blocked steps can be shown alone. |
| FR-104-21 | Parts without content are summed up in one line, such as "Nothing yet: pitch, helpers". "Journals are private" is one line. |
| FR-104-22 | A part that cannot be loaded says so and offers **Try again**. |
| FR-104-23 | The way back from a shared report or a Streamline review names the person and returns to the same place. |
| FR-104-24 | A participant who cannot be opened gives one text for every cause, with a button to the list. It never tells whether the person exists. |

### 6.3 WP3 Safe actions on accounts and cohorts

| ID | Requirement |
|---|---|
| FR-104-25 | **New join code**, **Archive** and **Remove** on Cohorts ask first, name the cohort or person, and say what ends (example in section 7). |
| FR-104-26 | Every action on Cohorts ends with a message that says what was done. Archive and Remove have **Undo**. Undo brings back the state from before, or says what it cannot bring back. |
| FR-104-27 | The coach of a cohort is chosen from the people who can coach. Someone else can be entered by email; then VMS says before saving: "This gives {name} the Coach role and asks them to set up two-step sign-in." Admins without *View users* keep the email field. |
| FR-104-28 | Cohorts are one line each: name, coach, members, start date, join code with **Copy**. A press opens the rest: members, AI switches, actions. |
| FR-104-29 | **New cohort** is the blue button of the page and opens a dialog. After saving, the join code is shown with **Copy**. |
| FR-104-30 | Archived cohorts are behind "Show archived". Without a cohort the page explains in one sentence what a cohort is. |
| FR-104-31 | Blocking a coach names the active cohorts they lead and says that these participants have nobody to read their plans or alerts until a new coach is chosen, with a way to do so. |
| FR-104-32 | **Reset** and **Remove devices** on Two-step sign-in use the dialog of Users: what will happen, the reason, the error in the same place. No plain browser box remains. |
| FR-104-33 | The message after an account action says what the server did, for example "Role changed to Coach. Two-step sign-in is due by 7 Jan." It never promises an email that was not sent. |
| FR-104-34 | In the panel of a person, Block and Delete stand apart from the other buttons. The panel has an address with the number of the account, so that Back and reload keep it. |

### 6.4 WP4 Admin lists, the log, phone and Khmer

| ID | Requirement |
|---|---|
| FR-104-35 | Users, Two-step sign-in, Security log and Issue Reports use the shared toolbar. Filters, sorting and page number are in the address; **the words typed in a search for a person are not** (BR-104-4). |
| FR-104-36 | On a phone these lists are cards with every action in reach. |
| FR-104-37 | The security log offers all kinds of events, grouped by topic (sign-in, two-step, accounts and roles, coaching, sharing, connector, settings), and a from and to date. A test fails when the server knows an event that the page does not. |
| FR-104-38 | The panel of a person has **See in the security log**, which opens the log for that account. The log shows people as decided in D-104-6. An account that no longer exists reads "Deleted account 214". |
| FR-104-39 | All texts, names of events and dates on the pages in scope follow the chosen language, also "Recent security events" on Users. |
| FR-104-40 | S-5 to S-10 are corrected: one short form for dates, the same limit for a reason in the dialog and on the server, names without codes on Growth metrics, an outlined **Load more**, and Issue Reports remembers "All reports" for people who handle support. Every error on these pages offers **Try again**. |
| FR-104-41 | Two coaches and one admin try their pages before phase 2 and after phase 4: find who needs help, go through a cohort, write a comment, name a new coach, find an event. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-104-01 | The Coaching page with 40 participants shows its list within 2 seconds on the local test database. Today's time is measured first `[TBC]`. |
| NFR-104-02 | Tests with two coaches and an admin prove that nobody receives more plan data than today, also through the new fields. |
| NFR-104-03 | WCAG 2.2 AA: groups have headings, Previous and Next say the place in the list, messages are read out, and the focus goes to the title after a change of person. |
| NFR-104-04 | No page in scope scrolls sideways from 360 px. Buttons are at least 44 px high on a phone. |
| NFR-104-05 | Light and dark mode and all three interface styles follow DESIGN.md. Numbers in the menu stay grey. |
| NFR-104-06 | All new texts, and those missing today, exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-104-1 | "Nothing to show" and "could not be loaded" never look the same. |
| BR-104-2 | An action that ends somebody's access, or a code that others use, names its effect before it happens. |
| BR-104-3 | The coach pages offer no control that would change a participant's data. A test checks it. |
| BR-104-4 | Names and email addresses of people never stand in an address, a browser tab or an announcement outside the page. |

### Data and API

| Item | Change |
|---|---|
| Database | None expected. The date of the last comment and the open alerts are stored already |
| Server, added fields | `lastCommentAt` for each participant in `GET /coach/participants`: the newest comment by the signed-in coach |
| Server, added | The number of open alerts for the menu and Today; names in the security log for viewers with *View users*; open alerts pass to a new coach |
| Server, unchanged | The rules for risk, the checks for each coach request, reasons and codes by email |
| Browser | Coaching, participant, Cohorts, the admin lists and the log |
| Baselines | `openapi.json` and the contract snapshot are made again |

### Example: a coach on Monday morning

> **Coaching** · Needs you: 2 of 24
> **Dara** · Morning cohort · 7 items overdue; 2 steps overdue again after a new date · You wrote 9 days ago
> **Sokha** · Evening cohort · No change to steps or tasks for 11 days · No comment yet

### Example: archiving a cohort

> **Archive "Morning cohort"?**
> Its coach will no longer see the plans of its 12 members, and the join code stops working. The members keep their
> accounts and plans.
> **[Archive cohort]** [Cancel]

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-104-01 | A participant who was active today and has 7 overdue items stands in **Needs you**, with the reason. I open that person and read the same reason at the top. |
| AC-104-02 | The alerts cannot be loaded: I see that something is missing and can try again. |
| AC-104-03 | With 12 alerts, of which only the oldest is open, I see the open one. |
| AC-104-04 | On Today I see that there is an open alert, without a name. After I have checked in, it is gone. |
| AC-104-05 | I filter by one cohort, open the first person and press **Next**: I see the second person of that filter. |
| AC-104-06 | I type a comment for one person and press **Next**: the box of the next person is empty, and my text is offered when I go back. |
| AC-104-07 | After a round through 5 people the security log has exactly 5 entries for it. |
| AC-104-08 | As a coach I find nothing on a participant's page that changes their plan. |
| AC-104-09 | A participant who does not share journals: I see one line that says so, and no text. |
| AC-104-10 | **New join code**, **Archive** and **Remove** each ask me first and tell me the result. |
| AC-104-11 | I archive a cohort by mistake and press Undo: coach, members and join code are as before. |
| AC-104-12 | I block a coach: I read which cohorts are without a coach. I name a participant as coach: I am told that this changes their role. |
| AC-104-13 | On a phone I find an account, read its status and reset its two-step sign-in, without scrolling sideways. |
| AC-104-14 | I filter the security log by "Connector" and by last week. |
| AC-104-15 | With *View security log* but without *View users* I see numbers, not names. |
| AC-104-16 | In Khmer I see no English text of the app on these pages. |
| AC-104-17 | I search for a person on Users: neither the name nor the email stands in the address. |
| AC-104-18 | Role change, block, unblock, delete and invitations ask for the same reasons and codes as before. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-104-1 to D-104-6; first round of FR-104-41 | – |
| 2 The coach | WP1 and WP2, with the alerts as the first commits | Medium to large |
| 3 Safe actions | WP3 | Medium |
| 4 Lists and log | WP4; second round of FR-104-41 | Medium |

### Order with V98 to V105

The order of V102, section 9, stays in force for V98 to V102. V104 fits into it like this:

| V104 | When | Why |
|---|---|---|
| Phase 2 | Can start now (V101 and V102 phase 3 are merged), beside the other open phases | Other pages than V98 to V102; the alerts should not wait |
| FR-104-18, keeping a typed comment | With phase 2; V98 phase 3 is merged | It uses the drafts built there (`useFormDraft`) |
| Phase 3 | After phase 2 | Smaller group of users |
| Phase 4 | After phase 3; V98 phase 4 is merged | The same phone cards and toolbar |

V103, V105, V106, V107 and V110 are drafts written at the same time as this document. V104 needs none of them. V107 changes
what the private logs say about who can read them; V104 changes nothing in who can read what. V102.1
(built) leaves items a person hides out of the coach's pages (D-102.1-4); V104 follows that. One gap was found in the code:
the reasons in the coach's list (`CoachRiskSignals.java`) still count hidden tasks and steps, so the list can say more items
are overdue than the participant's page shows. Phase 2 must settle this first `[TBC]`: count them without naming them, as
**Needs attention** does on the Dashboard, or leave them out. Which draft goes first is for the product owner to say. The advice of V102 still counts: finish and accept the open phases before starting many new ones.

### Where the work goes

| Phase | Files |
|---|---|
| 2, server | `CoachService`, `CoachParticipantResponse`, `CoachCommentService`, `AiSafetyAlertService`, `CohortAdminService` (new coach), the service behind the numbers of the menu |
| 2, browser | `CoachPage.tsx`, `CoachParticipantPage.tsx` (its cards move to `components/coaching/`), `CoachSharedReportPage.tsx`, `SafetyAlertsCard.tsx`, `CoachSummaryCards.tsx`, `CoachNextActionsCard.tsx`, `CoachStreamlineCard.tsx`, `nav-items.ts`, `TodayPage.tsx` (one notice) |
| 3 | `CohortsPage.tsx`, `TwoFactorAdminPage.tsx`, `UserDialogs.tsx`, `UserDetailPanel.tsx` |
| 4 | `UsersPage.tsx`, `SecurityLogPage.tsx`, `IssueReportsPage.tsx`, `GrowthMetricsPage.tsx`, `ListToolbar.tsx` and `useListAddress.ts` (search words outside the address), `SecurityLogService`, `i18n/km.ts` |

### Tests to add

- Unit: order and groups; never started, quiet, late; alerts that fail to load; more than 10 alerts; Previous and Next at
  both ends and without a list; no text carried to the next person; the questions and messages on Cohorts.
- Backend: `lastCommentAt` counts only the coach's own comments; alerts after a change of coach; names in the log with and
  without *View users*; a coach of another cohort still gets 404.
- Browser: a round through a cohort on a computer and a phone; Two-step sign-in at 390 px; the security log in Khmer; the
  accessibility check. `coaching.e2e.ts` must still pass.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| A new view shows a coach more than the participant agreed to | No new plan data is sent; the rules of section 5 are tests, not only texts |
| "Needs you" becomes so long that it says nothing | The reasons and limits stay as today; FR-104-41 checks it with real cohorts. New limits would be a decision of their own |
| Being on that list feels like a judgement | Words describe facts ("7 items overdue"), and only the coach sees the list |
| A coach relies on VMS for emergencies | VMS is not an emergency service; the help lines a participant sees stay as they are |
| More questions make admins press without reading | Only where access or a code ends; the text names the effect, not "Are you sure?" |
| Names make the log more sensitive | Only for people who may see the accounts anyway (D-104-6); names are not stored in it |
| Too many approved documents at once | Each phase stands alone, and the order above puts open work first |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-104-1 to D-104-6; accepts each phase |
| Lead coach | Checks the reasons, the words and the order of the Coaching page |
| Person responsible for safeguarding `[TBC]` | Confirms FR-104-10 and FR-104-11 |
| Program admin | Tries Cohorts, Users and the log in UAT |
| Khmer reviewer | Checks the new texts and the names of events |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V104

| Candidate | Why not now |
|---|---|
| A message to several participants at once | Useful, but it changes how personal a comment is. Ask coaches first |
| Changing or deleting a sent comment | Needs a rule for comments that were read already |
| Marking a person as "looked at, come back next week" | Needs a new table. "You wrote 3 days ago" may be enough |
| Comments on single tasks | V70 names them, the server knows only dreams, goals and steps. A small later change |
| Replies from the participant | Turns comments into a chat, with new questions of privacy and expectation |
| The CSV download of accounts (S-11) | Build it with a decision about personal data, or correct V70 |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | Not decided yet; D-104-1 to D-104-6 are open | |
