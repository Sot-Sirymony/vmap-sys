# BRD detail – V48: Getting unstuck: Obstacles, Helpers, Partners and Communication (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V48 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | VMS can do everything needed to get unstuck: record a blocker on its step, list who can help, write a persuasive request, log the contact and turn what was agreed into tasks. But the experience is split and heavy:<br>- **One job, four pages, four status lists.** An obstacle is Open / In progress / Resolved / Accepted; a helper is To ask / Asked / Helping / Done; a partner is To contact / Contacted / Active / Waiting / Declined / Completed; a message is Draft / Sent / Followed up / Replied / Closed. The user has to keep the story in their head.<br>- **The same person is stored twice.** A helper that is a person is linked to a partner, but has its own copy of the name. Renaming the partner does not rename the helper.<br>- **The message cannot leave VMS.** The Communication page writes a good message, but there is no **Copy** and no **Open in email**. The user selects the text by hand, sends it elsewhere, then comes back and changes the status by hand.<br>- **Forms ask for everything at once.** The obstacle form shows title, type, severity, rank, status, place, solution, root cause and creative alternatives, plus a conflict worksheet, a resolve checklist and "mining criticism" for a partner conflict. The partner form has 18 fields. The message form has about 20.<br>- **Internal codes leak into the screen**: "FR-50:", "(FR-49.3)", "(BR-43)".<br>- **Wide tables**: the Obstacles table has 11 columns.<br>V48 fixes these in three phases: **one story** (see and continue the whole chain from any record), **less to fill in** (short forms first, the rest on demand; one person, one name), then **send and follow up** (copy, email, "I sent it", follow-ups due), with phone, accessibility and close-out at the end. All business rules stay: obstacles live on steps and tasks (D-17-1), at most 10 helpers per obstacle (D-38-3), a helper may stand for one partner (D-38-2), archive before delete (BR-12), and AI never sees names (D-30-3). |

## 2. Project Background

### Register of problem statements from the source BRDs

