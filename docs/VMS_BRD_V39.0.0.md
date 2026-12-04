# BRD – Get help: one guided flow from obstacle to follow-up

Dec 3, 2026

## Document control

This is draft 39.0.0. It keeps every requirement in BRD 38.12 and the earlier BRDs. It adds **one guided dialog,
"Get help"**, that walks a participant from "I'm stuck" to a helper, a message and a follow-up date in four short
steps. The Obstacles, Helpers, Partners and Communication pages stay as they are. No data, API or permission changes.

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Guided support flow |
| Version | 39.0.0 – Draft |
| Parent documents | BRD 38.0.0 (helpers, D-38-3 at most 10 helpers, D-38-10 Match my helpers), BRD 38.12 (person helper → partner → message → follow-up), BRD 17.0.0 (D-17-1 obstacles sit on a step or task), CLAUDE.md pages 8 and 9 and "AI-like coaching behavior" |
| Business owner | To be confirmed |
| Product owner | To be confirmed |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 39.0.0 | First draft, from the product owner's request of 3 Dec 2026 to make obstacles, helpers, partners and communication easier to use; the guided flow was chosen over shorter forms, a next-actions panel and a connected record view | BA |
| 39.0.0 (all phases built) | Approved and built 3 Dec 2026; Q-39-1 to Q-39-4 taken as proposed. Frontend only. Clarified during build: (1) a partner already standing behind a helper is listed once, as that helper; (2) Back from step 4 keeps the message edits; (3) the Obstacles header's **Get help** is the primary button and **Create obstacle** the secondary one; (4) a Sent message moves only a partner still at To contact | Dev |

---

## Executive summary

Getting past a blocker is one job: **I'm stuck → who can help → ask them → follow up.** Today that job is spread over
four pages:

| Today | Where |
| --- | --- |
| Record the obstacle (a form of about 30 fields, most optional) | Obstacles |
| Find or add someone or something that can help | Helpers (or the helper picker inside the obstacle form) |
| Make sure a person helper is also a partner | Partners |
| Write the request and set a follow-up date (a form of 12+ parts) | Communication |

V38.12 already links these records to each other. What is missing is **one place that leads the participant through
them in order**, asking only what is needed at each point.

V39 adds a **Get help** dialog with four steps:

1. **What is blocking you?** Title, type, where it sits (step or task), how serious.
2. **Who or what can help?** Helpers that match the obstacle type are suggested first; add a new one in one line.
3. **Ask for help.** For a person or organization: a message written from a ready template, ready to edit. For a
   book, course, tool or other resource: a task to use it.
4. **When will you follow up?** A follow-up date, and whether the message is already sent.

Each step saves what it has, so closing the dialog part-way loses nothing. The full pages stay available for
everything else (worksheets, root cause, persuasion fields).

### Expected benefits

- A first-time participant can go from "I'm stuck" to a sent request without learning four pages.
- Fewer obstacles left with no helper, and fewer helpers never asked.
- Every request made through the flow has a follow-up date, so nothing is forgotten.

---

## Decisions recorded by this BRD

| ID | Decision |
| --- | --- |
| D-39-1 | One dialog, **Get help**, in four steps. Frontend only: it uses the existing obstacle, helper, partner and message APIs. No new data or endpoints. |
| D-39-2 | It opens from three places: a **Get help** button on the Obstacles page header (starts at step 1, empty); **Get help** in an open obstacle's actions (starts at step 2, obstacle known); **Get help** on a Blocked task (starts at step 1, filled from the task: title from its blocker reason, placed on that task). |
| D-39-3 | Step 1 asks only title, type, where (step, optional task) and severity (default Medium). Each type shows a one-line plain hint ("Knowledge – you don't know how"). Everything else stays in the full obstacle form. |
| D-39-4 | Step 2 lists **Match my helpers** results (same category first, D-38-10), then partners that suit the type. The participant ticks one or more (at most 10 in total on the obstacle, D-38-3) or adds a new helper with name and kind; a person or organization is also added as a partner, ticked by default (V38.12). Leaving step 2 saves the obstacle with its helpers in one request, help status **To ask**. |
| D-39-5 | Step 3 depends on the helper. A helper with a partner (person or organization): a message is written from the existing template (`communicationMessageGenerator`), with the partner, the obstacle and the request filled in; the participant edits it, and may use **Draft with AI** where AI consent allows. Any other helper: **Add a task to use it** (the V38.9 helper action). With several helpers, step 3 handles one at a time, with **Next helper**. Step 3 can be skipped. |
| D-39-6 | Step 4 sets the follow-up date (default today + 3 days) and the message status: **Draft** or **Sent**. Saving creates the message linked to the obstacle and helper (V38.12). If it is **Sent**, the helper's help status on the obstacle becomes **Asked**. |
| D-39-7 | The last screen shows what was saved, with a link to each record (obstacle, helper, partner, message, task), and **Done**. Closing at any step keeps what was saved so far and says so. |
| D-39-8 | Wording follows CLAUDE.md coaching rules: short, respectful, no jargon; every new string has a Khmer entry. |

---

## 1. Fit analysis

