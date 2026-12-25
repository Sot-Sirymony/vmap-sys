# Business Requirements Document

> **Document note:** BRD **V109.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to [V102.0.0](BRD_VisionMappingManagementSystem_v102.0.0.md). Everything in those documents stays in force
> unless a requirement below changes it. V109 is about **the people and resources who can help**: finding the right one,
> and seeing on one page where things stand with a person. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 109 for implement UX/UI current System save to
> directory docs/ BRD Sprint2/".
>
> **How the request was read:** the request names no part of the system. **The coordinator of the work chose the scope,
> not the product owner:** Partners, Helpers, Who can help, the Communication builder and Follow-ups. A draft
> **V106**, written at the same time (pull request 83, not merged on 25 Dec 2026), covers a large part of the same
> journey: asking, the answer and following up. V109 therefore asks **only for what V106 leaves open**. Section 2.1
> shows the line between them.
>
> **Checked against** `main` at `656531a8`, by **reading the code** of the browser and the server. Findings B-1, R-1 and
> R-2 were also seen in small tests with made-up data, run on this version (the number in R-1 at `0d5a7d3b`) and then
> deleted. The app was **not** opened in a browser. Nothing was measured on a screen, and no person was asked.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v109.0.0 · **Status:** Draft. Decisions D-109-1 to D-109-5 are
> **answered: option A for each** (25 Dec 2026); building is not approved · **Date:** 25 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V109 does |
|---|---|---|
| P-1 | **The boards of People and Requests show only one page of the list, and no way to the rest.** With 37 people the board shows 10 cards. Nothing says that 27 are missing | The board shows all, with a number on each column |
| P-2 | **Resources gives wrong numbers and dead ends.** "Knowledge (3)" can open an empty list that says "No helpers yet", because the 3 are people. The filter then disappears with the list. Three filter choices can never find anything | Numbers and filters that match the list |
| P-3 | **The page of a person does not answer "where do we stand?"** It never says which obstacles the person helps with. Messages come last and cannot be opened. To change the stage, one leaves the page | **Now** at the top, one history, and changes on the page itself |
| P-4 | **The list of People does not say what someone helps with.** V80 asked for it (FR-80-11); it is not in the list. One cannot ask "who helps me with money?" | What each person helps with, in the list and as a filter |
| P-5 | **The same thing has several names.** A person is a partner, a helper or "one of your people". The list shows 5 stages, the board and filters 8 statuses | One set of words, and the 5 stages everywhere |

**P-1 and P-2 are defects.** They can be corrected as a small patch, without waiting for a decision.

### Before and after

| | Today | After |
|---|---|---|
| Cards on the board with 37 people | 10 | **37** |
| Categories in Resources whose number differs from the list | every category in which a person or organization helps | **0** |
| Filter choices in Resources that never find anything | 3 | **0** |
| See from the page of a person what they help with | Not possible there; only in the drawer | **At the top** |
| Change the stage from the page of a person | Edit, choose, save, and you are on the list | **On the page, with Undo** |
| Words for a person who can help | 3 | **1** |

"Today" comes from the code and the tests named above. "After" is what the requirements ask for; it was not tried.

### About writing a V109 now

V102 advised writing no further BRD before phase 2 of V100, V101 and V102 is in use. The product owner asked for this one,
so it is written. On 25 Dec 2026 V97 to V101 are on `main` in full, with phase 2 of V102 and V102.1 (show and hide, merged
after the check above). Phase 3 of V102 is in an open pull request (88). Its phase 4 is still to be built. The acceptance tests by people are still
to do. **V109 should not jump the queue.** Only the patch for P-1 and P-2 is worth doing soon. The rest comes after the
open phases of V102 and after V106, if that is approved (section 9).

## 2. Project Background

### 2.1 The line between V106 and V109

