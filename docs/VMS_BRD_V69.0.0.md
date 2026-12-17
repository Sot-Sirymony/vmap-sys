# BRD – Dream conversion: close the remaining gaps (V69)

Dec 17, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Dream conversion gaps** |
| Version | 69.0.0 – Draft |
| Date | 17 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – Sirymony Sot |
| Parent documents | [Dream conversion system – BRD](Steven%20K%20Scott/Dream%20conversion%20system%20–%20BRD.md) (FR-01 to FR-18, BR-01 to BR-10, NFR-01 to NFR-09, BO-1 to BO-5), [BRD 66](VMS_BRD_V66.0.0.md), [BRD 67](VMS_BRD_V67.0.0.md) (GW-FR-14, D-67-4), [BRD 68](VMS_BRD_V68.0.0.md) (GM-FR-04, GM-FR-05, GM-FR-11), BRD 34 (D-34-11, D-34-12), AI settings help lines (AI-NFR-09) |
| Approvers | Sponsor, Product owner, Content and legal advisor, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 69.0.0 | First draft. Reviews the Dream conversion BRD against the system as built in V66 (`c42389a`) and the gaps already planned in V67 and V68, and fills what is still missing. Keeps D-66-1: nothing is removed or merged | BA |

## 2. Executive summary

V66 built most of the Dream conversion BRD: the current dream, goals and ordered steps, a backup path on each step that
can be switched to, the 18-statement full chain check with the focus chain and a 30-day retake, Chain Plans, the
Criticism Log, Setbacks & Attempts (persistence), the Passion Check, the launch stage and the weekly summary. V68
already plans the gap ↔ partner links and closing a gap (FR-07, FR-08).

**Of 18 functional requirements, 10 are met, 6 are partly met and 2 are already planned in V68. Of 10 business rules, 7 are met, 1 is partly met and 2 conflict on purpose.** The objectives cannot be
measured yet.

What is still missing sits mostly around the **chains**, which the BRD treats as the heart of the product:

- **No progress on chains.** BR-05 measures progress as the first score minus the latest, and BO-2 aims for a 3-point
  drop in 90 days. The system shows only the latest take.
- **No "not therapy" line and no help link** on the chain check, which the BRD makes a constraint (R-05, Q-66-5).
- **Chain Plans have no guided prompts.** They are four empty boxes, and the **weekly action** is one field with no
  week, no tick and no history.
- **The weekly review does not show chain scores** (FR-13).
- **Today does not put the next dream step first** (FR-09 AC). Only the Daily Log does.
- **The request template has no "next step"** (FR-10).
- **Criticism has "the change I will make" but not whether it was made** (secondary metric).
- **Engine use per month** (BO-4) is not counted, and the seven-engine list is still open (Q-66-2).

V69 adds no new user page and a few additive migrations, and adds a Dream conversion section to the Growth metrics
report.

## 3. Business objectives

BO-1 to BO-5 of the Dream conversion BRD apply unchanged. V69 adds:

| ID | Objective | Target | Measured by |
| --- | --- | --- | --- |
| BO-69-1 | Every Dream conversion objective is measurable | BO-1 to BO-5 on the Growth metrics report | The report (DC-FR-10) |
| BO-69-2 | Users see chains weakening, not just scores | Change since the first full check shown on every chain | DC-FR-01 |
| BO-69-3 | No loss of data or features | 0 records removed or changed by V69 migrations | Migration review, route test |

## 4. Gap analysis

Status: **Met**, **Partly**, **Missing**, **Conflicts** (built differently on purpose), or **Planned** (covered by
V67 or V68).

### 4.1 Functional requirements