15 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | **Where:** Sidebar and pages · **What happens today:** Obstacles, Helpers, Partners and Communication are four links in the Do group. Nothing says they are one journey or which to start from · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-02` | **Where:** Every record · **What happens today:** No record shows the whole chain: an obstacle shows its helper counts, a helper its obstacles, a partner its messages and contacts, a message its partner. Following the thread means switching pages · **Quality hurt:** F, U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-03` | **Where:** Statuses · **What happens today:** Four status lists (§2) for one conversation; the links between them (V38.12, V42) happen silently · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-04` | **Where:** Helper and partner · **What happens today:** A person helper copies the partner's name once (`HelperService.helperForPartner`); later edits to either do not reach the other. "Write a message" appears only for a helper linked to a partner · **Quality hurt:** E, U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-05` | **Where:** Creating an obstacle · **What happens today:** Two ways: **Get help** (guided, four steps) and **Create obstacle** (the long form). Both are buttons at the top of the page, Get help first · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-06` | **Where:** Obstacle form · **What happens today:** About 22 fields in one dialog; the partner-conflict type adds the conflict worksheet, a four-question resolve checklist and "Mining criticism you received" · **Quality hurt:** F, P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-07` | **Where:** Partner form · **What happens today:** 18 fields including Primary motivator, Offer type, Work style, Traits, Experience, In return · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-08` | **Where:** Message form · **What happens today:** About 20 fields: audience, purpose, subject, hook, problem, request, benefit, expected outcome, word picture, social proof, value comparison, objections and answers, call to action, tone, body, follow-up date · **Quality hurt:** F, P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-09` | **Where:** Sending · **What happens today:** No Copy, no Open in email, no share. Status changes to Sent only by hand or when a "Send" task is completed (V38.10) · **Quality hurt:** F, U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-10` | **Where:** Following up · **What happens today:** Follow-up dates exist on messages, and "No next action" flags exist (V44), but no page lists **follow-ups due today** in one place · **Quality hurt:** U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-11` | **Where:** Obstacles table · **What happens today:** 11 columns: title, type, placed on, suggested support, helpers, next action, severity, rank, status, solution, actions. Wraps badly below 1200 px · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-12` | **Where:** Wording · **What happens today:** Internal codes in user text: "FR-50: checked once before this partner…" (Partner detail), "Your own estimate of their style (FR-49.3)…" (Partner form), "…in any sheet (BR-43)" (Obstacle form). Terms like "Root cause", "Creative alternatives", "Value comparison", "Word picture", "Social proof" are unexplained · **Quality hurt:** E, P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-13` | **Where:** Detail views · **What happens today:** Obstacles and messages edit in modal forms, helpers in a dialog, partners on a separate detail page, while Goals, Steps and Tasks use the record drawer (BRD 41) · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-14` | **Where:** Empty states · **What happens today:** "No obstacles yet." and "No messages yet." do not say what to do; the Helpers empty state does · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |
| `P-15` | **Where:** Phone · **What happens today:** The wide tables and the long dialogs are hard to use at 360 px · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V48 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state journey | **Moment:** Start · **Current state (V47):** Four sidebar links; two buttons on Obstacles · **Future state (V48):** The four pages share a header strip: **Stuck? Get help** first, then **Follow-ups due ({n})**; each page says in one line how it fits the journey<br>**Moment:** See the story · **Current state (V47):** Hop across pages · **Future state (V48):** A **story panel** in the record drawer: obstacle → helpers (help status) → messages (status, follow-up) → contacts → next action, with links, on all four record types<br>**Moment:** Statuses · **Current state (V47):** Four lists, linked silently · **Future state (V48):** Each record keeps its status; the story panel adds one plain line, e.g. "You asked Dr Lina Chan on 9 Dec. Follow up on Fri 13 Dec." When a status changes because of another record, a short note says so<br>**Moment:** One person · **Current state (V47):** Helper and partner names drift apart · **Future state (V48):** A helper linked to a partner shows the partner's name, email and status; editing one edits the person once<br>**Moment:** Write · **Current state (V47):** 20 fields · **Future state (V48):** **Write a message**: To, What you are asking for, Why it helps them → the message is written; **Make it stronger** opens hook, word picture, social proof, value comparison, objections<br>**Moment:** Send · **Current state (V47):** Select text by hand · **Future state (V48):** **Copy message**, **Open in email** (to the partner's email, subject and body filled), then **I sent it** → Sent, follow-up date set (3 days unless changed), helper → Asked, partner → Contacted (V38.12 rules)<br>**Moment:** Follow up · **Current state (V47):** Dates scattered · **Future state (V48):** **Follow-ups due** list: messages due or past their follow-up date, helpers Asked for more than 7 days, partners Waiting with no next action; each with **Write follow-up**, **Log contact**, **Snooze**<br>**Moment:** Close the loop · **Current state (V47):** Resolve prompt (V44) · **Future state (V48):** Same, plus the story panel shows what resolved it<br>**Moment:** Phone · **Current state (V47):** Wide tables, long dialogs · **Future state (V48):** Card lists; full-screen short forms |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidates questioned and **deleted** before drafting:<br>**Candidate:** Send email from the VMS server · **Why it was deleted:** Needs a sending domain, bounce handling and consent; the user's own mail client already does it · **Can come back if:** Users ask to send without leaving VMS<br>**Candidate:** Read replies (inbox sync) · **Why it was deleted:** Needs mailbox access; a privacy and security project of its own · **Can come back if:** –<br>**Candidate:** One merged "People" page for Helpers and Partners · **Why it was deleted:** Helpers include books, tools, rules and funding, not only people (D-38-2). The duplication is fixed by reading the partner's data instead (BR-48-05) · **Can come back if:** The test shows users still confuse the two<br>**Candidate:** A fifth "Support hub" page · **Why it was deleted:** Adds a page to a journey that already has four; the shared header strip and the story panel do the job · **Can come back if:** –<br>**Candidate:** New AI drafting · **Why it was deleted:** BRD 40 already drafts in Get help and the builder · **Can come back if:** –<br>**Candidate:** Message templates library · **Why it was deleted:** The short form plus Make it stronger covers it; templates need curation and Khmer review · **Can come back if:** Users ask for ready-made follow-up or thank-you messages<br>**Candidate:** Remove the conflict worksheet or criticism mining · **Why it was deleted:** They serve a real need for some users (partner conflicts); they move, they are not deleted · **Can come back if:** –<br>Kept, but **simplified**: the follow-up list is rules only (dates and statuses), with no scoring. |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

12 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | A blocked user asks someone for help sooner · **Measured by:** Time from new obstacle to message sent (KPI-01) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | Messages leave VMS and come back as follow-ups · **Measured by:** Drafts older than 7 days; follow-ups done on time (KPI-02, KPI-03) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | The user understands the journey without training · **Measured by:** Usability test task success and SUS (KPI-04, KPI-05) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | Obstacles get resolved · **Measured by:** Median days from Open to Resolved (KPI-06) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Median time from a new obstacle to its first message Sent · **Source:** Database counts · **Proposed target:** 50% lower than the 30-day baseline | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Messages left in Draft for more than 7 days · **Source:** Database counts · **Proposed target:** 50% fewer | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | Follow-ups done (message, contact or snooze) by 3 days after their date · **Source:** Database counts · **Proposed target:** 70% or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | Test users who ask for help and set a follow-up without help · **Source:** Usability test · **Proposed target:** 5 of 5, under 3 minutes | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | System Usability Scale (SUS) for the journey · **Source:** Usability test · **Proposed target:** 75 or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | Median days from Open to Resolved · **Source:** Database counts · **Proposed target:** Watch; report the change | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | Requirement codes or untranslated words on the four pages · **Source:** Automated test · **Proposed target:** 0 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-08` | V48 UAT cases with a recorded result; Khmer strings reviewed · **Source:** UAT, km-review file · **Proposed target:** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | Baselines come from the phase 1 test and from counts a developer runs on the database (totals only, no plan text, D-23-3). Targets are proposals (Q-48-5). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - The Obstacles, Helpers, Partners (list and detail) and Communication pages; the Get help dialog's entry points; the contact log card; the follow-up flags; the forms of these four records.<br>- Copy, Open in email and "I sent it" for messages.<br>- Wording of these pages in English and Khmer. |
| 4. Scope › 4.2 Out of scope (removed under step 2, see §7.6) | - Sending email from VMS's own server, or reading replies.<br>- New AI features (BRD 40 already puts AI in each Get help step).<br>- Merging Helpers and Partners into one page or one table.<br>- Changes to obstacle, helper, partner or message business rules or status meanings.<br>- The inner blockers journal (BRD 34) and the fear and attitude journals. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

