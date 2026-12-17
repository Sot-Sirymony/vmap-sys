# BRD – Wisdom-based personal management: close the remaining gaps (V67)

Dec 17, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Wisdom-based personal management gaps** |
| Version | 67.0.0 – Draft |
| Date | 17 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – Sirymony Sot |
| Parent documents | [Wisdom-based personal management system – BRD](Steven%20K%20Scott/Wisdom-based%20personal%20management%20system%20–%20BRD.md) (FR-01 to FR-16, BR-01 to BR-08, NFR-01 to NFR-09, BO-1 to BO-5), [BRD 66](VMS_BRD_V66.0.0.md) (D-66-1 to D-66-16), BRD 23 (D-23-3), BRD 34 (D-34-12) |
| Approvers | Sponsor, Product owner, Content advisor, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 67.0.0 | First draft. Reviews the Wisdom BRD against the system as built in V66 (`c42389a`) and fills what is still missing or only partly done. Keeps D-66-1: nothing is removed or merged | BA |

## 2. Executive summary

V66 built most of the Wisdom BRD: the Daily Log (Proverbs by date, verse of the day, one action, evening reflection,
streak), the Verse Library, top-3 scoring and task diligence %, the Character and Relationship logs, weekly and monthly
summaries, CSV and PDF export, and reminders. **Of 16 functional requirements, 5 are met, 10 are partly met and 1
conflicts. Of 8 business rules, 5 are met and 3 are partly met.** The five business objectives cannot be measured yet.

The gaps are small, but some are in the daily routine itself, which is where the BRD expects its value to come from:

- The routine skips its **Execute** step. The Daily Log plans one action and one dream step, but not the top 3 tasks.
- **Capturing a verse** means typing the reference by hand. You cannot tap the verse you just read.
- Short months **lose chapters 29 to 31** with no offer to catch up.
- The reflection has no **"what happened"** note, and a conflict has no **outcome**.
- The character log cannot show **which qualities you neglect** (US-06).
- The weekly summary has no **streak** and does not **list open conflicts** (BR-08). The monthly summary does not
  **prompt vision updates** or unlock on the last day (BR-07). The dashboard shows 8 weeks, not 12, and has no streak
  trend.
- **Reminder times are fixed** by the server; the user cannot choose them (FR-16).
- There is **no way to measure BO-1 to BO-5** (habit, right things, reflection, retention, routine time).

V67 closes these with **no new page for users**, a short list of additive migrations, and one admin report holding
anonymous figures only.

## 3. Business objectives

BO-1 to BO-5 of the Wisdom BRD apply unchanged. V67 adds:

| ID | Objective | Target | Measured by |
| --- | --- | --- | --- |
| BO-67-1 | Every Wisdom BRD objective is measurable | BO-1 to BO-5 shown on one admin report, updated daily | The report (GW-FR-14) |
| BO-67-2 | No loss of data or features | 0 records removed or changed by V67 migrations | Migration review, route test |

## 4. Gap analysis

Status: **Met** (built and tested), **Partly** (built, with something missing), **Missing**, or **Conflicts** (built
differently on purpose).

### 4.1 Functional requirements

