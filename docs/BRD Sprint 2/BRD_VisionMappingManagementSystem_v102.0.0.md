# Business Requirements Document

> **Document note:** BRD **V102.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V101.0.0. Everything in those documents stays in force unless a requirement below changes it. V102 makes
> VMS **keep its word**: Restore brings back everything that Archive took away, and the Dashboard and the Management
> report say the same about the same plan. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "please advise write next BRD v102 for recommend improve
> UX/UI on current system".
>
> **How the request was read:** as for V98 to V101, this document advises what to improve next, and looks only at what
> those four do not cover. Section 11 lists what was considered and left out.
>
> **Checked against** `main` at `48e778c`, by **using the running app** in a browser with an example plan (1 dream,
> 4 goals, 10 steps, 29 tasks) at 1,280 × 800 px, by counting the records on the server before and after, and by reading
> the code. Points R-1 to R-7 come from the code alone. Nothing is built yet.
>
> **V97** is a draft. **V98** to **V101** are approved but not built. V102 needs none of them; see section 9.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v102.0.0 · **Status:** Decisions D-102-1 to D-102-5 answered by
> the product owner (each with option A, 24 Dec 2026); **not built**, waiting for the product owner's go-ahead ·
> **Date:** 24 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V102 does |
|---|---|---|
| P-1 | **Restore brings back only a part.** Archiving a goal also archived its 2 steps and 6 tasks. The dialog promised "Everything can be restored later". **Restore** on the goal brought back the goal alone, said "Restored.", and left the 8 other records archived | Restore brings back what was archived together, and says how much |
| P-2 | **Archiving more offers less help.** A single task: first a question, then Undo. A goal or step with everything under it: in the lists a question, but **no Undo**. On the Timeline and the Vision Map there is an Undo, but by the code it brings back only the goal | A complete Undo after every archive |
| P-3 | **The Dashboard says all is well, the report says the opposite.** On the same plan the Dashboard shows "Blocked Tasks: All clear" and "Your map holds together". The Management report shows a goal **Off track** because of a **critical blocker** | The Dashboard shows the critical blocker first |
| P-4 | **The Dashboard is hard to read:** 14 headings, two of them "Insights", 112 numbers, 3,310 px. "Overall progress" is 6%, and the chart "Progress trend" shows 100% | The first screen answers three questions; the rest is folded by topic |
| P-5 | **A wrong address opens the Dashboard without a word**, and the page of a missing goal has no way on | A page that says so, with ways on |

**P-1 is the most serious finding of V98 to V102.** People can believe that their steps and tasks are lost. They are not:
they are still archived, and can be restored one by one.

### Before and after

| | Today | After |
|---|---|---|
| Records back after Restore of the goal in the test (1 goal, 2 steps, 6 tasks) | 1 of 9 | **9 of 9** |
| Actions to bring back all nine today | 6 (each task, which also brings back its step and goal) | **1** |
| Undo after archiving a goal or step | None in the lists, incomplete on the Timeline | **Complete, everywhere** |
| Critical blocker visible on the first screen of the Dashboard | No | **Yes** |
| Height of the Dashboard on opening, computer | 3,310 px | **at most 1,600 px** |

"After" is what the requirements ask for. It was not tried in the browser.

**The product owner chose option A for every decision on 24 Dec 2026.** Building has not been approved yet. Phase 2
(Restore) is recommended as the first to build.

**About further documents:** V98 to V102 now hold 26 decisions and 14 building phases. V102 is meant as the **last one before
building**. It is advised not to write a V103 before phase 2 of V100, V101 and V102 is in use.

## 2. Project Background

### 2.1 Archive and restore

Test: on Goals, archive "Learn two AI research tools…", show archived, choose Restore.

| Moment | Archived goals | Archived steps | Archived tasks |
|---|---|---|---|
| After archiving the goal (with one step and one task archived before) | 1 | 3 | 10 |
| After **Restore** on the goal | 0 | **3** | **10** |

The goal came back with "0 of 0 steps" and the message "Restored.".

