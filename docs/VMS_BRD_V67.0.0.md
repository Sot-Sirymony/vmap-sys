# BRD – Wisdom-based personal management: close the remaining gaps (V67)

Dec 17, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Wisdom-based personal management gaps** |
| Version | 67.0.1 – Draft (UX review) |
| Date | 17 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – Sirymony Sot |
| Parent documents | [Wisdom-based personal management system – BRD](Steven%20K%20Scott/Wisdom-based%20personal%20management%20system%20–%20BRD.md) (FR-01 to FR-16, BR-01 to BR-08, NFR-01 to NFR-09, BO-1 to BO-5), [BRD 66](VMS_BRD_V66.0.0.md) (D-66-1 to D-66-16), BRD 23 (D-23-3), BRD 34 (D-34-12) |
| Related | [BRD 68](VMS_BRD_V68.0.0.md), [BRD 69](VMS_BRD_V69.0.0.md), [UX review of V67–V69](VMS_BRD_V67-V69_UX_REVIEW.md) |
| Approvers | Sponsor, Product owner, Content advisor, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 67.0.0 | First draft. Reviews the Wisdom BRD against the system as built in V66 (`c42389a`) and fills what is still missing or only partly done. Keeps D-66-1: nothing is removed or merged | BA |
| 67.0.1 | UX review. Adds the shared terms and screen rules for V67–V69 (section 5.3). Exact labels, defaults, empty states and error messages on every requirement. GW-FR-05 covers steps in Execute and renames the top dream step to **Next dream step**. GW-FR-07 gets a tie rule. GW-FR-11 is split (new GW-FR-16) and loses its duplicate "Vision still fits?" field. GW-FR-12 splits the chart into **Routine** and **Progress**, so days and percentages are not drawn on one scale. New GW-FR-17 sets the weekly summary groups that V68 and V69 also use. Every requirement now has at least one acceptance test (section 11). AC-67-17 fixed (it named the wrong record) | BA |
| 67.0.2 | As built (2026-12-17): section 9 records the `monthly_checks` table (V142) and the permission held in code (V144); D-67-4 notes that the Admin role holds every permission (D-23-2) | Dev |

## 2. Executive summary

V66 built most of the Wisdom BRD: the Daily Log (Proverbs by date, verse of the day, one action, evening reflection,
streak), the Verse Library, top-3 scoring and Task diligence %, the Character and Relationship logs, weekly and monthly
summaries, CSV and PDF export, and reminders. **Of 16 functional requirements, 5 are met, 10 are partly met and 1
conflicts. Of 8 business rules, 5 are met and 3 are partly met.** The five business objectives cannot be measured yet.

The gaps are small, but some are in the daily routine itself, which is where the BRD expects its value to come from:

- The routine skips its **Execute** step. The Daily Log plans one action and the Next dream step, but not Today's top 3.
- **Capturing a verse** means typing the reference by hand. You cannot tap the verse you just read.
- Short months **lose chapters 29 to 31** with no offer to catch up.
- The reflection has no **"What happened?"** note, and a conflict has no **Outcome**.
- The Character Log cannot show **which qualities you neglect** (US-06).
- The weekly summary has no **streak** and does not **list open conflicts** (BR-08). The monthly summary does not
  **prompt a vision update** or open on the last day (BR-07). The dashboard shows 8 weeks, not 12, and has no streak
  trend.
- **Reminder times are fixed** by the server; the user cannot choose them (FR-16).
- There is **no way to measure BO-1 to BO-5** (habit, right things, reflection, retention, routine time).

V67 closes these with **no new page for users**, a short list of additive migrations, and one admin report holding
anonymous figures only. It also sets the **shared terms and screen rules** (section 5.3) and the **weekly summary
groups** (GW-FR-17) that V68 and V69 build on, so the three BRDs add to the same screens in the same way.

## 3. Business objectives

BO-1 to BO-5 of the Wisdom BRD apply unchanged. V67 adds:

| ID | Objective | Target | Measured by |
| --- | --- | --- | --- |
| BO-67-1 | Every Wisdom BRD objective is measurable | BO-1 to BO-5 shown on one admin report, updated daily | The report (GW-FR-14) |
| BO-67-2 | No loss of data or features | 0 records removed or changed by V67 migrations | Migration review, route test |
| BO-67-3 | The routine stays short | Median routine time 10 minutes or less with five steps | GW-FR-14, BO-5 figure |

## 4. Gap analysis

Status: **Met** (built and tested), **Partly** (built, with something missing), **Missing**, or **Conflicts** (built
differently on purpose).

### 4.1 Functional requirements

