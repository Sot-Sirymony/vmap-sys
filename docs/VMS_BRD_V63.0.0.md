# BRD – Build my plan, step 8: check it calmly, add it with confidence (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Build my plan, step 8 (Check and add)** user experience |
| Version | 63.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-63-1) |
| Parent documents | BRD 11 (PB-FR-28/29 Check my draft, PB-FR-31/32 all-or-nothing add and undo), BRD 31 (DC-FR-51 to DC-FR-58: plan tree, rules R-01 to R-08 re-run without AI, MUST blocks, SHOULD needs "I understand", server checks again on add), BRD 34 (D-34-9 inner blockers note, D-34-11/12 private, no AI), BRD 35 (D-35-8 See your plan checklist), [BRD 53](VMS_BRD_V53.0.0.md) (FR-53-16 Check and add, FR-53-19 Plan added), [BRD 56](VMS_BRD_V56.0.0.md) to [BRD 62](VMS_BRD_V62.0.0.md) (steps 1 to 7; INFO lines they send here), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 63.0.0 | First draft. Looks closely at **step 8 of Build my plan, Check and add**, the last step, where the user sees the whole plan, fixes what must be fixed, accepts what they choose to accept, and adds everything at once. Covers the plan summary, what will be created and changed, the rule check and the AI review, how items are fixed and accepted, the Add button, what happens after adding, and Undo. Builds on BRD 53 FR-53-16 and FR-53-19 and gives them detail; it does not repeat them. It changes no rule level. It proposes one list for both checks (D-63-1), accepting per item rather than per rule (D-63-2), moving the helper and risk field checks to the server (D-63-3), and an Undo that outlives the page (D-63-4) | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has in step 8 of Build my plan: how easy it is to see what
they are about to add, how quickly they can clear what stands in the way, how calm and safe adding feels, and
whether the plan that lands in their vision map is the one they meant. Each requirement names the quality it
serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Does the user understand, in plain words, what will be added and what still needs them? | E |
| **Efficient** | Can they fix or accept each item where it is, without hunting through steps? | F |
| **Pleasant** | Does the last step feel like a finish line, not an exam, with undo close at hand? | P |
| **Useful** | Is what lands in the plan complete and correct, and does the user know what to do next? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026): `ReviewStage.tsx` (summary line, `InnerBlockersNote`, `PlanTree`,
  helper field errors, Plan check with `RuleRow` per rule, Worth a look, `DraftChecker`, Save my plan button and
  caption), `RULE_NAMES`, `GO_TO` and `fixLabel` in the same file, `PlanBuilderPage.tsx` (`addPlan`, `undo`,
  success notice, `NewContactsOutreach`), and `PlanAddResult` in `AiPlanResponses.java` (goal, step, task,
  partner, obstacle and linked partner ids).
- **Earlier BRDs** in this series (56 to 62), each of which sends at least one INFO line or check here.
- **Assumption**: users reach this step with some Should items (orange) in most plans and a Must item (red) in
  many, because dates and owners are often filled late. Phase 1 measures this (KPI-04).

---

## 2. Executive summary

Check and add is where a draft becomes a real plan. Today it does the important things right: the server runs the
plan rules again without AI a moment after each change, red items block adding, orange items need the user's
consent, the server checks again on add, and everything is added together or nothing is, with Undo.

The experience around those rules is harder than it needs to be:

- **The plan is shown as a plain nested list.** Gaps, helpers and risks are tacked onto each step as text
  ("· Gap: Skill · Helper: Dara · Risk: …"). The summary counts goals, steps and tasks, but not the new contacts,
  the obstacles made from risks, the links to existing partners, the review rhythm, or changes to items already
  saved (for example a step marked complex in BRD 60).
- **There are two checks with two looks.** The **Plan check** lists all eight rules by number, passing or not
  ("R-03 · Steps and tasks are complete · Pass"), so a good plan shows seven green rows to read past. A second
  panel, **Check my draft**, runs an AI review only when asked and lists its findings separately. Helper and risk
  field errors show in a third place, a red box above both, because "Helpers and risks are not in the server
  rules yet".