In the code, restoring a step or task also brings back what stands **above** it (FR-PRG-05). Nothing brings back what
stands **below**. A note in the code of the tree (V38.15) and one in the lists (FR-29.3) show that this was known, but
no page tells the person. V70 does not say that Restore leaves out the lower levels, and all dialogs say the opposite
("Everything can be restored later with 'Show archived'"). By the code, the same happens for vision areas, dreams and
steps; only the goal was tried.

VMS does not store which records were archived together. A record archived earlier for another reason can therefore not
be told apart from the ones that went with the goal.

**More about Restore, from reading the code (not tried in the browser):**

| ID | Found | Effect |
|---|---|---|
| R-1 | The **Undo** after archiving on the Timeline, and on the overview of dreams on the Vision Map, uses the same Restore | Undo looks complete, but the lower levels stay archived |
| R-2 | A vision area or dream comes back as **Paused**, because its status before is not kept | An active dream is silently paused |
| R-3 | Archiving a step can also archive the partner it created. Restore does not bring that partner back | The partner stays hidden |
| R-4 | The reason for archiving is deleted on Restore | Right, but an Undo of the Restore cannot bring it back |
| R-5 | `undo_change` and `restore_item` of the connector for Claude use the same Restore, while the answer to an archive says "restore_item brings it back" | Claude tells people that all is back |
| R-6 | A Streamline review already brings back the tasks of a deleted step, with a list of its own | The right behaviour exists in one place; the new rule must not restore twice there |
| R-7 | On Today, **Catch up** archives a step or task without naming its tasks | Must get the same message and Undo |

Also seen in the browser:

| Place | Result |
|---|---|
| Task, obstacle, partner: archive | Question first, then "Archived." with **Undo** |
| Goal, step: archive with everything under them | Question with the numbers, then "Archived." **without** Undo |
| Archived goal: **Delete permanently** | "Permanently delete this record and everything under it? This cannot be undone." It does not name the goal, nor say how many records go. The button stands directly below Restore |

The last point matters more because of P-1: after a Restore that looked complete, hidden steps and tasks can be deleted
with the rest later.

### 2.2 Two pages, two answers

The same plan on the same day:

| Question | Dashboard | Management report |
|---|---|---|
| Is something blocked? | "Blocked Tasks: **All clear**" (green) | "Prepare one concept note: **Critical blocker**, **Off track**" |
| Is the plan sound? | "**Your map holds together** … nothing is blocked without someone to unblock it" (green) | "1 item(s) need a decision or support" |
| How far is the plan? | "Overall progress 6%" and "Progress trend: 100%" | – |

Each number follows its own rule. "Blocked Tasks" counts tasks with the status Blocked, not steps with an open critical
obstacle. The trend counts only tasks with a progress record; here it looks as if only finished tasks had one. People
cannot see these rules.

### 2.3 The Dashboard as a page

| Order | Content | Height |
|---|---|---|
| 1 | Next up, overall progress, three numbers | first screen |
| 2 | Current dream, three groups of management figures, Routine, Progress | about 540 px |
| 3 | Plan health | about 390 px |
| 4 | Insights, trend, Insights again with three tabs | about 730 px |
| 5 | Energy, Gratitude, Your objectives, Streamline | about 720 px |

- Of the figures in part 2, most are 0 or "Not measured yet" in a young plan.
- There are two charts of progress over 12 weeks, each with a different rule.
- The chart lines are green, red and yellow, colours that DESIGN.md keeps for states.
- V78 and V89 brought "Next up" to the top and shortened the phone page. The lower part has stayed as it was.

### 2.4 Small mistakes

| ID | Found |
|---|---|
| S-1 | A wrong address, such as `/taks`, opens the Dashboard without a message |
| S-2 | The page of a goal that does not exist says so in one line, without a button |
| S-3 | "1 areas · 1 dreams", "3 goal(s) on track", "3 task(s)": 139 lines of the frontend code contain "(s)" |
| S-4 | Dates differ: "2 Jan" on the Dashboard, "Jan 2, 2027" in lists, "10-05" in the chart |

### Strengths (keep)