| Wisdom BRD | Requirement (short) | Status | What the system has (V66) | Gap | V67 |
| --- | --- | --- | --- | --- | --- |
| FR-01 | Proverbs chapter by today's date | **Partly** | Chapter = day of month in the user's time zone; WEB text (GS-FR-08) | AC 3: on the last day of a 28/29/30-day month, the skipped chapters are not offered as extra reading | GW-FR-01 |
| FR-02 | Save one verse as the verse of the day | **Partly** | Verse of the day by typed reference (GS-FR-09) | AC: "selects a verse and taps Save". The user cannot pick a verse from the chapter, and the saved verse keeps no link to its text | GW-FR-02, GW-FR-03 |
| FR-03 | Tag by life area (Work, Money, Relationships, Character, Faith); search | **Conflicts** | Life areas are the user's Vision Areas (D-66-7); search and filter, newest first | The BRD's five areas do not exist unless the user creates them | GW-FR-04 |
| FR-04 | One action for today from the verse | Met | GS-FR-11 | – | – |
| FR-05 | Project vision with goals, steps, backup paths | Met | Dreams, goals, steps with a backup path (GS-FR-06) | – (backup paths stay on steps, D-67-6) | – |
| FR-06 | Up to 3 top tasks a day, each linked to a goal | **Partly** | Today's top 3 on Today; the Top 3 is full dialog (GS-FR-16); items are steps or tasks, so they link to a goal | The Daily Log does not show or plan Today's top 3. Its **Plan** step has one action and the Next dream step only, and there is no **Execute** step | GW-FR-05 |
| FR-07 | Rate each task: right thing, quality, finished | Met | GS-FR-15, on Tasks | Not in the Daily Log (covered by GW-FR-05) | GW-FR-05 |
| FR-08 | Log a character quality, situation, result | **Partly** | Character Log, free-text quality with a hint | The BRD's four qualities are not offered as choices; US-06 ("see which ones I neglect") has no view | GW-FR-06, GW-FR-07 |
| FR-09 | Conflict with a four-step checklist | **Partly** | Relationship Log with the checklist, Open / Resolved | Data requirement "outcome" missing | GW-FR-08 |
| FR-10 | Evening reflection: applied, what happened, one lesson | **Partly** | Yes / Partly / No and a lesson | No "what happened" note | GW-FR-09 |
| FR-11 | Weekly summary: streak, diligence %, character count, open conflicts, top verse | **Partly** | GS-FR-30 has complete days, Task diligence %, character count, open conflict **count**, top verse | No streak; open conflicts are not **listed** (BR-08) | GW-FR-10, GW-FR-17 |
| FR-12 | Monthly review: verse patterns by life area, prompts vision updates | **Partly** | GS-FR-31: verses by life area, goal updates, retake reminders | No prompt to update the vision; nothing opens on the month's last day (BR-07) | GW-FR-11, GW-FR-16 |
| FR-13 | Dashboard: streaks and trends, last 12 weeks | **Partly** | GS-FR-32: 8-week chart of Task diligence % and Steps done % | 12 weeks; no streak or complete-days trend | GW-FR-12 |
| FR-14 | Accounts; entries private by default | Met | GS-FR-01, GS-NFR-03, AccessControlSweepTests | – | – |
| FR-15 | Export to CSV and PDF | Met | GS-FR-33 | New fields join the export (GW-NFR-06) | – |
| FR-16 | Optional daily reminder at a time the user chooses | **Partly** | Morning / evening / Sunday reminders, off by default (GS-FR-34) | Hours are server settings (`app.reminders.send-hour` 8, `evening-hour` 19); the user cannot choose | GW-FR-13 |

### 4.2 Business rules

| Rule | Status | Note | V67 |
| --- | --- | --- | --- |
| BR-01 Chapter = day of month in the user's zone | Met | `app_users.time_zone` | – |
| BR-02 One verse of the day per entry; more go to the library | Met | – | – |
| BR-03 At most 3 top tasks a day | Met | The Next dream step is not one of the 3 (BR-67-6) | – |
| BR-04 Diligence % per week | Met | Task diligence % (D-66-6) | – |
| BR-05 Streak needs read, capture, plan, reflect | Met | – | – |
| BR-06 Weekly review Mon–Sun, unlocks Sunday | **Partly** | The Sunday fields unlock; the summary itself is visible all week as a running count (D-66-12). Kept on purpose | – (D-67-5) |
| BR-07 Monthly review covers the month, unlocks on its last day | **Partly** | Nothing opens on the last day | GW-FR-11, GW-FR-16 |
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

GW-FR-01 to GW-FR-17 (section 7), their migrations (section 9), the shared terms and screen rules (section 5.3) and
Khmer drafts for every new string.

### 5.2 Out of scope

- Removing or merging anything (D-66-1). Moving an existing line into a group (GW-FR-17) or drawing existing lines on
  a second chart (GW-FR-12) is not a removal.