| Subject | V106 (draft) | V109 |
|---|---|---|
| "They answered", one line for each request, follow-up dates | Yes | No |
| The windows Ask for help and Get help, and where they open | Yes | No |
| Moving a message on the board loses its obstacle and person | Yes, as a patch | No; found here too |
| Typed text is kept; loading, empty and failed are different | Yes | No |
| The numbers in the chips above People | Yes | No |
| **The board shows only one page of the list** | No | **WP1** |
| **Numbers, filters and empty texts of Resources** | No | **WP1** |
| **Order and content of the page of a person** | Named as "why not now" | **WP2** |
| **What a person helps with, as a column and a filter** | No | **WP3** |
| **Words and stages** | Two labels in the drawer | **WP4** |

If V106 is not approved, V109 still works. The places where they meet are named in the requirements.

### 2.2 What exists today

| Part | What it does | Files (`frontend/src/`) |
|---|---|---|
| Who can help | People (partners) and Resources (helpers that are not people) on one page (V80) | `pages/WhoCanHelpPage.tsx`, `PartnersPage.tsx`, `HelpersPage.tsx` |
| Page of a person | Stage, profile, linked work, integrity check, stage history, contacts, messages | `pages/PartnerDetailPage.tsx` |
| Drawer | One record with "The story so far" and its next actions (V48) | `components/support/SupportRecordView.tsx`, `StoryPanel.tsx` |
| Requests | Messages as a list or a board, and Follow-ups due | `pages/CommunicationBuilderPage.tsx` |
| Record page | Obstacles, partners and messages of a task, step or goal | `components/record-detail/RecordDetail.tsx` |

In the data, a person who can help is a **partner** with a **helper** that stands for them (V80, D-80-2). V109 keeps that.

### 2.3 Boards

| ID | Found | Where |
|---|---|---|
| B-1 | The board of People gets the rows of the open page of the list: 10. Buttons for the next page belong to the table and are not on the board. **Tried:** with 10 of 37 people loaded the board has 10 cards, no page buttons and no number 37 | `PartnersPage.tsx:67, 414-418`; the comment at 415 says so |
| B-2 | Requests does the same with messages | `CommunicationBuilderPage.tsx:76, 454-458` |
| B-3 | The status in the filter still works on all people, so a status can look empty on the board and full in the list | `PartnersPage.tsx:84-88` |

A person who moved from the list to the board on page 1 has no reason to think that people are missing.

### 2.4 Resources

| ID | Found | Where |
|---|---|---|
| R-1 | The numbers in the filter **Helps with** count all helpers, people too. The list of Resources leaves people and organizations out. **Tried:** with three people under Knowledge the filter says "Knowledge (3)" and the list "0 results" | `HelperService.java:95-104`, `HelperRepository.java:53-58`; `HelpersPage.tsx:80, 152, 536-537` |
| R-2 | The page then says **"No helpers yet"**, "Add your first helper", although the person has helpers. A chosen category does not count as a filter there. Since V99 phase 3 an empty list also hides its toolbar. **Tried:** search, filters and **Clear all** are gone, so the category cannot be taken back on the page | `HelpersPage.tsx:243, 496, 532, 553-560`; `FilterPanel.tsx:46` |
| R-3 | The filter **Kind** offers Person and Organization, and **Partner** offers "Linked to a partner". Resources shows neither people nor organizations, so these three choices have nothing to find | `HelpersPage.tsx:152, 538-540` |
| R-4 | Adding a person who exists already ends in "{name} is already one of your people." There is no way from there to that person | `AddWhoCanHelpDialog.tsx:57-60` |

### 2.5 The page of a person