7 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | The Planner persona and volumes in §1.2 | 12.1 Assumptions | Assumption recorded |
| `A-02` | Most users have a desktop or phone email app that opens `mailto:` links; web-mail users can still Copy | 12.1 Assumptions | Assumption recorded |
| `A-03` | The record drawer (BRD 41) can host obstacle, helper, partner and message content | 12.1 Assumptions | Assumption recorded |
| `A-04` | Reading a linked helper's name from its partner needs no data migration: the helper's own name stays as a fallback for unlinked helpers | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | BRD 41 drawer extended to the four record types | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | Five test participants and a design reviewer, phases 1 and 3 | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | Khmer reviewer for the new and changed strings | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

25 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-48-01` | **Journey header**: Obstacles, Helpers, Partners and Communication show the same strip under their title: a one-line purpose ("Partners: the people who can help. Start from Get help when you're stuck."), **Get help**, and **Follow-ups due ({n})** · **Serves:** E · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-02` | **Story panel** in the record drawer of an obstacle, helper, partner and message: the linked obstacle(s), helpers with help status, partner with status, messages with status and follow-up date, contacts (BRD 44) and follow-up actions (BRD 42), newest first, each a link that opens that record in the drawer · **Serves:** F, U · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-03` | **Status line**: the story panel starts with one sentence built from the records, e.g. "You asked Dr Lina Chan on 9 Dec. Follow up on Fri 13 Dec.", "Dr Lina Chan is helping.", "Resolved on 11 Dec: {root cause}." Rules in §8.1 · **Serves:** E, U · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-04` | **Records in the drawer**: obstacles, helpers, partners and messages open in the BRD 41 drawer (`?open=`) from their lists, from the story panel and from the Dashboard. The partner detail page stays as the full-page view of the same content · **Serves:** E · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-07` | **Short partner form**: name, role, organization, email, phone, support type, status. **More about them** opens strength, motivator, offer type, work style, traits, experience, in return, notes, links · **Serves:** F · **BR:** 6 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-08` | **One person**: a helper linked to a partner shows the partner's current name, email and status, read from the partner; editing the name or contact from the helper edits the partner. An unlinked person helper offers **Link to a partner** (choose or create) so Write a message is available · **Serves:** E, U · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-09` | **Short message form ("Write a message")**: To (partner), What you are asking for, Why it would help them, Subject (suggested), and the written message, which is filled in from those answers. **Make it stronger** opens audience, purpose, hook, problem, word picture, social proof, value comparison, objections and answers, call to action and tone, each with a one-line example. The full message remains editable; the stored fields are unchanged · **Serves:** F, P · **BR:** 6, 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-10` | **Copy message**: copies subject and body as plain text; "Copied" is announced · **Serves:** F · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-11` | **Open in email**: when the partner has an email, opens the user's email app with To, Subject and Body filled (a `mailto:` link built in the browser; nothing is sent by VMS). Long bodies over the safe link length fall back to Copy with a note · **Serves:** F, U · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-12` | **I sent it**: one button on a Draft message: status → Sent, follow-up date (3 days from today unless changed, as Get help step 4), the helper on the same obstacle → Asked, a To contact partner → Contacted. One confirmation line names each change with **Undo** for 8 seconds · **Serves:** F, U · **BR:** 10, 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-13` | **Follow-ups due** list (a tab on Communication, linked from the header strip and the Dashboard): messages Sent whose follow-up date is today or past; helpers Asked for 7 or more days; partners Waiting with no next action (V44). Each row: who, about what, since when, and **Write follow-up** (a new message linked to the first, prefilled "Following up on …"), **Log contact** (BRD 44), **Snooze** (3 or 7 days, or a date) · **Serves:** U · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-14` | **Change notes**: when one record's status changes because of another (completing a "Send" task, I sent it, logging a contact, resolving), a toast says what changed ("Message marked Sent. Dr Lina Chan is now Contacted.") with Undo where the source supports undo (BRD 44 FR-08) · **Serves:** P · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-15` | **Narrower tables**: Obstacles shows title, kind, where, helpers (as "2 asked · 1 helping"), next action, status by default; severity, rank, solution and suggested support move to the drawer and a **Columns** choice remembered in this browser. Helpers, Partners and Communication follow the same rule (at most 6 default columns) · **Serves:** E · **BR:** 6 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-48-16` | **Plain words**: remove "FR-50", "FR-49.3", "BR-43" and any other code from user text (a test fails on `FR-`, `BR-` or `D-` followed by a digit inside `tr()`). Add one-line help to Root cause, Creative alternatives, Word picture, Social proof, Value comparison · **Serves:** E · **BR:** 4, 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-17` | **Empty states that lead**: Obstacles "Nothing in your way right now. When something blocks a step, use Get help."; Communication "No messages yet. Messages start from a helper or partner: Write a message." with the matching button · **Serves:** E · **BR:** 1 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-48-18` | **Phone (below 600 px)**: the four lists show cards (title, status, one line of story, next action); the short forms open full screen; the story panel is a section of the record page · **Serves:** E, F · **BR:** 1 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-19` | **Usability test**: `docs/UX_TEST_GETTING_UNSTUCK.md`, five tasks (record a blocked task and ask a person for help; send that message; find who you are waiting on; follow up an overdue request; resolve an obstacle), run with five users on today's screens (phase 1) and on V48 (phase 3) · **Serves:** U · **BR:** 3 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-48-20` | Docs: `UAT_V48.md`, user guide (Obstacles, Helpers, Partners, Communication), API (any new field), CHANGELOG, `km-review-v48.csv` · **Priority:** Must | 8. Functional requirements | Built |
| `US-48-01` | Ask for help quickly (Planner, stuck now) | 10. User stories and acceptance criteria | Built |
| `US-48-02` | See the whole story (Planner, keeping track) | US-48-01 – Ask for help quickly | Built |
| `US-48-03` | Follow up on time (Planner, keeping track) | US-48-02 – See the whole story | Built |
| `US-48-04` | Fill in less (Planner) | US-48-03 – Follow up on time | Built |
| `US-48-05` | One person, one name (Planner) | US-48-04 – Fill in less | Built |
| `US-48-06` | Clear words (Planner) | US-48-05 – One person, one name | Built |
| `US-48-07` | Phone (Planner on a phone) | US-48-06 – Clear words | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