- A second Bible translation (Wisdom BRD scope).
- Field-level encryption, until Q-67-3 is answered.
- Showing any admin a user's entries. The KPI report has figures only (D-67-4).

### 5.3 Shared terms and screen rules (V67, V68, V69)

V68 and V69 use this section as written. When a term below is used in any of the three BRDs, it means exactly this.

**Terms**

| Term (use this) | Meaning | Do not write |
| --- | --- | --- |
| **Week** | Monday 00:00 to Sunday 23:59 in the user's time zone. Shown as "Week of 21 Dec" | "7 days", "this period" |
| **Month** | Calendar month in the user's time zone. On Growth metrics only: calendar month in UTC | "period" |
| **Today's top 3** | The daily focus list: at most 3 tasks or steps for today. The same list on Today and in the Daily Log | "daily focus", "top tasks" |
| **Top 3 is full dialog** | The dialog that opens when a 4th item is added and offers to replace one (GS-FR-16) | "4th-task dialog", "3-task dialog" |
| **Next dream step** | The one open step of the current dream suggested for today (GS-FR-12, D-69-9). The same step on Today and in the Daily Log. It is never one of Today's top 3 | "top dream step", "top step" |
| **Current dream** | The dream the user marks as current (D-66-3) | "active dream", "main dream" |
| **Complete day** | A day with Read, Capture, Plan and Reflect done (BR-05). A week has 0–7 | "full day" |
| **Streak** | Complete days in a row up to today, or up to the week's Sunday for a past week | – |
| **Task diligence %** | Of this week's tasks marked as the right thing, the share finished (D-66-6). Help line: "Of the tasks you marked as the right thing, how many you finished." | "diligence" alone |
| **Steps done %** | Steps planned for this week that are done ÷ steps planned for this week (V66). Help line: "Steps you planned for this week that are done." | "planned-step completion", "step completion" |
| **Tasks done %** | Tasks planned for this week that are Completed ÷ tasks planned for this week (V68, BR-04). Help line: "Tasks you planned for this week that are done." | "weekly completion %", "tasks-done rate" |
| **Weekly summary** / **monthly summary** | The generated part at the top of the **Weekly Review** / **Monthly Review** page (D-66-12) | Using the page name for the summary, or the reverse |
| **Full check** / **Quick check** | The 18-statement chain check (1–10) and the 6-question chain check (1–5), both on **Chain Assessment** (D-66-4) | "full chain check", "chain test" |
| **Partner status** / **partner stage** | Status is what is stored and edited (To contact, Contacted, In talks, Waiting, Active, Agreed, Completed, Declined). Stage is what users see in summaries and history: Identified, Contacted, In talks, Agreed, Declined (D-66-5) | Mixing the two |
| **Source** (of a gap) | The partner, helper or text that can fill a goal gap (V68) | "supplier", "who or what" |
| **Resource type** | Money, Time, Equipment, Contacts or Other, on a resource gap (V68) | "kind" (Helper already has a *kind*) |
| **This week's plan** | The view on Tasks that lists the tasks planned for a week (V68) | "week plan", "weekly planner" |
| **This week's action** | A chain plan's action for the current week (V69) | "weekly action" in screen text |
| **Active user** | A user with a successful sign-in, or a saved Daily Log day, in the week (for a month figure: in the month) | "engaged user" |
| **One sitting** | A time span under 24 hours. Longer spans are left out of time figures (V68 session time, V69 vision map time) | – |
| **Growth metrics** | The admin report of anonymous figures (GW-FR-14) | "KPI page", "metrics dashboard" |
| **Hide the wisdom tools** | The user setting in GW-FR-15 | "Hide Wisdom" |

**Screen rules** (every new control in V67, V68 and V69)

| ID | Rule |
| --- | --- |
| UX-01 | **Defaults.** New optional fields start empty and never block saving. New settings and reminders are off unless a requirement says otherwise. Optional fields show "(optional)" after the label |
| UX-02 | **One-tap changes.** Ticks, choices, **Done**, **Close gap** and similar save at once, with no Save button, and show an **Undo** toast for 5 seconds. Forms with typed text save with one **Save** |
| UX-03 | **Error messages.** Every rejected input shows one plain sentence next to the field that says what is wrong and how to fix it (the sentences are given in the requirements). A request for another user's record returns 404 and the screen says "We could not find this item." A missing permission returns 403 and the screen says "You do not have access to this page." Never a bare code |
| UX-04 | **Time and dates.** Durations as "2 h 15 min" (under an hour: "45 min"). Dates as "21 Dec 2026". Weeks as "Week of 21 Dec" |
| UX-05 | **Empty states.** A new section with nothing to show displays one line saying why, and at most one link to start. It is not hidden, unless a requirement says so |
| UX-06 | **Labels.** Buttons start with a verb ("Close gap", "Add as a new partner"), except Done, Save, Cancel and Undo. Questions end with "?". Use the terms above, with the same capitals |
| UX-07 | **Access.** Every new control works by keyboard and screen reader, has a visible label and a touch target of at least 44 × 44 px (WCAG 2.1 AA) |