| ID | Found | Where |
|---|---|---|
| H-1 | The order is Stage, Profile, Linked work, Integrity vetting, Stage history, Contacts, Communication history. What was asked and what was said come last | `PartnerDetailPage.tsx:150-256` |
| H-2 | It does not show the obstacles the person helps with, nor how far that help is. The drawer shows both, from one request to the server | `StoryPanel.tsx:39-60`; `StoryService.java` |
| H-3 | Messages are plain text and cannot be opened | `PartnerDetailPage.tsx:244` |
| H-4 | The stage card says "To change it, edit the status." **Edit** goes to the list of People and opens the form there. After saving, one stands on the list | `PartnerDetailPage.tsx:123, 141, 151` |
| H-5 | **Edit** in the drawer of another page opens the page of the person, where **Edit** must be pressed again | `SupportRecordView.tsx:46-47` |
| H-6 | Two solid blue buttons: Write a message and Log contact. DESIGN.md allows one | `PartnerDetailPage.tsx:140`; `ContactLogCard.tsx:228` |
| H-7 | **Archive** beside a contact works at once, without a question or Undo. The server has no call to bring a contact back. If archiving fails, nothing is said | `ContactLogCard.tsx:241`; `ContactLogController.java:50`; `ContactLogService.java:102-107` |
| H-8 | The page of an archived person does not say that they are archived, and still offers Write a message | `PartnerDetailPage.tsx:135-143` |
| H-9 | To show up to five names under Linked work, the page loads all areas, dreams, goals, steps and tasks | `PartnerDetailPage.tsx:56-64, 97-107` |

Contacts and messages are two lists. "I called her on Monday, she wrote back on Wednesday" must be put together by the
reader. The date of a stage change is in a third list.

### 2.6 Finding the right person

- The columns of People are Name, Support, Stage, Help, Next action and Action (`PartnersPage.tsx:308-350`). **Help** says
  "Asked on 14 Dec 2026", but not about what. FR-80-11 asked for "the obstacles they help with and their last request".
- On a phone the card does not show Help at all (`PartnersPage.tsx:449-456`).
- The filters are Dream, Status and Support type. There is none for the kind of obstacle, though each person has it
  through their helper, and Resources can filter by it.
- **Ideal partner profiles** list what a step still needs. They are text only: no link to the step, and no button to add or
  choose someone (`PartnersPage.tsx:490-513`).
- In the panel of a task, step or goal each obstacle links to the whole page Obstacles, not to that obstacle. The line
  shows how many helpers there are, but not who (`RecordDetail.tsx:799, 902-904`).
- "Which message should I send first?" names up to five drafts as plain text. To open one, it must be looked for in the
  list (`CommunicationListHelpers.tsx:70-89`).

### 2.7 Words and stages

| Where | Word for the same thing |
|---|---|
| Menu, tab, Add window | Who can help, People, Person |
| Number, empty text, form, filters of the list under that tab | partners, "No partners yet", Add partner |
| Obstacles, Resources, Requests | helper; "Messages start from a helper or partner" (`CommunicationBuilderPage.tsx:483`) |

V66 (D-66-5) shows five **stages** over eight stored statuses (`growthContent.ts:81-95`). The list and the page of a person
follow it. The board, the filter, the form, the drawer and record pages show the eight statuses (`enumLabels.ts:95-104`).
Someone who is "In talks" in the list may be under "Waiting" on the board, and "To contact" is "Identified" elsewhere.

### Strengths (keep)

- A person is entered once, by name only. The same name does not make a second person.
- "The story so far" already gathers obstacles, messages, contacts and actions in one request. WP2 can use it.
- Log contact keeps what was agreed and makes tasks of it.
- The status is stored with its history, and the integrity check stands before the first move to Active.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-109-1 | No person, resource or message is hidden by accident | With 37 people and 37 messages, list and board hold the same records; in tests, each number equals the length of the list it opens |
| BO-109-2 | "Where do we stand?" is answered on one page | Obstacle, state, last contact and next action stand before everything else on the page of a person |
| BO-109-3 | The right person is found by what they help with | "Who helps me with money?" takes at most 3 presses |
| BO-109-4 | People can keep a person's page up to date without leaving it | Stage, details, contact and Undo all work on the page |
| BO-109-5 | One word for one thing | A test finds no "partner" or "helper" in the texts of the pages in scope, except where the kind of obstacle is meant |

