# Business Requirements Document

> **Document note:** BRD **V106.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V102.0.0. Everything in those documents stays in force unless a requirement below changes it. V106 is about
> **getting help from other people, from start to finish**: from "I am blocked", to a message that was really sent, to
> an answer that VMS knows about. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 106 for implement UX/UI current System save to
> directory docs/ BRD Sprint2/".
>
> **How the request was read:** the request names no topic. BRDs 106, 107 and 108 were asked for together, so the
> coordinator gave each its own topic, so that they do not overlap. The topic of V106 was **chosen by the
> coordinator, not by the product owner**. As V98 to V102, it advises what to improve next.
>
> **Checked against** `main` at `8be2bda3` (first written at `0d5a7d3b`, checked again on 25 Dec 2026), by **reading the
> code** of the browser and the server. The app was **not** opened in a browser for this document. Numbers
> of presses are counted from the code. Nothing was measured, and no person was asked. Nothing is built yet.
>
> **V97 to V102** are approved. V97 to V101 and V102.1 are built, and phase 2 of V102; UAT is to do
> for all. V103, V104, V105, V107 and V108 are separate documents, written at the same time. V106 needs none of them;
> see section 9. **[V109](BRD_VisionMappingManagementSystem_v109.0.0.md)** (decided, not approved for building) is about the same people and
> pages; section 4 says how the two divide the work.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v106.0.0 · **Status:** Draft for product owner review; decisions
> D-106-1 to D-106-6 are open · **Date:** 24 Dec 2026

---

## 1. Executive Summary

V48 and V80 made it much easier to **ask** for help. This document is about what comes before and after: getting there
from a blocked task, and what happens when the other person answers.

| # | Problem found | What V106 does |
|---|---|---|
| P-1 | **VMS cannot be told in one place that someone answered.** "Replied" is a choice in the edit form of the message. It changes the message only: the obstacle goes on saying "Follow up with Dara" | **They answered** beside every request, with three answers. One press updates the message, the person and the obstacle |
| P-2 | **One request is counted twice, and a follow-up does not clear it.** The message and the person on the obstacle each make a line in "Follow-ups due", with different dates. After a follow-up, the first message stays in the list | One line for each request, with one date, everywhere |
| P-3 | **The short way to ask exists on one page only.** On Obstacles it takes 3 presses. From a blocked task on Today, Tasks, the Vision Map or a record page a window with four steps opens. It asks "Have you sent it?" but has **no button to copy or send** the message | The short window opens from every blocked task and step |
| P-4 | **VMS forgets what the request was about.** Moving a message on the board cuts its link to the obstacle and the person. Several "Write a message" buttons start without the obstacle or the task | The obstacle, task and person go along, and stay |
| P-5 | **Typed text is lost.** Both windows for asking close on Esc, Cancel or a click outside, and the message is gone | The text is kept and offered again |
| P-6 | **Some pages say "nothing" when loading failed**, and the message in English says "I am working on Help with: …" | True messages, a correct text, and a choice of English or Khmer |

**The board part of P-4 is a defect that loses information**, though no text. It can be corrected at once as a small
patch, without waiting for the decisions (FR-106-15).

### Before and after

| | Today | After |
|---|---|---|
| From a task on Today to "asked", including copying the message | 11 presses, and the text must be selected and copied by hand | **at most 8 presses** |
| From a task that is already blocked, on the Tasks board | 8 presses, copying by hand | **at most 4 presses** |
| Write down that someone will help | 10 presses on two pages | **2 presses** |
| Lines in "Follow-ups due" for one request | up to 2, and more after each follow-up | **1** |
| Text kept when the window for asking is closed | No | **Yes** |

Section 2.2 shows how the presses were counted. "After" is what the requirements ask for. It is a target, not a result.

**The advice of V102, and this document.** V102 advised to write no further BRD before phase 2 of V100, V101 and V102 is
in use. The product owner asked for this one anyway. V98 to V101 and phase 2 of V102 are now merged, but merged is
not yet in use: UAT is still to do for all of them, and so are phases 3 and 4 of V102. The advice on the **order of
building** therefore stays: finish and try out V98 to V102 first. Only the small patch for P-4 should not wait.