## 6. Decisions (proposed)

| ID | Decision | Why |
| --- | --- | --- |
| D-67-1 | **The Daily Log becomes the five-step routine:** 1 Read, 2 Capture, 3 Plan, 4 Execute (optional), 5 Reflect. Plan shows Today's top 3 (the same list as on Today). Execute scores the top 3. BR-05 is unchanged: a complete day still needs Read, Capture, Plan and Reflect, so a day without tasks can still count | FR-06, FR-07 in the routine; no streak history changes |
| D-67-2 | **A captured verse may point to its text.** `verses` gains optional `chapter` and `verse_number`. When set, the text is read from `proverbs_verses` (WEB) and shown in the Daily Log and the Verse Library. A typed reference without them still works | FR-02 data; old verses keep working |
| D-67-3 | **The five wisdom life areas are an offer, not a change.** Life area pickers offer **Add the five wisdom life areas** (Work, Money, Relationships, Character, Faith). It creates as Vision Areas only the ones the user lacks (matched by name, case ignored). Nothing is renamed. The offer is the last item of the picker list, so it never interrupts | FR-03 without breaking D-66-7 |
| D-67-4 | **Growth metrics holds figures only.** It shows counts and percentages across users, never a name, email, id or entry. A figure based on fewer than 10 users shows "Too few users (fewer than 10)". It needs a new permission, *View growth metrics*, which no role has by default. The built-in Admin role holds every permission in code (D-23-2), so Admin sees Growth metrics; every other role needs it granted under Roles | D-23-3: an admin never sees plan data |
| D-67-5 | BR-06's running weekly summary stays (D-66-12). Only the Sunday fields wait for Sunday | Users like seeing the week fill in |
| D-67-6 | Backup paths stay on steps (V66). The Wisdom BRD's goal-level backup path is met by the steps under the goal | No duplicate field |
| D-67-7 | Reminder hours become a user choice, from 00:00 to 23:00 in the user's time zone. The server settings become the defaults | FR-16 |
| D-67-8 | **Hide the wisdom tools** is a user setting (GW-FR-15). Data is kept and the pages still open by address | R-05, Q-66-3 |
| D-67-9 | **One vision check per month.** The **Update your vision** card is the only place to record whether the vision still fits. The separate "Vision still fits?" field of 67.0.0 is dropped (it asked the same thing twice) | One question, one answer |
| D-67-10 | **The weekly summary has five fixed groups** (GW-FR-17). V67, V68 and V69 add their lines to these groups, and existing lines move into them unchanged | Three BRDs add 7 lines; without groups the page becomes a long list |

## 7. Functional requirements

Each requirement follows the screen rules UX-01 to UX-07 (section 5.3).