People were not asked. Before phase 2, the first two tasks in [UX_TEST_GETTING_UNSTUCK.md](../UX_TEST_GETTING_UNSTUCK.md)
should be tried by a few people, with one more: "Find out where you stand with this person."

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Who can help: People and Resources, as list, board and phone card.
- The page of a person, and their drawer where it leads to the same things.
- The board of Requests and the card "Which message should I send first?".
- The links from the panel of a task, step or goal to an obstacle.

**Out of scope**

| Not here | Where |
|---|---|
| Asking, the answer, follow-ups, windows for asking, drafts of messages, chips above People | V106 (draft) |
| Toolbar, filters in the address, drafts of forms, look and size of phone cards, page titles, search over everything | V98 (built) |
| Fields of the message form | V99 (built) |
| A page that fails to load; status of tasks, steps and goals in lists, with Undo | V100 (built) |
| Browser names, keyboard focus after a change of page | V101 (built) |
| Archive and restore of the plan and of partners; "(s)" in texts; date style | V102 |
| Changing the stage inside the table, and for several people at once | V103 (draft) |
| Reviews, Insights, reports, sharing, Import / Export | V108, V110 (drafts) |
| One look on every page, Appearance and Account | V105 (draft) |
| Joining partner and helper into one record in the database | Not planned: much change, little to see |

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-109-1 | A patch for boards, numbers, filters and empty texts (WP1) |
| DL-109-2 | The new page of a person (WP2) |
| DL-109-3 | People with what they help with, in list, card and filter (WP3) |
| DL-109-4 | One set of words and stages (WP4) |
| DL-109-5 | Tests, CHANGELOG, `docs/API.md`, User Guide, Khmer drafts (`docs/km-review-v109.csv`), `docs/UAT_V109.md` |

DL-109-5 is made when the phases are built. This document changes no other file.

## 5. Assumptions & Constraints

### Assumptions

- **Assumption:** most people keep fewer than 200 people and 200 open messages. How many there are today is not known.
- **Assumption:** the page of a person is opened to see where things stand, more often than to read the profile. V106
  thinks that the page is visited rarely. Neither is measured; the usability test should show it.
- V103 to V108 and V110 are drafts on 25 Dec 2026, some still in open pull requests. V109 needs none of them, and nothing here counts
  on their being approved.

### Constraints

- The stack does not change. No new library.
- **No change of the database is expected.** Statuses, helpers, contacts and stage history are stored already.
- The API stays at version 1. New fields and calls are additions; existing ones go on working.
- A list answers at most 200 rows in one request (`application.yml`, V33). WP1 keeps to that.
- Two rules of the baseline stay: the stage history written by the server (FR-PTN-03) and the integrity check before
  Active (FR-PTN-04).
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-109-1 | How much of this to build? | **A.** The patch (WP1) soon; WP2 to WP4 later, in the order of section 9. **B.** Only the patch. **C.** Nothing. | **A**: the patch corrects wrong information. The rest can wait, and can be dropped after the usability test | **A** (recommended; chosen by the product owner) |
| D-109-2 | How does the page of a person look? | **A.** **Now** first, then one history, then details. **B.** The cards of today in a better order. **C.** Three tabs. | **A**: it answers the question without a press. Tabs hide what was agreed | **A** (recommended; chosen by the product owner) |
| D-109-3 | What does a board with many records show? | **A.** All that match, up to 200; above that it says so. **B.** One page, with the page buttons of the list. | **A**: a board is for the overview; B gives columns that are different on each page | **A** (recommended; chosen by the product owner) |
| D-109-4 | Stage or status? | **A.** The five stages everywhere; the finer status (Waiting, Active, Completed) is an optional choice beside it. **B.** The eight statuses everywhere. **C.** As today. | **A**: it follows D-66-5 and D-70-2; no stored value is lost | **A** (recommended; chosen by the product owner) |
| D-109-5 | Which words? | **A.** **Person** and **Resource** on all pages in scope; "partner" and "helper" stay in the API, Excel and the connector. **B.** Partner and helper everywhere. **C.** As today. | **A**: the menu and the tabs say it since V80. All Khmer texts concerned need a reader | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