## 2. Project Background

### 2.1 What exists today

| Part | What it does | Files |
|---|---|---|
| Obstacles | Each open obstacle names one next step: Find help, Ask {name}, Waiting on {name}, Follow up with {name}, Close (V80) | `ObstaclesPage.tsx`, `ObstacleNextStep.java` |
| **Ask for help** (short window) | Pick a person or type a name, three short parts, message, **Copy message**, **Mark as sent** (V80) | `AskForHelpDialog.tsx`, `ObstacleAskService.java` |
| **Get help** (four steps) | What blocks you, who or what can help, ask, when to follow up; also for books and tools (V39, V40) | `GetHelpDialog.tsx` (1,007 lines) |
| Who can help | People (partners) and Resources (books, tools and others) on one page (V80) | `WhoCanHelpPage.tsx`, `PartnersPage.tsx`, `HelpersPage.tsx` |
| Partner page | Stage, profile, linked work, contacts, message history | `PartnerDetailPage.tsx`, `ContactLogCard.tsx` |
| Requests | All messages, the full message form, the tab **Follow-ups due** (V48) | `CommunicationBuilderPage.tsx`, `FollowUpsDueTab.tsx` |
| Side drawer | One record with "The story so far", Copy, Open in email, **I sent it** with Undo (V48) | `SupportRecordView.tsx`, `MessageSendActions.tsx` |

VMS sends nothing itself. The person copies the message, or opens it in their own email app. That stays so.

### 2.2 From "I am blocked" to "asked"

Counted from the code: no AI, one known person, typing not counted.

| Start | Presses today | Copy button on the way? |
|---|---|---|
| **Today**, a task that is not blocked yet | ⋯, I'm blocked, open the kinds, choose one, Mark as blocked; then tick the person, Save and continue, Next, "I have sent it", Save message, Done = **11**, over five screens | **No** |
| **Tasks board**, a blocked task | Get help, Next, tick the person, Save and continue, Next, "I have sent it", Save message, Done = **8** | **No** |
| **Obstacles**, the person is on the obstacle | Ask {name}, Copy message, Mark as sent = **3** | Yes |

- Step 4 of Get help asks "Have you sent it?", with "I have sent it" as an answer. Only the note for later has a copy
  button. To send the message, a person must select the text by hand in step 3.
- Who chooses "keep it as a draft" gets a link in the summary. It opens the whole list of Requests, not the message.
- The window in Today starts at step 2 with the obstacle just made. On Tasks, the Vision Map and a record page it
  starts from the task alone. If the task already has an open obstacle, a **second one** is saved
  (`TasksBoardPage.tsx`, `VisionMapTree.tsx`, `RecordDetail.tsx`, `ObstacleService.create`).
- Since V100, "Marked as blocked" on Today has Undo, which also archives the obstacle. The server uses an open obstacle
  of the task again when there is one, but Undo does not look at that (`obstacleCreated` is not read in `TodayPage.tsx`),
  so it can archive an obstacle that was there before, with the requests on it. Found in the code, not tried out.
- The short window lists only people already on this obstacle. For anyone else the name must be typed. The same name is
  found again, but a name spelled differently makes a new person.

### 2.3 After asking

