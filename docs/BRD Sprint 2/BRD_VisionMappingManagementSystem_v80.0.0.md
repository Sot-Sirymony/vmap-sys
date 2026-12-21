# Business Requirements Document

> **Document note:** BRD **V80.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V79.0.0. Everything in those documents stays in force unless a requirement below changes it. It changes
> how the **Get unstuck** pages present obstacles (V17), helpers (V38, V38.1), partners and requests
> (communication messages and follow-ups). It does not remove any data or any rule of the method.
>
> **Source:** the product owner's request of 21 Dec 2026, "write a recommended next BRD for improvement", after V79
> made Strengths and Gaps easy to use. Checked against `main` at `526ec07`: `frontend/src/components/layout/nav-items.ts`,
> `pages/ObstaclesPage.tsx`, `pages/HelpersPage.tsx`, `pages/PartnersPage.tsx`, `pages/CommunicationBuilderPage.tsx`,
> `components/obstacles/*`, `components/forms/HelperForm.tsx`, `PartnerForm.tsx`, `CommunicationForm.tsx` and
> `backend/.../service/ObstacleService.java`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v80.0.0 · **Status:** Decisions D-80-1 to D-80-5
> answered (all option A, 21 Dec 2026); phases 2 to 6 built, awaiting UAT and Khmer review · **Date:** 21 Dec 2026

---

## 1. Executive Summary

When a step is stuck, the user needs to answer three questions: **What is blocking me? Who can help? Have I asked
them?** VMS has all the parts for this, but spreads them over four pages in the **Get unstuck** group: Obstacles,
Helpers, Partners and Requests. Each page has its own long form, and the same person can be entered twice, once as a
Helper and once as a Partner.

V80 keeps the method and the data and turns the four pages into one short path:

- **Name the blocker in one line.** "What is blocking you?" and the step it holds up. Type and severity are
  suggested; root cause and other ways forward come later, when they are needed.
- **One place for who can help.** "Who can help" lists people and resources together. A person is entered once.
- **Ask from the obstacle.** "Ask for help" picks a person, drafts a short message from what is already known, and
  sets a follow-up date. No page change, no 8-part form.
- **Close with a short check.** The method's proof (a root cause to resolve, three other ways forward to accept) is
  asked for in a small dialog at the moment of closing, not on the main form.
- **One clear next step** on every obstacle row: Ask for help, Follow up, or Close.

V80 continues the plain-language work of V78 (dashboard) and V79 (strengths and gaps).

## 2. Project Background

### Current state (checked in the code, 21 Dec 2026)

| Area | What it does today |
|---|---|
| Sidebar | "Get unstuck" holds 4 links: Obstacles, Helpers, Partners, Requests (`nav-items.ts`). |
| Obstacle form | About 14 labelled inputs: title, description, type, severity, status, step, task, solution, root cause, other ways forward, rank, code, conflict questions, helpers (`ObstacleFormFields.tsx`). |
| Obstacle placement | Must sit on a step or task (V17 D-17-1); only a partner conflict may stay on a dream. |
| Closing rules | Resolved needs a root cause; Accepted needs 3 other ways forward; a resolved partner conflict also needs 4 checklist answers (`ObstacleService.prepareObstacle`). |
| Helpers | 10 kinds (person, organization, book, course, tool, process, rule, access, funding, other), up to 10 per obstacle, each with a help status. A person or organization helper links to a Partner (V38 D-38-2). |
| Partners | Their own page and form: name, role, organization, contact details, strength, support type, links to a dream, goal, step or task, status, notes. |
| Requests | The communication builder: audience, purpose, hook, problem, request, benefit to partner, expected outcome, and the message body, then a follow-up date. |
| Other entries | V79 "Ask someone to help" on a gap creates a Partner; the plan builder and the Claude connector can add obstacles, helpers and partners. |

### Strengths of the current feature (keep)

1. Blockers live on the steps they hold up (V17), so the plan shows exactly where work is stuck.
2. The nine obstacle types map to the kind of help needed (knowledge → mentor, money → sponsor, and so on).
3. The closing rules keep the user honest: find the cause, or try three other ways before accepting.
4. Help status follows the linked task (Asked → Helping → Done), so the user does not update it twice.
5. Past resolved obstacles of the same type are offered again ("How you cracked it last time").
6. The communication structure produces respectful, specific requests.

### Gaps and complexity (change)

