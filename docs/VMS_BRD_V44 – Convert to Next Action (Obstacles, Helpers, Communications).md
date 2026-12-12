# VMS\_BRD\_V42 – Convert to Next Action (Obstacles, Helpers, Communications)

Dec 10, 2026 · @Sirymony Sot

## Corrected prompt

Use this version of the request when you ask for this kind of work again. It names the product, the items to check, what counts as "has it", and what to produce if it does not.

```markdown
Context: Vision Map System (VMS), latest released spec is the Vision Map Dashboard V25.

Task 1 – Gap check
Check whether VMS can already turn any of these items into a follow-up
task or step that is linked back to its source:
  1. An obstacle (blocker on a goal or task)
  2. A helper (partner, mentor or other support person)
  3. A communication (message, call, meeting or email with a helper)
"Has it" means: a user can create a task from the item in one action,
the task keeps a link to the item, and closing the task updates the item.
Report the result per item as: Exists / Partial / Missing, with evidence.

Task 2 – If any item is Partial or Missing
Write BRD V42 to implement "Convert to Next Action". Include: problem,
objectives, scope, user stories, functional requirements, data model
changes, UX changes to the dashboard, non-functional requirements,
acceptance criteria (Given/When/Then), success metrics, rollout, risks
and open questions. Keep V25 design tokens, status set and EN + Khmer
language support.
```

## Document control and gap check result

VMS V25 shows obstacles, helpers and follow-up dates, but none of them can be turned into a task. Each one is display-only, so all three items are rated Partial at best.

| Field | Value |
| --- | --- |
| Document | VMS\_BRD\_V42 – Convert to Next Action |
| Product | Vision Map System (VMS) |
| Baseline | Vision Map Dashboard V25 ("Calm Fluent") and VMS\_BRD\_V24 |
| Status | Draft for review |
| Assumption | BRDs V26–V41 were not available for review. Any overlap with them must be checked before approval. |

### Gap check against V25

| Source item | What V25 has today | Convert to task? | Rating |
| --- | --- | --- | --- |
| Obstacle | "Where you're stuck" list: name, type, severity, items held up | No action on the row | Partial |
| Helper (partner) | Partner pipeline (To contact → Contacted/Waiting → Active → Completed) and a "Follow up first" list | No action; "Follow up today" is a text label only | Partial |
| Communication | Not a record in V25; only implied by "3 days since contact" | No | Missing |
| Task → blocker link | A task can show "Waiting for \<reason>" | One-way, free text, not linked to an obstacle record | Partial |

**Result:** the capability does not exist. V42 adds it.

## Problem and objectives

Users record what blocks them and who can help, then have to retype it as a task somewhere else, or forget it. V42 makes every obstacle, helper and communication one click away from a linked next action.

**Problem today**

- An obstacle shows how many items it holds up, but there is no path to removing it.
- A partner marked "Follow up today" creates no task, so nothing appears in Next up or Due this week.
- Conversations with helpers are not recorded, so promises made in a call are lost.
- When a task is done, the obstacle or partner it was for does not change.

**Objectives**

1. Turn any obstacle, helper or communication into a task or step in one action.
2. Keep a two-way link: the source shows its open actions, the task shows its source.
3. Suggest a sensible next action for each source type, so users do not start from a blank form.
4. Close the loop: finishing the last action resolves the obstacle or moves the partner stage, with the user's confirmation.
5. Make every source with no open action visible as "No next action".

## Scope

V42 covers conversion from three source types into tasks and steps, the links between them, and the dashboard changes that show them.

| In scope | Out of scope |
| --- | --- |
| "Convert to next action" on obstacles, helpers and communications | Converting goals or dreams (already parents of tasks) |
| New Communication record (log a call, message, meeting, email) | Two-way sync with email, Telegram or calendar apps |
| Suggested next actions from rule-based templates per source type | AI-generated suggestions (candidate for a later BRD) |
| Convert one item to a single task, or to a task with ordered steps | Bulk conversion of many sources at once |
| Two-way source ↔ task links and "No next action" flags | Automatic task creation without user confirmation |
| Close-the-loop prompts when linked actions finish | Notifications by SMS or push (uses existing in-app toasts) |
| Owner and Coach roles as in V25; EN and Khmer strings | New roles or permissions |