| ID | Requirement | Source | Priority |
| --- | --- | --- | --- |
| GW-FR-01 | **Extra reading.** On the last day of a month with fewer than 31 days, the Daily Log's Read step shows a folded section **Extra reading (optional)** under today's chapter. It lists the chapters after today's day number up to 31 (on 28 Feb: Proverbs 29, 30, 31; on 30 Apr: Proverbs 31). Opening a chapter shows its text. Nothing is stored and the streak is not affected | FR-01 AC 3 | Must |
| GW-FR-02 | **Pick a verse.** In the Read step each verse is a button labelled with its number. Tapping one highlights it, fills the Capture step's **Reference** with "Proverbs {chapter}:{verse}", stores the chapter and verse number, and shows the verse text above **In my own words**. Tapping another verse replaces the choice; tapping the chosen verse again clears it. Typing in Reference by hand clears the link and saves a text-only reference, as today | FR-02 AC | Must |
| GW-FR-03 | **Verse text everywhere.** A verse with a chapter and verse number shows its WEB text in the Verse Library and as the weekly summary's top verse. The Verse Library search also matches that text | FR-02, FR-03 data | Should |
| GW-FR-04 | **Add the five wisdom life areas** (D-67-3). Every life area picker ends with **+ Add the five wisdom life areas** while the user lacks at least one of the five. Choosing it opens a confirm that names what it will do: "Add Money, Relationships and Character as life areas? You already have Work and Faith." with **Add** and **Cancel**. After **Add** the new areas appear in the picker. When the user has all five, the item is not shown | FR-03 | Should |
| GW-FR-05 | **Five-step Daily Log** (D-67-1). A progress line at the top reads "{n} of 4 required steps done"; Execute carries the tag **Optional** and never counts. **3. Plan** shows today's action, the **Next dream step** (not one of the 3, BR-67-6) and **Today's top 3**. Items already chosen on Today appear here; adding, removing and replacing work as on Today, and a 4th item opens the Top 3 is full dialog. **4. Execute** lists each top-3 item. A task shows **Right thing?** (Yes / No), **Quality** (1–5) and **Finished?** (Yes / No), the same three scores as on Tasks, each saved on change. A step shows a **Done** tick only (steps are not scored). Empty top 3: "No top 3 for today. Add them in Plan." | FR-06, FR-07, daily routine | Must |
| GW-FR-06 | **Character qualities.** The Character Log's **Quality** is a choice: Honesty, Kindness, Generosity, Graciousness, Other. **Other** shows a text box; saving Other with it empty shows "Write the quality, or pick one of the four." Earlier entries keep their text; an entry whose text matches one of the four (case ignored) shows as that quality, any other as Other | FR-08 | Should |
| GW-FR-07 | **Your last 4 weeks.** The Character Log starts with a card: a count for each of the four qualities and one count for Other, over the last 28 days. Below it: "Least practised: {quality}. Practise it this week?" The least practised is the lowest count of the four; a tie goes to the first in the order Honesty, Kindness, Generosity, Graciousness. Other is never suggested. With no entries in 28 days the card reads "Log a quality to see your last 4 weeks." | US-06 | Should |
| GW-FR-08 | **Outcome.** When a relationship entry's status is set to Resolved, an **Outcome (optional)** box (up to 2,000 characters) appears under the status. Resolving never needs it. Reopening keeps the outcome | FR-09 data | Should |
| GW-FR-09 | **What happened?** The Reflect step gains **What happened? (optional)** between "Did I live it out today?" and **Lesson**, up to 2,000 characters with a counter. Over the limit: "Keep it to 2,000 characters." It does not change when a day counts as complete | FR-10 | Must |
| GW-FR-10 | **Streak and open conflicts in the weekly summary.** The **This week** group shows **Streak**: for a past week, the streak on its Sunday ("Streak on Sunday: 6 days"); for the current week, "Streak today: {n} days". The **Wisdom** group lists **Open conflicts**: every open relationship entry, oldest first, with person, date logged, "{n} days open" and a link that opens the entry. An entry appears in every week's summary until it is resolved (BR-08). None: "No open conflicts." | FR-11, BR-08 | Must |
| GW-FR-11 | **Update your vision.** The monthly summary starts with a card showing the current dream's description, success definition and target date, and two buttons: **It still fits** and **Edit the dream** (opens the dream form; saving it records the choice; cancelling records nothing). The choice is stored for the month (D-67-9) and the card then reads "You confirmed your vision on {date}." or "You updated your vision on {date}." with **Change**. For the current month the buttons open on the month's last day and read "Opens on {date}" until then; past months are open. No current dream: "Choose a current dream to review your vision." with a link to Dreams | FR-12, BR-07 | Should |
| GW-FR-12 | **Dashboard: Routine and Progress charts, 12 weeks.** The V66 chart becomes two charts over the last 12 weeks, the current week last and labelled "This week". **Routine**: complete days per week as bars (0–7), with **Streak** and **Longest streak** above it. **Progress**: lines for Task diligence %, Steps done % and (from V68) Tasks done %, on a 0–100 % scale; tapping a legend item hides or shows its line. A week with nothing to measure shows a gap, not 0 | FR-13 | Should |
| GW-FR-13 | **Reminder hours.** Account settings → **Reminders** shows one row per reminder: a switch and, while it is on, an hour picker (00:00 to 23:00). Defaults: Morning 08:00, Evening 19:00. One line above the rows: "Times are in your time zone: {zone}." with a **Change** link. A reminder is sent once a day, at or after its hour (BR-67-7). The rows are, in order: Morning, Evening, Plan your week (V68), Weekly review | FR-16 | Should |
| GW-FR-14 | **Growth metrics** (D-67-4). Admin → **Growth metrics**, permission *View growth metrics*. A month picker (default: last full month). Sections, in order: **Wisdom** (this BRD), **Mentoring** (V68), **Dream conversion** (V69) and **Shared**. Each figure shows name, value, target, and "Target met" or "Below target". Wisdom figures: **BO-1 Habit**: per week, active users with 5+ complete days ÷ active users, averaged over the weeks that start in the month. **BO-2 Right things**: the average Task diligence % over user-weeks with scored tasks. **BO-3 Reflection**: users with 3+ Weekly Reviews saved in the month ÷ active users in the month. **BO-4 Retention** (shown once, under Shared): users who signed up 90–120 days before the month's last day and were active in its last 30 days ÷ those users. **BO-5 Routine time**: median routine minutes per complete day. Shared also shows the number of active users. A figure whose base is fewer than 10 users shows "Too few users (fewer than 10)" | BO-1 to BO-5, NFR-02 | Should |
| GW-FR-15 | **Hide the wisdom tools.** Account settings → **Appearance** gains **Hide the wisdom tools** (off by default). When on: the sidebar's Wisdom-based management group, the Daily Log card on Today, the Wisdom panel and the Routine chart on the Dashboard, and the weekly summary's Wisdom group are hidden, and the morning reminder links to Today instead of the Daily Log. Today's top 3 and the Next dream step (V69) stay. Data is kept; the pages still open by address. Turning it off shows everything again | R-05 | Could |
| GW-FR-16 | **Focus next month.** The Monthly Review gains **Focus next month (optional)**, up to 500 characters, with the same opening rule as GW-FR-11. Existing Monthly Review fields stay editable as today | FR-12, BR-07 | Should |
| GW-FR-17 | **Weekly summary groups** (D-67-10). The weekly summary shows five groups, in order. **This week** (open by default): Complete days, Streak, Tasks done % (V68), Steps done %, Task diligence %, Time on the dream. **Dream and chains**: Chains (V69), sessions done, engines used, steps to "Add a backup path". **Partners and gaps**: partners edited, Stage changes (V68), requests, "Source needed". **Wisdom**: verses, top verse, character entries, Open conflicts. **Setbacks and passion**: attempts, open setbacks, criticism entries (V69 adds changes made), passion. The other groups start folded and show a count in their heading ("Partners and gaps · 3"). Each existing V66 line moves into one group, unchanged. Next week's focus and top verse fields (Sunday fields) stay below the groups | FR-11, D-66-12 | Must |