| ID | Found in the code | Effect |
|---|---|---|
| A-1 | "Follow-ups due" offers Write follow-up, Log contact and Snooze. No action says "they answered" | The usual good end has no button |
| A-2 | Status **Replied** is in the edit form, under "Plan links and follow-up". Saving it changes neither the help status of the person nor the obstacle | The obstacle goes on asking for a follow-up |
| A-3 | A message past its date and a person asked 7 or more days ago are two separate lines (`FollowUpsDueService.due`). With the 7 days of the short window both come due on the same day | One request, counted twice, also in the number in the menu |
| A-4 | The next step of an obstacle looks only at the 7 days since asking (`ObstacleNextStep`), not at the date the person chose | With a date after 14 days the obstacle asks already after 7; with 3 days it still says "Waiting" |
| A-5 | A follow-up is a new message. The first one keeps its status and its past date | It stays in the list after the follow-up was sent, until it is changed by hand |
| A-6 | **Write follow-up** saves a draft on every press, before anything is typed | Unused drafts collect in Requests |
| A-7 | **Log contact** saves what was agreed, but does not touch the message or the obstacle | "Follow up" stays, though the two people have just talked |
| A-8 | The follow-up date is 3 days ahead in Get help and "I sent it", 7 in Ask for help, and empty in the message form | The same act has different results |
| A-9 | A sent message without a follow-up date and without an obstacle is in no list of things due | It can be forgotten |
| A-10 | Get help also adds a follow-up task, ticked at first. The request then shows as a task on Today and as a line in Follow-ups due | Two or three reminders for one request |
| A-11 | "Follow-ups due" as such is not on Today. Today shows follow-up **tasks**, and work with the status Waiting | V80 proposed one line on Today (its open question 2); it was not built |

There is no help status for "cannot help". The four are To ask, Asked, Helping and Done.

### 2.4 What is forgotten between pages

| ID | Where | What is lost |
|---|---|---|
| C-1 | **Requests, Board view: moving a card** | `requestFrom` leaves out the obstacle and the helper, and the server then empties both (`CommunicationMessageService`). The message leaves the story of its obstacle, without a word |
| C-2 | The same board, or the status in the form: to **Sent** | The person stays "To ask", the partner "To contact", and no follow-up date is filled in. The button "I sent it" does all three |
| C-3 | A task page, "Message" | Opens an empty form, without the task |
| C-4 | The page and drawer of a person | Only the person goes along, also when they are on one obstacle. After sending, the obstacle still says "Ask {name}" |
| C-5 | The helpers of one obstacle (`/helpers?obstacleId=`), "Write a message" | Only the person goes along, though the page is about that obstacle |
| C-6 | Weekly review ("Follow up with {name}"), a record page, the partner page | The link opens the whole list, not the message. On the partner page the messages are plain text |

### 2.5 Typed text, honest pages, language, phone

- **Typed text:** Ask for help and Get help close on Esc, on Cancel or X, and on a click outside. V98 (FR-98-13) now
  keeps the text of the create and edit **forms** (`useFormDraft.ts`); these two windows do not use it.
- **"Nothing" that is not true:** when Follow-ups due cannot be loaded, the page shows the error **and** "Nothing to
  follow up today." When contacts cannot be loaded, the partner page says "Log a call, message…" as if there were none.
  Step 2 of Get help says "No helpers yet" while it is still loading and when loading failed. If one of seven questions to
  the server fails, the whole partner page is an error without **Try again**.
- **The count on People** counts the loaded page only: with 25 people the chip says "10 partners".
- **Language:** the short window writes the message in the language of the screen. Get help and Requests always write in
  English (`communicationMessageGenerator.ts`), also when VMS is in Khmer. A person cannot choose the language of a
  message without AI, though the reader may use another language than the writer.
- **A wrong sentence:** the purpose is "Help with: {title}", and the text puts "I am working on" before it. The result
  is "I am working on Help with: Not sure how to write the methods section."
- **Phone:** the message can be copied, and opened in email when the address is known. It cannot be passed on to
  another app with the phone's own Share window, and a phone number is plain text, not a link for calling.
- **Small ones:** "No messages yet." on the partner page is not translated; Get help shows "2026-12-27" instead of
  "27 Dec"; the drawer says "Partner" where the menu says "People".

### Strengths (keep)

- Each open obstacle names its one next step, and the wording is clear.
- "I sent it" updates message, person and partner together and says what changed, with Undo.
- "The story so far" puts the whole request in one plain sentence.
- Books and tools can help too, and become a task.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-106-1 | Asking is short from everywhere | At most 8 presses from a task on Today, at most 4 from a blocked task elsewhere, copying included |
| BO-106-2 | VMS knows how a request ended | An answer takes at most 2 presses, and obstacle, person and message agree afterwards |
| BO-106-3 | One request, one reminder | In tests, no request gives more than one line in Follow-ups due |
| BO-106-4 | Nothing about a request is lost | The links to obstacle, task and person survive every way of changing a message |
| BO-106-5 | People can ask and follow up without help | At least 4 of 5 people do tasks T1 to T4 of [UX_TEST_GETTING_UNSTUCK.md](../UX_TEST_GETTING_UNSTUCK.md) without help |