| Need | Already there | V39 |
| --- | --- | --- |
| Suggest helpers for an obstacle type | `GET /obstacles/helper-matches` (V38) | Used in step 2 |
| Save an obstacle with its helpers | `POST /obstacles` with `helpers` (V38) | Used at the end of step 2 |
| Add a helper that is also a partner | `POST /helpers` with `alsoAddAsPartner` (V38.12) | Used in step 2 |
| Write a request from a template | `communicationMessageGenerator` (page 9) | Used in step 3 |
| Message linked to obstacle and helper, with follow-up | `POST /communication-messages` (V38.12) | Used in step 4 |
| A task to use a resource | `POST /obstacles/{id}/helpers/{helperId}/action` (V38.9) | Used in step 3 |
| Help status on the obstacle | `PUT /obstacles/{id}` helpers list (V38) | Set to Asked in step 4 |

## 2. Pages and components

| Item | Change |
| --- | --- |
| `components/obstacles/GetHelpDialog.tsx` | New: the four-step dialog (MUI Stepper on wide screens, "Step 2 of 4" on phones). |
| Obstacles page | **Get help** button in the header; **Get help** in each open obstacle's actions. |
| Tasks board | **Get help** on a Blocked task card and in its form. |
| `i18n/km.ts` | Khmer for every new string. |
| `docs/USER_GUIDE.md` | A short "When you're stuck" section. |

---

## Functional requirements

| ID | Requirement |
| --- | --- |
| GH-FR-01 | The dialog shows four steps with their names and the current step; Back and Next move between them; Close is always available. |
| GH-FR-02 | Step 1 validates title (required), type (required) and a step (required unless the type is Partner, BRD 17). Severity defaults to Medium. |
| GH-FR-03 | Opened from a Blocked task, step 1 is filled: title from the blocker reason (or the task title), placed on the task and its step. |
| GH-FR-04 | Step 2 lists matching helpers, own category first, and suitable partners; already-linked helpers are not listed again; the 10-helper limit is shown and enforced. |
| GH-FR-05 | Step 2's **Add a new helper** asks name and kind (and the partner choice for a person or organization) and adds it to the ticked list. |
| GH-FR-06 | Leaving step 2 saves the obstacle (new or existing) with the ticked helpers at help status To ask. An error keeps the participant on step 2 with the message. |
| GH-FR-07 | Step 3 offers, per ticked helper: a message (helper with a partner) or a task to use it (any other helper), or Skip. |
| GH-FR-08 | The message is pre-written from the template and fully editable: subject and body. **Draft with AI** follows the existing AI consent and limit rules. |
| GH-FR-09 | Step 4 sets follow-up date (default today + 3 days, not in the past) and status Draft or Sent; saving creates the message linked to obstacle, helper and partner. Sent sets the helper's help status to Asked. |
| GH-FR-10 | The summary links to every record created or changed, and the page that opened the dialog refreshes. |
| GH-FR-11 | Closing part-way shows "Saved so far: …" and keeps those records. |

## Non-functional requirements

| ID | Requirement |
| --- | --- |
| GH-NFR-01 | Works from 360px phones to large screens; usable with keyboard only; each step has a heading for screen readers. |
| GH-NFR-02 | No backend change; all calls are the participant's own data (CLAUDE.md rule 13). |
| GH-NFR-03 | Every new string has a Khmer entry; Khmer review before release. |
| GH-NFR-04 | Frontend tests: each entry point, each step's validation, the save at step 2, message and task paths, Sent → Asked, closing part-way, the 10-helper limit. Coverage thresholds stay met. |

---

## Implementation phases

| Phase | Scope | Done when |
| --- | --- | --- |
| 1 | Dialog shell, steps 1 and 2, save at step 2; **Get help** button on the Obstacles header | Tests for GH-FR-01 to 06 pass |
| 2 | Steps 3 and 4: message and task paths, Sent → Asked, summary, closing part-way | Tests for GH-FR-07 to 11 pass |
| 3 | **Get help** in obstacle actions and on Blocked tasks; Khmer; user guide | All tests pass, build green, docs updated |

## Acceptance criteria

1. From the Obstacles page, a participant records an obstacle, picks a person helper, edits the ready message, marks
   it Sent with a follow-up date, and sees all four records linked, without leaving the dialog.
2. From a Blocked task, step 1 is already filled from the task.
3. A book or course helper leads to a task to use it, not a message.
4. Closing at step 3 keeps the obstacle and its helpers.
5. The four existing pages behave exactly as before.

## Measuring the benefits

- Share of new obstacles that have at least one helper (before vs 4 weeks after).
- Share of helpers on open obstacles still at **To ask** after 7 days.
- Share of messages that have a follow-up date.

## Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-39-1 | Default follow-up: 3 days? | Yes, editable. |
| Q-39-2 | Name of the button: "Get help" or "I'm stuck"? | "Get help" (shorter, positive). |
| Q-39-3 | Also open it from the Dashboard's blocked tasks? | Not in V39; consider after measuring. |
| Q-39-4 | Should a message marked Sent also move the partner to Contacted? | Yes, as the V38.12 helper action already does for its tasks. |

## Sign-off

| Role | Name | Date |
| --- | --- | --- |
| Sponsor | | |
| Product owner | | |
| Design reviewer | | |
| Khmer reviewer | | |