| Wisdom BRD | Requirement (short) | Status | What the system has (V66) | Gap | V67 |
| --- | --- | --- | --- | --- | --- |
| FR-01 | Proverbs chapter by today's date | **Partly** | Chapter = day of month in the user's time zone; WEB text (GS-FR-08) | AC 3: on the last day of a 28/29/30-day month, the skipped chapters are not offered as extra reading | GW-FR-01 |
| FR-02 | Save one verse as the verse of the day | **Partly** | Verse of the day by typed reference (GS-FR-09) | AC: "selects a verse and taps Save". The user cannot pick a verse from the chapter, and the saved verse keeps no link to its text (data: chapter, verse number, text, translation) | GW-FR-02, GW-FR-03 |
| FR-03 | Tag by life area (Work, Money, Relationships, Character, Faith); search | **Conflicts** | Life areas are the user's Vision Areas (D-66-7); search and filter, newest first | The BRD's five areas do not exist unless the user creates them | GW-FR-04 |
| FR-04 | One action for today from the verse | Met | GS-FR-11 | – | – |
| FR-05 | Project vision with goals, steps, backup paths | Met | Dreams (vision, success, date), goals, steps with backup path (GS-FR-06) | – (backup paths stay on steps, D-67-6) | – |
| FR-06 | Up to 3 top tasks a day, each linked to a goal | **Partly** | Daily focus (max 3) on Today; 4th-task dialog (GS-FR-16); items are steps or tasks, so they link to a goal | The Daily Log, which is the routine, does not show or plan the top 3. Its **Plan** step has one action and one dream step only, and there is no **Execute** step | GW-FR-05 |
| FR-07 | Rate each task: right thing, quality, finished | Met | GS-FR-15, on Tasks | Scoring is not in the Daily Log (covered by GW-FR-05) | GW-FR-05 |
| FR-08 | Log a character quality, situation, result | **Partly** | Character Log, free-text quality with a hint | The BRD's four qualities are not offered as choices; US-06 ("see which ones I neglect") has no view | GW-FR-06, GW-FR-07 |
| FR-09 | Conflict with a four-step checklist | **Partly** | Relationship Log with the checklist, Open / Resolved | Data requirement "outcome" missing | GW-FR-08 |
| FR-10 | Evening reflection: applied, what happened, one lesson | **Partly** | Yes / Partly / No and a lesson | No "what happened" note | GW-FR-09 |
| FR-11 | Weekly summary: streak, diligence %, character count, open conflicts, top verse | **Partly** | GS-FR-30 has complete days, diligence %, character count, open conflict **count**, top verse | No streak; open conflicts are not **listed** (BR-08) | GW-FR-10 |
| FR-12 | Monthly review: verse patterns by life area, prompts vision updates | **Partly** | GS-FR-31: verses by life area, goal updates, retake reminders | No prompt to update the vision; no month-end unlock (BR-07) | GW-FR-11 |
| FR-13 | Dashboard: streaks and trends, last 12 weeks | **Partly** | GS-FR-32: 8-week chart of diligence and planned steps | 12 weeks; no streak / complete-days trend | GW-FR-12 |
| FR-14 | Accounts; entries private by default | Met | GS-FR-01, GS-NFR-03, AccessControlSweepTests | – | – |
| FR-15 | Export to CSV and PDF | Met | GS-FR-33 | – | – |
| FR-16 | Optional daily reminder at a time the user chooses | **Partly** | Morning / evening / Sunday reminders, off by default (GS-FR-34) | Hours are server settings (`app.reminders.send-hour` 8, `evening-hour` 19); the user cannot choose | GW-FR-13 |

### 4.2 Business rules

| Rule | Status | Note | V67 |
| --- | --- | --- | --- |
| BR-01 Chapter = day of month in the user's zone | Met | `app_users.time_zone` | – |
| BR-02 One verse of the day per entry; more go to the library | Met | – | – |
| BR-03 At most 3 top tasks a day | Met | – | – |
| BR-04 Diligence % per week | Met | Task diligence % (D-66-6) | – |
| BR-05 Streak needs read, capture, plan, reflect | Met | – | – |
| BR-06 Weekly review Mon–Sun, unlocks Sunday | **Partly** | The Sunday fields unlock; the summary itself is visible all week as a running count (D-66-12). Kept on purpose | – (D-67-5) |
| BR-07 Monthly review covers the month, unlocks on its last day | **Partly** | No unlock at all | GW-FR-11 |
| BR-08 Open conflicts appear in every weekly review until resolved | **Partly** | Count only | GW-FR-10 |

### 4.3 Objectives, non-functional and other

| Item | Status | Gap | V67 |
| --- | --- | --- | --- |
| BO-1 to BO-5 | **Missing** | No report of % users with 5+ complete days, diligence, weekly reviews, 90-day retention or median routine time | GW-FR-14 |
| NFR-02 Median routine ≤ 10 min | **Partly** | `daily_entries.routine_seconds` is stored, never reported | GW-FR-14 |
| NFR-03 Encrypted at rest | **Partly** | Database-level encryption only, by the host. No field encryption of reflections or relationship notes | Q-67-3 |
| NFR-01, 04 to 09 | Met or hosting | Unchanged | – |
| R-05 Too faith-specific | **Partly** | The Wisdom group can be folded but not hidden (Q-66-3) | GW-FR-15 |
| Open question: KJV or WEB | Answered | WEB (D-66-2) | – |

## 5. Scope

### 5.1 In scope

GW-FR-01 to GW-FR-15 (section 7), their migrations (section 9) and Khmer drafts for every new string.

### 5.2 Out of scope