- **Consent is per rule, not per item.** One "I understand, save anyway" tick covers every orange item under a
  rule, read or not.
- **Fixes send the user away.** "Go to Steps" opens the step, not the item, and nothing brings the user back to
  Check and add. "Go to Clarify" names a step the page now calls "Your dream".
- **The button is unclear.** It says **Save my plan** (the page also "saves" drafts), is disabled with no reason
  next to it, and the line under it is the same for every cause.
- **Re-checking looks like failing.** While the check reruns, R-08 shows a red ✗ "Checking again".
- **After adding**, the notice counts goals, steps and tasks only; Undo disappears once the user leaves the page;
  if the dream was made by the Dream Coach, Undo archives it and jumps to Dreams with no word of why.

This BRD proposes:

1. **What you are adding**: a plan card per goal with steps and tasks, and a short **What this will create**
   list (contacts, obstacles, links, reviews) and **What this changes** list (items already saved).
2. **One list, "Before you add"** (D-63-1): rule items and AI review items together, grouped by goal and step,
   each with its own fix in place. Rule names and numbers move into each item's details. A passing plan shows
   one line: "Everything checks out."
3. **Accept per item** (D-63-2), with **Accept all {n}** for those who want it.
4. **Fix where it is**: small fixes apply in place; larger ones open the exact item, with **Back to Check and
   add**.
5. **Add plan** (BRD 53's name) with its reason beside it when it cannot be pressed.
6. **Helper and risk checks on the server** (D-63-3), so the page and the server always agree.
7. **Plan added** with the full count, next steps, and an **Undo that lasts** (D-63-4).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026)

| ID | Area | Problem | Quality |
| --- | --- | --- | --- |
| P-01 | Summary | One count line, then a plain nested list; gaps, helpers and risks are text joined with "·" | E |
| P-02 | Creates | Not shown: new contacts (To contact), obstacles from risks, links to existing partners, the review rhythm, the coach dream | U |
| P-03 | Changes | Not shown: changes to saved items (dream fields from step 1, a saved step marked complex, dates moved by Spread or Fill) | U |
| P-04 | Two checks | The rule check and the AI review are separate panels with different looks; the AI review must be run by hand and its findings stay apart | E, F |
| P-05 | Rule list | Eight rows by rule number, passing rows included; the user reads rules, not their plan | E |
| P-06 | Third place | Helper and risk field errors sit in a red box above the check, checked only in the browser | E, U |
| P-07 | Consent | "I understand, save anyway" is per rule; one tick covers items not read | U |
| P-08 | Fix | "Go to …" opens a step, not the item; nothing returns to Check and add; "Go to Clarify" is an old name | F |
| P-09 | Advice | "Worth a look" lines (INFO, from BRDs 59, 61, 62) have no actions and sit at the bottom | F |
| P-10 | Re-check | While rerunning, R-08 shows a red ✗ "Checking again"; normal waiting looks like failure | P |
| P-11 | Button | "Save my plan" (the page also saves drafts); disabled with no reason beside it; one caption for every cause | E |
| P-12 | Errors | An add error shows at the top of the page, away from the button | E |
| P-13 | Nothing new | With nothing new, the step shows "0" and a disabled button, no guidance | E |
| P-14 | Added | The notice counts goals, steps, tasks only; contacts and obstacles are not mentioned | U |
| P-15 | Undo | Undo lasts only until the user leaves the page | P |
| P-16 | Coach dream | Undo of a coach-made plan archives the dream and jumps to Dreams without saying so | P |
| P-17 | Phone | Tree, eight rule rows and the AI panel make a long page; the button is at the very bottom | E, F |

### 3.2 Business objectives

