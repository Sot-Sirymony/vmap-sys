# BRD – Dream conversion: close the remaining gaps (V69)

Dec 17, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Dream conversion gaps** |
| Version | 69.0.1 – Draft (UX review) |
| Date | 17 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – Sirymony Sot |
| Parent documents | [Dream conversion system – BRD](Steven%20K%20Scott/Dream%20conversion%20system%20–%20BRD.md) (FR-01 to FR-18, BR-01 to BR-10, NFR-01 to NFR-09, BO-1 to BO-5), [BRD 66](VMS_BRD_V66.0.0.md), [BRD 67](VMS_BRD_V67.0.0.md) (section 5.3, GW-FR-14, GW-FR-15, GW-FR-17, BR-67-6, D-67-4), [BRD 68](VMS_BRD_V68.0.0.md) (GM-FR-04 to GM-FR-07, GM-FR-11), BRD 34 (D-34-11, D-34-12), AI settings help lines (AI-NFR-09) |
| Related | [UX review of V67–V69](VMS_BRD_V67-V69_UX_REVIEW.md) |
| Approvers | Sponsor, Product owner, Content and legal advisor, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 69.0.0 | First draft. Reviews the Dream conversion BRD against the system as built in V66 (`c42389a`) and the gaps already planned in V67 and V68, and fills what is still missing. Keeps D-66-1: nothing is removed or merged | BA |
| 69.0.1 | UX review. Uses the shared terms and screen rules of V67 section 5.3. Fixes a conflict: the support box was triggered by a chain score of 9 or 10 on the Quick check, which only goes to 5; it now shows on the Full check result only (D-69-2). Chain change wording says plainly that lower is better. One name, **Next dream step**, on Today and in the Daily Log, with a fallback when no step is planned this week (D-69-9), defined **Choose another** and **Done**, and empty states instead of a hidden card. Guided prompts become field hints. **Use again** for last week's chain action. The vision map time figure (NFR-02) is rewritten so it can be computed. Every requirement now has an acceptance test (section 11). Section 12.1 lists every shared piece across V67–V69 | BA |

## 2. Executive summary

V66 built most of the Dream conversion BRD: the current dream, goals and ordered steps, a backup path on each step that
can be switched to, the 18-statement Full check with the focus chain and a 30-day retake, Chain Plans, the Criticism
Log, Setbacks & Attempts (persistence), the Passion Check, the launch stage and the weekly summary. V68 already plans
the gap sources and closing a gap (FR-07, FR-08).

**Of 18 functional requirements, 10 are met, 6 are partly met and 2 are already planned in V68. Of 10 business rules,
7 are met, 1 is partly met and 2 conflict on purpose.** The objectives cannot be measured yet.

What is still missing sits mostly around the **chains**, which the BRD treats as the heart of the product:

- **No progress on chains.** BR-05 measures progress as the first score minus the latest, and BO-2 aims for a 3-point
  drop in 90 days. The system shows only the latest take.
- **No "not therapy" line and no support message** on the checks, which the BRD makes a constraint (R-05, Q-66-5).
- **Chain Plans have no guided prompts.** They are empty boxes, and the **weekly action** is one field with no week,
  no tick and no history.
- **The weekly summary does not show chain scores** (FR-13).
- **Today does not put the Next dream step first** (FR-09 AC). Only the Daily Log shows it.
- **The request has no "next step"** (FR-10).
- **Criticism has "the change I will make" but not whether it was made** (secondary metric).
- **Engine use per month** (BO-4) is not counted, and the seven-engine list is still open (Q-66-2).

V69 adds no new page and a few additive migrations, and adds a Dream conversion section to Growth metrics.

## 3. Business objectives

BO-1 to BO-5 of the Dream conversion BRD apply unchanged. V69 adds:

| ID | Objective | Target | Measured by |
| --- | --- | --- | --- |
| BO-69-1 | Every Dream conversion objective is measurable | BO-1 to BO-5 on Growth metrics | The report (DC-FR-10) |
| BO-69-2 | Users see chains weakening, not just scores | The change since the first Full check shown on every chain | DC-FR-01 |
| BO-69-3 | No loss of data or features | 0 records removed or changed by V69 migrations | Migration review, route test |
| BO-69-4 | The day starts with the dream | The Next dream step is the first item on Today for every user with a current dream | DC-FR-05 |