- Removing or merging anything (D-66-1).
- A second Bible translation (Wisdom BRD scope).
- Field-level encryption, until Q-67-3 is answered.
- Showing any admin a user's entries. The KPI report has figures only (D-67-4).

## 6. Decisions (proposed)

| ID | Decision | Why |
| --- | --- | --- |
| D-67-1 | **The Daily Log becomes the five-step routine:** Read, Capture, Plan, **Execute**, Reflect. Plan gains the top 3 (the same daily focus list as Today, max 3, the same 4th-task dialog). Execute shows the top 3 with their scores. BR-05 is unchanged: the streak still needs read, capture, plan and reflect. Execute is not required, so a day without tasks can still count | FR-06, FR-07 in the routine; no streak history changes |
| D-67-2 | **A captured verse may point to its text.** `verses` gains optional `chapter` and `verse_number`. When set, the text is read from `proverbs_verses` (WEB) and shown in the Daily Log and the library. A typed reference without them still works | FR-02 data; old verses keep working |
| D-67-3 | **The five wisdom life areas are an offer, not a change.** The Verse Library and Daily Log offer **Add the five wisdom life areas**: Work, Money, Relationships, Character, Faith. It creates as Vision Areas only the ones the user lacks (matched by name, case ignored). Nothing is renamed | FR-03 without breaking D-66-7 |
| D-67-4 | **The KPI report holds figures only.** It shows counts and percentages across users, never a name, email or entry. A figure based on fewer than 10 users shows "Too few users". It needs a new permission, *View growth metrics*, which no role has by default | D-23-3: an admin never sees plan data |
| D-67-5 | BR-06's running weekly summary stays (D-66-12). Only the Sunday fields wait for Sunday | Users like seeing the week fill in |
| D-67-6 | Backup paths stay on steps (V66). The Wisdom BRD's goal-level backup path is met by the steps under the goal | No duplicate field |
| D-67-7 | Reminder hours become a user choice, from 0 to 23 in the user's time zone. The server settings become the defaults | FR-16 |
| D-67-8 | **Hide Wisdom** is a user setting. When on, the Wisdom group, the Daily Log card on Today and the Wisdom panel on the Dashboard are hidden. Data is kept, and the routes still open | R-05, Q-66-3 |

## 7. Functional requirements