| BRD | Requirement (short) | Status | What the system has | Gap | Fix |
| --- | --- | --- | --- | --- | --- |
| FR-01 | One dream as a vision: what, why, date; why required | Met | Dreams; "why it matters" required before Idea (GS-FR-03); current dream at the top of the dashboard | – | – |
| FR-02 | Dream → goals → ordered steps | Met | Goals with order (V58), steps with sequence | – | – |
| FR-03 | At least one backup path per step, switchable | Met | Backup path, switch sign, path in use (GS-FR-06) | One path per step, where the BRD's data model allows many (D-69-6) | – |
| FR-04 | Six chains, 3 questions each, 1–10; 30-day retake | **Partly** | Full chain check (GS-FR-24) | BR-05 progress (first − latest) not shown; no "not therapy" line or help link (constraint, R-05) | DC-FR-01, DC-FR-02 |
| FR-05 | Chain-cutting plan, focus chain first, with prompts, one action per week, counter-statement | **Partly** | Chain Plans: focus chain first, belief, counter-statement, one action field, linked inner blockers (GS-FR-25) | No guided prompts; the action has no week, no done tick, no history | DC-FR-03, DC-FR-04 |
| FR-06 | Criticism log: said, by whom, useful part, change | **Partly** | Criticism Log (GS-FR-26) | No way to mark the change as made | DC-FR-08 |
| FR-07 | Skills per goal with who or what supplies them | Planned | Goal gaps with source (GS-FR-20) | Source as partner or helper | V68 GM-FR-04 |
| FR-08 | Resources per goal linked to a partner with status | Planned | RESOURCE gaps; partner stages | Link to a partner, gap status | V68 GM-FR-04, 05, 06 |
| FR-09 | Daily priority planner: top dream step first, mark done | **Partly** | Daily Log top dream step (GS-FR-12) | AC: "Today's plan … the next open dream step is listed first, above other tasks". Today does not | DC-FR-05 |
| FR-10 | Request: who, ask, their benefit, my proof, the next step | **Partly** | Requests: audience, request, benefit, their loss, my proof, result, follow-up date | No "next step" | DC-FR-06 |
| FR-11 | Persistence log: attempt, result, lesson, next try | Met | Setbacks & Attempts (GS-FR-23) | – | – |
| FR-12 | Weekly passion check; two low weeks flagged | Met | Passion Check (GS-FR-27) | – | – |
| FR-13 | Weekly review: steps done %, chain scores, engine activity, passion, focus next week | **Partly** | GS-FR-30: planned steps done %, engines, passion, next week's focus | No chain scores | DC-FR-07 |
| FR-14 | Launch dashboard, launch pad to orbit by % of goals done | Met | Launch stage (BR-09 of V66, same bands) | – | – |
| FR-15 | Private by default | Met | GS-FR-01, GS-NFR-03 | – | – |
| FR-16 | Weekly time check of hours on dream steps | Met | Minutes on the dream in the Daily Log and the weekly summary | Shown in minutes; the BRD says hours (DC-FR-07 shows both) | DC-FR-07 |
| FR-17 | Export to CSV and PDF | Met | GS-FR-33 | – | – |
| FR-18 | Reminders for the daily step and weekly review | Met | Morning (Daily Log, which holds the top dream step) and Sunday reminders (GS-FR-34) | – | – |

### 4.2 Business rules

| Rule | Status | Note | Fix |
| --- | --- | --- | --- |
| BR-01 One active dream | **Conflicts** | Many dreams; one current dream (D-66-3) | – (D-69-7) |
| BR-02 Goals link to the active dream | **Conflicts** | Goals link to their own dream; summaries read the current dream | – (D-69-7) |
| BR-03 Chain score = rounded average of three | Met | `GrowthRulesTest` | – |
| BR-04 Highest = focus chain; ties to the lower number | Met | – | – |
| BR-05 Retake after 30 days; progress = first − latest | **Partly** | Retake met; progress missing | DC-FR-01 |
| BR-06 Weekly step completion = done ÷ planned | Met | Planned steps done % (V66) | – |
| BR-07 Launch bands | Met | 0–24, 25–49, 50–74, 75–99, 100 | – |
| BR-08 Gap with no source or partner flagged | Met | V68 adds partner and helper as sources | – |
| BR-09 Two low passion checks → prompt | Met | – | – |
| BR-10 Weekly review Mon–Sun, unlocks Sunday | Met | Sunday fields (D-66-12) | – |

### 4.3 Objectives, non-functional and other