## 4. Gap analysis

Status: **Met**, **Partly**, **Missing**, **Conflicts** (built differently on purpose), or **Planned** (covered by
V67 or V68).

### 4.1 Functional requirements

| BRD | Requirement (short) | Status | What the system has | Gap | Fix |
| --- | --- | --- | --- | --- | --- |
| FR-01 | One dream as a vision: what, why, date; why required | Met | Dreams; "why it matters" required before Idea (GS-FR-03); current dream at the top of the dashboard | – | – |
| FR-02 | Dream → goals → ordered steps | Met | Goals with order (V58), steps with sequence | – | – |
| FR-03 | At least one backup path per step, switchable | Met | Backup path, switch sign, path in use (GS-FR-06) | One path per step, where the BRD's data model allows many (D-69-6) | – |
| FR-04 | Six chains, 3 questions each, 1–10; 30-day retake | **Partly** | Full check (GS-FR-24) | BR-05 progress (first − latest) not shown; no "not therapy" line or support message (constraint, R-05) | DC-FR-01, DC-FR-02 |
| FR-05 | Chain-cutting plan, focus chain first, with prompts, one action per week, counter-statement | **Partly** | Chain Plans: focus chain first, belief, counter-statement, one action field, linked inner blockers (GS-FR-25) | No guided prompts; the action has no week, no done tick, no history | DC-FR-03, DC-FR-04 |
| FR-06 | Criticism log: said, by whom, useful part, change | **Partly** | Criticism Log (GS-FR-26) | No way to mark the change as made | DC-FR-08 |
| FR-07 | Skills per goal with who or what supplies them | Planned | Goal gaps with a source (GS-FR-20) | Source as a partner or helper | V68 GM-FR-04 |
| FR-08 | Resources per goal linked to a partner with status | Planned | Resource gaps; partner stages | Partner as source, closing a gap, resource type | V68 GM-FR-04, 05, 06 |
| FR-09 | Daily priority planner: top dream step first, mark done | **Partly** | Next dream step in the Daily Log (GS-FR-12) | AC: "Today's plan … the next open dream step is listed first, above other tasks". Today does not | DC-FR-05 |
| FR-10 | Request: who, ask, their benefit, my proof, the next step | **Partly** | Requests: audience, request, benefit, their loss, my proof, result, follow-up date | No "next step" | DC-FR-06 |
| FR-11 | Persistence log: attempt, result, lesson, next try | Met | Setbacks & Attempts (GS-FR-23) | – | – |
| FR-12 | Weekly passion check; two low weeks flagged | Met | Passion Check (GS-FR-27) | – | – |
| FR-13 | Weekly review: steps done %, chain scores, engine activity, passion, focus next week | **Partly** | GS-FR-30: Steps done %, engines, passion, next week's focus | No chain scores | DC-FR-07 |
| FR-14 | Launch dashboard, launch pad to orbit by % of goals done | Met | Launch stage (BR-09 of V66, same bands) | – | – |
| FR-15 | Private by default | Met | GS-FR-01, GS-NFR-03 | – | – |
| FR-16 | Weekly time check of hours on dream steps | Met | Minutes on the dream in the Daily Log and the weekly summary | Shown in minutes; the BRD says hours | DC-FR-07 (UX-04: "2 h 15 min") |
| FR-17 | Export to CSV and PDF | Met | GS-FR-33 | – | – |
| FR-18 | Reminders for the daily step and weekly review | Met | Morning reminder (Daily Log, which holds the Next dream step) and Sunday reminder (GS-FR-34). With Hide the wisdom tools on, the morning reminder links to Today, which also shows it (V67 GW-FR-15) | – | – |

### 4.2 Business rules

