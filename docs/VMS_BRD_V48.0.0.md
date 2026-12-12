# BRD – Getting unstuck: Obstacles, Helpers, Partners and Communication (user experience)

Dec 12, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – user experience of Obstacles, Helpers, Partners and Communication |
| Version | 48.0.0 – Draft |
| Date | 12 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-48-1) |
| Parent documents | BRD 17 (obstacles on steps and tasks), BRD 34 (inner blockers), BRD 38 to 38.12 (helpers), BRD 39 and 40 (Get help and its assistant), BRD 41 (record detail drawer), BRD 42 and 44 (follow-up actions, contact log, "no next action"), [BRD 46](VMS_BRD_V46.0.0.md) and [BRD 47](VMS_BRD_V47.0.0.md) (UX method used here) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 48.0.0 | First draft. Four pages serve one job: **get unstuck with someone's help**. V48 improves how that job feels from start to finish: recording a blocker, choosing who can help, asking them, sending the message, following up and closing the loop. It changes no business rule and no status meaning | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has while getting unstuck. Each requirement names the quality
it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Does the user know where to go and what to do next, without knowing how the four pages relate? | E |
| **Efficient** | How many screens, fields and clicks from "I'm stuck" to "I asked someone, and I'll follow up on Friday"? | F |
| **Pleasant** | Does asking for help feel calm and respectful, never like filling in paperwork? | P |
| **Useful** | Does the user actually get the help: the message is sent, the follow-up happens, the obstacle is resolved? | U |

### 1.2 Evidence and assumptions

No usage data exists for these pages. This BRD rests on:

- **A heuristic review of the four pages as built** (12 Dec 2026): `ObstaclesPage.tsx` (about 1,230 lines, 9 dialogs),
  `HelpersPage.tsx`, `PartnersPage.tsx` and `PartnerDetailPage.tsx`, `CommunicationBuilderPage.tsx`, the Get help
  dialog (BRD 39) and the contact log (BRD 44). Each problem in §3.1 points at what the screens do today.
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline usability test (Q-48-5).
- **Build on what works.** Get help (BRD 39) already takes a user from "I'm stuck" to a request and a follow-up date
  in four steps. V48 makes the rest of the experience match it, rather than adding a fifth way to do the same thing.

Assumption A-01: the main user is the **Planner**: one person with 5 to 30 open obstacles over time, 5 to 40 partners
and helpers, writing a few messages a month.

---

## 2. Executive summary

VMS can do everything needed to get unstuck: record a blocker on its step, list who can help, write a persuasive
request, log the contact and turn what was agreed into tasks. But the experience is split and heavy:

- **One job, four pages, four status lists.** An obstacle is Open / In progress / Resolved / Accepted; a helper is To
  ask / Asked / Helping / Done; a partner is To contact / Contacted / Active / Waiting / Declined / Completed; a message
  is Draft / Sent / Followed up / Replied / Closed. The user has to keep the story in their head.
- **The same person is stored twice.** A helper that is a person is linked to a partner, but has its own copy of the
  name. Renaming the partner does not rename the helper.
- **The message cannot leave VMS.** The Communication page writes a good message, but there is no **Copy** and no
  **Open in email**. The user selects the text by hand, sends it elsewhere, then comes back and changes the status
  by hand.
- **Forms ask for everything at once.** The obstacle form shows title, type, severity, rank, status, place, solution,
  root cause and creative alternatives, plus a conflict worksheet, a resolve checklist and "mining criticism" for a
  partner conflict. The partner form has 18 fields. The message form has about 20.
- **Internal codes leak into the screen**: "FR-50:", "(FR-49.3)", "(BR-43)".
- **Wide tables**: the Obstacles table has 11 columns.