That test was written for V48; its results table is still empty. There is no earlier result to compare with.

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Asking for help from Today, Tasks, the Vision Map, record pages, Obstacles, Who can help and Requests.
- The two windows for asking, drafts, sending by the person's own apps, the answer, and following up.
- One rule for what is due, used by Requests, the menu, the Dashboard, Today, the obstacle and the weekly review.
- What the partner page, the drawer and Requests say while loading and after an error.
- The wording and language of the message written by VMS.

**Out of scope**

| Not here | Where |
|---|---|
| Toolbars, remembered filters, drafts of the forms, search, phone cards of People, Resources and Requests, the names of pages | V98 |
| Fields of the message form | V99 |
| A page that cannot be loaded; Undo after a change of status of tasks, steps and goals | V100 |
| Browser names, keyboard focus after a change of page | V101 |
| Archive and restore, the Dashboard | V102 |
| The page of a person as a whole, what each person helps with, the boards of People and Requests beyond one page, one set of words and stages | V109; see below |
| Status in lists and actions on several rows (V103), coach pages (V104), colours and sizes (V105) | Named here only |
| Sending email or chat messages from VMS, reading replies from a mailbox | Not planned |
| New tools for the connector for Claude | Later; what exists keeps working |

**The overlap with V109.** V109 ("people and resources who can help") was written after V106, in another session, and asks
only for what V106 leaves open. V106 keeps asking, the answer, follow-ups, the two windows and the numbers above People.
They meet in three places: the board of Requests (both patches change it), the page of a person (V106 adds **They
answered** there, V109 gives the page a new order), and the words for people and stages (FR-106-35, and more in V109).
Both can be built without the other. The product
owner chose option A for all of V109 on 25 Dec 2026. If both are approved for building, V106 comes first: it decides which request still waits, and
V109 shows it.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-106-1 | A patch that keeps the links of a message on the board (C-1, C-2) |
| DL-106-2 | **They answered**, and one rule for requests that are due |
| DL-106-3 | The short window for asking, from every blocked task and step |
| DL-106-4 | Text that is kept, honest messages, corrected and translated message texts |
| DL-106-5 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v106.csv`), `docs/UAT_V106.md` |

## 5. Assumptions & Constraints

### Assumptions

- **Assumption:** most requests are sent with a chat app or by phone, not by email. It is not known; people should be
  asked in the usability test.
- **Assumption:** three answers cover most cases: will help, not now, cannot help.

### Constraints

- The stack does not change. No new library. VMS sends nothing by itself.
- **One small migration is expected** for option A of D-106-3: the allowed values of `obstacle_helpers.help_status` are
  checked by the database (V105). Its number is the next free one at the time of merging (V182 today).
- Existing calls of the API go on working (API version 1). A new value of a status is an addition, but scripts that know
  only four values must be told in `docs/API.md`.
- V102.1 (show and hide) stays as it is: a task out of view is not named on Today. The one line of FR-106-17 therefore
  names the person, never the task. Requests go on listing every request that waits.
- The rules of V80 for closing an obstacle do not change. An answer never closes an obstacle by itself (BR-38-5).
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-106-1 | How much of this to build? | **A.** All, in three building phases after the patch. **B.** Only the patch and phase 2 (answers, one line for each request). | **A** | Open |
| D-106-2 | What opens when I ask for help from a blocked task? | **A.** The short window, on every page, with **Other ways to get help** for the four steps. **B.** The four steps as today, with a Copy button in step 3. | **A**: two ways to do the same become one; the four steps stay for books, tools and a first search for people | Open |
| D-106-3 | What does VMS remember when someone cannot help? | **A.** A new help status **Cannot help**. The name stays on the obstacle, and VMS proposes the next person. **B.** The person is taken off the obstacle; only the message shows it. | **A**: nobody asks the same person twice, and the story stays true. It needs the small migration | Open |
| D-106-4 | When is a follow-up due, if nothing else is chosen? | **A.** After 7 days, on every page. **B.** After 3 days, on every page. | **A**: it is the answer given for V80 (D-80-3), and 3 days is short for a favour. The date can always be changed | Open |
| D-106-5 | Where is a due follow-up seen? | **A.** In Requests and as one line on Today; the extra task of Get help is offered, but not ticked. **B.** As today: in Requests, and as a task that is ticked at first. | **A**: Today is opened every day, and one reminder is enough. It changes D-42-6 | Open |
| D-106-6 | In which language does VMS write the message? | **A.** The language of the screen at first, with a switch **English / Khmer** beside the message. **B.** Always the language of the screen. | **A**: the reader decides the language, not the writer | Open |

## 6. Functional Requirements

The requirements are written for option A of every decision. If another option is chosen, the rows named in brackets
change.

### 6.1 WP1 The answer

| ID | Requirement |
|---|---|
| FR-106-01 | Every request that waits for an answer has **They answered**: in Follow-ups due, in the drawer and list of Requests, on the obstacle, and on the page of the person. |
| FR-106-02 | It offers three answers: **Will help**, **Not now**, **Cannot help**, and one optional line "What did they say?", saved as the result of the message. |
| FR-106-03 | **Will help:** the message becomes Replied and the person Helping. A partner at To contact, Contacted, In talks or Waiting becomes Agreed (**Assumption:** a yes to one request is enough for that; Undo exists). |
| FR-106-04 | **Not now:** the request waits on, with a new date to choose: in 1, 2 or 4 weeks, or a date. |
| FR-106-05 | **Cannot help:** the message becomes Closed and the person **Cannot help** on this obstacle (D-106-3). The stage of the partner stays, because they may help with something else. The obstacle offers the next person: Ask {name}, or Find help. |
| FR-106-06 | The message says what changed, as after "I sent it", and has **Undo** for all of it. |
| FR-106-07 | After Will help VMS offers, but does not demand: **Write down what was agreed** (Log contact, which can make tasks) and **Close the obstacle**. |
| FR-106-08 | Log contact asks "Did this answer your request about {title}?" when a request to this person is waiting, with the three answers. |
| FR-106-09 | The status Replied or Closed chosen in the form or on the board leaves the person at Asked only when the person says so: VMS asks the same question once. |

### 6.2 WP2 One request, one date

| ID | Requirement |
|---|---|
| FR-106-10 | The server decides in one place whether a request waits, and since when. A request is all messages to one person about one obstacle. Without an obstacle it is a message with its follow-ups. |
| FR-106-11 | The date is the follow-up date of the **latest sent** message. Without one, it is 7 days after asking (D-106-4). |
| FR-106-12 | Follow-ups due, the number in the menu, the Dashboard, Today, the next step of the obstacle and the weekly review all use this rule. The same request gives one line. A partner who is Waiting has a line of their own only when no request to them waits. |
| FR-106-13 | When a follow-up is marked as sent, the earlier messages of the request are no longer due. Their status and dates are not changed. |
| FR-106-14 | **Write follow-up** opens the text; it is saved when the person saves, copies or marks it as sent, not before (A-6). |
| FR-106-15 | Moving a message on the board, or changing its status in the form, keeps all its links. To **Sent**, it does the same as "I sent it", with the same message and Undo. **This row is the patch.** |
| FR-106-16 | A message marked as sent always has a follow-up date; "No follow-up" can be chosen. |
| FR-106-17 | Today shows the due requests as **one line**: "Follow up with Dara", or "3 follow-ups are due" when there are more. It opens the request, or the list (D-106-5). |
| FR-106-18 | An open obstacle whose latest message was answered, while the person is still "Asked", shows **Write down the answer** as its next step. That covers requests from before V106; VMS changes none of them by itself. |

### 6.3 WP3 Asking from everywhere

| ID | Requirement |
|---|---|
| FR-106-19 | **Get help** on a blocked task or step opens the short window on Today, Tasks, the Vision Map and record pages (D-106-2). It names the task or step at the top. |
| FR-106-20 | If the task or step has an open obstacle, that one is used. If not, the window adds one line, "What is blocking you?", filled with the reason, and saves the obstacle with the request. With several open obstacles the person chooses. Undo of "I'm blocked" archives an obstacle only when that press made it and no request was saved on it. |
| FR-106-21 | **Who will you ask?** shows up to 3 people as buttons: those already on the obstacle first, then those who fit its kind. Below stands a search over all people, and "Someone new". A similar name is pointed out: "Do you mean Chan Dara?" |
| FR-106-22 | A person who cannot help with this obstacle is not proposed again, but can be found. |
| FR-106-23 | The window offers **Copy message**, **Open in email** when there is an address, **Share** where the device has a Share window, **Mark as sent** (the one blue button) and **Save as draft**. |
| FR-106-24 | After Copy, Open in email or Share the window stays open and says "Send it, then press Mark as sent". VMS never marks a message as sent by itself. |
| FR-106-25 | **Other ways to get help** opens the four steps with everything known filled in. Step 3 there has the same buttons, and its summary leads to the record itself. |
| FR-106-26 | "Write a message" takes along what is known: from a task, the task and its obstacle; from a person, the person and the obstacle. With several obstacles it asks "About which one?", with "None of these". The form names what the message is about. |
| FR-106-27 | A link that names a request opens that request (C-6). |
| FR-106-28 | A phone number is a link for calling on a phone, in the drawer and on the partner page. |

### 6.4 WP4 Text that stays, pages that tell the truth

| ID | Requirement |
|---|---|
| FR-106-29 | Both windows for asking keep unsaved text when they close or the page is loaded again, with the rules of V98 (FR-98-13 to FR-98-17). The draft belongs to one obstacle and one person. |
| FR-106-30 | Loading, empty and failed are three different states in Follow-ups due, contacts, the list of helpers, the partner page and the lists of people in the windows. "Nothing" shows only when the server answered with nothing. |
| FR-106-31 | A failed part says so in its own place, with **Try again**. The partner page shows the parts that did load. |
| FR-106-32 | The chips above People count all records that match, not only those of the page. |
| FR-106-33 | The message has a switch **English / Khmer** (D-106-6). A text changed by hand is not written again without asking. |
| FR-106-34 | The text written by VMS is correct in each combination of filled fields; "I am working on Help with" is gone. |
| FR-106-35 | "No messages yet." is translated. Dates in the windows use the short form of the app, not 2026-12-27. The drawer says **Person** or **Resource**, as the menu does. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-106-01 | Marking as sent and each answer are saved completely or not at all: message, person, partner and obstacle together. |
| NFR-106-02 | Asking, answering and undoing work only on a person's own records. A test checks them across two people. |
| NFR-106-03 | Follow-ups due with 200 messages and 100 obstacles answers within 1 second on the test server. Target. |
| NFR-106-04 | WCAG 2.2 AA: people are chosen with the keyboard; what changed is read out; Undo can be reached; the state of a request is never shown by colour alone. |
| NFR-106-05 | At 360 px nothing scrolls sideways. **Mark as sent** stays in view above the keyboard, and buttons are at least 44 px high. |
| NFR-106-06 | Light and dark mode and all three interface styles follow DESIGN.md. Each window has one blue button. |
| NFR-106-07 | All new texts exist in English and as Khmer drafts. The Khmer message texts are read by a native speaker before release, because other people receive them. |
| NFR-106-08 | Names, messages and answers never go into a log or a browser name (BR-101-1), and VMS sends them nowhere. |
| NFR-106-09 | With AI off everything in this document works. |

### Business rules

| ID | Rule |
|---|---|
| BR-106-1 | One request has one state and one date, the same on every page. |
| BR-106-2 | Only the person says that a message was sent or answered. VMS never guesses it from copying or sharing. |
| BR-106-3 | A change of status has the same effect whichever button, form or board was used. |
| BR-106-4 | An answer does not close an obstacle; it can only offer to. |

### Data and API

| Item | Change |
|---|---|
| Database | The new value `CANNOT_HELP` in the check of `obstacle_helpers.help_status`. No existing row changes |
| Server, existing calls | `GET /follow-ups-due` gives one line for each request. `POST /communication-messages/{id}/sent` keeps its form; its date without a choice becomes 7 days. An update that leaves out the obstacle or helper keeps working as today; the board now sends them |
| Server, new calls | One call for an answer to a message and one for its Undo, like `/sent` and `/sent/undo` |
| Server, rules | One class decides about waiting requests; `FollowUpsDueService`, `ObstacleNextStep`, `CommunicationSupportService` and `ReviewPeriodService` use it |
| Excel, reports, connector | The new status gets its name in English and Khmer in `ReportText`, and is accepted by the Excel import and export and by the connector |
| Baselines | `openapi.json`, `mcp.json` and the contract snapshot are made again |

### Example: the answer

> **Dara · asked on 12 Dec, follow up today**
> Not sure how to write the methods section
> **[They answered]** [Write follow-up] [Snooze]

After **They answered** and **Will help**:

> Dara is helping. The request is marked Replied. **[Undo]**
> [Write down what was agreed] [Close the obstacle]

### How one request is counted

| Situation | Today | After |
|---|---|---|
| Asked with the short window 7 days ago, no answer | 2 lines: the message and the person | 1 line |
| The same, with a follow-up date after 14 days | 1 line after 7 days, 2 after 14 | 1 line, after 14 days |
| A follow-up was sent yesterday | The first message still shows | No line until the new date |
| The person answered; the message is set to Replied | 1 line remains for the person | None; the obstacle shows the next step |
| The same person, asked about two obstacles | A line for each message and each obstacle | 2 lines, one for each request |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-106-01 | On Today I say that a task is blocked, choose a person, copy the message and mark it as sent with at most 8 presses. |
| AC-106-02 | On the Tasks board, the Vision Map and the page of a task, Get help opens the same short window, with the name of the task. |
| AC-106-03 | A task that already has an open obstacle still has one after I asked for help. |
| AC-106-04 | I can choose a person who is not on this obstacle yet, without typing the whole name. |
| AC-106-05 | From a phone I send the message with my chat app through Share, come back, and mark it as sent. |
| AC-106-06 | Someone said yes: after 2 presses the message is Replied, the person is Helping, and the obstacle no longer asks for a follow-up. |
| AC-106-07 | Someone cannot help: the obstacle says so and names the next person to ask. |
| AC-106-08 | "Not now" with 2 weeks: nothing reminds me before that day, on any page. |
| AC-106-09 | Undo after an answer brings back message, person, partner and date as they were. |
| AC-106-10 | One request is one line in Follow-ups due, and the number in the menu is the same as the number of lines. After I sent a follow-up, the first message is no longer due. |
| AC-106-11 | I chose a follow-up date after 14 days: the obstacle says "Waiting" on day 8. |
| AC-106-12 | I move a message on the board from Draft to Sent: it still belongs to its obstacle and person, and the person is Asked. |
| AC-106-13 | I write a message from the page of a task: the form names the task. |
| AC-106-14 | I close the window by mistake: when I open it again for the same person, my text is offered. |
| AC-106-15 | Without a connection, Follow-ups due shows an error with Try again, and not "Nothing to follow up today". |
| AC-106-16 | With VMS in Khmer I can write the message in English, and the other way round. |
| AC-106-17 | I press Write follow-up and close it again: no new draft stands in Requests. |
| AC-106-18 | Today shows one line for a due follow-up, and it opens the request. |
| AC-106-19 | All messages, people, resources and obstacles from before V106 are there, unchanged. |
| AC-106-20 | A task has an open obstacle. I press I'm blocked and then Undo: the task is as it was, and the obstacle is still there. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| Patch | FR-106-15: the board keeps the links; no decision needed | Very small |
| 1 Decide | D-106-1 to D-106-6 | – |
| 2 The answer | WP1 and WP2 | Medium, with a migration |
| 3 Asking | WP3 | Medium |
| 4 Text and pages | WP4 | Small to medium |

### Place in the order of building

| Order | Build | Why |
|---|---|---|
| 1 | The patch (FR-106-15) | It stops a loss of information |
| 2 | Phases 3 and 4 of [V102](BRD_VisionMappingManagementSystem_v102.0.0.md), and a short round of UAT of V98 to V102 | Approved and begun; V98 to V100 changed the same pages |
| 3 | The five tasks of `UX_TEST_GETTING_UNSTUCK.md` with real people | Shows whether P-1 to P-6 matter as much as the code suggests |
| 4 | V106 phase 2, then 3, then 4 | Phase 2 corrects what VMS says; phase 3 brings more requests into it |

Phase 4 uses the drafts of V98 phase 3, which are built. Undo uses the pattern of "I sent it"; its message stays until
it is closed or the page changes, as V100 built it. Where V103, V105, V107 or V108 stand in this order is for the
product owner to decide; V106 does not need them. V109 follows V106. If V103 changes the board or the list of
Requests, FR-106-15 still holds.

### Where the work goes

| Phase | Files |
|---|---|
| Patch | `CommunicationBuilderPage.tsx` (`requestFrom`, `handleMove`) and its test |
| 2, server | A migration; `HelpStatus`; a new rule class beside `ObstacleNextStep`; `FollowUpsDueService`, `MessageSendService`, `CommunicationSupportService`, `ReviewPeriodService`, `ObstacleAskService`, `ContactLogService`; `ReportText`, `HierarchyImport`, `ExportDropdowns`, `McpRecordTools` |
| 2, browser | `FollowUpsDueTab.tsx`, `MessageSendActions.tsx`, `SupportRecordView.tsx`, `ObstacleNextStepAction.tsx`, `ContactLogCard.tsx`, `storyLine.ts`, `personHelpStatus.ts`; one line in `TodayPage.tsx` |
| 3 | `AskForHelpDialog.tsx`, `GetHelpDialog.tsx`; the places that open it: `TodayPage.tsx`, `TasksBoardPage.tsx`, `VisionMapTree.tsx`, `RecordDetail.tsx`; `HelpersPage.tsx`, `PartnerDetailPage.tsx`, `WeeklyReviewSections.tsx` |
| 4 | The same windows with `useFormDraft.ts`; `communicationMessageGenerator.ts`, `messageTemplates.ts`; `PartnersPage.tsx`, `PartnerDetailPage.tsx` |

### Tests to add

- Backend: each line of "How one request is counted"; the three answers with and without obstacle and partner; Undo after
  a later change; two people; everything or nothing on an error; an old request with Replied and Asked; Excel and
  connector with the new status. `FollowUpsDueService` and the V80 tests must still pass, except where a rule changes.
- Unit: the board keeps all links; the text of the message in each combination of fields, in both languages; loading,
  empty and failed; people as buttons and similar names; drafts for each person.
- Browser: the ways of section 2.2 with the presses counted; the same on a phone of 360 px; closing by mistake.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| The findings come from the code, not from people | The usability test before phase 2 (section 9); drop what does not matter |
| One line instead of two hides a request | A request is kept apart by person **and** obstacle; tests for one person with two obstacles |
| The number of follow-ups falls suddenly, and people think some are lost | The CHANGELOG and User Guide explain it; all messages stay in Requests |
| Scripts do not know the new status | Named in `docs/API.md` and the CHANGELOG; the baseline shows it |
| 7 days instead of 3 is too late for urgent work | The date stands in the window and can be changed with one press |
| The window for asking changes while V102 to V109 touch the same pages | Small pull requests; merge `main` first (CLAUDE.md) |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-106-1 to D-106-6; accepts each phase |
| UAT testers | One person who asks others for help every week; one who works mostly on a phone |
| Khmer reviewer | Checks the new texts, above all the message that other people receive |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V106

| Candidate | Why not now |
|---|---|
| Sending from VMS, or reading replies from email | Needs access to mailboxes, consent and running costs; V48 decided that VMS sends nothing itself |
| One record for helper and partner | V80 already shows one person once; joining the data would change much for little that people see |
| A shorter partner page | Seven cards, but visited rarely; after V106 most is done in the drawer |
| Helpers with an account of their own | Sharing a plan exists; a larger question of access and privacy |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-106-1 to D-106-6: open | |