| Item | Status | Gap | Fix |
| --- | --- | --- | --- |
| BO-1 to BO-5 | **Missing** | Not measured | DC-FR-10 |
| BO-4 Engines per month | **Missing** | Engines are counted per week only | DC-FR-09 |
| NFR-02 Vision map ≤ 30 min, daily planner ≤ 5 min | **Partly** | Daily Log time is stored (routine seconds); vision map time is not | DC-FR-10 |
| NFR-09 Tone approved by the content advisor | Process | All V66–V69 prompts listed in the km-review files; content sign-off pending | – |
| Constraint "Not therapy" + professional help | **Missing** | AI crisis replies show the admin's help lines (AI-NFR-09); the chain and profile checks show nothing | DC-FR-02 |
| Open question: the seven engines | Open | V66 counts five (Q-66-2) | Q-69-1 |
| Secondary: backup paths used, criticism with a change made, partners Agreed, users per launch stage | **Missing** | – | DC-FR-08, DC-FR-10 |

## 5. Scope

### 5.1 In scope

DC-FR-01 to DC-FR-10 (section 7), their migrations (section 9) and Khmer drafts for every new string.

### 5.2 Out of scope

- Removing or merging anything (D-66-1); limiting users to one dream (D-69-7).
- Gap links and gap status (V68 GM-FR-04 to 06). The Growth metrics report itself (V67 GW-FR-14).
- Several backup paths per step (D-69-6).
- Writing the final chain statements and prompts (content advisor, Q-66-1).
- Any analysis of answers by AI. Chain answers and plans stay private and outside the AI context (D-34-12).

## 6. Decisions (proposed)