| # | Gap | Effect on the user |
|---|---|---|
| G1 | One job over four pages | The user must know which page holds which part, and move between them. |
| G2 | Long obstacle form | 14 inputs to record "I don't know how to file taxes". Most are only needed later. |
| G3 | Helper and Partner overlap | A person is a Helper (for the obstacle) and a Partner (for contact details and requests). Two forms, two lists. |
| G4 | Asking is far from the blocker | To ask a helper for help the user goes to Requests, picks the partner again, and fills 8 parts. |
| G5 | Closing rules surprise the user | The status is changed on the form, then the save is refused with a rule message. |
| G6 | No single "what next" | An obstacle row does not say whether the next move is to find help, ask, wait, follow up or close. |
| G7 | Words from inside the method | "Creative alternatives", "rank", "conflict engagement checklist", "requiredPartner" style labels. |
| G8 | Three ways to add a person | Partners page, helper form "Add as a new partner", V79 gap cover. They do not all ask the same things. |

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-80-1 | Record a blocker fast | A new obstacle needs 2 inputs: what blocks, and which step. |
| BO-80-2 | One place for who can help | People and resources are found on one page; a person is entered once. |
| BO-80-3 | Ask from where the blocker is | From an obstacle row to a sent request in at most 4 actions. |
| BO-80-4 | Keep the method's proof | No obstacle is Resolved without a root cause or Accepted without 3 other ways forward. |
| BO-80-5 | Always show the next step | Every open obstacle row names one next step in words. |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**
- The Obstacles page, its add and edit forms, and its list.
- A "Who can help" page that shows Partners and Helpers together; the old routes keep working.
- An "Ask for help" flow from an obstacle row, using the existing partners, helpers, messages and follow-ups.
- A closing dialog for Resolved and Accepted.
- The sidebar "Get unstuck" group, the Khmer drafts and the tests for all of the above.

**Out of scope**
- Changes to the obstacle types, the closing rules themselves, or the data kept for each record.
- Sending email or chat messages from VMS (the user still copies or sends the message; V74 email stays as it is).
- The Claude connector tools, except that any field made optional on screen stays optional there too.
- Coach views and the plan PDF, except for label changes that follow from this BRD.

### Project Deliverables

1. Decisions D-80-1 to D-80-5 answered by the product owner.
2. Quick add and a shorter obstacle form, with "More details" folded.
3. The "Who can help" page and the person-entered-once rule.
4. The "Ask for help" flow and the closing dialog.
5. Tests, Khmer drafts (`docs/km-review-v80.csv`), user guide, API notes and changelog.

## 5. Assumptions & Constraints

### Assumptions
- Users already have obstacles, helpers, partners and messages; all of them must show and work after V80.
- Most new obstacles are recorded in a hurry, from Today, the Tasks board or the Tree.

### Constraints
- Follow `DESIGN.md`: one solid button per screen, status in words, no card inside a card, no emoji.
- No record is deleted. Archive and restore stay as they are.
- Old links (`/helpers`, `/partners`, `/communication`, `?create=` shortcuts, keyboard shortcuts) keep working.
- Coverage minimums are not lowered.

### 5.3 Decisions for the product owner

| ID | Question | Options | Answer (21 Dec 2026) |
|---|---|---|---|
| D-80-1 | How short is a new obstacle? | **A.** "What is blocking you?" and the step; type and severity suggested, rest in More details. **B.** Keep today's form, fold only the rarely used fields. | **A** (recommended) |
| D-80-2 | Helpers and Partners | **A.** One "Who can help" page with People and Resources; a person helper is always a partner, entered once. Old pages redirect. **B.** Keep two pages, but a person helper always opens the partner form. **C.** No change. | **A** (recommended) |
| D-80-3 | How is help asked for? | **A.** "Ask for help" on the obstacle: pick or add a person, a short message drafted from the obstacle (what I need, why it matters, the ask), editable, then Copy or Mark as sent with a follow-up in 7 days. The full 8-part builder stays on Requests. **B.** Open the full builder, prefilled. | **A** (recommended) |
| D-80-4 | When are the closing rules asked? | **A.** Keep the rules; ask in a small dialog when the user chooses Resolved or Accepted. **B.** Also allow Resolved with "I don't know the cause yet", flagged in words. | **A** (recommended) |
| D-80-5 | The sidebar group | **A.** 3 links: Obstacles, Who can help, Requests. **B.** 1 link (Obstacles) with the rest as tabs. | **A** (recommended) |

## 6. Functional Requirements

### 6.1 WP1 Rules and data