12 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-48-01` | Every change names the UX quality it serves (§1.1) · **Requested by:** Product owner · **Why:** Keeps the work about the job, not decoration | 7.1 Step 1 – Question every requirement | Built |
| `BR-48-02` | No change alters a business rule or a status meaning, and every record stays user-scoped; coaches stay read-only and never see private journal fields · **Requested by:** Product owner (BR-13, BR-14, D-17-1, D-38-2, D-38-3) · **Why:** UX must not change meaning | 7.1 Step 1 – Question every requirement | Built |
| `BR-48-03` | Today's journey is tested with five users before changes ship, and again after · **Requested by:** Design reviewer · **Why:** Measure first | 7.1 Step 1 – Question every requirement | Built |
| `BR-48-04` | Remove internal requirement codes from every user-facing text · **Requested by:** Khmer reviewer · **Why:** P-12 | 7.2 Step 2 – Delete | Built |
| `BR-48-05` | Remove the second copy of a person: a helper linked to a partner reads its name and contact from the partner · **Requested by:** Planner · **Why:** P-04 | 7.2 Step 2 – Delete | Built |
| `BR-48-06` | Remove fields from first view that most records never use (they stay available under More details) · **Requested by:** Planner · **Why:** P-06 to P-08 | 7.2 Step 2 – Delete | Built |
| `BR-48-07` | One way to see a record and its story: the record drawer (BRD 41) for obstacles, helpers, partners and messages · **Requested by:** Design reviewer · **Why:** P-02, P-13 | 7.3 Step 3 – Simplify | Built |
| `BR-48-08` | One plain-language status line per conversation, on top of the four statuses · **Requested by:** Planner · **Why:** P-03 | 7.3 Step 3 – Simplify | Built |
| `BR-48-09` | Plain words, with one-line help for the persuasion and problem-solving terms · **Requested by:** Khmer reviewer · **Why:** P-12 | 7.3 Step 3 – Simplify | Built |
| `BR-48-10` | A finished message leaves VMS in one click and "I sent it" updates everything in one more · **Requested by:** Planner · **Why:** P-09 | 7.4 Step 4 – Accelerate | Built |
| `BR-48-11` | Follow-ups due are in one list, one click from each of the four pages and from the Dashboard · **Requested by:** Planner · **Why:** P-10 | 7.4 Step 4 – Accelerate | Built |
| `BR-48-12` | When a status changes because another record changed (V38.12, V42, V44), the user is told in one line, and can undo it where the source allows · **Requested by:** Planner · **Why:** P-03: no silent changes | 7.5 Step 5 – Automate | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | The five-step method is applied to this journey's UX: question, delete, simplify, accelerate, then automate. |
| 8. Functional requirements › 8.1 Status line rules (FR-48-03) | The first rule that matches, from the most recent records of the conversation:<br>**Situation:** Obstacle Resolved · **Line:** "Resolved on {date}{: root cause}."<br>**Situation:** Obstacle Accepted · **Line:** "Accepted on {date}: you decided to live with it."<br>**Situation:** A helper Helping · **Line:** "{name} is helping."<br>**Situation:** A message Sent with a follow-up date today or past · **Line:** "You asked {name} on {sent}. Follow-up is due."<br>**Situation:** A message Sent · **Line:** "You asked {name} on {sent}. Follow up on {date}."<br>**Situation:** A message Draft · **Line:** "A message to {name} is ready to send."<br>**Situation:** Helpers, none asked · **Line:** "{n} people or resources could help. Ask one."<br>**Situation:** No helpers · **Line:** "No one is lined up to help yet. Use Get help."<br>Names here are shown to the user only; they are never sent to the AI (D-30-3). |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

7 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-48-01` | **Area:** Performance · **Requirement:** The story panel loads in under 1 s for an obstacle with 10 helpers, 20 messages and 20 contacts, in one request | 9. Non-functional requirements | Built |
| `NFR-48-02` | **Area:** Accessibility · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Copy, I sent it and change notes are announced; More details sections are real buttons with expanded state; the drawer returns focus to the row that opened it | 9. Non-functional requirements | Built |
| `NFR-48-03` | **Area:** Privacy · **Requirement:** Open in email is built in the browser; VMS sends nothing and stores nothing extra. Private journal fields (conflict reaction, criticism, inner blockers) never appear in the story panel for a coach, in exports they are excluded from today, or in AI requests | 9. Non-functional requirements | Built |
| `NFR-48-04` | **Area:** Security · **Requirement:** Any new read endpoint (the story) is user-scoped (404 for another user's record) and covered by the access-control sweep; coaches read only what BRD 9 D-6 allows | 9. Non-functional requirements | Built |
| `NFR-48-05` | **Area:** Consistency · **Requirement:** The four record types use one drawer and one status-line builder; no page keeps its own copy of the rules | 9. Non-functional requirements | Built |
| `NFR-48-06` | **Area:** Maintainability · **Requirement:** `ObstaclesPage.tsx` is split so no file is over 800 lines (list, short form, conflict section, dialogs) | 9. Non-functional requirements | Built |
| `NFR-48-07` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

17 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-48-01` | **Given:** A blocked task and a partner with an email · **When:** I use Get help, choose the partner and write one line · **Then:** The message is written; **Open in email** opens my email app with To, Subject and Body filled | US-48-01 – Ask for help quickly | Built; UAT result not recorded |
| `AC-48-02` | **Given:** That message · **When:** I choose **I sent it** · **Then:** It is Sent with a follow-up in 3 days; the helper is Asked; the partner is Contacted; one line says so, with Undo | US-48-01 – Ask for help quickly | Built; UAT result not recorded |
| `AC-48-03` | **Given:** A partner with no email · **When:** I open the message · **Then:** Open in email is not offered; **Copy message** is, and says "Copied" | US-48-01 – Ask for help quickly | Built; UAT result not recorded |
| `AC-48-04` | **Given:** An obstacle with two helpers, one message Sent on 9 Dec with follow-up 13 Dec · **When:** I open it · **Then:** The drawer shows "You asked {name} on 9 Dec. Follow up on Fri 13 Dec.", then the helpers, the message and any contacts, each a link | US-48-02 – See the whole story | Built; UAT result not recorded |
| `AC-48-05` | **Given:** The same partner · **When:** I open the partner · **Then:** Its story shows the same obstacle and message | US-48-02 – See the whole story | Built; UAT result not recorded |
| `AC-48-06` | **Given:** A message Sent with yesterday's follow-up date · **When:** I open Communication → Follow-ups due · **Then:** It is listed with Write follow-up, Log contact and Snooze; the header strip says "Follow-ups due (1)" on all four pages | US-48-03 – Follow up on time | Built; UAT result not recorded |
| `AC-48-07` | **Given:** That row · **When:** I choose Write follow-up · **Then:** A new draft to the same partner opens, linked to the first, starting "Following up on {subject}" | US-48-03 – Follow up on time | Built; UAT result not recorded |
| `AC-48-08` | **Given:** That row · **When:** I Snooze 3 days · **Then:** It leaves the list and returns in 3 days | US-48-03 – Follow up on time | Built; UAT result not recorded |
| `AC-48-10` | **Given:** A partner-conflict obstacle being resolved · **When:** I choose Resolved · **Then:** The Conflict section opens and its checklist rule applies as today | US-48-04 – Fill in less | Built; UAT result not recorded |
| `AC-48-11` | **Given:** New partner · **When:** The form opens · **Then:** It shows 7 fields; More about them is closed | US-48-04 – Fill in less | Built; UAT result not recorded |
| `AC-48-12` | **Given:** Write a message · **When:** I fill To, What you are asking for and Why it helps them · **Then:** The message body is written; Make it stronger is closed and adds to it when used | US-48-04 – Fill in less | Built; UAT result not recorded |
| `AC-48-13` | **Given:** A helper linked to partner "Lina Chan" · **When:** I rename the partner "Dr Lina Chan" · **Then:** The helper shows "Dr Lina Chan" everywhere | US-48-05 – One person, one name | Built; UAT result not recorded |
| `AC-48-14` | **Given:** An unlinked person helper · **When:** I open it · **Then:** **Link to a partner** is offered; after linking, Write a message appears | US-48-05 – One person, one name | Built; UAT result not recorded |
| `AC-48-15` | **Given:** Any of the four pages, in English or Khmer · **When:** I read every label, hint and dialog · **Then:** No requirement code (FR-, BR-, D-) appears | US-48-06 – Clear words | Built; UAT result not recorded |
| `AC-48-16` | **Given:** A status changes because I completed a "Send" task · **Then:** A note says which message and partner changed | US-48-06 – Clear words | Built; UAT result not recorded |
| `AC-48-17` | **Given:** A 360 px screen · **When:** I open Obstacles and then a message · **Then:** Cards, no sideways scroll; the message has Copy and Open in email | US-48-07 – Phone | Built; UAT result not recorded |
| `AC-48-18` | **Given:** A coach opens a participant's obstacle · **Then:** The story panel is read-only, with no Copy, Open in email, I sent it or Snooze; private journal fields are absent | US-48-07 – Phone | Built; UAT result not recorded |

### Source text: acceptance and test notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 10. User stories and acceptance criteria | **Coach** (read-only) |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 12, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – user experience of Obstacles, Helpers, Partners and Communication<br>**Item:** Version · **Value:** 48.0.0 – Draft<br>**Item:** Date · **Value:** 12 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (Q-48-1)<br>**Item:** Parent documents · **Value:** BRD 17 (obstacles on steps and tasks), BRD 34 (inner blockers), BRD 38 to 38.12 (helpers), BRD 39 and 40 (Get help and its assistant), BRD 41 (record detail drawer), BRD 42 and 44 (follow-up actions, contact log, "no next action"), [BRD 46](VMS_BRD_V46.0.0.md) and [BRD 47](VMS_BRD_V47.0.0.md) (UX method used here)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 48.0.0 · **Change:** First draft. Four pages serve one job: **get unstuck with someone's help**. V48 improves how that job feels from start to finish: recording a blocker, choosing who can help, asking them, sending the message, following up and closing the loop. It changes no business rule and no status meaning · **Author:** BA |
| 1. Document control › 1.1 What "user experience" means here | User experience (UX) is the whole experience a person has while getting unstuck. Each requirement names the quality it serves:<br>**Quality:** **Easy** · **Question it answers:** Does the user know where to go and what to do next, without knowing how the four pages relate? · **Code:** E<br>**Quality:** **Efficient** · **Question it answers:** How many screens, fields and clicks from "I'm stuck" to "I asked someone, and I'll follow up on Friday"? · **Code:** F<br>**Quality:** **Pleasant** · **Question it answers:** Does asking for help feel calm and respectful, never like filling in paperwork? · **Code:** P<br>**Quality:** **Useful** · **Question it answers:** Does the user actually get the help: the message is sent, the follow-up happens, the obstacle is resolved? · **Code:** U |
| 1. Document control › 1.2 Evidence and assumptions | No usage data exists for these pages. This BRD rests on:<br>- **A heuristic review of the four pages as built** (12 Dec 2026): `ObstaclesPage.tsx` (about 1,230 lines, 9 dialogs), `HelpersPage.tsx`, `PartnersPage.tsx` and `PartnerDetailPage.tsx`, `CommunicationBuilderPage.tsx`, the Get help dialog (BRD 39) and the contact log (BRD 44). Each problem in §3.1 points at what the screens do today.<br>- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline usability test (Q-48-5).<br>- **Build on what works.** Get help (BRD 39) already takes a user from "I'm stuck" to a request and a follow-up date in four steps. V48 makes the rest of the experience match it, rather than adding a fifth way to do the same thing.<br>Assumption A-01: the main user is the **Planner**: one person with 5 to 30 open obstacles over time, 5 to 40 partners and helpers, writing a few messages a month. |
| Implementation phases | Each phase builds backend and frontend together.<br>**Phase:** 1 · **Content:** Usability test on today's screens (FR-48-19); split the Obstacles page with no behaviour change (NFR-48-06); remove codes and add plain-word help (FR-48-16); drawer for the four records with the story panel and status line, and a story read endpoint (FR-48-02 to 04) · **Why this order:** Baseline first; then the biggest clarity win, built on one place to show records<br>**Phase:** 2 · **Content:** Short forms for obstacle, partner and message with More details / Make it stronger (FR-48-05, 07, 09); Get help first (FR-48-06); one person (FR-48-08); Copy, Open in email, I sent it (FR-48-10 to 12); change notes (FR-48-14) · **Why this order:** Less to fill in, and the message leaves VMS<br>**Phase:** 3 · **Content:** Follow-ups due and the journey header (FR-48-01, 13); narrower tables and empty states (FR-48-15, 17); phone (FR-48-18); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-48-19, 20) · **Why this order:** Close the loop, then measure and release<br>Data (one migration, the next free number when built; V46 also plans one): `communication_messages.reply_to_message_id` (a follow-up's link to the first message) and a small `follow_up_snoozes` table (user, record type, record id, until) so a message, helper link or partner can be snoozed in Follow-ups due. The new table holds a `user_id`, so it is added to account deletion (AccountServiceTables). |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

5 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | Users press I sent it without sending · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** The follow-up list surfaces it; Undo for 8 seconds | 12.4 Risks | Risk recorded in V48 |
| `R-02` | Hiding persuasion fields lowers message quality · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** Make it stronger is one click and remembers being open for this user; compare reply rates (Replied status) before and after | 12.4 Risks | Risk recorded in V48 |
| `R-03` | Editing a partner from a helper surprises users · **Likelihood:** Low · **Impact:** Medium · **Mitigation:** The helper form labels those fields "From partner {name}" | 12.4 Risks | Risk recorded in V48 |
| `R-04` | `mailto:` body limits cut long messages · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Fall back to Copy above about 1,800 characters (FR-48-11) | 12.4 Risks | Risk recorded in V48 |
| `R-05` | Splitting the 1,230-line Obstacles page breaks behaviour · **Likelihood:** Medium · **Impact:** High · **Mitigation:** Split first with no behaviour change; current tests stay green | 12.4 Risks | Risk recorded in V48 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - Business rules and statuses unchanged (BR-48-02); V38.12, V42 and V44 status links unchanged, only made visible.<br>- AI never sees names of people (D-30-3); the story panel and status line are built without AI.<br>- Archive before permanent delete (BR-12).<br>- No Elon Musk or book text in the interface; persuasion terms are explained in original wording. |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the product · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope · **Named person:** To be named (Q-48-1)<br>**Role:** Design reviewer · **Interest:** Screens, accessibility, usability test · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording, above all the message templates · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **Planner, stuck now** · **Goal:** Get help with a blocked task today · **What V48 gives them:** Get help first; a message they can copy or email in one click; a follow-up date set in the same step<br>**Persona:** **Planner, keeping track** · **Goal:** Know who they asked, who answered and what is due · **What V48 gives them:** One "story" panel per record; **Follow-ups due**; one plain status line<br>**Persona:** **Planner with a hard conversation** · **Goal:** Work through a conflict with a partner before reaching out · **What V48 gives them:** The conflict worksheet and checklist, on their own tab, never in the way of a simple obstacle<br>**Persona:** **Planner on a phone** · **Goal:** Send a follow-up while away from the desk · **What V48 gives them:** Cards instead of wide tables; Open in email; short forms<br>**Persona:** **Coach** · **Goal:** Read a participant's obstacles and next actions (read-only) · **What V48 gives them:** The same story panel, read-only; private journal fields stay hidden as today |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

6 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-48-1` | Who is the named product owner? · **Proposed answer:** Needed before sign-off | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-48-2` | May Create obstacle become a secondary "Add without help", with Get help as the main way? · **Proposed answer:** Yes | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-48-3` | After how many days should an Asked helper appear in Follow-ups due? · **Proposed answer:** 7 days | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-48-4` | Should editing a linked helper's name edit the partner (one person), or should the helper only show the partner's name read-only? · **Proposed answer:** Edit the partner, labelled clearly (R-03) | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-48-5` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the phase 1 baseline | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-48-6` | Should Follow-ups due also appear as a Dashboard card, or only as a count with a link? · **Proposed answer:** Count with a link; the Dashboard is already full | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