The requirements are written for option A of every decision, which the product owner chose on 25 Dec 2026.

### 6.1 WP1 Lists and boards that tell the truth (the patch)

| ID | Requirement |
|---|---|
| FR-109-01 | The boards of People and Requests show **all** records that match search and filters, up to 200, whatever page of the list was open (D-109-3). |
| FR-109-02 | Each column of these boards shows its number. With more than 200 records a line says "Showing 200 of 240. Filter to see the rest." |
| FR-109-03 | The numbers in **Helps with** on Resources count what this list can show: resources, not people or organizations. |
| FR-109-04 | A category without resources says so: "No resources for Money yet." If people help with it, it adds a link: "2 people help with this". **Add** starts with that category chosen. Search and filters stay in view, with **Clear all**. |
| FR-109-05 | "No resources yet" with "Add your first resource" shows only when there are none at all. |
| FR-109-06 | Filter choices that can never match go from Resources: the kinds Person and Organization, and the filter Partner. On the list of the helpers of one obstacle, which holds people too, they stay. |

The texts of the patch may keep the words of today until WP4 is built.

### 6.2 WP2 The page of a person

| ID | Requirement |
|---|---|
| FR-109-07 | The page has this order: name with stage; **Now**; **What happened**; **About {name}**; and, closed at first, **Integrity check** and **Linked work** (D-109-2). |
| FR-109-08 | **Now** has one line for each open obstacle the person is on: the obstacle as a link, the state in words (To ask, Asked on 14 Dec, Helping), and the next action if there is one. Without an obstacle it says "Not linked to an obstacle yet." |
| FR-109-09 | The page has **one** solid button, and it follows the state: **Ask {name}** when they are still to be asked, else **Write a message**. All other buttons are outline or text buttons. If V106 is built, **They answered** is the solid button while a request waits. |
| FR-109-10 | **What happened** is one list, newest first: messages sent, contacts and changes of stage, each with its date, its kind in words and one line of text. Drafts stand above it, marked **Draft**. |
| FR-109-11 | A message in the list opens in the drawer. A contact shows what was agreed, and the tasks made from it as links. |
| FR-109-12 | The list shows 10 entries, then **Show more**. All, Messages and Contacts can be chosen. |
| FR-109-13 | **Edit** opens the form on this page. After saving, the page shows the new values. The same holds for **Edit** in the drawer, on every page that shows it. |
| FR-109-14 | The stage can be changed on the page: press the stage, choose another. A message says "{name} is now In talks." with **Undo**. |
| FR-109-15 | The first change to Active for financial or technical support still asks the integrity questions first. Nothing is saved when the person cancels. |
| FR-109-16 | Archiving a contact offers **Undo**, which brings it back with its points. If archiving fails, the reason shows beside that contact. |
| FR-109-17 | The page of an archived person says "Archived", with **Restore**, and offers no message, contact or change until then. What happened can still be read. |

### 6.3 WP3 Finding who can help

| ID | Requirement |
|---|---|
| FR-109-18 | In the list of People, **Helps with** replaces the column Help: the first open obstacle with its state, then "+2 more". It completes FR-80-11. |
| FR-109-19 | The phone card shows the same line. Its look is that of V98 (FR-98-27). |
| FR-109-20 | People can be filtered by **Helps with** (the nine kinds of obstacle) and by **Help** (To ask, Asked, Helping, Done, Not linked yet). Both work on all people, not only on the page shown, and stand in the address (FR-98-07). |
| FR-109-21 | Adding a person who exists already offers **Open {name}**. For an archived person it offers **Restore {name}**. |
| FR-109-22 | An ideal partner profile links to its step and offers **Add a person**, with the step already chosen. |
| FR-109-23 | In the panel of a task, step or goal, each obstacle opens that obstacle. Its line names the person and the state, for example "High · Asked Dara on 14 Dec". |
| FR-109-24 | Each draft in "Which message should I send first?" opens that message. |