| ID | Objective | Measure |
| --- | --- | --- |
| OBJ-01 | Users know what they are adding | Test task "what will this create?" answered right (KPI-01) |
| OBJ-02 | Fewer, faster fixes at the last step | Time from opening step 8 to Add plan (KPI-02) |
| OBJ-03 | Consent is real | Orange items accepted after their details were opened or read (KPI-03) |
| OBJ-04 | Adding feels safe | Plans undone within 10 minutes that are rebuilt the same day (KPI-05); test rating (KPI-06) |
| OBJ-05 | The page and the server agree | Add calls refused by the server after the page allowed them (KPI-07) |

---

## 4. Scope

### 4.1 In scope

- Step 8 of Build my plan: summary, what is created and changed, the check list, fixes, consent, the Add button,
  the Plan added screen, Undo, phone layout.
- Server: helper and risk checks as rule items (D-63-3); item-level consent on add (D-63-2); a lasting undo
  record (D-63-4); a per-plan "what will be created" summary on the rule-check response.
- Usability tests, UAT, Khmer review, docs.

### 4.2 Out of scope

- Rule levels: no MUST becomes SHOULD or the reverse.
- Steps 1 to 7 (BRDs 56 to 62), except where a fix opens them.
- What the AI review looks for (prompts, models); only how its findings show.
- The Plan checklist page (BRD 54) and the vision map.
- Inner blockers content (private, no AI: D-34-11/12); only the note's place.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Stakeholder | Interest |
| --- | --- |
| Sponsor | Plans that are complete and actually used |
| Product owner | Decisions D-63-1 to D-63-4 |
| Design reviewer | One clear finish to an eight-step flow |
| Khmer reviewer | New strings, short and natural |
| Developer | Rule-check and add contracts stay compatible |

### 5.2 Personas

| Persona | Situation at step 8 | Needs |
| --- | --- | --- |
| **Sokha, first plan** | Built with AI help; five orange items, two red | To know what each item means and fix it in place |
| **Dara, busy manager** | Knows the plan; wants it added | One screen, Accept all, Add |
| **Vanna, careful planner** | Wants to see every contact and obstacle that will be created | A full "what this will create" list |
| **Phone user** | Finishing on the bus | A short page with the button always in reach |

---

## 6. Current-state vs future-state journey

| Moment | Today | Proposed |
| --- | --- | --- |
| Arrive | Count line, inner blockers note, nested list | Heading "Check your plan, then add it"; **What you are adding**: one card per goal; **What this will create** and **What this changes** |
| Check | Eight rule rows by number; separate AI panel; helper errors in a red box | **Before you add**: one list by goal and step; red **Needs fixing**, orange **Your call**, grey **Ideas**; AI findings join it, marked |
| Passing plan | Seven or eight green rows | "Everything checks out." one line, with "See the checks" folded |
| Fix | Go to a step; find the item; walk back | Fix in place, or open the item with **Back to Check and add** |
| Consent | One tick per rule | **Keep as is** per item; **Accept all {n}** |
| Wait | Red ✗ "Checking again" | Quiet "Checking…" with the last result still shown, grey |
| Add | "Save my plan", disabled, general caption | **Add plan**; when not ready: "2 items need fixing" as a link to the first |
| After | Notice with 3 counts; Undo until you leave | **Plan added** with full counts, next steps, Undo for 24 hours |

---

## 7. Business requirements

The five-step method: question, delete, simplify, accelerate, automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-63-01 | Must the rules be shown by number? No: the user fixes items in their plan, so items are grouped by where they are. The rule stays in each item's details for those who want it | Product owner | P-05 |
| BR-63-02 | Must the AI review be a separate panel? No: its findings are items like any other, marked as AI and never blocking (D-63-1) | Product owner | P-04 |
| BR-63-03 | Must consent be per rule? No: per item is what "I understand" means (D-63-2) | Product owner | P-07 |
| BR-63-04 | Must Undo end when the page closes? No: people leave and come back (D-63-4) | Product owner | P-15 |

