# BRD detail – V67: Wisdom-based personal management: close the remaining gaps (V67)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V67 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | V66 built most of the Wisdom BRD: the Daily Log (Proverbs by date, verse of the day, one action, evening reflection, streak), the Verse Library, top-3 scoring and Task diligence %, the Character and Relationship logs, weekly and monthly summaries, CSV and PDF export, and reminders. **Of 16 functional requirements, 5 are met, 10 are partly met and 1 conflicts. Of 8 business rules, 5 are met and 3 are partly met.** The five business objectives cannot be measured yet.<br>The gaps are small, but some are in the daily routine itself, which is where the BRD expects its value to come from:<br>- The routine skips its **Execute** step. The Daily Log plans one action and the Next dream step, but not Today's top 3.<br>- **Capturing a verse** means typing the reference by hand. You cannot tap the verse you just read.<br>- Short months **lose chapters 29 to 31** with no offer to catch up.<br>- The reflection has no **"What happened?"** note, and a conflict has no **Outcome**.<br>- The Character Log cannot show **which qualities you neglect** (US-06).<br>- The weekly summary has no **streak** and does not **list open conflicts** (BR-08). The monthly summary does not **prompt a vision update** or open on the last day (BR-07). The dashboard shows 8 weeks, not 12, and has no streak trend.<br>- **Reminder times are fixed** by the server; the user cannot choose them (FR-16).<br>- There is **no way to measure BO-1 to BO-5** (habit, right things, reflection, retention, routine time). |

## 2. Project Background

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Gap analysis | Status: **Met** (built and tested), **Partly** (built, with something missing), **Missing**, or **Conflicts** (built differently on purpose). |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