| ID | Requirement | Source | Priority |
| --- | --- | --- | --- |
| GW-FR-01 | On the last day of a month shorter than 31 days, the Daily Log's Read step offers the skipped chapters (e.g. 29, 30, 31 on 28 Feb) as **Extra reading**, each one expandable. Reading them is optional, does not affect the streak and is not stored | FR-01 AC 3 | Must |
| GW-FR-02 | In the Read step each verse of the chapter can be selected. Selecting one fills the Capture step's reference (`Proverbs 16:3`), stores chapter and verse number, and shows the verse text above **In my own words** | FR-02 AC | Must |
| GW-FR-03 | Verses with a chapter and verse number show the WEB text in the Verse Library and in the weekly summary's top verse. The Verse Library search also matches that text | FR-02, FR-03 data | Should |
| GW-FR-04 | **Add the five wisdom life areas** (D-67-3) appears where a life area is picked (Daily Log, Verse Library, Character Log) when the user lacks any of the five. It names the ones it will add before adding them | FR-03 | Should |
| GW-FR-05 | The Daily Log has five steps (D-67-1). **3. Plan** shows today's action, the top dream step and **Today's top 3**, where the user adds, removes or replaces items as on Today. **4. Execute** shows each top-3 item with Right thing?, Quality (1–5), Finished? and Done, saved as on Tasks. The routine's done count reads "{done} of 4 (Execute is optional)" | FR-06, FR-07, daily routine | Must |
| GW-FR-06 | The Character Log's quality field offers four choices (Honesty, Kindness, Generosity, Graciousness) and **Other** for free text. Earlier entries keep their text | FR-08 | Should |
| GW-FR-07 | The Character Log shows **The last 4 weeks**: a count per quality, with the least practised of the four named ("Practise kindness this week?"). Shown only when there are entries | US-06 | Should |
| GW-FR-08 | A relationship entry gains **Outcome** (free text), asked when it is marked Resolved, optional | FR-09 data | Should |
| GW-FR-09 | The evening reflection gains **What happened** (optional, up to 2,000 characters) between Did I live it out today? and Lesson. It does not change when a day counts as complete | FR-10 | Must |
| GW-FR-10 | The weekly summary shows the **streak** at the week's end and **lists each open relationship entry** (person, date, days open) with a link to it, until resolved (BR-08) | FR-11, BR-08 | Must |
| GW-FR-11 | The monthly summary shows **Update your vision**: the current dream's description, success definition and date, with **Edit the dream** and **It still fits**. Choosing either is recorded for the month. The monthly review's new fields (**Vision still fits?** and **Focus next month**) open on the month's last day; past months are open; existing fields stay editable as today | FR-12, BR-07 | Should |
| GW-FR-12 | The dashboard chart covers **12 weeks** and adds **Complete days** per week (0–7) beside task diligence % and planned steps done %. The streak and the longest streak show above it | FR-13 | Should |
| GW-FR-13 | Account → Reminders: the morning and evening reminders each get an hour picker (00:00–23:00, in the user's zone). The defaults are 08:00 and 19:00. A reminder goes once a day, at or after its hour, as today | FR-16 | Should |
| GW-FR-14 | Admin → **Growth metrics** (permission *View growth metrics*, D-67-4), for a chosen month: BO-1 % of active users with 5+ complete days in a week (average of the month's weeks); BO-2 average task diligence %; BO-3 % of active users with 3+ weekly reviews in the month; BO-4 90-day retention of users who signed up 90–120 days before; BO-5 median routine minutes per complete day. Each figure shows its target, and **Too few users** below 10 users. "Active" = has a successful sign-in in the security log that week, or saved a Daily Log day that week | BO-1 to BO-5, NFR-02 | Should |
| GW-FR-15 | Account → Appearance: **Hide the wisdom tools** (D-67-8), off by default | R-05 | Could |

## 8. Business rules

| ID | Rule |
| --- | --- |
| BR-67-1 | Extra reading is offered only on the last day of the month and only for chapters greater than that day |
| BR-67-2 | A verse's chapter and verse number must exist in `proverbs_verses`; otherwise 400 |
| BR-67-3 | Execute is optional; BR-05 is unchanged |
| BR-67-4 | The KPI report never returns a figure built on fewer than 10 users and never returns per-user rows |
| BR-67-5 | V67 migrations only add tables, columns, enum values and reference rows (as BR-66-1) |

## 9. Data changes (migrations)

All additive (BR-67-5). Numbers follow V139.

| Migration | Change |
| --- | --- |
| V140__verse_location.sql | `verses.chapter`, `verses.verse_number` (nullable); index on `(chapter, verse_number)` |
| V141__reflection_and_outcome.sql | `daily_entries.what_happened`; `relationship_entries.outcome` |
| V142__monthly_vision_check.sql | `reviews.vision_still_fits` (nullable boolean), `reviews.next_month_focus`; `reviews.month_start` |
| V143__reminder_hours.sql | `app_users.reminder_morning_hour`, `reminder_evening_hour` (nullable; null = server default) |
| V144__growth_metrics_permission.sql | Permission `VIEW_GROWTH_METRICS` (granted to no role); `app_users.hide_wisdom` default false |

No new user table. The KPI report reads existing tables (`daily_entries`, `daily_focus`, `reviews`, `app_users`,
`security_events` sign-ins).

## 10. Non-functional requirements

| ID | Requirement |
| --- | --- |
| GW-NFR-01 | The Daily Log with five steps still loads in under 2 s on 4G (NFR-01) and keeps the median routine at 10 minutes or less (NFR-02, measured by GW-FR-14) |
| GW-NFR-02 | The KPI report runs in under 5 s for 10,000 users. Figures may be cached for one day |
| GW-NFR-03 | Selecting a verse works by keyboard and screen reader (each verse is a button with its number). Hour pickers are labelled (WCAG 2.1 AA) |
| GW-NFR-04 | Every new string is added to `km.ts` and listed in `docs/km-review-v67.csv` |
| GW-NFR-05 | "What happened", Outcome and the vision check are private like the rest of the log (GS-NFR-03): no coach, no AI, no admin |

## 11. Acceptance criteria (automated tests)

| Test | Given | When | Then |
| --- | --- | --- | --- |
| AC-67-01 | Today is 28 Feb 2027 (not a leap year) | Open Daily Log | Proverbs 28, and Extra reading offers 29, 30, 31 |
| AC-67-02 | Today is 15 Feb | Open Daily Log | No Extra reading |
| AC-67-03 | Reading Proverbs 16 | Select verse 3, write own words, Save | Reference "Proverbs 16:3", chapter 16, verse 3 stored; its WEB text shown in the library |
| AC-67-04 | Verse with chapter 32 | Save | 400 |
| AC-67-05 | The user has Work and Faith only | Add the five wisdom life areas | Money, Relationships, Character added; Work and Faith unchanged |
| AC-67-06 | Three top-3 items today | Add a fourth in the Daily Log's Plan | The 3-task dialog; Replace works |
| AC-67-07 | A top-3 item | Score it in Execute | Saved; counted in the week's diligence % |
| AC-67-08 | Read, capture, plan, reflect done; Execute empty | Open Daily Log | Day complete; streak +1 |
| AC-67-09 | Entries: honesty ×3, generosity ×1 in 4 weeks | Open Character Log | Counts shown; kindness or graciousness named as least practised |
| AC-67-10 | An open conflict from 10 days ago | Open the weekly summary | Listed with person, date and "10 days open"; gone once resolved |
| AC-67-11 | 30 Apr, current dream set | Open the Monthly Review | Vision still fits? and Focus next month open; Update your vision shows the dream |
| AC-67-12 | 15 Apr | Open the Monthly Review | Those two fields closed, with the date they open |
| AC-67-13 | Morning hour set to 6 | Reminder job at 06:05 in the user's zone | Morning reminder sent once |
| AC-67-14 | An admin without *View growth metrics* | Open Growth metrics | 403 |
| AC-67-15 | 9 active users in a month | Open Growth metrics | Too few users for each figure |
| AC-67-16 | 12 users with known entries | Open Growth metrics | BO-1 to BO-5 match the expected values; no user names in the response |
| AC-67-17 | User B's verse | User A saves "What happened" or Outcome on it by id | 404 |
| AC-67-18 | Hide the wisdom tools on | Open the sidebar and Today | No Wisdom group, no Daily Log card; /daily-log still opens |

## 12. Implementation phases

| Phase | Content | Requirements |
| --- | --- | --- |
| 1 – Must | V140, V141; Extra reading, select a verse, five-step Daily Log, What happened, weekly streak and open conflicts | GW-FR-01, 02, 05, 09, 10 |
| 2 – Should | V142, V143; verse text in library, five life areas, character choices and 4-week view, outcome, monthly vision check, 12-week chart, reminder hours | GW-FR-03, 04, 06, 07, 08, 11, 12, 13 |
| 3 – Should / Could | V144; Growth metrics report, Hide the wisdom tools | GW-FR-14, 15 |

Each phase ends with `mvn verify` (line ≥ 94 %, branch ≥ 75 %), the full frontend suite with `--testTimeout=20000`, the
build, and the Sonar new-code gate.

## 13. Risks

| ID | Risk | Mitigation |
| --- | --- | --- |
| R-67-1 | A five-step Daily Log makes the routine longer than 10 minutes | Execute is optional; the top 3 is planned once and scored in one row each; GW-FR-14 measures it |
| R-67-2 | The KPI report is read as a way to watch users | Figures only, a 10-user floor, a separate permission given to no role (D-67-4) |
| R-67-3 | Two ways to plan the top 3 (Today and the Daily Log) drift apart | Both use the same daily focus list and endpoints |
| R-67-4 | Fixed life areas clash with users' own Vision Areas | An offer only, and only for the missing ones (D-67-3) |

## 14. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-67-1 | Should the Wisdom BRD's 12-week window replace V66's 8 weeks, or be a choice? | Replace (one chart) |
| Q-67-2 | Who may hold *View growth metrics*: Admin by default, or no one until granted? | No one until granted |
| Q-67-3 | NFR-03 "encrypted at rest": is the host's disk encryption enough, or should reflections, conflicts and character notes be encrypted per field (no search inside them)? | Host encryption now; confirm with the host's documents; field encryption as a later BRD if legal review asks |
| Q-67-4 | Does Extra reading need a "read" tick that counts somewhere? | No (BR-67-1) |
| Q-67-5 | Should the four character qualities be translated by the content advisor before the Khmer review? | Yes |

## Sign-off

| Name | Role | Decision | Date |
| --- | --- | --- | --- |
| | Sponsor | | |
| | Product owner | | |
| | Content advisor | | |
| | Khmer reviewer | | |