V48 fixes these in three phases: **one story** (see and continue the whole chain from any record), **less to fill in**
(short forms first, the rest on demand; one person, one name), then **send and follow up** (copy, email, "I sent it",
follow-ups due), with phone, accessibility and close-out at the end. All business rules stay: obstacles live on steps
and tasks (D-17-1), at most 10 helpers per obstacle (D-38-3), a helper may stand for one partner (D-38-2), archive
before delete (BR-12), and AI never sees names (D-30-3).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 12 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Sidebar and pages | Obstacles, Helpers, Partners and Communication are four links in the Do group. Nothing says they are one journey or which to start from | E |
| P-02 | Every record | No record shows the whole chain: an obstacle shows its helper counts, a helper its obstacles, a partner its messages and contacts, a message its partner. Following the thread means switching pages | F, U |
| P-03 | Statuses | Four status lists (§2) for one conversation; the links between them (V38.12, V42) happen silently | E |
| P-04 | Helper and partner | A person helper copies the partner's name once (`HelperService.helperForPartner`); later edits to either do not reach the other. "Write a message" appears only for a helper linked to a partner | E, U |
| P-05 | Creating an obstacle | Two ways: **Get help** (guided, four steps) and **Create obstacle** (the long form). Both are buttons at the top of the page, Get help first | E |
| P-06 | Obstacle form | About 22 fields in one dialog; the partner-conflict type adds the conflict worksheet, a four-question resolve checklist and "Mining criticism you received" | F, P |
| P-07 | Partner form | 18 fields including Primary motivator, Offer type, Work style, Traits, Experience, In return | F |
| P-08 | Message form | About 20 fields: audience, purpose, subject, hook, problem, request, benefit, expected outcome, word picture, social proof, value comparison, objections and answers, call to action, tone, body, follow-up date | F, P |
| P-09 | Sending | No Copy, no Open in email, no share. Status changes to Sent only by hand or when a "Send" task is completed (V38.10) | F, U |
| P-10 | Following up | Follow-up dates exist on messages, and "No next action" flags exist (V44), but no page lists **follow-ups due today** in one place | U |
| P-11 | Obstacles table | 11 columns: title, type, placed on, suggested support, helpers, next action, severity, rank, status, solution, actions. Wraps badly below 1200 px | E |
| P-12 | Wording | Internal codes in user text: "FR-50: checked once before this partner…" (Partner detail), "Your own estimate of their style (FR-49.3)…" (Partner form), "…in any sheet (BR-43)" (Obstacle form). Terms like "Root cause", "Creative alternatives", "Value comparison", "Word picture", "Social proof" are unexplained | E, P |
| P-13 | Detail views | Obstacles and messages edit in modal forms, helpers in a dialog, partners on a separate detail page, while Goals, Steps and Tasks use the record drawer (BRD 41) | E |
| P-14 | Empty states | "No obstacles yet." and "No messages yet." do not say what to do; the Helpers empty state does | E |
| P-15 | Phone | The wide tables and the long dialogs are hard to use at 360 px | E, F |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | A blocked user asks someone for help sooner | Time from new obstacle to message sent (KPI-01) |
| OBJ-02 | Messages leave VMS and come back as follow-ups | Drafts older than 7 days; follow-ups done on time (KPI-02, KPI-03) |
| OBJ-03 | The user understands the journey without training | Usability test task success and SUS (KPI-04, KPI-05) |
| OBJ-04 | Obstacles get resolved | Median days from Open to Resolved (KPI-06) |

---

## 4. Scope

### 4.1 In scope

- The Obstacles, Helpers, Partners (list and detail) and Communication pages; the Get help dialog's entry points; the
  contact log card; the follow-up flags; the forms of these four records.
- Copy, Open in email and "I sent it" for messages.
- Wording of these pages in English and Khmer.

### 4.2 Out of scope (removed under step 2, see §7.6)