### 7.2 Step 2 – Delete

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-63-05 | Delete passing rule rows from view; one line says all checks pass | Design reviewer | P-05 |
| BR-63-06 | Delete the separate helper error box; its items join the list (D-63-3) | Developer | P-06 |
| BR-63-07 | Delete the red ✗ while rechecking | Design reviewer | P-10 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-63-08 | Three plain groups: **Needs fixing** (MUST), **Your call** (SHOULD), **Ideas** (INFO) | Design reviewer | P-05, P-09 |
| BR-63-09 | One button name, **Add plan**, everywhere (BRD 53) | Product owner | P-11 |
| BR-63-10 | Step names in fixes match the stepper ("Your dream", not "Clarify") | Developer | P-08 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-63-11 | Fix in place where the fix is one value (owner, date, priority, approve) | Developer | P-08 |
| BR-63-12 | A fix that needs more opens the item itself and offers the way back | Developer | P-08 |
| BR-63-13 | Accept all {n} for users who have read the list | Product owner | P-07 |

### 7.5 Step 5 – Automate

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-63-14 | The server lists what the plan will create and change, from the same code that adds it | Developer | P-02, P-03 |
| BR-63-15 | The AI review runs once by itself when the user arrives, if AI is on and the session has requests left | Product owner | P-04 |

### 7.6 The method applied to this BRD

Candidates deleted while writing:

- **A "dry run" that adds and rolls back** to show exactly what would happen. Deleted: BR-63-14 gives the same
  list without writing anything.
- **A final "Are you sure?" dialog.** Deleted: all or nothing plus Undo already make adding safe; a dialog adds
  a click and no safety.
- **Making SHOULD items blocking when not opened.** Deleted: it turns consent into a chore; KPI-03 watches it
  instead.