### 6.4 WP4 One set of words and stages

| ID | Requirement |
|---|---|
| FR-109-25 | The five stages Identified, Contacted, In talks, Agreed and Declined are used in list, card, board, filter, form, drawer and record pages (D-109-4). |
| FR-109-26 | In the form and in the choice of stage, In talks and Agreed offer the finer status: "Waiting for them"; "Active now" and "Completed". Nobody must choose it. |
| FR-109-27 | A stage never overwrites a finer status without a change by the person: opening and saving a form, or moving a card inside its column, leaves Waiting, Active and Completed as they are. |
| FR-109-28 | Old addresses with `?status=WAITING` or another status go on working and show which people they mean. |
| FR-109-29 | The pages in scope say **person**, **people**, **resource** and **resources** in titles, numbers, buttons, empty texts, questions and messages (D-109-5). |
| FR-109-30 | Names in the API, in Excel files, in reports and in the connector for Claude do not change. The User Guide says once that a partner in an Excel file is a person in VMS. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-109-01 | A board with 200 cards shows within 2 seconds on the test server. Target. |
| NFR-109-02 | The page of a person needs at most 4 requests for its first view, and no longer loads all steps and tasks. |
| NFR-109-03 | New calls and filters return only records of the signed-in person. A test signs in as a second person and finds nothing. |
| NFR-109-04 | WCAG 2.2 AA: stage, history and filters work with the keyboard; the state is never shown by colour alone; the number of results is read out. |
| NFR-109-05 | At 360 px nothing scrolls sideways, except a board. Buttons are at least 44 px high. |
| NFR-109-06 | Light and dark mode and all three interface styles follow DESIGN.md: one solid button, no card inside a card. |
| NFR-109-07 | All new texts exist in English and as Khmer drafts for review. |
| NFR-109-08 | Names, email addresses, phone numbers and contact texts never go into a log. |
| NFR-109-09 | With AI off everything in this document works. |

### Business rules

| ID | Rule |
|---|---|
| BR-109-1 | A number on a filter or column is the number of records that this list shows after choosing it. |
| BR-109-2 | A view that leaves records out says so. |
| BR-109-3 | "Now" and the story in the drawer come from the same source on the server and never differ. |
| BR-109-4 | The stage is a view of the stored status. Only an action of the person, or a rule of an earlier BRD, changes the status. |
| BR-109-5 | A change of stage writes the stage history. Undo writes it back as a change; history is not deleted. |

### Data and API

| Item | Change |
|---|---|
| Database | None expected |
| `GET /helpers/summary` | An optional choice to leave people and organizations out. Without it the answer is as today |
| `GET /partners` | Optional filters for kind of obstacle, state of the help and stage; a new field with the open obstacles of each person and their state |
| `GET /partners/{id}/story` | Used by the page. It gives the latest 20 contacts today (`StoryService.java:54`); the history needs a way to get more. Stage changes come from the call that exists |
| Contacts | A new call that restores an archived contact |
| Change of stage | `PATCH /partners/{id}/status` exists and is used; the board uses it too, instead of sending the whole person |
| Baselines | `openapi.json`, `mcp.json` and the contract snapshot are made again |

### Example: the page of a person

> **Dara Sok** · In talks ▾
> [**Ask Dara**] [Log contact] [Edit]
>
> **Now**
> Not sure how to write the methods section · **To ask**
> No access to the survey data · **Asked on 14 Dec** · Next: Call Dara, 28 Dec
>
> **What happened** All · Messages · Contacts
> 14 Dec · Message · Help with the survey data
> 10 Dec · Call · Knows someone at the ministry. *Agreed: send the form (task, done)*
> 10 Dec · Stage · Contacted → In talks
>
> **About Dara** Expert, Royal University · email · phone

Names and texts are made up.

### How stage and status belong together

| Stage shown | Stored status | Set by choosing the stage |
|---|---|---|
| Identified | To contact | To contact |
| Contacted | Contacted | Contacted |
| In talks | In talks, **Waiting** | In talks |
| Agreed | Agreed, **Active**, **Completed** | Agreed |
| Declined | Declined | Declined |