- Sending email from VMS's own server, or reading replies.
- New AI features (BRD 40 already puts AI in each Get help step).
- Merging Helpers and Partners into one page or one table.
- Changes to obstacle, helper, partner or message business rules or status meanings.
- The inner blockers journal (BRD 34) and the fear and attitude journals.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides scope | To be named (Q-48-1) |
| Design reviewer | Screens, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording, above all the message templates | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V48 gives them |
| --- | --- | --- |
| **Planner, stuck now** | Get help with a blocked task today | Get help first; a message they can copy or email in one click; a follow-up date set in the same step |
| **Planner, keeping track** | Know who they asked, who answered and what is due | One "story" panel per record; **Follow-ups due**; one plain status line |
| **Planner with a hard conversation** | Work through a conflict with a partner before reaching out | The conflict worksheet and checklist, on their own tab, never in the way of a simple obstacle |
| **Planner on a phone** | Send a follow-up while away from the desk | Cards instead of wide tables; Open in email; short forms |
| **Coach** | Read a participant's obstacles and next actions (read-only) | The same story panel, read-only; private journal fields stay hidden as today |

---

## 6. Current-state vs future-state journey

| Moment | Current state (V47) | Future state (V48) |
| --- | --- | --- |
| Start | Four sidebar links; two buttons on Obstacles | The four pages share a header strip: **Stuck? Get help** first, then **Follow-ups due ({n})**; each page says in one line how it fits the journey |
| Record a blocker | Long form, or Get help | Get help is the main way; **Create obstacle** opens a **short form** (title, kind, where, severity) with **More details** below |
| See the story | Hop across pages | A **story panel** in the record drawer: obstacle → helpers (help status) → messages (status, follow-up) → contacts → next action, with links, on all four record types |
| Statuses | Four lists, linked silently | Each record keeps its status; the story panel adds one plain line, e.g. "You asked Dr Lina Chan on 9 Dec. Follow up on Fri 13 Dec." When a status changes because of another record, a short note says so |
| One person | Helper and partner names drift apart | A helper linked to a partner shows the partner's name, email and status; editing one edits the person once |
| Write | 20 fields | **Write a message**: To, What you are asking for, Why it helps them → the message is written; **Make it stronger** opens hook, word picture, social proof, value comparison, objections |
| Send | Select text by hand | **Copy message**, **Open in email** (to the partner's email, subject and body filled), then **I sent it** → Sent, follow-up date set (3 days unless changed), helper → Asked, partner → Contacted (V38.12 rules) |
| Follow up | Dates scattered | **Follow-ups due** list: messages due or past their follow-up date, helpers Asked for more than 7 days, partners Waiting with no next action; each with **Write follow-up**, **Log contact**, **Snooze** |
| Close the loop | Resolve prompt (V44) | Same, plus the story panel shows what resolved it |
| Phone | Wide tables, long dialogs | Card lists; full-screen short forms |

---

## 7. Business requirements

The five-step method is applied to this journey's UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-48-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the job, not decoration |
| BR-48-02 | No change alters a business rule or a status meaning, and every record stays user-scoped; coaches stay read-only and never see private journal fields | Product owner (BR-13, BR-14, D-17-1, D-38-2, D-38-3) | UX must not change meaning |
| BR-48-03 | Today's journey is tested with five users before changes ship, and again after | Design reviewer | Measure first |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-48-04 | Remove internal requirement codes from every user-facing text | Khmer reviewer | P-12 |
| BR-48-05 | Remove the second copy of a person: a helper linked to a partner reads its name and contact from the partner | Planner | P-04 |
| BR-48-06 | Remove fields from first view that most records never use (they stay available under More details) | Planner | P-06 to P-08 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-48-07 | One way to see a record and its story: the record drawer (BRD 41) for obstacles, helpers, partners and messages | Design reviewer | P-02, P-13 |
| BR-48-08 | One plain-language status line per conversation, on top of the four statuses | Planner | P-03 |
| BR-48-09 | Plain words, with one-line help for the persuasion and problem-solving terms | Khmer reviewer | P-12 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-48-10 | A finished message leaves VMS in one click and "I sent it" updates everything in one more | Planner | P-09 |
| BR-48-11 | Follow-ups due are in one list, one click from each of the four pages and from the Dashboard | Planner | P-10 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-48-12 | When a status changes because another record changed (V38.12, V42, V44), the user is told in one line, and can undo it where the source allows | Planner | P-03: no silent changes |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Send email from the VMS server | Needs a sending domain, bounce handling and consent; the user's own mail client already does it | Users ask to send without leaving VMS |
| Read replies (inbox sync) | Needs mailbox access; a privacy and security project of its own | – |
| One merged "People" page for Helpers and Partners | Helpers include books, tools, rules and funding, not only people (D-38-2). The duplication is fixed by reading the partner's data instead (BR-48-05) | The test shows users still confuse the two |
| A fifth "Support hub" page | Adds a page to a journey that already has four; the shared header strip and the story panel do the job | – |
| New AI drafting | BRD 40 already drafts in Get help and the builder | – |
| Message templates library | The short form plus Make it stronger covers it; templates need curation and Khmer review | Users ask for ready-made follow-up or thank-you messages |
| Remove the conflict worksheet or criticism mining | They serve a real need for some users (partner conflicts); they move, they are not deleted | – |

Kept, but **simplified**: the follow-up list is rules only (dates and statuses), with no scoring.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-48-01 | **Journey header**: Obstacles, Helpers, Partners and Communication show the same strip under their title: a one-line purpose ("Partners: the people who can help. Start from Get help when you're stuck."), **Get help**, and **Follow-ups due ({n})** | E | 11 | Must |
| FR-48-02 | **Story panel** in the record drawer of an obstacle, helper, partner and message: the linked obstacle(s), helpers with help status, partner with status, messages with status and follow-up date, contacts (BRD 44) and follow-up actions (BRD 42), newest first, each a link that opens that record in the drawer | F, U | 7 | Must |
| FR-48-03 | **Status line**: the story panel starts with one sentence built from the records, e.g. "You asked Dr Lina Chan on 9 Dec. Follow up on Fri 13 Dec.", "Dr Lina Chan is helping.", "Resolved on 11 Dec: {root cause}." Rules in §8.1 | E, U | 8 | Must |
| FR-48-04 | **Records in the drawer**: obstacles, helpers, partners and messages open in the BRD 41 drawer (`?open=`) from their lists, from the story panel and from the Dashboard. The partner detail page stays as the full-page view of the same content | E | 7 | Must |
| FR-48-05 | **Short obstacle form**: Create obstacle and Edit start with title, kind (with the one-line hint used by Get help), where (step and task), severity and status. **More details** opens solution, root cause, creative alternatives and rank. A partner conflict adds a **Conflict** section (worksheet, resolve checklist, criticism mining) that is closed unless already filled or the user is resolving. Rules on resolving a conflict stay as they are | F, P | 6 | Must |
| FR-48-06 | **Get help first**: on Obstacles, Get help is the primary button; Create obstacle becomes "Add without help" in a secondary place | E | 6 | Should |
| FR-48-07 | **Short partner form**: name, role, organization, email, phone, support type, status. **More about them** opens strength, motivator, offer type, work style, traits, experience, in return, notes, links | F | 6 | Must |
| FR-48-08 | **One person**: a helper linked to a partner shows the partner's current name, email and status, read from the partner; editing the name or contact from the helper edits the partner. An unlinked person helper offers **Link to a partner** (choose or create) so Write a message is available | E, U | 5 | Must |
| FR-48-09 | **Short message form ("Write a message")**: To (partner), What you are asking for, Why it would help them, Subject (suggested), and the written message, which is filled in from those answers. **Make it stronger** opens audience, purpose, hook, problem, word picture, social proof, value comparison, objections and answers, call to action and tone, each with a one-line example. The full message remains editable; the stored fields are unchanged | F, P | 6, 9 | Must |
| FR-48-10 | **Copy message**: copies subject and body as plain text; "Copied" is announced | F | 10 | Must |
| FR-48-11 | **Open in email**: when the partner has an email, opens the user's email app with To, Subject and Body filled (a `mailto:` link built in the browser; nothing is sent by VMS). Long bodies over the safe link length fall back to Copy with a note | F, U | 10 | Must |
| FR-48-12 | **I sent it**: one button on a Draft message: status → Sent, follow-up date (3 days from today unless changed, as Get help step 4), the helper on the same obstacle → Asked, a To contact partner → Contacted. One confirmation line names each change with **Undo** for 8 seconds | F, U | 10, 12 | Must |
| FR-48-13 | **Follow-ups due** list (a tab on Communication, linked from the header strip and the Dashboard): messages Sent whose follow-up date is today or past; helpers Asked for 7 or more days; partners Waiting with no next action (V44). Each row: who, about what, since when, and **Write follow-up** (a new message linked to the first, prefilled "Following up on …"), **Log contact** (BRD 44), **Snooze** (3 or 7 days, or a date) | U | 11 | Must |
| FR-48-14 | **Change notes**: when one record's status changes because of another (completing a "Send" task, I sent it, logging a contact, resolving), a toast says what changed ("Message marked Sent. Dr Lina Chan is now Contacted.") with Undo where the source supports undo (BRD 44 FR-08) | P | 12 | Must |
| FR-48-15 | **Narrower tables**: Obstacles shows title, kind, where, helpers (as "2 asked · 1 helping"), next action, status by default; severity, rank, solution and suggested support move to the drawer and a **Columns** choice remembered in this browser. Helpers, Partners and Communication follow the same rule (at most 6 default columns) | E | 6 | Should |
| FR-48-16 | **Plain words**: remove "FR-50", "FR-49.3", "BR-43" and any other code from user text (a test fails on `FR-`, `BR-` or `D-` followed by a digit inside `tr()`). Add one-line help to Root cause, Creative alternatives, Word picture, Social proof, Value comparison | E | 4, 9 | Must |
| FR-48-17 | **Empty states that lead**: Obstacles "Nothing in your way right now. When something blocks a step, use Get help."; Communication "No messages yet. Messages start from a helper or partner: Write a message." with the matching button | E | 1 | Should |
| FR-48-18 | **Phone (below 600 px)**: the four lists show cards (title, status, one line of story, next action); the short forms open full screen; the story panel is a section of the record page | E, F | 1 | Must |
| FR-48-19 | **Usability test**: `docs/UX_TEST_GETTING_UNSTUCK.md`, five tasks (record a blocked task and ask a person for help; send that message; find who you are waiting on; follow up an overdue request; resolve an obstacle), run with five users on today's screens (phase 1) and on V48 (phase 3) | U | 3 | Must |
| FR-48-20 | Docs: `UAT_V48.md`, user guide (Obstacles, Helpers, Partners, Communication), API (any new field), CHANGELOG, `km-review-v48.csv` | – | – | Must |

### 8.1 Status line rules (FR-48-03)

The first rule that matches, from the most recent records of the conversation:

| Situation | Line |
| --- | --- |
| Obstacle Resolved | "Resolved on {date}{: root cause}." |
| Obstacle Accepted | "Accepted on {date}: you decided to live with it." |
| A helper Helping | "{name} is helping." |
| A message Sent with a follow-up date today or past | "You asked {name} on {sent}. Follow-up is due." |
| A message Sent | "You asked {name} on {sent}. Follow up on {date}." |
| A message Draft | "A message to {name} is ready to send." |
| Helpers, none asked | "{n} people or resources could help. Ask one." |
| No helpers | "No one is lined up to help yet. Use Get help." |

Names here are shown to the user only; they are never sent to the AI (D-30-3).

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-48-01 | Performance | The story panel loads in under 1 s for an obstacle with 10 helpers, 20 messages and 20 contacts, in one request |
| NFR-48-02 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Copy, I sent it and change notes are announced; More details sections are real buttons with expanded state; the drawer returns focus to the row that opened it |
| NFR-48-03 | Privacy | Open in email is built in the browser; VMS sends nothing and stores nothing extra. Private journal fields (conflict reaction, criticism, inner blockers) never appear in the story panel for a coach, in exports they are excluded from today, or in AI requests |
| NFR-48-04 | Security | Any new read endpoint (the story) is user-scoped (404 for another user's record) and covered by the access-control sweep; coaches read only what BRD 9 D-6 allows |
| NFR-48-05 | Consistency | The four record types use one drawer and one status-line builder; no page keeps its own copy of the rules |
| NFR-48-06 | Maintainability | `ObstaclesPage.tsx` is split so no file is over 800 lines (list, short form, conflict section, dialogs) |
| NFR-48-07 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-48-01 – Ask for help quickly** (Planner, stuck now)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-48-01 | A blocked task and a partner with an email | I use Get help, choose the partner and write one line | The message is written; **Open in email** opens my email app with To, Subject and Body filled |
| AC-48-02 | That message | I choose **I sent it** | It is Sent with a follow-up in 3 days; the helper is Asked; the partner is Contacted; one line says so, with Undo |
| AC-48-03 | A partner with no email | I open the message | Open in email is not offered; **Copy message** is, and says "Copied" |

**US-48-02 – See the whole story** (Planner, keeping track)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-48-04 | An obstacle with two helpers, one message Sent on 9 Dec with follow-up 13 Dec | I open it | The drawer shows "You asked {name} on 9 Dec. Follow up on Fri 13 Dec.", then the helpers, the message and any contacts, each a link |
| AC-48-05 | The same partner | I open the partner | Its story shows the same obstacle and message |

**US-48-03 – Follow up on time** (Planner, keeping track)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-48-06 | A message Sent with yesterday's follow-up date | I open Communication → Follow-ups due | It is listed with Write follow-up, Log contact and Snooze; the header strip says "Follow-ups due (1)" on all four pages |
| AC-48-07 | That row | I choose Write follow-up | A new draft to the same partner opens, linked to the first, starting "Following up on {subject}" |
| AC-48-08 | That row | I Snooze 3 days | It leaves the list and returns in 3 days |

**US-48-04 – Fill in less** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-48-09 | Create obstacle | The form opens | It shows title, kind, where, severity and status; More details is closed |
| AC-48-10 | A partner-conflict obstacle being resolved | I choose Resolved | The Conflict section opens and its checklist rule applies as today |
| AC-48-11 | New partner | The form opens | It shows 7 fields; More about them is closed |
| AC-48-12 | Write a message | I fill To, What you are asking for and Why it helps them | The message body is written; Make it stronger is closed and adds to it when used |

**US-48-05 – One person, one name** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-48-13 | A helper linked to partner "Lina Chan" | I rename the partner "Dr Lina Chan" | The helper shows "Dr Lina Chan" everywhere |
| AC-48-14 | An unlinked person helper | I open it | **Link to a partner** is offered; after linking, Write a message appears |

**US-48-06 – Clear words** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-48-15 | Any of the four pages, in English or Khmer | I read every label, hint and dialog | No requirement code (FR-, BR-, D-) appears |
| AC-48-16 | A status changes because I completed a "Send" task | – | A note says which message and partner changed |

**US-48-07 – Phone** (Planner on a phone)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-48-17 | A 360 px screen | I open Obstacles and then a message | Cards, no sideways scroll; the message has Copy and Open in email |

**Coach** (read-only)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-48-18 | A coach opens a participant's obstacle | – | The story panel is read-only, with no Copy, Open in email, I sent it or Snooze; private journal fields are absent |

---

## 11. Success metrics / KPIs

Baselines come from the phase 1 test and from counts a developer runs on the database (totals only, no plan text,
D-23-3). Targets are proposals (Q-48-5).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Median time from a new obstacle to its first message Sent | Database counts | 50% lower than the 30-day baseline |
| KPI-02 | Messages left in Draft for more than 7 days | Database counts | 50% fewer |
| KPI-03 | Follow-ups done (message, contact or snooze) by 3 days after their date | Database counts | 70% or more |
| KPI-04 | Test users who ask for help and set a follow-up without help | Usability test | 5 of 5, under 3 minutes |
| KPI-05 | System Usability Scale (SUS) for the journey | Usability test | 75 or more |
| KPI-06 | Median days from Open to Resolved | Database counts | Watch; report the change |
| KPI-07 | Requirement codes or untranslated words on the four pages | Automated test | 0 |
| KPI-08 | V48 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | The Planner persona and volumes in §1.2 |
| A-02 | Most users have a desktop or phone email app that opens `mailto:` links; web-mail users can still Copy |
| A-03 | The record drawer (BRD 41) can host obstacle, helper, partner and message content |
| A-04 | Reading a linked helper's name from its partner needs no data migration: the helper's own name stays as a fallback for unlinked helpers |

### 12.2 Constraints

- Business rules and statuses unchanged (BR-48-02); V38.12, V42 and V44 status links unchanged, only made visible.
- AI never sees names of people (D-30-3); the story panel and status line are built without AI.
- Archive before permanent delete (BR-12).
- No Elon Musk or book text in the interface; persuasion terms are explained in original wording.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | BRD 41 drawer extended to the four record types |
| DEP-02 | Five test participants and a design reviewer, phases 1 and 3 |
| DEP-03 | Khmer reviewer for the new and changed strings |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Users press I sent it without sending | Medium | Low | The follow-up list surfaces it; Undo for 8 seconds |
| R-02 | Hiding persuasion fields lowers message quality | Medium | Medium | Make it stronger is one click and remembers being open for this user; compare reply rates (Replied status) before and after |
| R-03 | Editing a partner from a helper surprises users | Low | Medium | The helper form labels those fields "From partner {name}" |
| R-04 | `mailto:` body limits cut long messages | Medium | Low | Fall back to Copy above about 1,800 characters (FR-48-11) |
| R-05 | Splitting the 1,230-line Obstacles page breaks behaviour | Medium | High | Split first with no behaviour change; current tests stay green |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-48-1 | Who is the named product owner? | Needed before sign-off |
| Q-48-2 | May Create obstacle become a secondary "Add without help", with Get help as the main way? | Yes |
| Q-48-3 | After how many days should an Asked helper appear in Follow-ups due? | 7 days |
| Q-48-4 | Should editing a linked helper's name edit the partner (one person), or should the helper only show the partner's name read-only? | Edit the partner, labelled clearly (R-03) |
| Q-48-5 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |
| Q-48-6 | Should Follow-ups due also appear as a Dashboard card, or only as a count with a link? | Count with a link; the Dashboard is already full |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's screens (FR-48-19); split the Obstacles page with no behaviour change (NFR-48-06); remove codes and add plain-word help (FR-48-16); drawer for the four records with the story panel and status line, and a story read endpoint (FR-48-02 to 04) | Baseline first; then the biggest clarity win, built on one place to show records |
| 2 | Short forms for obstacle, partner and message with More details / Make it stronger (FR-48-05, 07, 09); Get help first (FR-48-06); one person (FR-48-08); Copy, Open in email, I sent it (FR-48-10 to 12); change notes (FR-48-14) | Less to fill in, and the message leaves VMS |
| 3 | Follow-ups due and the journey header (FR-48-01, 13); narrower tables and empty states (FR-48-15, 17); phone (FR-48-18); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-48-19, 20) | Close the loop, then measure and release |

Data (one migration, the next free number when built; V46 also plans one): `communication_messages.reply_to_message_id`
(a follow-up's link to the first message) and a small `follow_up_snoozes` table (user, record type, record id, until)
so a message, helper link or partner can be snoozed in Follow-ups due. The new table holds a `user_id`, so it is added
to account deletion (AccountServiceTables).

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