## 8. Business rules

| ID | Rule |
| --- | --- |
| BR-67-1 | Extra reading is offered only on the last day of a month with fewer than 31 days, and only for chapters greater than that day |
| BR-67-2 | A verse's chapter and verse number must exist in `proverbs_verses`; otherwise 400 with "Proverbs has 31 chapters. Pick a chapter from 1 to 31." or "Proverbs {chapter} has {n} verses. Pick a verse from 1 to {n}." |
| BR-67-3 | Execute is optional; BR-05 is unchanged |
| BR-67-4 | Growth metrics never returns a figure built on fewer than 10 users and never returns per-user rows, names, emails or ids |
| BR-67-5 | V67 migrations only add tables, columns, enum values and reference rows (as BR-66-1) |
| BR-67-6 | The Next dream step is never one of Today's top 3 and never counts toward the limit of 3 (BR-03) |
| BR-67-7 | Each reminder type is sent at most once per user per day. Changing the hour after today's reminder was sent does not send a second one |
| BR-67-8 | One vision check per user per month: the last choice made wins |

## 9. Data changes (migrations)

All additive (BR-67-5). Numbers follow V139.

| Migration | Change |
| --- | --- |
| V140__verse_location.sql | `verses.chapter`, `verses.verse_number` (nullable); index on `(chapter, verse_number)` |
| V141__reflection_and_outcome.sql | `daily_entries.what_happened`; `relationship_entries.outcome` |
| V142__monthly_vision_check.sql | New table `monthly_checks` (user, `month_start`, `vision_still_fits` nullable boolean: true = It still fits, false = updated, `vision_checked_on`, `next_month_focus`), one row per user and month. As built, a table of its own rather than `reviews` columns, so the check and the focus need no saved Monthly Review (D-67-9, BR-67-8). Removed with the account and included in the export |
| V143__reminder_hours.sql | `app_users.reminder_morning_hour`, `reminder_evening_hour` (nullable; null = server default) |
| V144__hide_wisdom.sql | `app_users.hide_wisdom` default false. The permission `VIEW_GROWTH_METRICS` lives in code (the `Permission` list), so it needs no migration; no role row holds it by default |

One new user table (`monthly_checks`). Character qualities are stored as text, as today. Growth metrics reads existing tables
(`daily_entries`, `daily_focus`, `reviews`, `app_users`, `security_events` sign-ins).

## 10. Non-functional requirements

| ID | Requirement |
| --- | --- |
| GW-NFR-01 | The Daily Log with five steps still loads in under 2 s on 4G (NFR-01) and keeps the median routine at 10 minutes or less (NFR-02, measured by GW-FR-14) |
| GW-NFR-02 | Growth metrics loads in under 5 s for 10,000 users. Figures may be cached for one day; the page shows "Updated {date, time}" |
| GW-NFR-03 | Screen rule UX-07 for every new control. Verse buttons read "Verse {n}" to a screen reader; hour pickers are labelled with the reminder name; the two charts have a table alternative |
| GW-NFR-04 | Every new string is added to `km.ts` and listed in `docs/km-review-v67.csv` |
| GW-NFR-05 | What happened?, Outcome and the vision check are private like the rest of the log (GS-NFR-03): no coach, no AI, no admin |
| GW-NFR-06 | Account export (JSON, CSV, PDF, Excel) and account deletion include every new column |