4 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BO-67-1` | Every Wisdom BRD objective is measurable · **Target:** BO-1 to BO-5 shown on one admin report, updated daily · **Measured by:** The report (GW-FR-14) | 3. Business objectives | Target defined; result not recorded |
| `BO-67-2` | No loss of data or features · **Target:** 0 records removed or changed by V67 migrations · **Measured by:** Migration review, route test | 3. Business objectives | Target defined; result not recorded |
| `BO-67-3` | The routine stays short · **Target:** Median routine time 10 minutes or less with five steps · **Measured by:** GW-FR-14, BO-5 figure | 3. Business objectives | Target defined; result not recorded |
| `BO-1` | to BO-5 · **Status:** **Missing** · **Gap:** No report of % users with 5+ complete days, diligence, weekly reviews, 90-day retention or median routine time · **V67:** GW-FR-14 | 4.3 Objectives, non-functional and other | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 3. Business objectives | BO-1 to BO-5 of the Wisdom BRD apply unchanged. V67 adds: |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Scope › 5.1 In scope | GW-FR-01 to GW-FR-17 (section 7), their migrations (section 9), the shared terms and screen rules (section 5.3) and Khmer drafts for every new string. |
| 5. Scope › 5.2 Out of scope | - Removing or merging anything (D-66-1). Moving an existing line into a group (GW-FR-17) or drawing existing lines on a second chart (GW-FR-12) is not a removal.<br>- A second Bible translation (Wisdom BRD scope).<br>- Field-level encryption, until Q-67-3 is answered.<br>- Showing any admin a user's entries. The KPI report has figures only (D-67-4). |
| 5. Scope › 5.3 Shared terms and screen rules (V67, V68, V69) | **Terms**<br>**Term (use this):** **Week** · **Meaning:** Monday 00:00 to Sunday 23:59 in the user's time zone. Shown as "Week of 21 Dec" · **Do not write:** "7 days", "this period"<br>**Term (use this):** **Month** · **Meaning:** Calendar month in the user's time zone. On Growth metrics only: calendar month in UTC · **Do not write:** "period"<br>**Term (use this):** **Today's top 3** · **Meaning:** The daily focus list: at most 3 tasks or steps for today. The same list on Today and in the Daily Log · **Do not write:** "daily focus", "top tasks"<br>**Term (use this):** **Top 3 is full dialog** · **Meaning:** The dialog that opens when a 4th item is added and offers to replace one (GS-FR-16) · **Do not write:** "4th-task dialog", "3-task dialog"<br>**Term (use this):** **Next dream step** · **Meaning:** The one open step of the current dream suggested for today (GS-FR-12, D-69-9). The same step on Today and in the Daily Log. It is never one of Today's top 3 · **Do not write:** "top dream step", "top step"<br>**Term (use this):** **Current dream** · **Meaning:** The dream the user marks as current (D-66-3) · **Do not write:** "active dream", "main dream"<br>**Term (use this):** **Complete day** · **Meaning:** A day with Read, Capture, Plan and Reflect done (BR-05). A week has 0–7 · **Do not write:** "full day"<br>**Term (use this):** **Streak** · **Meaning:** Complete days in a row up to today, or up to the week's Sunday for a past week · **Do not write:** –<br>**Term (use this):** **Task diligence %** · **Meaning:** Of this week's tasks marked as the right thing, the share finished (D-66-6). Help line: "Of the tasks you marked as the right thing, how many you finished." · **Do not write:** "diligence" alone<br>**Term (use this):** **Steps done %** · **Meaning:** Steps planned for this week that are done ÷ steps planned for this week (V66). Help line: "Steps you planned for this week that are done." · **Do not write:** "planned-step completion", "step completion"<br>**Term (use this):** **Tasks done %** · **Meaning:** Tasks planned for this week that are Completed ÷ tasks planned for this week (V68, BR-04). Help line: "Tasks you planned for this week that are done." · **Do not write:** "weekly completion %", "tasks-done rate"<br>**Term (use this):** **Weekly summary** / **monthly summary** · **Meaning:** The generated part at the top of the **Weekly Review** / **Monthly Review** page (D-66-12) · **Do not write:** Using the page name for the summary, or the reverse<br>**Term (use this):** **Full check** / **Quick check** · **Meaning:** The 18-statement chain check (1–10) and the 6-question chain check (1–5), both on **Chain Assessment** (D-66-4) · **Do not write:** "full chain check", "chain test"<br>**Term (use this):** **Partner status** / **partner stage** · **Meaning:** Status is what is stored and edited (To contact, Contacted, In talks, Waiting, Active, Agreed, Completed, Declined). Stage is what users see in summaries and history: Identified, Contacted, In talks, Agreed, Declined (D-66-5) · **Do not write:** Mixing the two<br>**Term (use this):** **Source** (of a gap) · **Meaning:** The partner, helper or text that can fill a goal gap (V68) · **Do not write:** "supplier", "who or what"<br>**Term (use this):** **Resource type** · **Meaning:** Money, Time, Equipment, Contacts or Other, on a resource gap (V68) · **Do not write:** "kind" (Helper already has a *kind*)<br>**Term (use this):** **This week's plan** · **Meaning:** The view on Tasks that lists the tasks planned for a week (V68) · **Do not write:** "week plan", "weekly planner"<br>**Term (use this):** **Active user** · **Meaning:** A user with a successful sign-in, or a saved Daily Log day, in the week (for a month figure: in the month) · **Do not write:** "engaged user"<br>**Term (use this):** **Growth metrics** · **Meaning:** The admin report of anonymous figures (GW-FR-14) · **Do not write:** "KPI page", "metrics dashboard"<br>**Term (use this):** **Hide the wisdom tools** · **Meaning:** The user setting in GW-FR-15 · **Do not write:** "Hide Wisdom" |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

24 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `UX-01` | **Defaults.** New optional fields start empty and never block saving. New settings and reminders are off unless a requirement says otherwise. Optional fields show "(optional)" after the label | 5.3 Shared terms and screen rules (V67, V68, V69) | Built |
| `UX-02` | **One-tap changes.** Ticks, choices, **Done**, **Close gap** and similar save at once, with no Save button, and show an **Undo** toast for 5 seconds. Forms with typed text save with one **Save** | 5.3 Shared terms and screen rules (V67, V68, V69) | Built |
| `UX-03` | **Error messages.** Every rejected input shows one plain sentence next to the field that says what is wrong and how to fix it (the sentences are given in the requirements). A request for another user's record returns 404 and the screen says "We could not find this item." A missing permission returns 403 and the screen says "You do not have access to this page." Never a bare code | 5.3 Shared terms and screen rules (V67, V68, V69) | Built |
| `UX-04` | **Time and dates.** Durations as "2 h 15 min" (under an hour: "45 min"). Dates as "21 Dec 2026". Weeks as "Week of 21 Dec" | 5.3 Shared terms and screen rules (V67, V68, V69) | Built |
| `UX-05` | **Empty states.** A new section with nothing to show displays one line saying why, and at most one link to start. It is not hidden, unless a requirement says so | 5.3 Shared terms and screen rules (V67, V68, V69) | Built |
| `UX-06` | **Labels.** Buttons start with a verb ("Close gap", "Add as a new partner"), except Done, Save, Cancel and Undo. Questions end with "?". Use the terms above, with the same capitals | 5.3 Shared terms and screen rules (V67, V68, V69) | Built |
| `UX-07` | **Access.** Every new control works by keyboard and screen reader, has a visible label and a touch target of at least 44 × 44 px (WCAG 2.1 AA) | 5.3 Shared terms and screen rules (V67, V68, V69) | Built |
| `GW-FR-01` | **Extra reading.** On the last day of a month with fewer than 31 days, the Daily Log's Read step shows a folded section **Extra reading (optional)** under today's chapter. It lists the chapters after today's day number up to 31 (on 28 Feb: Proverbs 29, 30, 31; on 30 Apr: Proverbs 31). Opening a chapter shows its text. Nothing is stored and the streak is not affected · **Source:** FR-01 AC 3 · **Priority:** Must | 7. Functional requirements | Built |
| `GW-FR-02` | **Pick a verse.** In the Read step each verse is a button labelled with its number. Tapping one highlights it, fills the Capture step's **Reference** with "Proverbs {chapter}:{verse}", stores the chapter and verse number, and shows the verse text above **In my own words**. Tapping another verse replaces the choice; tapping the chosen verse again clears it. Typing in Reference by hand clears the link and saves a text-only reference, as today · **Source:** FR-02 AC · **Priority:** Must | 7. Functional requirements | Built |
| `GW-FR-03` | **Verse text everywhere.** A verse with a chapter and verse number shows its WEB text in the Verse Library and as the weekly summary's top verse. The Verse Library search also matches that text · **Source:** FR-02, FR-03 data · **Priority:** Should | 7. Functional requirements | Built |
| `GW-FR-04` | **Add the five wisdom life areas** (D-67-3). Every life area picker ends with **+ Add the five wisdom life areas** while the user lacks at least one of the five. Choosing it opens a confirm that names what it will do: "Add Money, Relationships and Character as life areas? You already have Work and Faith." with **Add** and **Cancel**. After **Add** the new areas appear in the picker. When the user has all five, the item is not shown · **Source:** FR-03 · **Priority:** Should | 7. Functional requirements | Built |
| `GW-FR-05` | **Five-step Daily Log** (D-67-1). A progress line at the top reads "{n} of 4 required steps done"; Execute carries the tag **Optional** and never counts. **3. Plan** shows today's action, the **Next dream step** (not one of the 3, BR-67-6) and **Today's top 3**. Items already chosen on Today appear here; adding, removing and replacing work as on Today, and a 4th item opens the Top 3 is full dialog. **4. Execute** lists each top-3 item. A task shows **Right thing?** (Yes / No), **Quality** (1–5) and **Finished?** (Yes / No), the same three scores as on Tasks, each saved on change. A step shows a **Done** tick only (steps are not scored). Empty top 3: "No top 3 for today. Add them in Plan." · **Source:** FR-06, FR-07, daily routine · **Priority:** Must | 7. Functional requirements | Built |
| `GW-FR-06` | **Character qualities.** The Character Log's **Quality** is a choice: Honesty, Kindness, Generosity, Graciousness, Other. **Other** shows a text box; saving Other with it empty shows "Write the quality, or pick one of the four." Earlier entries keep their text; an entry whose text matches one of the four (case ignored) shows as that quality, any other as Other · **Source:** FR-08 · **Priority:** Should | 7. Functional requirements | Built |
| `GW-FR-07` | **Your last 4 weeks.** The Character Log starts with a card: a count for each of the four qualities and one count for Other, over the last 28 days. Below it: "Least practised: {quality}. Practise it this week?" The least practised is the lowest count of the four; a tie goes to the first in the order Honesty, Kindness, Generosity, Graciousness. Other is never suggested. With no entries in 28 days the card reads "Log a quality to see your last 4 weeks." · **Source:** US-06 · **Priority:** Should | 7. Functional requirements | Built |
| `GW-FR-08` | **Outcome.** When a relationship entry's status is set to Resolved, an **Outcome (optional)** box (up to 2,000 characters) appears under the status. Resolving never needs it. Reopening keeps the outcome · **Source:** FR-09 data · **Priority:** Should | 7. Functional requirements | Built |
| `GW-FR-09` | **What happened?** The Reflect step gains **What happened? (optional)** between "Did I live it out today?" and **Lesson**, up to 2,000 characters with a counter. Over the limit: "Keep it to 2,000 characters." It does not change when a day counts as complete · **Source:** FR-10 · **Priority:** Must | 7. Functional requirements | Built |
| `GW-FR-10` | **Streak and open conflicts in the weekly summary.** The **This week** group shows **Streak**: for a past week, the streak on its Sunday ("Streak on Sunday: 6 days"); for the current week, "Streak today: {n} days". The **Wisdom** group lists **Open conflicts**: every open relationship entry, oldest first, with person, date logged, "{n} days open" and a link that opens the entry. An entry appears in every week's summary until it is resolved (BR-08). None: "No open conflicts." · **Source:** FR-11, BR-08 · **Priority:** Must | 7. Functional requirements | Built |
| `GW-FR-11` | **Update your vision.** The monthly summary starts with a card showing the current dream's description, success definition and target date, and two buttons: **It still fits** and **Edit the dream** (opens the dream form; saving it records the choice; cancelling records nothing). The choice is stored for the month (D-67-9) and the card then reads "You confirmed your vision on {date}." or "You updated your vision on {date}." with **Change**. For the current month the buttons open on the month's last day and read "Opens on {date}" until then; past months are open. No current dream: "Choose a current dream to review your vision." with a link to Dreams · **Source:** FR-12, BR-07 · **Priority:** Should | 7. Functional requirements | Built |
| `GW-FR-12` | **Dashboard: Routine and Progress charts, 12 weeks.** The V66 chart becomes two charts over the last 12 weeks, the current week last and labelled "This week". **Routine**: complete days per week as bars (0–7), with **Streak** and **Longest streak** above it. **Progress**: lines for Task diligence %, Steps done % and (from V68) Tasks done %, on a 0–100 % scale; tapping a legend item hides or shows its line. A week with nothing to measure shows a gap, not 0 · **Source:** FR-13 · **Priority:** Should | 7. Functional requirements | Built |
| `GW-FR-13` | **Reminder hours.** Account settings → **Reminders** shows one row per reminder: a switch and, while it is on, an hour picker (00:00 to 23:00). Defaults: Morning 08:00, Evening 19:00. One line above the rows: "Times are in your time zone: {zone}." with a **Change** link. A reminder is sent once a day, at or after its hour (BR-67-7). The rows are, in order: Morning, Evening, Plan your week (V68), Weekly review · **Source:** FR-16 · **Priority:** Should | 7. Functional requirements | Built |
| `GW-FR-14` | **Growth metrics** (D-67-4). Admin → **Growth metrics**, permission *View growth metrics*. A month picker (default: last full month). Sections, in order: **Wisdom** (this BRD), **Mentoring** (V68), **Dream conversion** (V69) and **Shared**. Each figure shows name, value, target, and "Target met" or "Below target". Wisdom figures: **BO-1 Habit**: per week, active users with 5+ complete days ÷ active users, averaged over the weeks that start in the month. **BO-2 Right things**: the average Task diligence % over user-weeks with scored tasks. **BO-3 Reflection**: users with 3+ Weekly Reviews saved in the month ÷ active users in the month. **BO-4 Retention** (shown once, under Shared): users who signed up 90–120 days before the month's last day and were active in its last 30 days ÷ those users. **BO-5 Routine time**: median routine minutes per complete day. Shared also shows the number of active users. A figure whose base is fewer than 10 users shows "Too few users (fewer than 10)" · **Source:** BO-1 to BO-5, NFR-02 · **Priority:** Should | 7. Functional requirements | Built |
| `GW-FR-15` | **Hide the wisdom tools.** Account settings → **Appearance** gains **Hide the wisdom tools** (off by default). When on: the sidebar's Wisdom-based management group, the Daily Log card on Today, the Wisdom panel and the Routine chart on the Dashboard, and the weekly summary's Wisdom group are hidden, and the morning reminder links to Today instead of the Daily Log. Today's top 3 and the Next dream step (V69) stay. Data is kept; the pages still open by address. Turning it off shows everything again · **Source:** R-05 · **Priority:** Could | 7. Functional requirements | Built |
| `GW-FR-16` | **Focus next month.** The Monthly Review gains **Focus next month (optional)**, up to 500 characters, with the same opening rule as GW-FR-11. Existing Monthly Review fields stay editable as today · **Source:** FR-12, BR-07 · **Priority:** Should | 7. Functional requirements | Built |
| `GW-FR-17` | **Weekly summary groups** (D-67-10). The weekly summary shows five groups, in order. **This week** (open by default): Complete days, Streak, Tasks done % (V68), Steps done %, Task diligence %, Time on the dream. **Dream and chains**: Chains (V69), sessions done, engines used, steps to "Add a backup path". **Partners and gaps**: partners edited, Stage changes (V68), requests, "Source needed". **Wisdom**: verses, top verse, character entries, Open conflicts. **Setbacks and passion**: attempts, open setbacks, criticism entries (V69 adds changes made), passion. The other groups start folded and show a count in their heading ("Partners and gaps · 3"). Each existing V66 line moves into one group, unchanged. Next week's focus and top verse fields (Sunday fields) stay below the groups · **Source:** FR-11, D-66-12 · **Priority:** Must | 7. Functional requirements | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

13 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-01` | Chapter = day of month in the user's zone · **Status:** Met · **Note:** `app_users.time_zone` | 4.2 Business rules | Built |
| `BR-02` | One verse of the day per entry; more go to the library · **Status:** Met | 4.2 Business rules | Built |
| `BR-03` | At most 3 top tasks a day · **Status:** Met · **Note:** The Next dream step is not one of the 3 (BR-67-6) | 4.2 Business rules | Built |
| `BR-04` | Diligence % per week · **Status:** Met · **Note:** Task diligence % (D-66-6) | 4.2 Business rules | Built |
| `BR-05` | Streak needs read, capture, plan, reflect · **Status:** Met | 4.2 Business rules | Built |
| `BR-67-1` | Extra reading is offered only on the last day of a month with fewer than 31 days, and only for chapters greater than that day | 8. Business rules | Built |
| `BR-67-2` | A verse's chapter and verse number must exist in `proverbs_verses`; otherwise 400 with "Proverbs has 31 chapters. Pick a chapter from 1 to 31." or "Proverbs {chapter} has {n} verses. Pick a verse from 1 to {n}." | 8. Business rules | Built |
| `BR-67-3` | Execute is optional; BR-05 is unchanged | 8. Business rules | Built |
| `BR-67-4` | Growth metrics never returns a figure built on fewer than 10 users and never returns per-user rows, names, emails or ids | 8. Business rules | Built |
| `BR-67-5` | V67 migrations only add tables, columns, enum values and reference rows (as BR-66-1) | 8. Business rules | Built |
| `BR-67-6` | The Next dream step is never one of Today's top 3 and never counts toward the limit of 3 (BR-03) | 8. Business rules | Built |
| `BR-67-7` | Each reminder type is sent at most once per user per day. Changing the hour after today's reminder was sent does not send a second one | 8. Business rules | Built |
| `BR-67-8` | One vision check per user per month: the last choice made wins | 8. Business rules | Built |