- **Showing the AI review's rating stars on every item.** Deleted: one rating for the review, as today.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-63-01 | **Heading**: "Check your plan, then add it." with one line: "Nothing is in your plan until you press Add plan. Everything is added together, and you can undo it." The inner blockers note (D-34-9) moves under **What this will create**, unchanged in content | E | – | Must |
| FR-63-02 | **What you are adding**: one card per goal (title, date, "new" or "already in your plan"); inside, its steps with date and owner, and tasks folded under "{n} tasks". A step's gap, helpers and risks show as small labelled chips (Gap: Skill · Helper: Dara · Risk: …), not joined text. Long plans show the first three goals open and the rest folded | E | – | Must |
| FR-63-03 | **What this will create** (from the server, FR-63-16): "{g} goals, {s} steps, {t} tasks; {c} new contacts (To contact); {o} obstacles from risks; {l} links to people already in Partners; reviews: {rhythm words}". Each count opens the names | U | 14 | Must |
| FR-63-04 | **What this changes** (shown only when something does): saved items this add will change, e.g. "Step 'Search literature' becomes complex", "Dream date moves to 30 Jun", "3 dates moved by Spread the work". Each line opens the item | U | 14 | Must |
| FR-63-05 | **Before you add** (D-63-1): one list holding the rule items and the AI review items, grouped by where they are (Dream, then each goal, then each step). Three groups by level: **Needs fixing** (red, MUST), **Your call** (orange, SHOULD), **Ideas** (grey, INFO, folded). Each item shows the item's name, the problem in plain words, and its actions. **Details** shows the rule ("R-03 · Steps and tasks are complete") | E | 1, 8 | Must |
| FR-63-06 | **All clear**: with no MUST or SHOULD items, the list is one green line "Everything checks out." with **See the checks** folded (the eight rules with ✓) | E, P | 5 | Must |
| FR-63-07 | **Fix in place**: one-value fixes (Make it mine, Use {date}, Use Medium, Approve) apply at once with a short "Done · Undo" on the item; the check reruns | F | 11 | Must |
| FR-63-08 | **Open the item**: other fixes open the step that holds the item, scrolled to it and highlighted, with a bar **Back to Check and add**. Labels use the stepper's names ("Your dream", "Inner blockers", "Goals", "Steps", "Tasks", "Dates", "Schedule and review") | F | 10, 12 | Must |
| FR-63-09 | **Your call** (D-63-2): each orange item has **Keep as is** (consent for this item) next to its fix; kept items fold into "Kept as is ({n})" with Change. **Accept all {n}** sits at the group's head. A kept item that changes later asks again | U, F | 3, 13 | Must |
| FR-63-10 | **Ideas**: the INFO lines from earlier steps keep their actions: "No helper yet" (BRD 59) → **Add a helper**; "Fuller weeks" (BRD 62) → **Make it fit**; "Date problems left" (BRD 61) → **See them**. Ideas never block | F | – | Must |
| FR-63-11 | **AI review** (D-63-1): when AI is on and the session has requests left, the review runs once on arrival (BR-63-15) and again on **Ask AI to look again**. Its items join Before you add, marked **AI suggestion**, always in Your call or Ideas, never blocking. **Fix with AI** shows the change with **Use this** / **Keep mine**, as today. One rating for the review. When AI is off: "AI review is off. The plan check still applies." | E, F | 2, 15 | Must |
| FR-63-12 | **Re-checking**: while the check reruns, the last result stays, greyed, with "Checking…" at the top; the Add button waits. If the check fails to run: "Could not check your plan. **Try again**" | P | 7 | Must |
| FR-63-13 | **Add plan** button (renamed from Save my plan). When it cannot be pressed, the reason is beside it as a link: "2 items need fixing" (opens the first), "3 items need your call", "Checking…", or "Nothing new to add". On a phone it stays fixed at the bottom with the reason | E | 9 | Must |
| FR-63-14 | **Nothing new**: with no new items, the step says "Nothing new to add. Your plan already has everything here." with **Add a goal** (opens Goals) and **See your plan checklist** | E | – | Should |
| FR-63-15 | **Add errors** show beside the button, in plain words. If the server's final check finds a new item (e.g. a date passed overnight), the list refreshes with it highlighted: "Something changed since your last check." | E | – | Must |
| FR-63-16 | **API, rule check**: the rule-check response gains `creates` (counts and names of goals, steps, tasks, new contacts, obstacles, partner links, rhythm) and `changes` (saved items that will change), built by the same code path the add uses, with no writes | U | 14 | Must |
| FR-63-17 | **API, helpers on the server** (D-63-3): the helper and risk field checks now in the browser (`readiness` stage HELPERS) become rule items in PlanRuleService (under R-06 for helpers, R-03 for risks), same levels; the browser copy is removed | U | 6 | Must |
| FR-63-18 | **API, consent per item** (D-63-2): add accepts a list of accepted item keys (`rule`, `kind`, `itemKey`); a SHOULD item not in the list refuses the add, naming it. The old list of rule codes is still read for one release and means "all items of that rule" | U | 3 | Must |
| FR-63-19 | **Plan added** (builds on FR-53-19): "Your plan is added." with the full counts from FR-63-03, then: **See it on the vision map**, **See your plan checklist**, **Write to new contacts ({n})** (when AI is on, as today), **Build more** | U | – | Must |
| FR-63-20 | **Undo that lasts** (D-63-4): Undo on the Plan added screen, and for 24 hours as "Plan added {time} · **Undo**" on the dream's page and in Build my plan for that dream. Undo is offered while none of the added items has changed since; otherwise "Some of this plan has changed since. Archive items one by one on the vision map." | P | 4 | Must |
| FR-63-21 | **Undo, coach dream**: when the dream was made by the Dream Coach for this plan, Undo says first: "This also archives the dream '{title}', made for this plan." with **Undo all** / **Undo plan only** (keeps the dream) | P | – | Must |
| FR-63-22 | **API, undo record**: today the page keeps the ids from `PlanAddResult` in memory and sends them to `POST …/undo` (`AiPlanUndoRequest`), so Undo is lost with the page. The add now also stores those ids on the server with a time; a new `POST …/dreams/{dreamId}/undo-last-add` archives them if unchanged, within 24 hours, and returns what it archived. The existing `/undo` stays | P | 4 | Must |
| FR-63-23 | **Phone (below 600 px)**: goal cards folded to one line each; Before you add first when it has red items; the Add bar fixed at the bottom (FR-63-13) | E, F | – | Must |
| FR-63-24 | **Usability test**: `docs/UX_TEST_PLAN_CHECK_ADD.md`, five tasks (say what a given draft will create; fix one red item; decide on two orange items; add the plan; undo it the next morning), five users before (phase 1) and after (phase 3) | U | – | Must |
| FR-63-25 | **Docs**: `docs/UAT_V63.md`, `docs/km-review-v63.csv`, user guide (Check and add), API docs (rule-check `creates`/`changes`, add consent, undo-last-add), CHANGELOG | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-63-01 | Speed | The rule check with `creates`/`changes` returns in under 800 ms at the 95th percentile for a plan of 10 goals, 60 steps, 200 tasks |
| NFR-63-02 | Trust | Rule levels unchanged; the server's check on add stays the final gate; the page never allows what the server refuses (KPI-07) |
| NFR-63-03 | Privacy | Inner blockers never reach the AI review (D-34-11/12); admins never see plan content (D-23-3); the undo record holds ids only |
| NFR-63-04 | Accessibility | Each group is a list with a heading; item levels are said in words, not colour only; "Checking…" and add results use a polite live region; focus moves to the first red item from the button's reason link |
| NFR-63-05 | Language | All new strings in English and Khmer; Khmer review before release |
| NFR-63-06 | Compatibility | Old add calls (rule codes) work for one release (FR-63-18) |
| NFR-63-07 | Quality | mvn verify (line ≥94%, branch ≥75%); frontend tests with --testTimeout=20000; SonarQube new-code gate; e2e with axe and a phone size |