- Nothing is lost when archiving, and permanent deletion needs a record that is already archived.
- The question before archiving a goal, step or dream names it and says how many records go with it.
- "Next up" at the top of the Dashboard is clear, and each figure leads to its list.
- The Management report explains why a goal is off track.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-102-1 | Restore keeps the promise of the dialog | In tests on all four levels, 100% of the records archived together come back |
| BO-102-2 | A wrong archive costs one press | Undo after every archive |
| BO-102-3 | One truth | The Dashboard and the report never disagree about blocked, late and off track |
| BO-102-4 | The Dashboard answers in seconds | 4 of 5 people name the most urgent problem of an example plan within 10 seconds |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Archive, Undo, Restore and Delete permanently for vision areas, dreams, goals, steps and tasks, on every page and in the
  tree, and through the connector for Claude.
- The Dashboard: what is on it, in which order, with which rules.
- Wrong addresses and missing records; plural words and dates (S-1 to S-4).

**Out of scope**

- Letting people arrange the Dashboard themselves.
- The content of the Management report.
- Undo after changes of status (V100).
- A separate page for all archived records.
- Removing archived records after a time.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-102-1 | Restore of everything archived together, with Undo |
| DL-102-2 | Clear dialogs for Restore and Delete permanently |
| DL-102-3 | One set of rules for blocked, late and off track, used by the Dashboard and the report |
| DL-102-4 | A shorter Dashboard |
| DL-102-5 | A "Page not found" page; S-1 to S-4 |
| DL-102-6 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v102.csv`), `docs/UAT_V102.md` |

## 5. Assumptions & Constraints

### Assumptions

- People who press Restore on a goal expect its steps and tasks. The dialogs say so.
- Some people have records that stayed archived after a Restore. How many is not known; it can be counted (FR-102-08).

### Constraints

- The stack does not change. No new library.
- **One small migration is expected**, with two optional columns: a mark on each archived record that says with which
  others it was archived, and for vision areas and dreams the status before. Its number is the next free one at the time
  of merging (V180 today).
- Records archived before V102 have no such mark.
- Existing calls of the API go on working (API version 1).
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-102-1 | How much of this to build? | **A.** All, in three building phases, with Restore first. **B.** Only Restore and Undo (phase 2). | **A** | **A** (recommended; chosen by the product owner) |
| D-102-2 | What does Restore bring back? | **A.** The record and all that was archived **with** it. Records archived on their own before stay archived. **B.** The record and everything under it, also what was archived earlier. | **A**: exactly the state before | **A** (recommended; chosen by the product owner) |
| D-102-3 | And records archived before V102? | **A.** VMS asks: "2 steps and 6 tasks under this goal are archived too. Restore them as well?" **B.** Only the record, as today. | **A**: nobody can know which belong together, so the person decides | **A** (recommended; chosen by the product owner) |
| D-102-4 | How is the Dashboard shortened? | **A.** First screen as today with a "Needs attention" block; below it three folded topics: **Progress**, **Habits and growth**, **Plan quality**. Nothing is removed except the second trend chart. **B.** All stays open, in a better order. | **A** | **A** (recommended; chosen by the product owner) |
| D-102-5 | Which progress chart stays? | **A.** "Progress" with steps and tasks done for each week. **B.** "Progress trend", with its rule corrected to all open and finished tasks. | **A**: it answers "am I moving?", and its rule is easy to explain | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

The requirements are written for option A of every decision.

### 6.1 WP1 Archive and restore

| ID | Requirement |
|---|---|
| FR-102-01 | When a record is archived, all records archived with it are marked as one group. |
| FR-102-02 | Restore on the record brings back its whole group. Records above it come back as today. |
| FR-102-03 | Records under it that were archived earlier on their own stay archived. |
| FR-102-04 | Restore on one step or task of a group brings back that record, what stood under it in the group, and the records above it, not the rest of the group. The message says how many are still archived, with **Restore all**. |
| FR-102-05 | The message says what came back: "Restored: 1 goal, 2 steps, 6 tasks." |
| FR-102-06 | "Archived." has **Undo** in every place, also for vision areas, dreams, goals, steps and a selection of several. Undo does the same as Restore on the whole group. |
| FR-102-07 | Status, progress, dates, order, links to obstacles and partners, and the ideal partner profile are after Restore as before. Progress above is calculated again. A vision area or dream gets back its status from before; it comes back as Paused only when that status is not known (R-2). |
| FR-102-08 | For records without a group mark, Restore asks as in D-102-3. The same question is offered once on an active goal, step or dream that has archived records under it: "6 archived tasks are under this step. Look at them". |
| FR-102-09 | With one press on **Archive** a single task is archived without a question, because Undo exists. Records with others under them keep the question with the numbers. |
| FR-102-10 | Delete permanently names the record and says how many goals, steps and tasks go with it, archived ones included. It stands apart from Restore in the menu. |
| FR-102-11 | Restore through the connector for Claude follows the same rules and says the same numbers. For records without a mark it does not decide: it answers with the numbers, and asks Claude to ask the person first. |
| FR-102-26 | A partner that was archived together with the step that created it belongs to the group and comes back with it (R-3). |
| FR-102-27 | "Restored: …" has **Undo**. It archives again exactly the records that came back, with the same groups and reasons, also those above. |
| FR-102-28 | Every place uses the same way to archive, undo and restore: the lists, the tree and its selection, the Timeline, the overview of dreams, the page of a record, Catch up on Today, Streamline reviews and the connector (R-1, R-5 to R-7). |
| FR-102-29 | When several records are archived at once, each keeps its own group, and Undo brings back all of them. |
| FR-102-30 | When a record was moved to another parent, merged by Streamline or changed after it was archived, Restore keeps the later change and brings it back in its present place. |

### 6.2 WP2 One truth

| ID | Requirement |
|---|---|
| FR-102-12 | Blocked, late, at risk and off track are decided in one place on the server. The Dashboard and the Management report both use it. |
| FR-102-13 | The number **Blocked** counts blocked tasks, and steps with an open critical obstacle. A press shows both in a list. |
| FR-102-14 | "All clear" and "Your map holds together" never show while a goal is off track, or while an open obstacle is critical. |
| FR-102-15 | Under each figure or behind "What is this?" stands its rule in one sentence. |

### 6.3 WP3 The Dashboard

| ID | Requirement |
|---|---|
| FR-102-16 | The first screen answers: what do I do next (Next up), what is wrong (**Needs attention**), how far am I (Overall progress, current dream). |
| FR-102-17 | **Needs attention** shows at most 3 lines, the most serious first: critical obstacles, blocked, late, then gaps in the plan. Each line has one way on. When there is nothing, one line says so. |
| FR-102-18 | Below follow the three topics of D-102-4, each one line with its most important figure. A press opens it, and VMS remembers the choice for each person. |
| FR-102-19 | One progress chart remains (D-102-5). Its lines use the chart colours of DESIGN.md and differ also in shape. |
| FR-102-20 | Figures that cannot be measured yet are summed up in one line: "3 figures start when you plan your first week". |
| FR-102-21 | No heading appears twice. |

### 6.4 WP4 Small mistakes

| ID | Requirement |
|---|---|
| FR-102-22 | A wrong address shows "This page does not exist", the address, **Go to Today** and **Search**. Old addresses that were moved go on leading to the new page. |
| FR-102-23 | A missing or foreign record shows the text of today with a button to its list. It never tells whether the record exists for someone else. |
| FR-102-24 | Numbers stand with the right word: "1 goal", "3 goals". No visible text contains "(s)". In Khmer the word does not change. |
| FR-102-25 | Dates have one short form in lists and cards, with the year when it is not the present one. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-102-01 | Archive, Undo and Restore of a group are saved completely or not at all. |
| NFR-102-02 | Restoring a dream with 200 tasks takes at most 2 seconds. |
| NFR-102-03 | A person can restore only their own records. A test checks groups across two people. |
| NFR-102-04 | The Dashboard loads no slower than today. |
| NFR-102-05 | WCAG 2.2 AA; folded topics say whether they are open; the messages are read out. |
| NFR-102-06 | Light and dark mode and all three interface styles follow DESIGN.md. |
| NFR-102-07 | All new texts exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-102-1 | What one action archives, one action restores. |
| BR-102-2 | VMS never restores a record that the person archived on its own, unless they agree. |
| BR-102-3 | A green "all clear" needs that nothing critical is open anywhere in the plan. |
| BR-102-4 | A text about what can be undone must be true. A test compares it with what the server does. |

### Data and API

| Item | Change |
|---|---|
| Database | An optional column for the group on vision areas, dreams, goals, steps, tasks and partners; an optional column for the status before on vision areas and dreams. Existing rows stay empty; no data is changed |
| Server, existing calls | Archive (`DELETE /{id}`, `POST /{id}/archive`) and Restore (`POST /{id}/restore`) keep their address and their empty answer (204). Restore brings back the group. For old records it brings back only the record, unless `includeBelow=true` is sent |
| Server, new calls | `GET /{id}/restore-impact` for the five kinds: how many records come back with it, and how many others under it stay archived. It is the counterpart of `archive-impact` |
| Server, rules | One rule for blocked and off track |
| Browser | Messages, dialogs, Dashboard, not-found page |
| Baselines | `openapi.json`, `mcp.json` and the contract snapshot are made again |

### Example: restore

> Restored: 1 goal, 2 steps, 6 tasks. **[Undo]**

An older record without a mark:

> **Restore "Learn two AI research tools…"**
> 2 steps and 6 tasks under this goal are archived too. Restore them as well?
> **[Restore all]** [Only the goal]

### How the group works

| Action | Group mark |
|---|---|
| Archive goal G with steps S1, S2 and their tasks | G, S1, S2 and all their open tasks get the same new mark |
| Task T was archived last week | T keeps its own, older mark |
| Restore G | Everything with the mark of G comes back; T stays archived |
| Restore only a task of S1 | The task, S1 and G come back. S2 and the other tasks stay archived with their mark; **Restore all** brings them back |
| Archive G again | A new mark for what is open; S2 and the other tasks keep the older one |
| Restore G after that | What came with the new mark. For the rest VMS asks as in D-102-3 |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-102-01 | I archive a goal with 2 steps and 6 tasks and restore it: all nine are back, with the same status, progress and dates. |
| AC-102-02 | The same works for a vision area, a dream and a step. |
| AC-102-03 | A task I archived last week stays archived when I archive and restore its goal today. |
| AC-102-04 | After archiving a goal I press Undo: everything is as before. |
| AC-102-05 | For a goal archived before V102, VMS asks whether to bring back its steps and tasks. |
| AC-102-06 | I can find the steps and tasks that an earlier Restore left behind. |
| AC-102-07 | Before deleting permanently I read the name and how many records go. |
| AC-102-08 | With an open critical obstacle on a step, the Dashboard shows it on the first screen, and "All clear" does not show for blocked work. |
| AC-102-09 | The Dashboard and the Management report give the same number of late, blocked and off-track items. |
| AC-102-10 | I open "Habits and growth"; tomorrow it is still open. |
| AC-102-11 | Every figure of today's Dashboard is still there, except the second trend chart. |
| AC-102-12 | A wrong address tells me so and offers a way on. |
| AC-102-13 | I read "1 goal" and "3 goals", never "goal(s)". |
| AC-102-14 | I archive a goal on the Timeline and press Undo: its steps and tasks are back too. |
| AC-102-15 | I archive an active dream and restore it: it is active, not paused. |
| AC-102-16 | I archive a step together with the partner it created, and restore it: the partner is back. |
| AC-102-17 | I restore a goal by mistake and press Undo: exactly the same records are archived again. |
| AC-102-18 | I ask Claude to restore a goal: it tells me the right numbers, and VMS shows the same. |
| AC-102-19 | Restoring a step inside a Streamline review works as before. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-102-1 to D-102-5 | – |
| 2 Restore | WP1 | Medium, with a migration |
| 3 One truth | WP2 and WP4 | Medium |
| 4 Dashboard | WP3 | Medium |

### One order for V97 to V102

This table replaces the ones in V98 to V101.

| Order | Build | Why |
|---|---|---|
| 1 | **V102 phase 2** (Restore) | People may believe their work is lost |
| 2 | **V100 phase 2** with **V101 phase 2** (never blank, names, keyboard) | Defects on all pages |
| 3 | V98 phase 2 (lists) | Used every day |
| 4 | V98 phase 3 with V99 phase 2 (typed text and forms) | The same form dialog |
| 5 | V100 phase 4 with V102 phase 3 (Undo for status, one truth) | The same messages and status rules |
| 6 | V99 phase 3 with V100 phase 3 (first minutes, quick to open) | Both shape the first impression |
| 7 | V101 phases 3 and 4, V102 phase 4 (Daily Log, dream page, Dashboard) | Calmer pages, nothing broken |
| 8 | V98 phase 4 (search, phone pages) | A larger server change |

V97 is small and fits anywhere after its decisions. After order 3 a short round of UAT is advised before going on.

### Where the work goes

| Phase | Files |
|---|---|
| 2, server | A migration; `ArchiveCascade.java`; the entities `VisionArea`, `Dream`, `Goal`, `VisionStep`, `TaskItem`, `Partner`; the archive and restore methods of `VisionAreaService`, `DreamService`, `GoalService`, `VisionStepService`, `TaskItemService` and their controllers; `StreamlineReviewService`, `StreamlineBatchService`; `McpArchiveTools`, `ConnectorUndoService` |
| 2, browser | `useCrudEntity.ts`, `useTimelineActions.tsx`, `tree/useTreeMutations.ts`, `tree/TreeSelectionBar.tsx`, `tree/archiveMessages.ts`, `RecordDetail.tsx`, `TodayPage.tsx`; one shared text in place of the copies on Vision Areas, Dreams, Goals, Steps and the dream page |
| 3 | `DashboardService`, `DashboardAttention` and the services of the report; `KpiCard.tsx`, `AttentionPanel.tsx`; `App.tsx` (wrong addresses); `i18n/formatDate.ts` and texts with "(s)" |
| 4 | `DashboardPage.tsx` and `components/dashboard/*` |

### Tests to add

- Backend: archive and restore on each level; each line of "How the group works"; the status before; the created partner;
  old records without a mark, with and without `includeBelow`; two people; everything or nothing on an error; Streamline
  and the connector; the Dashboard and the report on the same example plans. `ArchiveReasonFlowTests` and
  `CoreResourceLifecycleFlowTests` must still pass.
- Unit: messages with numbers, Undo, the question for old records, folded topics, plural words.
- Browser: section 2.1 again on all levels; the first screen of the Dashboard with and without a critical obstacle; wrong
  addresses.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Restore brings back something unwanted | Only the group (BR-102-2); the message has Undo |
| An app or script relies on Restore bringing back one record only | The address and the empty answer stay; the change is named in the CHANGELOG and in `docs/API.md` |
| Two archives overlap | A record that is already archived keeps its own mark (FR-102-03), with a test |
| Undo comes after other changes, for example a new step above | Undo restores only the archive mark and changes no other field |
| "Blocked" suddenly shows a higher number | The CHANGELOG and "What is this?" explain the new rule |
| People miss a folded part of the Dashboard | Each topic shows its main figure when closed, and the choice is remembered |
| Changing many texts breaks tests and Khmer keys | S-3 is a commit of its own; a check finds texts without a Khmer entry |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-102-1 to D-102-5; accepts each phase |
| Coach or manager | Checks that the Dashboard and the report tell the same story |
| UAT testers | One person with a large plan; one who uses the Dashboard every day |
| Khmer reviewer | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V102

| Candidate | Why not now |
|---|---|
| A page with all archived records | "Show archived" in each list is enough once Restore is complete |
| Shorter Appearance page (3,462 px, 73 buttons) | Visited rarely |
| Shorter Account page (3,094 px, 12 topics) | Visited rarely; a list of topics at the top would be a small later change |
| Khmer review inside the app | Still waits for a reviewer |
| Locking the screen after some minutes | Security; proposed in V92 as its own small BRD |
| **Any V103** | Build first. The next findings should come from people who use the new versions |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-102-1 to D-102-5: option A; building not started yet | 24 Dec 2026 |