| Rule | Status | Note | Fix |
| --- | --- | --- | --- |
| BR-01 One active dream | **Conflicts** | Many dreams; one current dream (D-66-3) | – (D-69-7) |
| BR-02 Goals link to the active dream | **Conflicts** | Goals link to their own dream; summaries read the current dream | – (D-69-7) |
| BR-03 Chain score = rounded average of three | Met | `GrowthRulesTest` | – |
| BR-04 Highest = focus chain; ties to the lower number | Met | – | – |
| BR-05 Retake after 30 days; progress = first − latest | **Partly** | Retake met; progress missing | DC-FR-01 |
| BR-06 Weekly step completion = done ÷ planned | Met | Steps done % (V66) | – |
| BR-07 Launch bands | Met | 0–24, 25–49, 50–74, 75–99, 100 | – |
| BR-08 Gap with no source or partner flagged | Met | V68 adds a partner or helper as a source | – |
| BR-09 Two low passion checks → prompt | Met | – | – |
| BR-10 Weekly review Mon–Sun, unlocks Sunday | Met | Sunday fields (D-66-12) | – |

### 4.3 Objectives, non-functional and other

| Item | Status | Gap | Fix |
| --- | --- | --- | --- |
| BO-1 to BO-5 | **Missing** | Not measured | DC-FR-10 |
| BO-4 Engines per month | **Missing** | Engines are counted per week only | DC-FR-09 |
| NFR-02 Vision map ≤ 30 min, daily planner ≤ 5 min | **Partly** | Daily Log time is stored (routine seconds); vision map time is not | DC-FR-10 |
| NFR-09 Tone approved by the content advisor | Process | All V66–V69 prompts listed in the km-review files; content sign-off pending | – |
| Constraint "Not therapy" + professional help | **Missing** | AI crisis replies show the admin's help lines (AI-NFR-09); the checks show nothing | DC-FR-02 |
| Open question: the seven engines | Open | V66 counts five (Q-66-2) | Q-69-1 |
| Secondary: backup paths used, criticism with a change made, partners Agreed, users per launch stage | **Missing** | – | DC-FR-08, DC-FR-10 |

## 5. Scope

### 5.1 In scope

DC-FR-01 to DC-FR-10 (section 7), their migrations (section 9) and Khmer drafts for every new string. The terms and
screen rules UX-01 to UX-07 of [V67 section 5.3](VMS_BRD_V67.0.0.md) apply to every requirement here.

### 5.2 Out of scope

- Removing or merging anything (D-66-1); limiting users to one dream (D-69-7).
- Gap sources and closing gaps (V68 GM-FR-04 to 06). Growth metrics itself (V67 GW-FR-14). The weekly summary groups
  (V67 GW-FR-17).
- Several backup paths per step (D-69-6).
- Writing the final chain statements and prompts (content advisor, Q-66-1).
- Any analysis of answers by AI. Chain answers and plans stay private and outside the AI context (D-34-12).

## 6. Decisions (proposed)