## Users and user stories

Two V25 roles use this feature: the Owner, who converts and completes actions, and the Coach, who sees them read-only.

| ID | As a… | I want to… | So that… | Priority |
| --- | --- | --- | --- | --- |
| US-01 | Owner | turn an obstacle into a task to remove it | being stuck becomes something I can act on | Must |
| US-02 | Owner | turn an obstacle into several ordered steps | a big blocker becomes small moves | Must |
| US-03 | Owner | create a follow-up task from a partner in one click | "follow up Friday" lands in my Next up list | Must |
| US-04 | Owner | log a call, message or meeting with a helper | I keep what was agreed | Must |
| US-05 | Owner | turn each agreed point in a communication into a task | promises from a call are not lost | Must |
| US-06 | Owner | see a suggested next action when I convert | I do not start from a blank form | Should |
| US-07 | Owner | open a task and jump to the obstacle, helper or message it came from | I remember why the task exists | Must |
| US-08 | Owner | be asked to resolve an obstacle when its last action is done | the dashboard stays true | Should |
| US-09 | Owner | see which obstacles and helpers have no next action | nothing is silently parked | Should |
| US-10 | Coach | see linked actions and their status, read-only | I can coach on what is stuck | Should |

## Functional requirements

The feature has one shared action, "Convert to next action", that behaves the same on every source type, plus a new Communication record.

&#91;embedded content: Convert to next action · 3 sources, 1 loop\]

A source stays on the dashboard until the user confirms it is resolved; until then each finished task loops back to a new next action.

### Conversion (all source types)

| ID | Requirement | Story |
| --- | --- | --- |
| FR-01 | Every obstacle, partner and communication shows a "Convert to next action" control in its row menu and detail view (Owner only). | US-01, 03, 05 |
| FR-02 | Conversion opens the V25 task form pre-filled: title from the suggestion template, goal and vision area inherited from the source, priority from the source's severity or stage. | US-06 |
| FR-03 | The user can choose "Single task" or "Task with steps". Steps are an ordered checklist inside the task (2–10 steps). | US-02 |
| FR-04 | The created task stores a link to its source (type + id). One source can have many actions; one task has at most one source. | US-07 |
| FR-05 | The source shows a count of open linked actions and a list of them with status chips. | US-07, 09 |
| FR-06 | The task shows a "From: \[source name\]" line that opens the source. | US-07 |
| FR-07 | Converting never changes the source's status by itself. | — |
| FR-08 | Undo is available for 5 seconds after conversion through the existing toast. Undo deletes the created task and its link. | — |

### Suggested next actions (rule-based)

| ID | Source and condition | Suggested task title | Default due |
| --- | --- | --- | --- |
| FR-10 | Obstacle, type Knowledge | Find out how to \[obstacle name\] | +3 days |
| FR-11 | Obstacle, type Skill | Book one session to learn \[skill\] | +7 days |
| FR-12 | Obstacle, type Time | Block \[n\] minutes in calendar for \[goal\] | +2 days |
| FR-13 | Obstacle, type Money | Price \[item\] and add to budget | +7 days |
| FR-14 | Partner, stage To contact | Contact \[name\] about \[goal\] | +2 days |
| FR-15 | Partner, stage Contacted or Waiting | Follow up with \[name\] | partner's follow-up date, else +3 days |
| FR-16 | Communication with agreed points | One task per agreed point, owner = me | date stated in the point, else +3 days |

The user can edit or discard any suggestion before saving. Templates exist in EN and Khmer.

### Communication record