| ID | Decision | Why |
| --- | --- | --- |
| D-69-1 | **Chain progress = first full check − latest full check**, per chain (BR-05). A drop is shown as progress ("Fear of failure: 8 → 5, down 3"), a rise is shown kindly ("up 2, worth a look in your plan"). Progress also shows against the previous take. The quick check is not counted | BR-05, R-04 |
| D-69-2 | **Help line on the checks.** The chain check, the Chain Plans page and the profile assessment carry the line "This is a planning tool, not therapy." When any chain scores **9 or 10**, the result also shows the **help lines** the admin sets in AI settings for crisis replies (`ai_settings.help_lines`, AI-NFR-09), returned with the check result so a user never needs AI settings access. If none is set, a default line is shown ("If you feel overwhelmed, talk to someone you trust or a local health service."). Nothing is sent or stored about it | R-05, NFR-09; one message to maintain |
| D-69-3 | **Guided prompts are reference content**, three per chain (one for the belief, one for the counter-statement, one for the action), with one example each, in original wording, marked pending content review. Stored with the chain statements in `growthContent`, not in the database | FR-05; same review path as Q-66-1 |
| D-69-4 | **One weekly action per chain per week.** A new table holds each week's action (week, text, done). The existing `chain_plans.week_action` stays and becomes the current week's action when the week matches; on the first V69 visit it is copied into the current week. Earlier weeks stay as history | FR-05 "one action per week"; no data lost |
| D-69-5 | **Today shows the next dream step first:** a "Next dream step" card at the top of Today's plan, the same suggestion the Daily Log makes (GS-FR-12). Done there marks the step done. When the Daily Log already holds a chosen top step for today, Today shows that one | FR-09 AC; one suggestion rule |
| D-69-6 | One backup path per step is enough for FR-03 ("at least one"). Several paths per step are left out | Keeps the step form simple |
| D-69-7 | BR-01 and BR-02 stay met through the current dream (D-66-3) | D-66-1 |
| D-69-8 | **Engines per month** = the distinct engines used in a calendar month (V66's five signals). BO-4 counts users with 3 or more. The engine list stays at five until Q-69-1 is answered | BO-4 |

## 7. Functional requirements

| ID | Requirement | Source | Priority |
| --- | --- | --- | --- |
| DC-FR-01 | After a full chain check (and on the Chain Assessment and Chain Plans pages), each chain shows its **change since the first full check** and **since the last one** (D-69-1). A small line per chain shows the history of full-check scores. With one take only, it reads "Your first check. Your next one opens on {date}." | FR-04, BR-05 | Must |
| DC-FR-02 | The help line and support message (D-69-2) on the full chain check, the quick check result, Chain Plans and the profile assessment | Constraint, R-05 | Must |
| DC-FR-03 | Chain Plans shows the three guided prompts of each chain (D-69-3) above its fields, with **Show an example** for each. The focus chain's plan opens first (unchanged) | FR-05 | Must |
| DC-FR-04 | Each chain plan shows **This week's action** (week of {date}) with a **Done** tick, and **Earlier weeks** (week, action, done or not). A new week starts with an empty action and the line "Last week: {action}" (D-69-4). A done weekly action counts as an activity for that chain in the weekly summary | FR-05 | Must |
| DC-FR-05 | Today's plan begins with **Next dream step** (D-69-5): the step, its goal and dream, **Done**, and **Choose another**. Hidden when there is no current dream (with a link to choose one) or no open step | FR-09 | Must |
| DC-FR-06 | Requests gain **The next step** ("If they say yes, what happens next?"), optional, shown in the message preview after the request | FR-10 | Should |
| DC-FR-07 | The weekly summary gains **Chains**: the latest full-check score of each chain with the change since the first check, the focus chain marked, and this week's chain actions done ("{done} of {count}"). Time on the dream shows hours and minutes ("2 h 15 min") | FR-13, FR-16 | Must |
| DC-FR-08 | A criticism entry gains **I made this change** (a tick with its date). The weekly summary counts criticism entries with a change made | FR-06, secondary metric | Should |
| DC-FR-09 | The monthly summary shows **Engines used this month: {n} of 5**, naming each one used (D-69-8) | BO-4 | Should |
| DC-FR-10 | The Growth metrics report (V67 GW-FR-14) gains a **Dream conversion** section: BO-1 % of new users with a dream, a goal, a step and a backup path within 7 days of sign-up; BO-2 average change in the focus chain between the first full check and the latest one taken 60–120 days later (users with both); BO-3 average weekly planned-step completion; BO-4 % of active users with 3+ engines in the month; BO-5 90-day retention (shared); NFR-02 median days and the median of (first step saved − dream created) in minutes, for vision maps made in one sitting; secondary: steps on the backup path, criticism entries with a change made, partners Agreed (V68 history), users per launch stage. Same rules as D-67-4 | BO-1 to BO-5, NFR-02 | Should |

## 8. Business rules

| ID | Rule |
| --- | --- |
| BR-69-1 | Chain progress uses full checks only; it needs at least two takes |
| BR-69-2 | The support message shows when any chain in the result scores 9 or more; it is shown, never logged, never sent to AI |
| BR-69-3 | One weekly action row per user, chain and week (unique). Week = the Monday in the user's time zone |
| BR-69-4 | Today's Next dream step and the Daily Log's top dream step for the same day are the same step |
| BR-69-5 | V69 migrations only add tables, columns, enum values and reference rows (as BR-66-1) |

## 9. Data changes (migrations)

All additive (BR-69-5). Numbers follow V68's V145–V149.

| Migration | Change |
| --- | --- |
| V150__chain_week_actions.sql | Table `chain_week_actions` (user, chain_key, week_start, action_text, done_at), unique `(user_id, chain_key, week_start)` |
| V151__request_next_step.sql | `communication_messages.next_step` |
| V152__criticism_change_made.sql | `criticism_entries.change_made_on` (nullable date) |

Chain progress, the help line, the prompts, Today's card and the summaries read existing tables or reference content.

## 10. Non-functional requirements

| ID | Requirement |
| --- | --- |
| DC-NFR-01 | Today still loads in under 2 s on 4G with the Next dream step card (NFR-01) |
| DC-NFR-02 | Weekly chain actions, chain progress and the help line follow GS-NFR-03: owner only, no coach, no AI |
| DC-NFR-03 | The score history line has a text alternative ("Fear of failure: 8, 7, 5") (WCAG 2.1 AA) |
| DC-NFR-04 | Every prompt, example and message is listed in `docs/km-review-v69.csv` and in the content advisor's review list (NFR-09) |
| DC-NFR-05 | Account export and deletion include the new table and columns |

## 11. Acceptance criteria (automated tests)

| Test | Given | When | Then |
| --- | --- | --- | --- |
| AC-69-01 | First full check: fear 8; latest (35 days later): fear 5 | Open Chain Assessment | "Fear of failure 8 → 5, down 3" |
| AC-69-02 | One full check only | Open Chain Assessment | "Your first check" and the retake date |
| AC-69-03 | A result with one chain at 9 and help lines set in AI settings | Submit the full check | "Not therapy" line and the help lines shown; nothing stored about it |
| AC-69-04 | All chains 8 or lower | Submit | "Not therapy" line only |
| AC-69-05 | Focus chain is chain 2 | Open Chain Plans | Chain 2 first, with three prompts and Show an example |
| AC-69-06 | `week_action` "Ask for feedback" saved before V69 | First visit to Chain Plans this week | It shows as this week's action |
| AC-69-07 | Last week's action not done | Open Chain Plans in a new week | This week's action empty; "Last week: …"; last week in Earlier weeks, not done |
| AC-69-08 | Current dream with open steps planned this week | Open Today | Next dream step first, the same step as the Daily Log suggestion |
| AC-69-09 | Daily Log top step chosen as step B | Open Today | Step B shown |
| AC-69-10 | No current dream | Open Today | No card; a link to choose a current dream |
| AC-69-11 | A request with The next step | Open the preview | The next step after the request |
| AC-69-12 | Two weekly chain actions, one done | Open the weekly summary | Chains section with scores, changes and "1 of 2" |
| AC-69-13 | 135 minutes on the dream this week | Open the weekly summary | "2 h 15 min" |
| AC-69-14 | Criticism entry ticked I made this change | Open the weekly summary | Counted as a change made |
| AC-69-15 | Engines used in the month: productivity, partnering, time | Open the Monthly Review | "3 of 5" naming the three |
| AC-69-16 | User B's chain week action | User A ticks it by id | 404 |
| AC-69-17 | 12 users with known data | Open Growth metrics → Dream conversion | BO-1 to BO-5 match; no names |

## 12. Implementation phases

| Phase | Content | Requirements |
| --- | --- | --- |
| 1 – Must | V150; chain progress, help line, guided prompts, weekly chain actions, Next dream step on Today, chains in the weekly summary | DC-FR-01, 02, 03, 04, 05, 07 |
| 2 – Should | V151, V152; request next step, criticism change made, engines per month | DC-FR-06, 08, 09 |
| 3 – Should | Dream conversion figures on Growth metrics (after V67 phase 3 and V68 GM-FR-07) | DC-FR-10 |

Each phase ends with `mvn verify` (line ≥ 94 %, branch ≥ 75 %), the full frontend suite with `--testTimeout=20000`, the
build, and the Sonar new-code gate. Phases 1 and 2 do not depend on V67 or V68.

### 12.1 How V67, V68 and V69 fit together

| Shared piece | Defined in | Used by |
| --- | --- | --- |
| Growth metrics report, anonymous figures, 10-user floor | V67 GW-FR-14, D-67-4 | V68 GM-FR-11, V69 DC-FR-10 |
| 12-week dashboard chart | V67 GW-FR-12 | V68 GM-FR-09 |
| Reminder hours | V67 GW-FR-13 | V68 GM-FR-12 |
| Partner status history | V68 GM-FR-07 | V69 DC-FR-10 (partners Agreed) |
| Gap links and status | V68 GM-FR-04 to 06 | Dream conversion FR-07, FR-08 |

Suggested build order: V67 phase 1, V68 phase 1, V69 phase 1, then the phase 2s, then the three phase 3s together.

## 13. Risks

| ID | Risk | Mitigation |
| --- | --- | --- |
| R-69-1 | A rising chain score discourages users (R-04) | Kind wording for rises, focus on one chain, progress shown against the first take |
| R-69-2 | The 9-or-10 rule shows the help line too often or too rarely | Content advisor reviews the rule and wording (Q-69-2); the line is calm and never blocks the page |
| R-69-3 | Two places suggest the dream step (Today, Daily Log) and disagree | One rule and the same chosen step (BR-69-4) |
| R-69-4 | Guided prompts ship before review (R-66-3) | Marked "Pending content review"; content sign-off before public launch |

## 14. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-69-1 | The seven booster engines: which two are missing from the five counted (Q-66-2)? Is passion one of them? | Keep five until the content advisor confirms; passion stays a separate check |
| Q-69-2 | Is "any chain at 9 or 10" the right trigger for the support message? | Yes for now; the content advisor confirms |
| Q-69-3 | Should Today's Next dream step also appear in the morning reminder email? | Yes, as one line, when the morning reminder is on |
| Q-69-4 | Should a done weekly chain action count as an engine? | No; it shows in the Chains section only |

## Sign-off

| Name | Role | Decision | Date |
| --- | --- | --- | --- |
| | Sponsor | | |
| | Product owner | | |
| | Content and legal advisor | | |
| | Khmer reviewer | | |