---

## 10. User stories and acceptance criteria

| ID | Story | Given | When | Then |
| --- | --- | --- | --- | --- |
| AC-63-01 | As Vanna I see what will be created | A draft with 2 goals, 7 steps, 2 new helpers, 1 risk, weekly reviews | I open step 8 | What this will create reads "2 goals, 7 steps, … 2 new contacts; 1 obstacle from risks; reviews: weekly on Monday" |
| AC-63-02 | Changes to saved items | I marked a saved step complex in Tasks | I open step 8 | What this changes lists that step |
| AC-63-03 | One list | The rules find 1 Must and 2 Should; the AI finds 1 vague step | I open step 8 | One list by goal and step: 1 in Needs fixing, 3 in Your call (one marked AI suggestion) |
| AC-63-04 | All clear | No Must or Should items | I open step 8 | "Everything checks out." and an enabled Add plan |
| AC-63-05 | Fix in place | A task with no owner | I press Make it mine | The item shows "Done · Undo"; the check reruns; the item is gone |
| AC-63-06 | Open the item | A goal not measurable | I press its fix | Goals opens at that goal, highlighted, with Back to Check and add |
| AC-63-07 | Per item consent | Two Should items | I press Keep as is on one | Add plan's reason reads "1 item needs your call" |
| AC-63-08 | Accept all | Three Should items | I press Accept all 3 | All fold into Kept as is (3); Add plan is enabled if nothing is red |
| AC-63-09 | Kept item changes | I kept an item, then edited it | The check reruns | The item asks again |
| AC-63-10 | Re-check | I fix an item | The check reruns | The last list stays grey with "Checking…"; no red ✗ appears |
| AC-63-11 | Helper on the server | A new helper with no name or role | I call add directly with the API | The server refuses, naming the helper (D-63-3) |
| AC-63-12 | Reason by the button | 2 red items | I look at Add plan | "2 items need fixing" beside it; pressing it moves focus to the first |
| AC-63-13 | Plan added | I press Add plan | It succeeds | Full counts, See it on the vision map, See your plan checklist, Build more |
| AC-63-14 | Undo later | I added a plan, closed the tab, came back 2 hours later, changed nothing | I open the dream | "Plan added {time} · Undo"; Undo archives exactly what was added |
| AC-63-15 | Undo after change | I edited one added task | I try Undo | The message says some of the plan has changed; nothing is archived |
| AC-63-16 | Coach dream | The Dream Coach made the dream | I press Undo | I choose Undo all or Undo plan only, and the result says which |
| AC-63-17 | Phone | A 375 px screen | I open step 8 | Goals folded; Add bar fixed at the bottom with its reason |
| AC-63-18 | Old client | An add call with rule codes only | The server reads it | It works as today for one release |