## 11. Acceptance criteria (automated tests)

| Test | Covers | Given | When | Then |
| --- | --- | --- | --- | --- |
| AC-67-01 | GW-FR-01 | Today is 28 Feb 2027 | Open Daily Log | Proverbs 28; a folded **Extra reading (optional)** lists Proverbs 29, 30, 31 |
| AC-67-02 | GW-FR-01 | Today is 15 Feb | Open Daily Log | No Extra reading |
| AC-67-03 | GW-FR-01 | Today is 29 Feb 2028 | Open Daily Log | Extra reading lists Proverbs 30, 31 |
| AC-67-04 | GW-FR-02, 03 | Reading Proverbs 16 | Tap verse 3, write own words, Save | Reference "Proverbs 16:3", chapter 16 and verse 3 stored; the verse text shows in the Verse Library |
| AC-67-05 | GW-FR-02 | Verse 3 tapped | Type "Proverbs 3:5" in Reference by hand, Save | Saved as a text-only reference; no chapter or verse number |
| AC-67-06 | BR-67-2 | – | Save a verse with chapter 32 | 400; "Proverbs has 31 chapters. Pick a chapter from 1 to 31." next to Reference |
| AC-67-07 | GW-FR-03 | A verse linked to Proverbs 16:3 | Search the Verse Library for "commit" (a word only in its WEB text) | The verse is found |
| AC-67-08 | GW-FR-04 | The user has Work and Faith only | Choose Add the five wisdom life areas | The confirm names Money, Relationships and Character; after **Add** those three exist; Work and Faith unchanged |
| AC-67-09 | GW-FR-04 | The user has all five | Open a life area picker | No Add the five wisdom life areas item |
| AC-67-10 | GW-FR-05 | Three top-3 items today | Add a 4th in Plan | Top 3 is full dialog; Replace swaps the chosen item |
| AC-67-11 | GW-FR-05 | A task in the top 3 | In Execute set Right thing? Yes, Quality 4, Finished? Yes | Saved with no Save button; the same scores show on Tasks; counted in Task diligence % |
| AC-67-12 | GW-FR-05 | A step in the top 3 | Open Execute | The step shows a Done tick only; ticking it marks the step done, with Undo |
| AC-67-13 | GW-FR-05, BR-67-3 | Read, Capture, Plan, Reflect done; Execute empty | Open Daily Log | "4 of 4 required steps done"; the day is complete; streak +1 |
| AC-67-14 | BR-67-6 | Three top-3 items and a Next dream step | Open Plan | All four shown; no Top 3 is full dialog |
| AC-67-15 | GW-FR-06 | – | Save a quality of Other with no text | "Write the quality, or pick one of the four." |
| AC-67-16 | GW-FR-06 | An entry saved before V67 with "kindness" | Open the Character Log | Shown as Kindness |
| AC-67-17 | GW-FR-07 | Honesty ×3, Generosity ×1 in the last 28 days | Open the Character Log | Counts 3, 0, 1, 0, Other 0; "Least practised: Kindness. Practise it this week?" |
| AC-67-18 | GW-FR-07 | No entries in 28 days | Open the Character Log | "Log a quality to see your last 4 weeks." |
| AC-67-19 | GW-FR-08 | An open relationship entry | Set Resolved, leave Outcome empty, Save | Saved; the Outcome box appeared once Resolved was chosen |
| AC-67-20 | GW-FR-09 | Reflect step | Type 2,001 characters in What happened? | "Keep it to 2,000 characters."; with it empty the day still counts as complete |
| AC-67-21 | GW-FR-10 | An open conflict logged 10 days ago | Open the weekly summary | Listed under Wisdom → Open conflicts with person, date and "10 days open"; after it is resolved it is no longer listed |
| AC-67-22 | GW-FR-10 | Wednesday of the current week, streak 5 | Open the weekly summary | "Streak today: 5 days" |
| AC-67-23 | GW-FR-11, 16 | 30 Apr, current dream set | Open the Monthly Review | Update your vision with both buttons enabled; Focus next month open |
| AC-67-24 | GW-FR-11, 16 | 15 Apr | Open the Monthly Review | Buttons and Focus next month disabled with "Opens on 30 Apr" |
| AC-67-25 | GW-FR-11 | 30 Apr | Choose It still fits | Card reads "You confirmed your vision on 30 Apr 2027." with Change |
| AC-67-26 | GW-FR-11 | 30 Apr, no current dream | Open the Monthly Review | "Choose a current dream to review your vision." with a link |
| AC-67-27 | GW-FR-12 | 12 weeks of data; one week with no planned tasks | Open the Dashboard | Routine bars for 12 weeks; Progress lines with a gap for that week; tapping a legend item hides its line |
| AC-67-28 | GW-FR-13, BR-67-7 | Morning hour set to 06:00 | Reminder job at 06:05 and 07:05 in the user's zone | One morning reminder, at 06:05 only |
| AC-67-29 | BR-67-7 | Morning reminder sent at 08:00 | At 09:00 the user changes the hour to 10:00 | No second reminder that day |
| AC-67-30 | GW-FR-14 | An admin without *View growth metrics* | Open Growth metrics | 403; "You do not have access to this page." |
| AC-67-31 | GW-FR-14 | 9 active users in the month | Open Growth metrics | Each figure reads "Too few users (fewer than 10)" |
| AC-67-32 | GW-FR-14 | 12 users with known entries | Open Growth metrics | BO-1 to BO-5 match the expected values; the response has no names, emails or ids |
| AC-67-33 | GW-NFR-05 | User B's daily entry and relationship entry | User A saves What happened? or Outcome on them by id | 404; "We could not find this item." |
| AC-67-34 | GW-FR-15 | Hide the wisdom tools on | Open the sidebar, Today, the Dashboard and the weekly summary | No Wisdom group, no Daily Log card, no Wisdom panel or Routine chart, no Wisdom group in the summary; Today's top 3 shown; /daily-log still opens; the morning reminder links to Today |
| AC-67-35 | GW-FR-15 | Hide the wisdom tools on, then off | Open Today | Everything is back; no data changed |
| AC-67-36 | GW-FR-17 | Any week | Open the weekly summary | Five groups in order; This week open, the others folded with a count; every V66 line present in one group |