| ID | Decision | Why |
| --- | --- | --- |
| D-69-1 | **Chain change = first Full check − latest Full check**, per chain (BR-05). A high score means the chain holds you back, so the wording says plainly that lower is better: a drop reads "{n} points lower. This chain is losing its hold."; a rise reads kindly "{n} points higher. Worth a look in your plan." The change since the last take is shown by the score history line, not as a second number. The Quick check is never used | BR-05, R-04; one number per chain |
| D-69-2 | **Not-therapy line and support box.** The **Not-therapy line** ("This is a planning tool, not therapy.") is shown on the Full check, the Quick check, Chain Plans and the Profile Assessment. The **Support box** is shown on the Full check result only, when any chain scores 9 or 10. It shows the help lines the admin sets in AI settings for crisis replies (`ai_settings.help_lines`, AI-NFR-09), returned with the check result so a user never needs AI settings access. If none is set, it shows "If you feel overwhelmed, talk to someone you trust or a local health service." Nothing about it is stored, logged or sent to AI. The Quick check (scale 1–5) and the Profile Assessment have no chain score of 9 or 10, so they show the line only | R-05, NFR-09; one message to maintain; fixes the 1–5 conflict |
| D-69-3 | **Guided prompts are reference content**: one prompt and one example for each chain plan field (Limiting belief, Counter-statement, This week's action), per chain, in original wording, marked pending content review. Stored with the chain statements in `growthContent`, not in the database | FR-05; same review path as Q-66-1 |
| D-69-4 | **One action per chain per week.** A new table holds each week's action (week, text, done). On the first time Chain Plans is opened after release, a non-empty `chain_plans.week_action` is copied into the current week (once). From then on the action field edits the current week's row, and `week_action` is kept equal to it for older readers. Earlier weeks stay as history | FR-05 "one action per week"; no data lost |
| D-69-5 | **Today shows the Next dream step first**: a card at the top of Today, above Today's top 3. It is the same step as in the Daily Log (BR-69-4) and never one of the top 3 (BR-67-6). It stays when Hide the wisdom tools is on | FR-09 AC; one suggestion rule |
| D-69-6 | One backup path per step is enough for FR-03 ("at least one"). Several paths per step are left out | Keeps the step form simple |
| D-69-7 | BR-01 and BR-02 stay met through the current dream (D-66-3) | D-66-1 |
| D-69-8 | **Engines per month** = the distinct engines used in a month (V66's five signals). BO-4 counts users with 3 or more. The engine list stays at five until Q-69-1 is answered; screens say "{n} of {total}", never a fixed 5 | BO-4; no rewording when the list grows |
| D-69-9 | **Next dream step rule** (extends GS-FR-12, used on Today and in the Daily Log): the first open step of the current dream that is planned for this week, in goal order then step order. If none is planned this week, the first open step in the same order, with the note "Not planned for this week". A step the user picks with **Choose another** wins for the rest of the day | Today never shows an empty card while open steps exist |

## 7. Functional requirements

Each requirement follows the screen rules UX-01 to UX-07 (V67 section 5.3).

| ID | Requirement | Source | Priority |
| --- | --- | --- | --- |
| DC-FR-01 | **Chain change** (D-69-1). After a Full check, on Chain Assessment and on each chain card in Chain Plans, each chain shows its latest score and its change since the first Full check: lower: "{chain}: {first} → {latest} · {n} points lower. This chain is losing its hold."; higher: "{chain}: {first} → {latest} · {n} points higher. Worth a look in your plan."; same: "{chain}: {latest} · Same as your first check." Under it, a history line lists every Full check score, oldest first ("8 · 7 · 5"). With one take only: "Your first check. Your next one opens on {date}." | FR-04, BR-05 | Must |
| DC-FR-02 | **Not-therapy line and support box** (D-69-2). The line sits at the bottom of the Full check, the Quick check, Chain Plans and the Profile Assessment, in small calm text. The support box appears on the Full check result above the chain scores, never blocks the page and has a **Close** button | Constraint, R-05 | Must |
| DC-FR-03 | **Guided prompts** (D-69-3). In each chain plan, each field shows its prompt as hint text under the label, and a **Show an example** link that opens the example under the field (**Hide example** closes it). The focus chain's plan opens first (unchanged) | FR-05 | Must |
| DC-FR-04 | **This week's action** (D-69-4). Each chain plan shows **This week's action (Week of {date})** with a text box and a **Done** tick. Below it a folded **Earlier weeks ({n})** lists week, action and "Done" or "Not done". In a new week the box is empty, with the hint "Last week: {action}" and a **Use again** button that copies it in. A Done action counts in the weekly summary's Chains line (DC-FR-07) | FR-05 | Must |
| DC-FR-05 | **Next dream step on Today** (D-69-5, D-69-9). The card shows the step, its goal and dream, **Done** and **Choose another**. **Choose another** opens the list of the current dream's open steps in goal and step order; the step picked becomes today's Next dream step on Today and in the Daily Log. **Done** marks the step done as the Daily Log does (GS-FR-12), with Undo, and the card moves to the next step by the rule. Empty states: no current dream: "Choose your current dream to see your next step." with a link to Dreams; every step done: "Every step of {dream} is done. Add the next step." with a link to the dream | FR-09 | Must |
| DC-FR-06 | **The next step on requests.** Requests gain **The next step (optional)** after **Request**, with the hint "If they say yes, what happens next?" The message preview shows it after the request; when empty, the preview shows nothing for it | FR-10 | Should |
| DC-FR-07 | **Chains in the weekly summary.** The **Dream and chains** group (V67 GW-FR-17) gains **Chains**: each chain's latest Full check score and short change ("8 → 5 · 3 lower"), the focus chain tagged **Focus**, and "Chain actions done: {done} of {count}" for the week. No Full check yet: "Take the Full check to see your chains here." with a link. Time on the dream (This week group) uses UX-04: "2 h 15 min" | FR-13, FR-16 | Must |
| DC-FR-08 | **I made this change.** A criticism entry gains the tick **I made this change**. Ticking stores today's date, shown as "Made on {date}" with **Change date**; unticking clears it. The weekly summary's criticism line reads "{n} entries · {m} changes made" | FR-06, secondary metric | Should |
| DC-FR-09 | **Engines this month.** The monthly summary gains "Engines used this month: {n} of {total}", naming each engine used (D-69-8). None: "No engines used yet this month." | BO-4 | Should |
| DC-FR-10 | **Growth metrics → Dream conversion** (same rules as D-67-4), for the chosen month. **BO-1 Quick vision**: users who signed up in the month and created a dream, goal, step and backup path within 7 days of sign-up ÷ users who signed up in the month at least 7 days before its end. **BO-2 Focus chain drop**: the average (first − latest) score of the focus chain of the first Full check, for users whose latest Full check in the month was taken 60–120 days after their first. **BO-3 Steps done**: the average Steps done % over user-weeks in the month with at least one step planned. **BO-4 Engines**: active users with 3+ engines in the month ÷ active users. **BO-5 Retention**: shown once under Shared (V67 GW-FR-14). **Vision map time** (NFR-02): median minutes from a dream being created to its first step being saved, in one sitting only. **Daily planner time** (NFR-02): the Wisdom BO-5 Routine time, not repeated. **Secondary**: steps switched to their backup path in the month; criticism entries with a change made; partners reaching the Agreed stage (V68 stage history); users per launch stage at the month's end | BO-1 to BO-5, NFR-02 | Should |

## 8. Business rules

| ID | Rule |
| --- | --- |
| BR-69-1 | Chain change uses Full checks only and needs at least two takes |
| BR-69-2 | The support box shows only on a Full check result in which any chain scores 9 or more. It is shown, never logged, never sent to AI |
| BR-69-3 | One weekly action row per user, chain and week (unique). Week = the Monday in the user's time zone |
| BR-69-4 | Today's Next dream step and the Daily Log's Next dream step for the same day are always the same step (D-69-9) |
| BR-69-5 | V69 migrations only add tables, columns, enum values and reference rows (as BR-66-1) |
| BR-69-6 | The Next dream step is never one of Today's top 3 (BR-67-6) |
| BR-69-7 | A chain action, criticism entry or request of another user returns 404 and "We could not find this item." |

## 9. Data changes (migrations)

All additive (BR-69-5). Numbers follow V68's V145–V149.

| Migration | Change |
| --- | --- |
| V150__chain_week_actions.sql | Table `chain_week_actions` (user, chain_key, week_start, action_text, done_at), unique `(user_id, chain_key, week_start)` |
| V151__request_next_step.sql | `communication_messages.next_step` |
| V152__criticism_change_made.sql | `criticism_entries.change_made_on` (nullable date) |

Chain change, the Not-therapy line, the support box, the prompts, Today's card and the summaries read existing tables
or reference content. A step picked with **Choose another** is stored where the Daily Log already stores today's chosen
step (GS-FR-12).

## 10. Non-functional requirements

| ID | Requirement |
| --- | --- |
| DC-NFR-01 | Today still loads in under 2 s on 4G with the Next dream step card (NFR-01) |
| DC-NFR-02 | Weekly chain actions and chain change follow GS-NFR-03: owner only, no coach, no AI. The support box stores nothing (BR-69-2) |
| DC-NFR-03 | Screen rule UX-07. The score history line has a text alternative ("Fear of failure: 8, 7, 5"); the support box is announced to screen readers as a note, not an alert |
| DC-NFR-04 | Every prompt, example and message is listed in `docs/km-review-v69.csv` and in the content advisor's review list (NFR-09) |
| DC-NFR-05 | Account export and deletion include the new table and columns |

## 11. Acceptance criteria (automated tests)

| Test | Covers | Given | When | Then |
| --- | --- | --- | --- | --- |
| AC-69-01 | DC-FR-01 | First Full check: Fear of failure 8; latest (35 days later): 5 | Open Chain Assessment | "Fear of failure: 8 → 5 · 3 points lower. This chain is losing its hold." and the history line "8 · 5" |
| AC-69-02 | DC-FR-01 | First Full check 6, latest 8 | Open Chain Assessment | "… 6 → 8 · 2 points higher. Worth a look in your plan." |
| AC-69-03 | DC-FR-01 | One Full check only | Open Chain Assessment | "Your first check. Your next one opens on {date}." |
| AC-69-04 | DC-FR-02, BR-69-2 | Help lines set in AI settings | Submit a Full check with one chain at 9 | Not-therapy line and the support box with the help lines; nothing stored about it |
| AC-69-05 | DC-FR-02 | No help lines set | Submit a Full check with one chain at 10 | The support box with the default line |
| AC-69-06 | DC-FR-02 | – | Submit a Full check with all chains 8 or lower | Not-therapy line only |
| AC-69-07 | DC-FR-02, D-69-2 | – | Submit a Quick check with every answer 5; open the Profile Assessment | Not-therapy line only, on both |
| AC-69-08 | DC-FR-03 | Focus chain is chain 2 | Open Chain Plans | Chain 2 first; each field shows its prompt; Show an example opens the example |
| AC-69-09 | DC-FR-04, D-69-4 | `week_action` "Ask for feedback" saved before V69 | First open of Chain Plans after release | Shown as this week's action; a second open does not copy it again |
| AC-69-10 | DC-FR-04 | Last week's action not done | Open Chain Plans in a new week | This week's action empty with "Last week: …" and Use again; last week under Earlier weeks as Not done |
| AC-69-11 | DC-FR-04 | Last week's action "Call Sophea" | Use again | This week's action reads "Call Sophea" |
| AC-69-12 | DC-FR-05, BR-69-4 | Current dream with open steps planned this week | Open Today | The Next dream step card is first, above Today's top 3, and is the same step as in the Daily Log |
| AC-69-13 | DC-FR-05 | Today's top 3 full | Open Today | Card plus three items; no Top 3 is full dialog (BR-69-6) |
| AC-69-14 | DC-FR-05, BR-69-4 | Card shows step A | Choose another → step B | Today and the Daily Log both show step B for the rest of the day |
| AC-69-15 | DC-FR-05 | Card shows step A | Done | Step A done, with Undo; the card shows the next step by the rule |
| AC-69-16 | D-69-9 | Open steps exist, none planned this week | Open Today | The first open step with "Not planned for this week" |
| AC-69-17 | DC-FR-05 | No current dream | Open Today | "Choose your current dream to see your next step." with a link |
| AC-69-18 | DC-FR-05 | Every step of the current dream done | Open Today | "Every step of {dream} is done. Add the next step." with a link |
| AC-69-19 | D-69-5 | Hide the wisdom tools on | Open Today | The Next dream step card is shown |
| AC-69-20 | DC-FR-06 | A request with The next step filled | Open the preview | The next step shows after the request |
| AC-69-21 | DC-FR-06 | A request with The next step empty | Open the preview | Nothing shown for it |
| AC-69-22 | DC-FR-07 | Two chain actions this week, one Done | Open the weekly summary | Dream and chains → Chains with scores, changes, Focus tag and "Chain actions done: 1 of 2" |
| AC-69-23 | DC-FR-07 | No Full check taken | Open the weekly summary | "Take the Full check to see your chains here." with a link |
| AC-69-24 | DC-FR-07 | 135 minutes on the dream this week | Open the weekly summary | "2 h 15 min" |
| AC-69-25 | DC-FR-08 | A criticism entry | Tick I made this change, then untick | Ticked: "Made on {today}" and counted in "{n} entries · {m} changes made"; unticked: date cleared, not counted |
| AC-69-26 | DC-FR-09 | Engines used in the month: productivity, partnering, time | Open the Monthly Review | "Engines used this month: 3 of 5" naming the three |
| AC-69-27 | BR-69-7 | User B's chain week action | User A ticks it by id | 404; "We could not find this item." |
| AC-69-28 | DC-FR-10 | 12 users with known data | Open Growth metrics → Dream conversion | BO-1 to BO-4, Vision map time and the secondary figures match; BO-5 once under Shared; no names, emails or ids |
| AC-69-29 | DC-FR-10 | A dream created 30 hours before its first step | Open Growth metrics | Left out of Vision map time (one sitting) |

## 12. Implementation phases

| Phase | Content | Requirements |
| --- | --- | --- |
| 1 – Must | V150; chain change, Not-therapy line and support box, guided prompts, this week's action, Next dream step on Today, chains in the weekly summary | DC-FR-01, 02, 03, 04, 05, 07 |
| 2 – Should | V151, V152; the next step on requests, I made this change, engines this month | DC-FR-06, 08, 09 |
| 3 – Should | Dream conversion figures on Growth metrics (after V67 phase 3 and V68 GM-FR-07) | DC-FR-10 |

Each phase ends with `mvn verify` (line ≥ 94 %, branch ≥ 75 %), the full frontend suite with `--testTimeout=20000`, the
build, and the Sonar new-code gate. Phases 1 and 2 need only V67 phase 1's weekly summary groups (GW-FR-17); if V69
ships first, its lines go to the end of the current summary and move into the groups when V67 phase 1 ships.

### 12.1 How V67, V68 and V69 fit together

| Shared piece | Defined in | Used by |
| --- | --- | --- |
| Terms and screen rules UX-01 to UX-07 | V67 section 5.3 | V67, V68, V69 |
| Weekly summary groups (This week, Dream and chains, Partners and gaps, Wisdom, Setbacks and passion) | V67 GW-FR-17 | V67 GW-FR-10; V68 GM-FR-08; V69 DC-FR-07, DC-FR-08 |
| Routine and Progress charts, 12 weeks | V67 GW-FR-12 | V68 GM-FR-09 (Tasks done % line) |
| Reminder rows and hours | V67 GW-FR-13 | V68 GM-FR-12 (Plan your week) |
| Growth metrics: month picker, 10-user floor, Shared section (BO-5 retention, active users) | V67 GW-FR-14, D-67-4 | V68 GM-FR-11, V69 DC-FR-10 |
| Today's top 3 and the Next dream step (never one of the 3) | V67 GW-FR-05, BR-67-6 | V69 DC-FR-05, D-69-9 |
| Hide the wisdom tools | V67 GW-FR-15 | V69 D-69-5 (card stays), FR-18 (reminder links to Today) |
| Stage history | V68 GM-FR-07 | V69 DC-FR-10 (partners reaching Agreed) |
| Gap source, closing a gap, resource type | V68 GM-FR-04 to 06 | Dream conversion FR-07, FR-08 |
| One sitting (under 24 hours) | V67 section 5.3 | V68 D-68-7 (session time), V69 DC-FR-10 (vision map time) |
| Not-therapy line | V69 D-69-2 | V68 Profile Assessment screen |

Suggested build order: V67 phase 1, V68 phase 1, V69 phase 1, then the phase 2s, then the three phase 3s together.

## 13. Risks

| ID | Risk | Mitigation |
| --- | --- | --- |
| R-69-1 | A rising chain score discourages users (R-04) | Kind wording for rises, one change figure per chain, focus on one chain (D-69-1) |
| R-69-2 | The 9-or-10 rule shows the support box too often or too rarely | Content advisor reviews the rule and wording (Q-69-2); the box is calm, closable and never blocks the page |
| R-69-3 | Two places suggest the dream step (Today, Daily Log) and disagree | One rule and one stored choice (D-69-9, BR-69-4) |
| R-69-4 | Guided prompts ship before review (R-66-3) | Marked pending content review; content sign-off before public launch |
| R-69-5 | Users read "lower" as worse | Every change line says what it means ("This chain is losing its hold.") |

## 14. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-69-1 | The seven booster engines: which two are missing from the five counted (Q-66-2)? Is passion one of them? | Keep five until the content advisor confirms; passion stays a separate check |
| Q-69-2 | Is "any chain at 9 or 10 on the Full check" the right trigger for the support box? | Yes for now; the content advisor confirms |
| Q-69-3 | Should the Next dream step also appear in the morning reminder email? | Yes, as one line, when the morning reminder is on |
| Q-69-4 | Should a Done chain action count as an engine? | No; it shows in the Chains line only |

## Sign-off

| Name | Role | Decision | Date |
| --- | --- | --- | --- |
| | Sponsor | | |
| | Product owner | | |
| | Content and legal advisor | | |
| | Khmer reviewer | | |