---

## 11. Success metrics / KPIs

| ID | Metric | Source | Target |
| --- | --- | --- | --- |
| KPI-01 | Test users who say correctly what a draft will create | Usability test (FR-63-24) | 4 of 5 after (baseline in phase 1) |
| KPI-02 | Median time from opening step 8 to Add plan | Front-end timing | 30% less than the baseline |
| KPI-03 | Should items kept after their details or item were opened | Front-end events | At least 60% |
| KPI-04 | Plans reaching step 8 with at least one Must item | Rule runs | Baseline in phase 1; falls as BRDs 56 to 62 land |
| KPI-05 | Plans undone within 10 minutes | Undo records | Baseline; falls by 30% |
| KPI-06 | Test rating "I felt sure about what I added" (1 to 5) | Usability test | 4 or more |
| KPI-07 | Add calls refused by the server after the page allowed them | Server logs | Under 1% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

- The rule check can build `creates` and `changes` from the draft without writing (BR-63-14).
- Most fixes are one value or one item away, so fix in place covers many items.
- Users who leave after adding sometimes regret it within a day (FR-63-20).

### 12.2 Constraints

- Rule levels and the all-or-nothing add stay as they are.
- AI requests count against the session limit; the arrival review uses one (FR-63-11).

### 12.3 Dependencies

- BRD 53 (eight-step stepper names; Add plan; Plan added), BRD 59 (No helper yet), BRD 60 (complex step change),
  BRD 61 (date problems), BRD 62 (Fuller weeks, Make it fit).
- PlanRuleService for D-63-3; the add service for D-63-2 and FR-63-22.

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Accept all becomes a reflex, like the per-rule tick | Medium | Medium | KPI-03; items stay readable under Kept as is |
| R-02 | The arrival AI review spends requests users did not ask for | Medium | Low | Runs once; shows the request count; off when AI is off (Q-63-5) |
| R-03 | Moving helper checks to the server refuses plans the page used to allow | Low | Medium | Same checks and levels; tests with old drafts |
| R-04 | A 24-hour Undo archives work the user forgot they had used | Low | Medium | Only when nothing added has changed; says what it archives |
| R-05 | `creates` differs from what the add really does | Low | High | Built by the same code path; tested together |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-63-1 | Who is the named product owner? | Needed before sign-off |
| Q-63-2 | D-63-1: one list for rule and AI items, grouped by place, rule numbers in details? | Yes |
| Q-63-3 | D-63-2: consent per item, with Accept all? | Yes |
| Q-63-4 | D-63-3: move helper and risk field checks into the server rules (R-06, R-03)? | Yes, same levels |
| Q-63-5 | Run the AI review once on arrival, or only when asked? | Once on arrival when AI is on |
| Q-63-6 | D-63-4: how long should Undo last after leaving the page? | 24 hours, while nothing has changed |
| Q-63-7 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's step 8 (FR-63-24); heading, goal cards, creates and changes (FR-63-01 to 04); API creates/changes (FR-63-16); Add plan name and reason, add errors, nothing new (FR-63-13 to 15); re-checking (FR-63-12) | Baseline, then a clear picture of what is added |
| 2 | One list, all clear, fix in place, open the item, Ideas actions (FR-63-05 to 08, 10); consent per item (FR-63-09, 18); AI review in the list (FR-63-11); helpers on the server (FR-63-17) | One honest list that is quick to clear |
| 3 | Plan added, lasting Undo, coach dream (FR-63-19 to 22); phone (FR-63-23); second test; UAT, Khmer, docs, CHANGELOG (FR-63-24, 25) | A safe finish, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