## 12. Implementation phases

| Phase | Content | Requirements |
| --- | --- | --- |
| 1 – Must | V140, V141; Extra reading, pick a verse, five-step Daily Log, What happened?, weekly summary groups, streak and open conflicts | GW-FR-01, 02, 05, 09, 10, 17 |
| 2 – Should | V142, V143; verse text everywhere, five life areas, character choices and last 4 weeks, Outcome, Update your vision, Focus next month, Routine and Progress charts, reminder hours | GW-FR-03, 04, 06, 07, 08, 11, 12, 13, 16 |
| 3 – Should / Could | V144; Growth metrics, Hide the wisdom tools | GW-FR-14, 15 |

Each phase ends with `mvn verify` (line ≥ 94 %, branch ≥ 75 %), the full frontend suite with `--testTimeout=20000`, the
build, and the Sonar new-code gate.

## 13. Risks

| ID | Risk | Mitigation |
| --- | --- | --- |
| R-67-1 | A five-step Daily Log makes the routine longer than 10 minutes | Execute is optional and marked so; items chosen on Today are already filled in; one row per item; GW-FR-14 measures it (BO-67-3) |
| R-67-2 | Growth metrics is read as a way to watch users | Figures only, a 10-user floor, a separate permission given to no role (D-67-4) |
| R-67-3 | Two ways to plan Today's top 3 (Today and the Daily Log) drift apart | Both use the same daily focus list and endpoints; AC-67-10, AC-67-14 |
| R-67-4 | Fixed life areas clash with users' own Vision Areas | An offer only, only for the missing ones, and only as the last item in the picker (D-67-3) |
| R-67-5 | Moving weekly summary lines into groups surprises current users | Nothing removed; This week open by default; group headings show counts; listed in release notes |

## 14. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-67-1 | Should the Wisdom BRD's 12-week window replace V66's 8 weeks, or be a choice? | Replace (GW-FR-12) |
| Q-67-2 | Who may hold *View growth metrics*: Admin by default, or no one until granted? | No one until granted |
| Q-67-3 | NFR-03 "encrypted at rest": is the host's disk encryption enough, or should reflections, conflicts and character notes be encrypted per field (no search inside them)? | Host encryption now; confirm with the host's documents; field encryption as a later BRD if legal review asks |
| Q-67-4 | Does Extra reading need a "read" tick that counts somewhere? | No (BR-67-1) |
| Q-67-5 | Should the four character qualities be translated by the content advisor before the Khmer review? | Yes |
| Q-67-6 | Is moving existing weekly summary lines into the five groups (GW-FR-17) acceptable under D-66-1? | Yes: nothing is removed or merged |

## Sign-off

| Name | Role | Decision | Date |
| --- | --- | --- | --- |
| | Sponsor | | |
| | Product owner | | |
| | Content advisor | | |
| | Khmer reviewer | | |