| ID | Requirement |
|---|---|
| FR-80-01 | A new obstacle needs only a title and its step (or task). Type defaults to the suggested type, or Other; severity defaults to Medium (D-80-1). |
| FR-80-02 | Adding a person or organization helper finds a partner with the same name first and links it, instead of making a second one (D-80-2). The user is told: "Linked to your partner {name}." |
| FR-80-03 | Each open obstacle has a next step, worked out on the server: **Find help** (no helper), **Ask for help** (a helper with status To ask), **Waiting** (Asked, follow-up not due), **Follow up** (follow-up due or past), **Close** (help Done or step finished). |
| FR-80-04 | The closing rules (root cause, 3 other ways forward, partner conflict answers) are unchanged and still checked on the server for every path, the connector included. |
| FR-80-05 | A request created from an obstacle is linked to it and to the helper, and sets the helper's status to Asked when marked as sent. |

### 6.2 WP2 Record a blocker

| ID | Requirement |
|---|---|
| FR-80-06 | Quick add on the Obstacles page: "What is blocking you?", a step picker (recent steps first) and **Add**, the only solid button. Enter adds. |
| FR-80-07 | After adding, the type and severity suggestion is shown in words with Change: "Looks like a skill blocker, medium. Change". |
| FR-80-08 | The edit form shows title, step, type and severity. Description, solution, rank, code and conflict questions are under **More details**. Root cause and other ways forward move to the closing dialog (FR-80-16). |
| FR-80-09 | Plain labels: "Other ways forward" (not creative alternatives), "Order to tackle" (not rank), "Questions for a conflict with a person" (not conflict engagement checklist). |
| FR-80-10 | "How you cracked it last time" stays, shown once under the title when a past resolved obstacle of the same type exists. |

### 6.3 WP3 Who can help

| ID | Requirement |
|---|---|
| FR-80-11 | A "Who can help" page with two sections: **People** (partners, with the obstacles they help with and their last request) and **Resources** (helpers that are not people). |
| FR-80-12 | One add button with a People or Resource switch. A person needs only a name; contact details, role and support type are under More details. |
| FR-80-13 | `/partners` and `/helpers` open the matching section of "Who can help"; filters and `?create=` links keep working. |
| FR-80-14 | Each person shows one status in words: To ask, Asked on {date}, Helping, Done, or Not linked to an obstacle yet. |

### 6.4 WP4 Ask for help

| ID | Requirement |
|---|---|
| FR-80-15 | **Ask for help** on an obstacle row opens a dialog: pick a helper or person (helpers of this obstacle first), or add one by name. |
| FR-80-16 | The message is drafted from the obstacle and its step in three short parts the user can edit: what I need, why it matters, the ask. The full message shows below and can be edited. |
| FR-80-17 | **Copy message** and **Mark as sent**. Mark as sent saves the request, sets the helper to Asked and a follow-up 7 days ahead (changeable). |
| FR-80-18 | When a follow-up is due, the row's next step reads "Follow up with {name}" and opens the same dialog with a short follow-up draft. |
| FR-80-19 | Requests keeps the full builder and the list of all requests and follow-ups. |

### 6.5 WP5 Close an obstacle