### 6.39 Decision register, V1 to V70 (current system only)

10 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-67-1` | **The Daily Log becomes the five-step routine:** 1 Read, 2 Capture, 3 Plan, 4 Execute (optional), 5 Reflect. Plan shows Today's top 3 (the same list as on Today). Execute scores the top 3. BR-05 is unchanged: a complete day still needs Read, Capture, Plan and Reflect, so a day without tasks can still count · **Why:** FR-06, FR-07 in the routine; no streak history changes | 6. Decisions (proposed) | In force |
| `D-67-2` | **A captured verse may point to its text.** `verses` gains optional `chapter` and `verse_number`. When set, the text is read from `proverbs_verses` (WEB) and shown in the Daily Log and the Verse Library. A typed reference without them still works · **Why:** FR-02 data; old verses keep working | 6. Decisions (proposed) | In force |
| `D-67-3` | **The five wisdom life areas are an offer, not a change.** Life area pickers offer **Add the five wisdom life areas** (Work, Money, Relationships, Character, Faith). It creates as Vision Areas only the ones the user lacks (matched by name, case ignored). Nothing is renamed. The offer is the last item of the picker list, so it never interrupts · **Why:** FR-03 without breaking D-66-7 | 6. Decisions (proposed) | In force |
| `D-67-4` | **Growth metrics holds figures only.** It shows counts and percentages across users, never a name, email, id or entry. A figure based on fewer than 10 users shows "Too few users (fewer than 10)". It needs a new permission, *View growth metrics*, which no role has by default. The built-in Admin role holds every permission in code (D-23-2), so Admin sees Growth metrics; every other role needs it granted under Roles · **Why:** D-23-3: an admin never sees plan data | 6. Decisions (proposed) | In force |
| `D-67-5` | BR-06's running weekly summary stays (D-66-12). Only the Sunday fields wait for Sunday · **Why:** Users like seeing the week fill in | 6. Decisions (proposed) | In force |
| `D-67-6` | Backup paths stay on steps (V66). The Wisdom BRD's goal-level backup path is met by the steps under the goal · **Why:** No duplicate field | 6. Decisions (proposed) | In force |
| `D-67-7` | Reminder hours become a user choice, from 00:00 to 23:00 in the user's time zone. The server settings become the defaults · **Why:** FR-16 | 6. Decisions (proposed) | In force |
| `D-67-8` | **Hide the wisdom tools** is a user setting (GW-FR-15). Data is kept and the pages still open by address · **Why:** R-05, Q-66-3 | 6. Decisions (proposed) | In force |
| `D-67-9` | **One vision check per month.** The **Update your vision** card is the only place to record whether the vision still fits. The separate "Vision still fits?" field of 67.0.0 is dropped (it asked the same thing twice) · **Why:** One question, one answer | 6. Decisions (proposed) | In force |
| `D-67-10` | **The weekly summary has five fixed groups** (GW-FR-17). V67, V68 and V69 add their lines to these groups, and existing lines move into them unchanged · **Why:** Three BRDs add 7 lines; without groups the page becomes a long list | 6. Decisions (proposed) | In force |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Functional requirements | Each requirement follows the screen rules UX-01 to UX-07 (section 5.3). |
| 9. Data changes (migrations) | All additive (BR-67-5). Numbers follow V139.<br>**Migration:** V140__verse_location.sql · **Change:** `verses.chapter`, `verses.verse_number` (nullable); index on `(chapter, verse_number)`<br>**Migration:** V141__reflection_and_outcome.sql · **Change:** `daily_entries.what_happened`; `relationship_entries.outcome`<br>**Migration:** V142__monthly_vision_check.sql · **Change:** New table `monthly_checks` (user, `month_start`, `vision_still_fits` nullable boolean: true = It still fits, false = updated, `vision_checked_on`, `next_month_focus`), one row per user and month. As built, a table of its own rather than `reviews` columns, so the check and the focus need no saved Monthly Review (D-67-9, BR-67-8). Removed with the account and included in the export<br>**Migration:** V143__reminder_hours.sql · **Change:** `app_users.reminder_morning_hour`, `reminder_evening_hour` (nullable; null = server default)<br>**Migration:** V144__hide_wisdom.sql · **Change:** `app_users.hide_wisdom` default false. The permission `VIEW_GROWTH_METRICS` lives in code (the `Permission` list), so it needs no migration; no role row holds it by default<br>One new user table (`monthly_checks`). Character qualities are stored as text, as today. Growth metrics reads existing tables (`daily_entries`, `daily_focus`, `reviews`, `app_users`, `security_events` sign-ins). |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `GW-NFR-01` | The Daily Log with five steps still loads in under 2 s on 4G (NFR-01) and keeps the median routine at 10 minutes or less (NFR-02, measured by GW-FR-14) | 10. Non-functional requirements | Built |
| `GW-NFR-02` | Growth metrics loads in under 5 s for 10,000 users. Figures may be cached for one day; the page shows "Updated {date, time}" | 10. Non-functional requirements | Built |
| `GW-NFR-03` | Screen rule UX-07 for every new control. Verse buttons read "Verse {n}" to a screen reader; hour pickers are labelled with the reminder name; the two charts have a table alternative | 10. Non-functional requirements | Built |
| `GW-NFR-04` | Every new string is added to `km.ts` and listed in `docs/km-review-v67.csv` | 10. Non-functional requirements | Built |
| `GW-NFR-05` | What happened?, Outcome and the vision check are private like the rest of the log (GS-NFR-03): no coach, no AI, no admin | 10. Non-functional requirements | Built |
| `GW-NFR-06` | Account export (JSON, CSV, PDF, Excel) and account deletion include every new column | 10. Non-functional requirements | Built |

### Source text: non-functional, security and privacy notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 4. Gap analysis › 4.3 Objectives, non-functional and other | **Item:** Open question: KJV or WEB · **Status:** Answered · **Gap:** WEB (D-66-2) · **V67:** – |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

36 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-67-01` | **Covers:** GW-FR-01 · **Given:** Today is 28 Feb 2027 · **When:** Open Daily Log · **Then:** Proverbs 28; a folded **Extra reading (optional)** lists Proverbs 29, 30, 31 | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-02` | **Covers:** GW-FR-01 · **Given:** Today is 15 Feb · **When:** Open Daily Log · **Then:** No Extra reading | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-03` | **Covers:** GW-FR-01 · **Given:** Today is 29 Feb 2028 · **When:** Open Daily Log · **Then:** Extra reading lists Proverbs 30, 31 | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-04` | **Covers:** GW-FR-02, 03 · **Given:** Reading Proverbs 16 · **When:** Tap verse 3, write own words, Save · **Then:** Reference "Proverbs 16:3", chapter 16 and verse 3 stored; the verse text shows in the Verse Library | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-05` | **Covers:** GW-FR-02 · **Given:** Verse 3 tapped · **When:** Type "Proverbs 3:5" in Reference by hand, Save · **Then:** Saved as a text-only reference; no chapter or verse number | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-06` | **Covers:** BR-67-2 · **When:** Save a verse with chapter 32 · **Then:** 400; "Proverbs has 31 chapters. Pick a chapter from 1 to 31." next to Reference | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-07` | **Covers:** GW-FR-03 · **Given:** A verse linked to Proverbs 16:3 · **When:** Search the Verse Library for "commit" (a word only in its WEB text) · **Then:** The verse is found | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-08` | **Covers:** GW-FR-04 · **Given:** The user has Work and Faith only · **When:** Choose Add the five wisdom life areas · **Then:** The confirm names Money, Relationships and Character; after **Add** those three exist; Work and Faith unchanged | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-09` | **Covers:** GW-FR-04 · **Given:** The user has all five · **When:** Open a life area picker · **Then:** No Add the five wisdom life areas item | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-10` | **Covers:** GW-FR-05 · **Given:** Three top-3 items today · **When:** Add a 4th in Plan · **Then:** Top 3 is full dialog; Replace swaps the chosen item | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-11` | **Covers:** GW-FR-05 · **Given:** A task in the top 3 · **When:** In Execute set Right thing? Yes, Quality 4, Finished? Yes · **Then:** Saved with no Save button; the same scores show on Tasks; counted in Task diligence % | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-12` | **Covers:** GW-FR-05 · **Given:** A step in the top 3 · **When:** Open Execute · **Then:** The step shows a Done tick only; ticking it marks the step done, with Undo | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-13` | **Covers:** GW-FR-05, BR-67-3 · **Given:** Read, Capture, Plan, Reflect done; Execute empty · **When:** Open Daily Log · **Then:** "4 of 4 required steps done"; the day is complete; streak +1 | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-14` | **Covers:** BR-67-6 · **Given:** Three top-3 items and a Next dream step · **When:** Open Plan · **Then:** All four shown; no Top 3 is full dialog | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-15` | **Covers:** GW-FR-06 · **When:** Save a quality of Other with no text · **Then:** "Write the quality, or pick one of the four." | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-16` | **Covers:** GW-FR-06 · **Given:** An entry saved before V67 with "kindness" · **When:** Open the Character Log · **Then:** Shown as Kindness | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-17` | **Covers:** GW-FR-07 · **Given:** Honesty ×3, Generosity ×1 in the last 28 days · **When:** Open the Character Log · **Then:** Counts 3, 0, 1, 0, Other 0; "Least practised: Kindness. Practise it this week?" | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-18` | **Covers:** GW-FR-07 · **Given:** No entries in 28 days · **When:** Open the Character Log · **Then:** "Log a quality to see your last 4 weeks." | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-19` | **Covers:** GW-FR-08 · **Given:** An open relationship entry · **When:** Set Resolved, leave Outcome empty, Save · **Then:** Saved; the Outcome box appeared once Resolved was chosen | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-20` | **Covers:** GW-FR-09 · **Given:** Reflect step · **When:** Type 2,001 characters in What happened? · **Then:** "Keep it to 2,000 characters."; with it empty the day still counts as complete | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-21` | **Covers:** GW-FR-10 · **Given:** An open conflict logged 10 days ago · **When:** Open the weekly summary · **Then:** Listed under Wisdom → Open conflicts with person, date and "10 days open"; after it is resolved it is no longer listed | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-22` | **Covers:** GW-FR-10 · **Given:** Wednesday of the current week, streak 5 · **When:** Open the weekly summary · **Then:** "Streak today: 5 days" | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-23` | **Covers:** GW-FR-11, 16 · **Given:** 30 Apr, current dream set · **When:** Open the Monthly Review · **Then:** Update your vision with both buttons enabled; Focus next month open | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-24` | **Covers:** GW-FR-11, 16 · **Given:** 15 Apr · **When:** Open the Monthly Review · **Then:** Buttons and Focus next month disabled with "Opens on 30 Apr" | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-25` | **Covers:** GW-FR-11 · **Given:** 30 Apr · **When:** Choose It still fits · **Then:** Card reads "You confirmed your vision on 30 Apr 2027." with Change | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-26` | **Covers:** GW-FR-11 · **Given:** 30 Apr, no current dream · **When:** Open the Monthly Review · **Then:** "Choose a current dream to review your vision." with a link | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-27` | **Covers:** GW-FR-12 · **Given:** 12 weeks of data; one week with no planned tasks · **When:** Open the Dashboard · **Then:** Routine bars for 12 weeks; Progress lines with a gap for that week; tapping a legend item hides its line | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-28` | **Covers:** GW-FR-13, BR-67-7 · **Given:** Morning hour set to 06:00 · **When:** Reminder job at 06:05 and 07:05 in the user's zone · **Then:** One morning reminder, at 06:05 only | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-29` | **Covers:** BR-67-7 · **Given:** Morning reminder sent at 08:00 · **When:** At 09:00 the user changes the hour to 10:00 · **Then:** No second reminder that day | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-30` | **Covers:** GW-FR-14 · **Given:** An admin without *View growth metrics* · **When:** Open Growth metrics · **Then:** 403; "You do not have access to this page." | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-31` | **Covers:** GW-FR-14 · **Given:** 9 active users in the month · **When:** Open Growth metrics · **Then:** Each figure reads "Too few users (fewer than 10)" | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-32` | **Covers:** GW-FR-14 · **Given:** 12 users with known entries · **When:** Open Growth metrics · **Then:** BO-1 to BO-5 match the expected values; the response has no names, emails or ids | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-33` | **Covers:** GW-NFR-05 · **Given:** User B's daily entry and relationship entry · **When:** User A saves What happened? or Outcome on them by id · **Then:** 404; "We could not find this item." | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-34` | **Covers:** GW-FR-15 · **Given:** Hide the wisdom tools on · **When:** Open the sidebar, Today, the Dashboard and the weekly summary · **Then:** No Wisdom group, no Daily Log card, no Wisdom panel or Routine chart, no Wisdom group in the summary; Today's top 3 shown; /daily-log still opens; the morning reminder links to Today | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-35` | **Covers:** GW-FR-15 · **Given:** Hide the wisdom tools on, then off · **When:** Open Today · **Then:** Everything is back; no data changed | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-67-36` | **Covers:** GW-FR-17 · **Given:** Any week · **When:** Open the weekly summary · **Then:** Five groups in order; This week open, the others folded with a count; every V66 line present in one group | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 17, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – **Wisdom-based personal management gaps**<br>**Item:** Version · **Value:** 67.0.1 – Draft (UX review)<br>**Item:** Date · **Value:** 17 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – Sirymony Sot<br>**Item:** Parent documents · **Value:** [Wisdom-based personal management system – BRD](Steven%20K%20Scott/Wisdom-based%20personal%20management%20system%20–%20BRD.md) (FR-01 to FR-16, BR-01 to BR-08, NFR-01 to NFR-09, BO-1 to BO-5), [BRD 66](VMS_BRD_V66.0.0.md) (D-66-1 to D-66-16), BRD 23 (D-23-3), BRD 34 (D-34-12)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Content advisor, Khmer reviewer<br>**Version:** 67.0.0 · **Change:** First draft. Reviews the Wisdom BRD against the system as built in V66 (`c42389a`) and fills what is still missing or only partly done. Keeps D-66-1: nothing is removed or merged · **Author:** BA<br>**Version:** 67.0.2 · **Change:** As built (2026-12-17): section 9 records the `monthly_checks` table (V142) and the permission held in code (V144); D-67-4 notes that the Admin role holds every permission (D-23-2) · **Author:** Dev |
| 12. Implementation phases | **Phase:** 1 – Must · **Content:** V140, V141; Extra reading, pick a verse, five-step Daily Log, What happened?, weekly summary groups, streak and open conflicts · **Requirements:** GW-FR-01, 02, 05, 09, 10, 17<br>**Phase:** 2 – Should · **Content:** V142, V143; verse text everywhere, five life areas, character choices and last 4 weeks, Outcome, Update your vision, Focus next month, Routine and Progress charts, reminder hours · **Requirements:** GW-FR-03, 04, 06, 07, 08, 11, 12, 13, 16<br>**Phase:** 3 – Should / Could · **Content:** V144; Growth metrics, Hide the wisdom tools · **Requirements:** GW-FR-14, 15<br>Each phase ends with `mvn verify` (line ≥ 94 %, branch ≥ 75 %), the full frontend suite with `--testTimeout=20000`, the build, and the Sonar new-code gate. |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