This is the table of V66, as it stands in `growthContent.ts:81-95`. The right column is new.

## 8. User Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-109-01 | With 37 people, the board of People shows 37 cards and a number on each column. The same holds for 37 messages. | FR-109-01, 02 |
| AC-109-02 | With 240 people the board says that it shows 200 of 240. | FR-109-02 |
| AC-109-03 | Three people and no resource help with Knowledge: Resources shows "Knowledge (0)", says that there are no resources for it, and leads to the three people. **Clear all** brings the full list back. | FR-109-03, 04 |
| AC-109-04 | "Add your first resource" shows only in an account without resources. | FR-109-05 |
| AC-109-05 | Each choice in the filters of Resources can find a resource of that sort. The helpers of one obstacle can still be filtered by Person. | FR-109-06 |
| AC-109-06 | I open the page of a person and see, before anything else, what they help me with and how far it is. | FR-109-07, 08 |
| AC-109-07 | The page has one solid button in each state, and it fits the state. | FR-109-09 |
| AC-109-08 | A message, a call and a change of stage stand in one list in the order in which they happened. I open the message from there. | FR-109-10, 11 |
| AC-109-09 | A person with 30 entries shows 10; Show more brings the rest. Contacts alone can be chosen. | FR-109-12 |
| AC-109-10 | I press Edit on the page of a person, change the phone number and save: I am still on that page and see the new number. From the drawer on Obstacles, one press on Edit opens the form. | FR-109-13 |
| AC-109-11 | I change the stage on the page and take it back with Undo. | FR-109-14 |
| AC-109-12 | A financial supporter who was never checked cannot become Active without the integrity questions. After Cancel the stage is as before. | FR-109-15 |
| AC-109-13 | I archive a contact by mistake and bring it back with Undo, with its points and tasks. | FR-109-16 |
| AC-109-14 | The page of an archived person says so and offers Restore. | FR-109-17 |
| AC-109-15 | In the list and on a phone I see that Dara helps with "No access to the survey data" and was asked. | FR-109-18, 19 |
| AC-109-16 | I filter People by Money and by Asked, on more than one page of people, and share the address. | FR-109-20 |
| AC-109-17 | I add "dara sok", who exists: one press opens her page. | FR-109-21 |
| AC-109-18 | From an ideal partner profile I add a person who is then linked to that step. | FR-109-22 |
| AC-109-19 | On the page of a blocked task I press its obstacle: that obstacle opens. Before pressing I could read who was asked. | FR-109-23 |
| AC-109-20 | I open a draft from "Which message should I send first?" with one press. | FR-109-24 |
| AC-109-21 | Someone who is Waiting stands under In talks in list, board and filter. I open and save their form without a change: they are still Waiting. | FR-109-25, 26, 27 |
| AC-109-22 | An old bookmark with `?status=WAITING` shows the same people as before. | FR-109-28 |
| AC-109-23 | The pages in scope say person and resource. An Excel file from before V109 is still accepted, and a new one has the same column names. | FR-109-29, 30 |
| AC-109-24 | All people, resources, messages and contacts from before V109 are there, unchanged. | All |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| Patch | WP1: FR-109-01 to FR-109-06 | Small |
| 1 Decide | D-109-1 to D-109-5: answered, option A | – |
| 2 Page of a person | WP2 | Medium |
| 3 Finding | WP3 | Medium |
| 4 Words and stages | WP4 | Medium, mostly texts and tests |

The patch follows D-109-3 A. FR-109-03 to FR-109-06 do not depend on any decision.

### Order with V102 to V110

| Order | Build | Why |
|---|---|---|
| 1 | The patch of V109, together with the patch of V106 for the board of Requests, if approved | Both correct wrong or lost information, partly in the same file |
| 2 | V102 phases 3 and 4, and a short round of acceptance tests | Approved. V102 phase 3 changes texts and dates on the same pages |
| 3 | V106, if approved | It decides what "a request that waits" is; the page of a person shows it |
| 4 | V109 phase 2, then 3, then 4 | On top of the rules of V106, and of the drafts and phone cards that V98 brought |