| ID | Requirement |
|---|---|
| FR-80-20 | **Close** on a row asks: "Solved it" or "Accept it and move on". |
| FR-80-21 | Solved it asks one question, "What was the real cause?", and for a conflict with a person the four questions, then resolves it. |
| FR-80-22 | Accept it asks for three other ways forward, counting them as they are typed ("2 of 3"), then accepts it. |
| FR-80-23 | A refusal from the server is shown inside the dialog, and nothing typed is lost. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-80-01 | One solid button per screen; dialogs have one solid button. |
| NFR-80-02 | Status and next step in words; colour only as a second signal. |
| NFR-80-03 | Every new string has a Khmer draft; the review file is `docs/km-review-v80.csv`. |
| NFR-80-04 | Keyboard only: quick add, Ask for help and Close work without a mouse; focus returns to the row. |
| NFR-80-05 | The Obstacles page with 100 obstacles loads in under 2 seconds on the Render plan. |
| NFR-80-06 | No change breaks the Claude connector, the plan PDF, the Excel export or the coach views. |
| NFR-80-07 | Sonar coverage on new code at or above 80%. |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-80-01 | Adding "I don't know how to file taxes" on a step takes one line and Enter; the type is suggested in words. |
| AC-80-02 | Adding a helper named like an existing partner links that partner; the Partners list does not grow. |
| AC-80-03 | From an obstacle row, Ask for help → pick a person → Mark as sent takes at most 4 actions and sets a follow-up 7 days ahead. |
| AC-80-04 | When that follow-up is due, the row says "Follow up with {name}". |
| AC-80-05 | Closing as Solved without a cause, or Accepted with 2 ways forward, is not possible, and the dialog says why. |
| AC-80-06 | `/partners`, `/helpers` and `/communication` still open, with existing records. |
| AC-80-07 | The sidebar "Get unstuck" group has 3 links. |
| AC-80-08 | Each open obstacle shows exactly one next step in words. |

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Result |
|---|---|---|
| 1 Decide | D-80-1 to D-80-5 | Answered 21 Dec 2026: all option A |
| 2 Rules and data | WP1: FR-80-01 to FR-80-05 | Server defaults, partner matching, next step |
| 3 Obstacles | WP2 and WP5: FR-80-06 to FR-80-10, FR-80-20 to FR-80-23 | Quick add, short form, closing dialog |
| 4 Who can help | WP3: FR-80-11 to FR-80-14 | One page for people and resources |
| 5 Ask for help | WP4: FR-80-15 to FR-80-19 | The dialog from the obstacle row |
| 6 Verify | Tests, Khmer drafts, UAT | AC-80-01 to AC-80-08 checked |

### Build note (21 Dec 2026)

Phases 2 to 6 are built. Where the build reads a requirement one way, it is said here.

- **FR-80-01:** the type is guessed from the title's words (money, time, decision, motivation, partner, system, skill,
  knowledge), else Other. The edit form still offers every field.
- **FR-80-03:** the next step is worked out on every read of an obstacle (`nextStep`, `nextStepHelperId`). Follow up
  shows once a person has been Asked for 7 days or more; sending the follow-up starts the 7 days again.
- **FR-80-08:** the real cause and other ways forward show in the edit form only while its status is Resolved or
  Accepted; Close on the row is the usual way to ask them. Status moved under More details.
- **FR-80-11 to FR-80-13:** `/partners` and `/helpers` are the People and Resources sections of the new
  `/who-can-help` page, not redirects, so their filters, `?create=` and `?edit=` links work unchanged. Resources lists
  the helpers that are not a person or organization, except when one obstacle's helpers are shown (`?obstacleId=`).
  Saved sidebar pins and hidden links for Helpers or Partners now mean Who can help.
- **FR-80-14:** a person's status comes from the helpers that stand for them, in this order: To ask, Asked on {date},
  Helping, Done, else Not linked to an obstacle yet.
- **FR-80-15:** the ask is a new endpoint, `POST /api/v1/obstacles/{id}/ask-for-help`; a person typed by name is found
  among the partners (case and spaces ignored) before one is added. The MCP catalogue is unchanged.
- No migration: messages already link to an obstacle and a helper.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Matching by name links the wrong partner | Match only an exact name (ignoring case and spaces), say which partner was linked, and allow Unlink. |
| Users miss the moved root cause field | The closing dialog asks for it exactly when it is needed; existing values still show in More details. |
| Old bookmarks and shortcuts break | Redirects for `/partners` and `/helpers`, tested in the page and e2e tests. |
| The drafted message sounds generic | It is built from the obstacle, the step and the goal, and is always editable before it is copied. |
| Connector users rely on today's required fields | Fields only become optional, never required; the MCP baseline test shows any change. |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-80-1 to D-80-5, runs UAT |
| Khmer reviewer | Reviews `docs/km-review-v80.csv` |
| Developer (Claude Code) | Builds phases 2 to 5, tests, documentation |

### Open questions

1. Should "Who can help" also list people from V79 gap covers that are not linked to any obstacle? (Proposed: yes,
   marked "Not linked to an obstacle yet".)
2. Should Today show "Follow up with {name}" when a follow-up is due? (Proposed: yes, as one line in the existing
   follow-ups area; no new card.)

### Other candidates considered for V80

| Candidate | Why not first |
|---|---|
| Weekly and Monthly Review made short (ReviewsPage, 766 lines) | Valuable, but used once a week; Get unstuck is used whenever work is blocked. |
| Tasks board simplification (TasksBoardPage, 1,252 lines) | Already reworked by V78 dashboard links; a larger change with more risk. |
| Connector: find tasks by energy | Small; can ship as a patch (V79.1) at any time. |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-80-1 to D-80-5: option A | 21 Dec 2026 |