| ID | Requirement | Story |
| --- | --- | --- |
| FR-20 | The Owner can log a communication: helper, channel (call, message, meeting, email, other), date, summary, and a list of agreed points. | US-04 |
| FR-21 | Each agreed point has a checkbox "Make a task". Saving creates one linked task per ticked point (FR-04). | US-05 |
| FR-22 | Logging a communication updates the partner's "last contact" date and offers to move a To contact partner to Contacted. | US-04 |
| FR-23 | A partner's detail shows a timeline of communications, newest first. | US-04 |

### Close the loop

| ID | Requirement | Story |
| --- | --- | --- |
| FR-30 | When the last open action linked to an obstacle is completed, prompt: "Is \[obstacle\] resolved?" with Yes / Not yet / Add next action. | US-08 |
| FR-31 | Yes marks the obstacle resolved and removes it from "Where you're stuck". Tasks it blocked lose the BLOCKED status only if no other blocker remains. | US-08 |
| FR-32 | When a follow-up task for a partner is completed, prompt to log the communication (FR-20) and to update the partner stage. | US-03, 04 |
| FR-33 | A source with no open action and not resolved shows a "No next action" flag. | US-09 |
| FR-34 | Coach view shows links, counts and flags read-only; all convert and prompt controls are hidden. | US-10 |

## Data model changes

V42 adds three tables and four columns; no existing column changes meaning.

| Entity | Change | Fields |
| --- | --- | --- |
| Task | New columns | source\_type (OBSTACLE, PARTNER, COMMUNICATION, null), source\_id, source\_point\_id (null unless from an agreed point) |
| TaskStep (new) | Child of Task | id, task\_id, position, title, done\_at |
| Communication (new) | New table | id, owner\_id, partner\_id, channel, occurred\_at, summary, created\_at |
| CommunicationPoint (new) | Child of Communication | id, communication\_id, text, due\_date, task\_id (null until converted) |
| Obstacle | New column | resolved\_at |
| Partner | Uses existing | last\_contact\_at updated from Communication |

**Rules**

- source\_type and source\_id are both null or both set; enforced in the database.
- Deleting a source keeps its tasks and sets their link to null, with "Source deleted" shown on the task.
- Open-action counts are computed (count of linked tasks not COMPLETED), not stored.
- All new records follow V24 access control: the Owner reads and writes; a Coach reads only.

## UX and dashboard changes

All changes reuse V25 components, tokens and status chips; nothing new is added to the colour set.

| Area of V25 | Change |
| --- | --- |
| Insights → Obstacles tab | Each row gets a "Convert" button (ghost style) and an open-action count, e.g. "2 actions". Rows with none show a "No next action" chip in the Open (magenta) style. |
| Insights → Partners tab | Each "Follow up first" row gets a "Create follow-up" button and a "Log contact" link. The follow-up date becomes the task's due date. |
| Next up card | Tasks with a source show a small source line: "From obstacle: Statistics skills gap". |
| KPI row | "Blocked" KPI caption changes from "Needs a partner" to the number of blockers with no next action, e.g. "1 with no next action". |
| Task form | Adds a "From" field (read-only when pre-filled) and a "Steps" section with add, reorder and tick. |
| Partner detail | New "Communications" timeline and a "Log contact" button. |
| Log contact sheet | Helper, channel, date, summary, agreed points each with a "Make a task" checkbox (ticked by default). |
| Toasts | "Task created from \[source\]. Undo" and the close-the-loop prompts. |
| Mobile | Convert and Log contact sit in each row's overflow menu; the FAB keeps "Add task". |

**Khmer strings** follow the V25 rule: taller line heights, no letter spacing, terms reused from km.ts (ឧបសគ្គ obstacle, ដៃគូ partner, កិច្ចការ task).

## Non-functional requirements