If V106 is rejected, V109 phases 2 to 4 can follow step 2. Undo for a stage can follow the pattern that V100 phase 4
brought (`utils/statusChange.ts`). If V103 is approved, FR-109-14 and FR-103-22 should use one
control for the stage. The order between V103 and V110 as a whole is for the product owner to decide.

### Where the work goes

| Phase | Files |
|---|---|
| Patch | `PartnersPage.tsx`, `CommunicationBuilderPage.tsx`, `HelpersPage.tsx`, `StatusBoard.tsx` (numbers); `HelperService.java`, `HelperRepository.java`, `HelperController.java` |
| 2 | `PartnerDetailPage.tsx`, with its parts in `components/partners/`; `ContactLogCard.tsx`, `StageHistoryCard.tsx`, `SupportRecordView.tsx`; the form (`PartnerFormFields.tsx`, `usePartnerForm.ts`) as a window of its own; `StoryService.java`, `ContactLogService.java` |
| 3 | `PartnersPage.tsx`, `personHelpStatus.ts`, `AddWhoCanHelpDialog.tsx`, `RecordDetail.tsx`, `CommunicationListHelpers.tsx`; `PartnerService.java`, `PartnerRepository.java` |
| 4 | `enumLabels.ts`, `growthContent.ts`, the pages above, `i18n/km.ts`, `docs/USER_GUIDE.md` |

### Tests to add

- Backend: the summary with and without people; filters of People by kind, state and stage, over several pages; restore of
  a contact; two people; the integrity check on a change of stage; the story with more than 20 contacts.
- Unit: a board with 37 and with 240 records; a category with people only; each filter choice of Resources; the solid
  button in each state; the order of the history on one day; saving a Waiting person without a change; no "partner" or
  "helper" in the texts of the pages in scope, in English and Khmer.
- Browser: from a blocked task to its obstacle to the person and back; Edit and Undo on the page of a person; all at 360 px;
  the check of one solid button (`e2e/primaryActionV78.e2e.ts`) with the page of a person added.
- `PartnersPage.test.tsx`, `HelpersPage.test.tsx`, `WhoCanHelpPage.test.tsx` and `CommunicationBuilderPage.test.tsx` look
  for the words of today and are updated in phase 4.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| V106 and V109 change the same pages in different ways | The line in section 2.1; V106 first; small pull requests, with `main` merged first |
| The findings come from the code, not from people | The usability test before phase 2; D-109-1 allows stopping after the patch |
| 200 cards make the board slow on an old phone | NFR-109-01; columns can be folded since V88 |
| A number falls after the patch, and people think that resources are lost | The CHANGELOG explains it; the text names the people who help with the same thing |
| Waiting, Active or Completed is lost behind the five stages | FR-109-27 with tests; the finer status shows beside the stage |
| New words confuse people who learned "partner" | The menu says it since V80; the User Guide names both words once |
| More draft documents than the team can build (seven others are open) | V109 asks for a patch only, until the approved phases are done |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-109-1 to D-109-5; accepts each phase |
| UAT testers | One person with more than 20 people in VMS; one who works mostly on a phone |
| Khmer reviewer | Checks the words for person, resource and the five stages |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V109

| Candidate | Why not now |
|---|---|
| The answer, one line for each request, one follow-up date | Found here too, but V106 covers it fully |
| Showing when a person was last in touch, as a sign to write again | Useful, but it adds reminders while V106 reduces them |
| Adding people from the contacts of the phone | Needs access to private data and works in few browsers |
| Pictures of people | Private data, with little use |
| Merging two people who are the same | First see how often it happens; the same name is caught when adding |
| Rating of people or resources | Judges people; not wished for in VMS |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-109-1 to D-109-5: option A; building not approved | 25 Dec 2026 |
