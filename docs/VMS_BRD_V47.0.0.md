# BRD – Vision Map Tree: an easier, faster, clearer plan view (user experience)

Dec 12, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Vision Map **Tree** user experience |
| Version | 47.0.0 – Draft |
| Date | 12 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-47-1) |
| Parent documents | FR-24 (the tree as a working surface), BRD 16 (timeline shares the tree's forms), BRD 29 (tree tick boxes and archive), BRD 37 (Vision Map tabs), BRD 38.6 / 38.13 (typed and custom progress), BRD 41 (record detail drawer), [BRD 46](VMS_BRD_V46.0.0.md) (UX method used here) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 47.0.0 | First draft. V46 improved the Streamline experience. V47 does the same for the **Tree** view of a dream on the Vision Map page (`/vision-map`, `/dreams/{id}`): finding your place, reading the plan, adding to it and changing it. It changes no business rule (BR-1 to BR-14) | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has with the Tree. Each requirement names the quality it
serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Can a new user understand the plan and add to it without help? | E |
| **Efficient** | How much scrolling, clicking and typing does a common job take? | F |
| **Pleasant** | Does it feel calm and under control, never cluttered or risky? | P |
| **Useful** | Does it show what matters: what is next, late, blocked, and how far along? | U |

### 1.2 Evidence and assumptions

No usage data about the Tree exists. This BRD rests on:

- **A heuristic review of the Tree as built** (12 Dec 2026): `VisionMapTree.tsx` (one component of about 2,200 lines),
  the Dream view of `DreamDetailPage.tsx`, the add rows, the edit forms and the phone styles. Each problem in §3.1 points
  at what the screen does today.
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline usability test (Q-47-4).
- **Measure before changing:** phase 1 runs a five-person test on today's Tree before any change ships.

Assumption A-01: the main user is the **Planner**: one person with 2 to 6 dreams, a dream holding 3 to 8 goals, each
goal 3 to 10 steps, each step 2 to 8 tasks. A full dream is often **100 to 300 rows**.

---

## 2. Executive summary

The Tree is the heart of Vision Mapping: Dream → Goals → Steps → Tasks on one screen. It is powerful: inline rename,
quick status, typed progress, drag to reorder, keyboard navigation, tick boxes for bulk archive. But with a real plan
it becomes **long, crowded and hard to steer**:

- **An add row sits under every goal and every step, always open.** A step add row has three fields (title, owner,
  date). A dream with 5 goals and 25 steps shows **30 add rows and about 80 empty fields** among the real rows.
- **No way to fold or find.** There is no Expand all / Collapse all, no search, and no "show only what needs me".
- **The tree starts far down.** On a laptop the commitment card, the share card and the Build my plan banner sit
  above it, then a key hint and a colour legend.
- **Every row carries everything**: arrow, tick box, code, title, badges, priority, status, progress box with %,
  actions menu. What is late or blocked does not stand out from what is fine.
- **Editing is a long modal**, different from the record detail drawer that Goals, Steps and Tasks pages use (BRD 41).
- **Some words are not translated** ("Due", "Description", "Edit Goal", the Energy field's name), so Khmer users see
  English.

V47 fixes these in three phases: **calm and find**, **read and act**, then **phone, accessibility and close-out**. All
business rules stay as they are: parent–child rules, task requirements, progress roll-up and custom progress, archive
before delete, and user scoping.

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 12 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Under each goal and step | An add row is always shown: "New step title" + Owner + date + Add under every goal; "New task title" + Owner + due date + Add under every step. They are tree items too, so keyboard and screen-reader users pass through them | F, P, E |
| P-02 | Whole tree | No Expand all / Collapse all. Branches fold one at a time (remembered per dream) | F |
| P-03 | Whole tree | No search or "jump to" a row by title or code | F |
| P-04 | Whole tree | Filters are priority and status only, hidden behind **Filters** at the page top; no "Overdue", "Blocked", "Due this week" or "Hide completed" | U, F |
| P-05 | Above the tree (laptop) | Commitment card, share card, Build my plan banner, key hint and progress legend come first; the dream row can be a full screen down | F |
| P-06 | Each row | Up to nine controls in one line; every row has a tick box (BRD 29) even when nothing is being selected | P |
| P-07 | Each row | Overdue and blocked rows look like other rows apart from the due-date colour and a red reason line on tasks; goals and steps show nothing about late children | U |
| P-08 | Edit | Goal, step and task edit open long modal forms (the task form has 15+ fields); Goals, Steps and Tasks pages use the record detail drawer (BRD 41) | E, F |
| P-09 | Add | Adding several tasks to a step needs one full add (title, owner, date, Add) per task; no paste of a list | F |
| P-10 | Feedback | Inline changes (status, rename, progress) save with little sign; a failure shows as one error line above the whole tree | P |
| P-11 | Wording | Untranslated: "Due" on task rows, "Description" in the three edit forms, "Edit Goal / Step / Task" titles, the Energy field's screen-reader name | E |
| P-12 | Key hint | One long line of keys, always shown, also for users who know them | F |
| P-13 | Phone | Rows wrap to two or three lines; four nesting levels narrow the title; the add rows make the page very long | E, F |
| P-14 | Empty and filtered | Nudges help an empty goal or step, but a filtered tree with no match only says "No goals match these filters" with no way to clear them | E |
| P-15 | Context | Nothing on the dream row summarises the plan: how many tasks are late, blocked or due this week | U |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | A user finds any row in a large plan quickly | Time to find a named task in the test (KPI-01) |
| OBJ-02 | Adding to the plan takes fewer actions | Actions to add 5 tasks to a step (KPI-02) |
| OBJ-03 | What needs attention stands out | Test: finds all overdue and blocked items (KPI-03) |
| OBJ-04 | The Tree feels calm and clear | SUS and a "clutter" rating in the test (KPI-04, KPI-05) |
| OBJ-05 | Khmer users never meet English in the Tree | Untranslated strings (KPI-06) |

---

## 4. Scope

### 4.1 In scope

- The Tree view of one dream on the Vision Map page, its toolbar, rows, add rows, edit entry points, selection,
  feedback, wording and phone layout.
- The placement of the dream's support cards around the Tree.

### 4.2 Out of scope (removed under step 2, see §7.6)

- The Timeline view, the dream cards and table, the Management report and saved reports.
- Any change to business rules, progress calculation or archive/delete rules.
- A new visual style (BRD 26, 41 styles apply).
- A mind-map or canvas view.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides scope | To be named (Q-47-1) |
| Design reviewer | Screens, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V47 gives them |
| --- | --- | --- |
| **Planner, building** | Turn a dream into goals, steps and tasks quickly | Add rows on demand, paste a list of tasks, calm rows |
| **Planner, doing** | See what is late, blocked or next, and update it | Attention filters, summary line, flags on parents, Expand/Collapse all, search |
| **Planner on a phone** | Tick off and update a few tasks | A one-line row, add on demand, sticky toolbar |
| **Keyboard / screen-reader user** | Move through the plan without noise | No add rows in the tree order; announced saves; search by keyboard |
| **Coach** | Read a participant's plan (where the Tree is shared read-only) | The same clearer rows; no edit controls |

---

## 6. Current-state vs future-state journey

| Moment | Current state (V46) | Future state (V47) |
| --- | --- | --- |
| Arrive | Support cards, hint and legend before the dream row | The Tree first; support cards in a **Dream panel** beside it (laptop) or under it (phone); hint and legend under **?** |
| Overview | Each branch folded by hand | **Expand all**, **Collapse all**, **Goals only**, **Down to steps**; the dream row shows "4 late · 2 blocked · 6 due this week" |
| Find | Scroll | **Find in plan** (title or code): matches stay visible with their parents, the rest fold away; Enter jumps to the next |
| Focus | Priority and status filters behind Filters | **Quick filters** in the toolbar: Needs attention (late or blocked), Due this week, Hide completed; with a **Clear** link when nothing matches |
| Read a row | Nine controls on a line | Title, status, progress always; code, priority and other badges stay; tick box shows on hover, focus or in **Select** mode; the menu holds the rest |
| Spot trouble | Due colour on tasks only | Late and blocked rows have a marker with text; a parent shows "2 late" when a child is late |
| Add | Always-open add rows | **+ Add step** / **+ Add task** link on the parent; the add row opens on click or **N**, keeps the last owner, and accepts a **pasted list** (one item per line) |
| Edit | Long modal | The **record detail drawer** (BRD 41) for goals, steps and tasks; the dream keeps its dialog |
| Save | Little sign; one error line on top | "Saved" beside the row for a moment; failures on the row, with the old value kept and **Try again** |
| Phone | Rows wrap; long page | One-line rows (title, status, progress), details on tap; toolbar sticks to the top |

---

## 7. Business requirements

The five-step method is applied to the Tree's UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-47-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about use, not decoration |
| BR-47-02 | No change may alter a business rule, the progress roll-up, custom progress, archive-before-delete or user scoping | Product owner (CLAUDE.md BR-1 to BR-14) | UX must not change meaning |
| BR-47-03 | Today's Tree is tested with five users before changes ship, and again after | Design reviewer | Measure first (§1.2) |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-47-04 | Remove always-open add rows; adding opens on demand | Planner | P-01: 30 add rows in a normal dream |
| BR-47-05 | Remove the always-visible tick box; selection is a mode | Planner | P-06. BRD 29's tick-box selection stays, one click away |
| BR-47-06 | Remove the always-shown key hint and legend from above the Tree | Planner | P-12, P-05 |
| BR-47-07 | Remove the separate goal, step and task edit modals; use the record detail drawer | Design reviewer | P-08: one way to edit a record across the app |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-47-08 | A row shows title, status and progress first; everything else is secondary | Planner | P-06 |
| BR-47-09 | The dream's support cards move out of the Tree's way | Planner | P-05 |
| BR-47-10 | Every word in the Tree is translated | Khmer reviewer | P-11 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-47-11 | The user can fold, unfold, find and filter the whole Tree in one action each | Planner | P-02, P-03, P-04 |
| BR-47-12 | Adding many tasks to a step is one paste | Planner | P-09 |
| BR-47-13 | Late and blocked work is visible at every level without opening branches | Planner | P-07, P-15 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-47-14 | The Tree remembers the user's fold state, quick filters and Select mode per dream, in this browser | Planner | Return to the same view without redoing it |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Mind-map or canvas view | A second way to see the same plan; the Timeline already exists | Users ask for a visual map in the test |
| Drag a row to another parent | Moving a task to another step changes its parent and progress roll-up; risky by drag. Reorder among siblings stays | Users need it often; then as a menu action **Move to…** with a confirm |
| AI inside the Tree | The plan builder and page assistant already exist (BRD 11, 15) | – |
| Inline edit of every field in the row | Makes rows heavier (the opposite of BR-47-08); the drawer covers it | – |
| Column chooser for the row | Settings to manage; the fixed secondary line is enough | Many users ask |
| Virtualised rendering for huge plans | No evidence of slowness at 300 rows | NFR-47-01 fails |
| Animations and celebrations | No user asked | – |

Kept, but **simplified**: Find in plan searches titles and codes only, not descriptions.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-47-01 | **Tree toolbar**, above the dream row and sticky while the Tree scrolls: Find in plan, quick filters, fold menu (Expand all, Collapse all, Goals only, Down to steps), **Select**, and **?** (keys and progress colours) | E, F | 6, 11 | Must |
| FR-47-02 | **Expand / collapse**: the fold menu sets every branch at once; the per-dream memory (`vms-map-collapsed-{dreamId}`) keeps working | F | 11, 14 | Must |
| FR-47-03 | **Find in plan**: typing filters to rows whose title or code matches, with their parents shown and the match highlighted; "3 of 12" with next and previous (Enter / Shift+Enter); Esc clears and restores the fold state | F | 11 | Must |
| FR-47-04 | **Quick filters** (combinable with the page's priority and status filters): **Needs attention** (overdue or blocked), **Due this week**, **Hide completed**. Parents of a match stay visible. When nothing matches: "Nothing matches" and **Clear filters** | U, F | 11 | Must |
| FR-47-05 | **Dream summary line** on the dream row: "{late} late · {blocked} blocked · {week} due this week", each a link that turns on the matching quick filter. Shows only the parts above zero; "All on track" when none | U | 13 | Must |
| FR-47-06 | **Attention markers**: an overdue row shows "Late" and a blocked row "Blocked" as text chips (not colour only). A goal or step with late or blocked children shows "{n} late" / "{n} blocked" next to its progress | U | 13 | Must |
| FR-47-07 | **Calm row**: line 1 shows arrow, title, status and progress; code, priority and moonshot/complex badges stay on the line in quieter style. Task owner and due date stay on line 2. Actions menu at the end | P, E | 8 | Must |
| FR-47-08 | **Select mode**: tick boxes show only in Select mode, or on a row's hover or keyboard focus. Turning Select on shows the existing selection bar (archive, restore, delete permanently, BRD 29) | P | 5 | Must |
| FR-47-09 | **Add on demand**: each goal shows **+ Add step**, each step **+ Add task**, the dream **+ Add goal**, as one quiet link at the end of its children. Clicking, or **N** on the row, opens the existing add row (title, owner, date) with focus in the title; Esc or leaving it empty closes it. A goal or step with no children keeps its nudge with the add link inside it | F, P | 4 | Must |
| FR-47-10 | **Add several**: pasting text with several lines into an add row offers "Add {n} tasks?" (or steps); confirm creates them in order with the row's owner and date. Each still meets the task rules (title, owner, due date or fallback, priority, status) | F | 12 | Must |
| FR-47-11 | **Sticky owner**: the add row's owner starts as the last owner used in this dream (in this browser), else the signed-in user | F | 14 | Should |
| FR-47-12 | **Edit in the drawer**: Edit on a goal, step or task opens the record detail drawer (BRD 41) beside the Tree, with `?open=` in the URL; closing it returns focus to the row. The timeline's edit requests (TL-FR-27) open the same drawer. The dream keeps `DreamEditDialog` | E, F | 7 | Must |
| FR-47-13 | **Save feedback**: an inline change (status, rename, progress, reorder) shows "Saved" beside the row for 2 seconds, announced politely. A failure shows on the row, puts the old value back and offers **Try again**; the error line above the Tree is used only for errors that belong to no row | P | 9 | Must |
| FR-47-14 | **Support cards out of the way**: on screens 1200 px and wider, the commitment card, share card and Build my plan sit in a **Dream panel** to the right of the Tree; narrower, they follow the Tree (as phones do today) | F | 9 | Must |
| FR-47-15 | **Help under ?**: the key list (including the new Find, fold and Select keys) and the progress colour legend open from the toolbar; shown open once on a user's first visit | F | 6 | Should |
| FR-47-16 | **Keys**: `/` or Ctrl/Cmd+F inside the Tree focuses Find; `*` expands all under the focused row (ARIA tree pattern); `-` collapses all; `S` toggles Select. Existing keys unchanged | F | 11 | Should |
| FR-47-17 | **Translations**: "Due", "Description", the edit titles and the Energy field name go through `tr()` with Khmer drafts; a test fails on any literal English label in the Tree | E | 10 | Must |
| FR-47-18 | **Phone (below 600 px)**: one-line rows (arrow, title, status chip, progress number); owner, date, badges and markers on line 2 only when present; the toolbar collapses to Find, Filters and ⋯; indent per level at most 12 px with a level line | E, F | 8 | Must |
| FR-47-19 | **Remember the view**: quick filters, Select mode and the Dream panel's open state are kept per dream in this browser | F | 14 | Should |
| FR-47-20 | **Usability test**: a script (`docs/UX_TEST_TREE.md`) with six tasks (find a task, add five tasks, find everything late, change a status, archive two tasks, read a goal's progress), run with five users on today's Tree (phase 1) and on V47 (phase 3) | U | 3 | Must |
| FR-47-21 | Docs: `UAT_V47.md`, user guide (Vision Map section), CHANGELOG, `km-review-v47.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-47-01 | Performance | With 300 rows, Expand all, Collapse all, a quick filter or a Find keystroke updates the Tree in under 200 ms on a mid-range laptop; first render of the Tree is no slower than today |
| NFR-47-02 | Responsiveness | An inline change shows its new value at once; "Saved" or the row error follows the server answer |
| NFR-47-03 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. The ARIA tree pattern stays valid: add links and add rows are not tree items in the arrow-key order; Find results and saves are announced; markers are text, not colour only; the sticky toolbar never hides the focused row |
| NFR-47-04 | Consistency | Goal, step and task editing uses the same drawer as the list pages; no second edit form for these records remains |
| NFR-47-05 | Security | No new endpoints are needed beyond reading what the Tree already loads; the paste-to-add uses the existing create endpoints and their validation and scoping |
| NFR-47-06 | Maintainability | The Tree is split so no file is over 800 lines: toolbar, row, add row, selection and dialogs as separate components. Behaviour covered by the existing `VisionMapTree*.test.tsx` stays green |
| NFR-47-07 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate, and the Vision Map e2e (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-47-01 – See the plan, not the clutter** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-47-01 | A dream with 5 goals and 25 steps | I open its Tree | No empty add fields show; each goal and step has one **+ Add** link; no tick boxes show until I choose Select or hover a row |
| AC-47-02 | A laptop 1280 px wide | I open the dream | The dream row is in the first screen; the support cards are in the Dream panel on the right |

**US-47-02 – Fold and find** (Planner, doing)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-47-03 | A Tree with branches open and closed | I choose Collapse all, then Goals only | Only the dream shows, then the dream and its goals; reopening the dream later keeps this |
| AC-47-04 | A task "Book the venue" under goal 3, step 2 | I type "venue" in Find in plan | That task shows with its step, goal and dream; "1 of 1"; Esc restores the Tree as it was |
| AC-47-05 | I type a code "T-014" | – | The task with that code is found the same way |

**US-47-03 – See what needs me** (Planner, doing)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-47-06 | 4 overdue tasks and 2 blocked | I open the dream | The dream row says "4 late · 2 blocked …"; each of those rows shows a Late or Blocked chip; their steps and goals show "n late" / "n blocked" |
| AC-47-07 | The same plan | I choose Needs attention | Only those 6 tasks and their parents show |
| AC-47-08 | Needs attention on, nothing late or blocked | – | "Nothing matches" with Clear filters |

**US-47-04 – Add faster** (Planner, building)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-47-09 | A step | I press **+ Add task**, paste five lines and confirm "Add 5 tasks?" | Five tasks are created in order with the row's owner and date; the add row stays open for more |
| AC-47-10 | A step with no date anywhere above it | I paste five lines with no due date | I am asked for a due date first (BR-5 unchanged); nothing is created until I give one |
| AC-47-11 | The focused row is a step | I press N | The add-task row opens with focus in the title |

**US-47-05 – Edit and trust the save** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-47-12 | A task row | I choose Edit | The record detail drawer opens with the task; the URL has `?open=`; closing returns focus to the row |
| AC-47-13 | I change a task's status inline and the save fails | – | The row shows the old status, the reason and Try again; the top of the Tree shows nothing |
| AC-47-14 | I rename a step inline | – | "Saved" appears beside it briefly and is announced |

**US-47-06 – Khmer and phone** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-47-15 | Khmer is the language | I open a Tree and each edit form | No English words appear (codes and user text excepted) |
| AC-47-16 | A 360 px screen | I open a dream with four levels open | Each row is one line unless it has a date, owner or marker; no sideways scroll; the toolbar stays at the top |

**US-47-07 – Select and archive** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-47-17 | Select mode off | I choose Select, tick two tasks and Archive selected | The BRD 29 confirm and archive work as today; leaving Select clears the selection |

---

## 11. Success metrics / KPIs

Baselines come from the phase 1 usability test. Targets are proposals (Q-47-4).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Time to find a named task in a 200-row plan | Usability test | Under 15 s for 4 of 5 users |
| KPI-02 | Actions to add 5 tasks to a step | Usability test | 4 or fewer (today about 20) |
| KPI-03 | Users who find every late and blocked task | Usability test | 5 of 5 |
| KPI-04 | System Usability Scale (SUS) for the Tree | Usability test | 75 or more |
| KPI-05 | "The Tree feels cluttered" (1 = disagree, 5 = agree) | Usability test | Average 2 or lower |
| KPI-06 | Untranslated strings in the Tree | Automated test | 0 |
| KPI-07 | V47 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | The Planner persona and plan size in §1.2 |
| A-02 | The record detail drawer (BRD 41) can show goals, steps and tasks with every field the Tree's modals edit today; anything missing is added to the drawer, not kept in a modal |
| A-03 | "Due this week" means due from today to the coming Sunday, in the user's time zone (as the Dashboard uses) |
| A-04 | Pasted lists are plain lines; bullets, numbers and blank lines are stripped |

### 12.2 Constraints

- Business rules unchanged (BR-47-02). Progress roll-up and custom progress (V38.13) unchanged.
- Archive before permanent delete (BR-12); the selection bar keeps its confirms.
- The Timeline keeps using the Tree's edit path (TL-FR-27), now the drawer.
- No hard-coded backend URLs; existing endpoints only.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | Record detail drawer able to open goals, steps and tasks from the Vision Map route |
| DEP-02 | Five test participants and a design reviewer for phases 1 and 3 |
| DEP-03 | Khmer reviewer for the new and fixed strings |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Users who relied on always-open add rows can't find where to add | Medium | Medium | The **+ Add** link sits where the row was; N still works; empty goals and steps keep their nudge with the link |
| R-02 | Hiding tick boxes hides bulk archive (BRD 29 asked for always-visible boxes) | Medium | Low | Select is one click in the toolbar; boxes show on hover and focus; Q-47-2 asks the product owner |
| R-03 | Paste-to-add creates many wrong tasks at once | Low | Medium | The "Add {n}?" confirm, and the existing archive and Undo |
| R-04 | Splitting the 2,200-line component breaks behaviour | Medium | High | Keep the current tests green at every step; split before changing behaviour |
| R-05 | The drawer covers part of the Tree on smaller laptops | Medium | Low | The drawer is narrower than the Tree; the edited row scrolls into view |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-47-1 | Who is the named product owner? | Needed before sign-off |
| Q-47-2 | BRD 29.0.1 made tick boxes always visible. May V47 show them only in Select mode, on hover and on focus? | Yes; Select is one click and keyboard users get the box on focus |
| Q-47-3 | Should Find also search descriptions and next actions? | Not in V47 (§7.6); reconsider after the test |
| Q-47-4 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |
| Q-47-5 | Is 1200 px the right width for the Dream panel beside the Tree? | Yes; below it the cards follow the Tree |
| Q-47-6 | Should "Needs attention" also include Waiting tasks older than 7 days? | No in V47; keep it to overdue and blocked |

---

## Implementation phases

Each phase builds and tests the frontend; no backend change is expected.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's Tree (FR-47-20); split the component with no behaviour change (NFR-47-06); translations (FR-47-17); toolbar with fold menu, Find, quick filters, help under ? (FR-47-01 to 04, 15, 16) | Baseline first; a safe split before change; then the biggest time savers |
| 2 | Dream summary line and markers, calm row, Select mode, add on demand, paste to add, sticky owner, edit in the drawer, save feedback, Dream panel, remember the view (FR-47-05 to 14, 19) | Changes to rows and editing, built on the split |
| 3 | Phone layout (FR-47-18); second usability test; UAT, Khmer, user guide, CHANGELOG (FR-47-20, 21) | Measure the change and close the release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