The feature must feel as fast and accessible as the rest of V25.

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-01 | Speed | Convert dialog opens pre-filled in under 300 ms; saving shows the toast in under 1 s at p95. |
| NFR-02 | Effort | From an obstacle row to a saved task takes at most 2 clicks when the suggestion is accepted. |
| NFR-03 | Accessibility | WCAG 2.2 AA; all new controls reachable by keyboard; prompts announced through the existing aria-live toast region. |
| NFR-04 | Language | Every new string has EN and Khmer; Khmer uses V25 line-height tokens. |
| NFR-05 | Security | V24 access rules apply; a Coach cannot call convert or log endpoints (403). |
| NFR-06 | Data integrity | Conversion and link creation run in one transaction; no orphan links. |
| NFR-07 | Audit | Each conversion and close-the-loop answer is logged with user, time, source and task id. |
| NFR-08 | Themes | Light and dark themes use only existing V25 tokens. |

## Acceptance criteria

V42 is done when all ten scenarios pass in EN and Khmer, in light and dark themes, on desktop and mobile.

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-01 | an open obstacle "Statistics skills gap" (type Skill) | the Owner clicks Convert and accepts the suggestion | a task "Book one session to learn statistics" is saved, due in 7 days, linked to the obstacle, and the obstacle shows "1 action" |
| AC-02 | an obstacle | the Owner picks "Task with steps" and adds 3 steps | one task with 3 ordered steps is saved and linked |
| AC-03 | partner Dr. Lina Chan, stage Waiting, follow-up Fri | the Owner clicks Create follow-up | a task "Follow up with Dr. Lina Chan" due Friday appears in Next up with "From partner" |
| AC-04 | the Owner logs a call with 3 agreed points, 2 ticked | they save | 2 linked tasks are created, the partner's last contact is today, and the call shows in the partner's timeline |
| AC-05 | a task linked to an obstacle | the Owner opens the task | the "From" line opens that obstacle |
| AC-06 | an obstacle with one open action | the Owner completes that action | the "Is it resolved?" prompt appears; Yes removes it from "Where you're stuck" |
| AC-07 | a task blocked by two obstacles | one obstacle is resolved | the task stays BLOCKED |
| AC-08 | an open obstacle with no linked action | the dashboard loads | the row shows "No next action" and the Blocked KPI counts it |
| AC-09 | a Coach viewing the dashboard | they open the Obstacles tab | they see counts and links but no Convert, Log or prompt controls; a direct API call returns 403 |
| AC-10 | the Owner has just converted an item | they click Undo within 5 s | the task and its link are removed and the count returns to its previous value |

## Success metrics

Targets are measured 8 weeks after full release; baselines come from the first 2 weeks behind the feature flag.

| Metric | Target |
| --- | --- |
| Open obstacles with at least one next action | 80% or more |
| Partners in Contacted/Waiting with a follow-up task | 70% or more |
| Median days an obstacle stays open | 30% lower than baseline |
| Conversions that accept the suggested title unchanged | 50% or more |
| Close-the-loop prompts answered (not dismissed) | 60% or more |

## Rollout

1. **Phase 1 – Obstacles:** convert, links, steps, "No next action" flag (FR-01–FR-13, FR-30–FR-31, FR-33).
2. **Phase 2 – Helpers:** partner follow-ups and stage prompts (FR-14–FR-15, FR-32).
3. **Phase 3 – Communications:** log contact, agreed points to tasks, timeline (FR-16, FR-20–FR-23).
4. Each phase ships behind a feature flag to 10% of users, then 100% after AC pass and one week without severity-1 defects.

## Risks

| Risk | Mitigation |
| --- | --- |
| Task list floods with auto-created tasks | Nothing is created without a click; agreed points can be unticked |
| Users ignore close-the-loop prompts | "Not yet" snoozes for 3 days; no repeated prompt in the same session |
| Overlap with features in V26–V41 | Product owner checks those BRDs before approval |
| Khmer template text reads awkwardly | Native-speaker review of all templates before Phase 1 |

## Open questions

- [ ] Do V26–V41 already define a Communication or Step entity that V42 should reuse?
- [ ] Should steps count toward goal progress, or only the parent task?
- [ ] Should a Coach be able to suggest (not create) a next action?
- [ ] Is 5 seconds long enough for Undo on mobile?