5 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-67-1` | A five-step Daily Log makes the routine longer than 10 minutes · **Mitigation:** Execute is optional and marked so; items chosen on Today are already filled in; one row per item; GW-FR-14 measures it (BO-67-3) | 13. Risks | Risk recorded in V67 |
| `R-67-2` | Growth metrics is read as a way to watch users · **Mitigation:** Figures only, a 10-user floor, a separate permission given to no role (D-67-4) | 13. Risks | Risk recorded in V67 |
| `R-67-3` | Two ways to plan Today's top 3 (Today and the Daily Log) drift apart · **Mitigation:** Both use the same daily focus list and endpoints; AC-67-10, AC-67-14 | 13. Risks | Risk recorded in V67 |
| `R-67-4` | Fixed life areas clash with users' own Vision Areas · **Mitigation:** An offer only, only for the missing ones, and only as the last item in the picker (D-67-3) | 13. Risks | Risk recorded in V67 |
| `R-67-5` | Moving weekly summary lines into groups surprises current users · **Mitigation:** Nothing removed; This week open by default; group headings show counts; listed in release notes | 13. Risks | Risk recorded in V67 |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

6 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-67-1` | Should the Wisdom BRD's 12-week window replace V66's 8 weeks, or be a choice? · **Proposed answer:** Replace (GW-FR-12) | 14. Open questions | Proposed answer; product owner to confirm |
| `Q-67-2` | Who may hold *View growth metrics*: Admin by default, or no one until granted? · **Proposed answer:** No one until granted | 14. Open questions | Proposed answer; product owner to confirm |
| `Q-67-3` | NFR-03 "encrypted at rest": is the host's disk encryption enough, or should reflections, conflicts and character notes be encrypted per field (no search inside them)? · **Proposed answer:** Host encryption now; confirm with the host's documents; field encryption as a later BRD if legal review asks | 14. Open questions | Proposed answer; product owner to confirm |
| `Q-67-4` | Does Extra reading need a "read" tick that counts somewhere? · **Proposed answer:** No (BR-67-1) | 14. Open questions | Proposed answer; product owner to confirm |
| `Q-67-5` | Should the four character qualities be translated by the content advisor before the Khmer review? · **Proposed answer:** Yes | 14. Open questions | Proposed answer; product owner to confirm |
| `Q-67-6` | Is moving existing weekly summary lines into the five groups (GW-FR-17) acceptable under D-66-1? · **Proposed answer:** Yes: nothing is removed or merged | 14. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Content advisor<br>**Role:** Khmer reviewer |
