# Business Requirements Document

> **Document note:** BRD **V87.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V86.0.0. Everything in those documents stays in force unless a requirement below changes it. It improves
> an existing feature, **reminders** (FR-77, V19, V32, V66 to V69): the right language, a link that works, one message
> instead of three, actions from the message, and reminders on the phone for people who want them. It does not remove a
> reminder, a setting or any data.
>
> **Source:** the product owner's request of 23 Dec 2026, "recommend next BRD improvement current feature", and the
> answer "Yes" to better reminders.
>
> **Checked against** `main` at `09b8482` (V86 merged) by reading the code. Files read: `service/ReminderJob.java`,
> `service/ReminderService.java` (366 lines), `service/mail/ReminderMailer.java`, `service/ai/AiReminderService.java`,
> `service/StreamlineNudges.java`, `service/ActivityService.java`, `entity/AppUser.java`, `application.yml`,
> `render.yaml`, `components/common/ReminderSettingsCard.tsx`, `components/today/CatchUpDialog.tsx`,
> `i18n/I18nContext.tsx`, `public/manifest.webmanifest`. No reminder was sent from production for this document.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v87.0.0 · **Status:** Decisions D-87-1 to D-87-7 answered
> (all option A, 23 Dec 2026); built, awaiting UAT · **Date:** 23 Dec 2026

---

## 1. Executive Summary

V76 and V78 to V86 made VMS easier once it is open. Reminders are for the moment when it is **not** open, and they
have changed little since V69. Today a reminder is a plain English email that a person can read but not use.

- **Wrong language.** Every reminder is written in English in the code. The app keeps the chosen language only in the
  browser, so the server does not know who reads Khmer.
- **Often no way back in.** The link to Today is left out unless `REMINDERS_TODAY_URL` is set, and `render.yaml` does
  not set it.
- **Up to three emails on one day.** The morning, evening and Monday "Plan your week" reminders are sent separately.
- **Nothing to press.** To finish or move one late task, a person opens the app, signs in, and looks for it.
- **The same line every day.** After three quiet days the email says "You have not updated anything for 3 days or
  more", and says it again every day, with no end.
- **Nothing on the phone.** V85 and V86 made VMS good on a phone, but the phone never says that something is due.

V87 changes this in five steps:

1. **Right words, right link:** Khmer or English, a button to the right page, at most one morning and one evening
   message a day.
2. **Act from the message:** **Done**, **Move to tomorrow** and **Open** for the items that matter most.
3. **On the phone:** the same reminders as phone notifications, only for people who turn them on.
4. **A kinder return:** after a quiet spell, one small next step, fewer messages, and then silence.
5. **Know if it helps:** counts of what was sent and who came back, never names or plan content.

## 2. Project Background

### Current state (checked in the code, 23 Dec 2026)

| Area | What it does today |
|---|---|
| When | `ReminderJob` runs every 15 minutes. Each person gets their reminders at or after their own hour (morning 8, evening 19 by default) in their time zone. |
| Daily email | Late and due items (at most 10), the weekly review, dream reviews, Streamline "Remind me" items, a weekly Streamline suggestion, a report reminder, an optional AI line. Nothing to say means nothing is sent, unless **Morning** is on. |
| Evening email | "Did you apply today's verse?", only while the day has no answer. Sent also to people who hide the wisdom tools. |
| Monday email | "Choose the tasks you will do this week", as its own email. |
| Quiet spell | No change to steps, tasks or check-ins for 3 days adds one line, every day until something changes. |
| Language | English text in `ReminderService`. The language choice is in the browser's storage only (`I18nContext`). |
| Links | `REMINDERS_TODAY_URL`, `REMINDERS_REPORTS_URL` and `REMINDERS_WEEK_PLAN_URL`; all blank by default and none in `render.yaml`. The evening email has no link at all. |
| Format | Plain text, one subject for the daily email: "Your Vision Mapping day". |
| Settings | One card, on the Dashboard and in Account settings: daily, address, report, Streamline, morning, evening, Sunday review, Monday plan, hours, time zone, **Send test email**. |
| No mail server | With `MAIL_HOST` unset nothing is sent, and the card says so. |
| A failed email | The day is marked as reminded before the email is sent, so a failed send is logged and not tried again. |
| Phone | The site has an app manifest with `display: browser`, no service worker and no notifications. V71 left push out of scope. |

### Strengths (keep)

1. Off until the person turns it on (FR-77).
2. A quiet day sends nothing.
3. Each person's own hours, time zone and address; a new address must be confirmed (V20).
4. One person's failure never stops the reminders of others.
5. Plan content never goes into the server log.
6. The due, review and Streamline rules are the same as on Today. V87 reuses them and writes no second set.

### Gaps (change)

| # | Gap | Effect |
|---|---|---|
| G1 | The server does not know the person's language | Khmer readers get English |
| G2 | Links depend on settings that are not set | A reminder without a next step |
| G3 | Three separate emails | More noise, and people turn reminders off |
| G4 | No action in the message | A 5-second job becomes a visit |
| G5 | The quiet-spell line repeats daily | It reads as blame, then as spam |
| G6 | Nothing on the phone | People who live on their phone miss it |
| G7 | A failed send is lost | The person hears nothing that day |
| G8 | Nobody knows if reminders help | Choices are guesses |

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-87-1 | In the person's language | 100% of reminders go out in the language the person last chose. |
| BO-87-2 | Always a way in | 100% of reminders carry a working link to the right page. |
| BO-87-3 | Less noise | At most one morning and one evening message a day for each person, on each channel they chose. |
| BO-87-4 | Quick to act | From opening an email reminder to one task marked done: at most 2 taps and 10 seconds, without signing in. |
| BO-87-5 | People come back | Share of reminders followed by a visit within 24 hours. The first four weeks give the starting value; the target is 20% above it after three months. |
| BO-87-6 | People keep them on | Fewer than 5% of people turn reminders off in a month. |

BO-87-5 and BO-87-6 are targets to confirm after four weeks of counts; there are no figures today.

## 4. Project Scope & Deliverables

### Project Scope

**In scope**
- The daily, evening, Monday, Sunday, report and Streamline reminders that exist today: words, language, links, timing
  and grouping.
- Saving the language choice to the account.
- **Done**, **Move to tomorrow** and **Open** from a reminder, and turning reminders off from an email.
- Phone and computer notifications through the browser (web push), off until turned on (D-87-3).
- Counts for program admins on **Growth metrics**.
- Khmer drafts, the user guide, the threat model, the API document and the changelog.

**Out of scope**
- SMS, Telegram, WhatsApp and native iOS or Android apps.
- New kinds of reminder, and a separate time for each task.
- Reminders written or timed by AI. The existing AI line (V9) stays as it is and moves into the new layout.
- Using VMS offline. The service worker only shows notifications; it does not store pages or plan data.
- Account and security emails (password, codes, notices), except that they share the new email layout later.
- Messages from a coach to a participant.

### Project Deliverables

1. Decisions D-87-1 to D-87-7 answered.
2. Language saved to the account; every reminder in Khmer or English.
3. One morning and one evening message, with a readable layout and working links.
4. Safe action links and the small page they open.
5. Phone notifications with their settings (D-87-3).
6. The kinder return.
7. Counts on Growth metrics.
8. `docs/UAT_V87.md`, `docs/km-review-v87.csv`, user guide, `docs/API.md`, `docs/THREAT_MODEL.md`, changelog.

## 5. Assumptions & Constraints

### Assumptions
- A mail server is set up in production (`MAIL_HOST`). **To confirm before phase 2:** press **Send test email** in
  Account settings. Without mail, only phone notifications can work.
- Most people who use reminders read them on a phone.
- Today's rules for what is late, due and stuck are right; V87 does not change them.

### Constraints
- The stack does not change (CLAUDE.md): Spring Boot, PostgreSQL and Flyway, React and MUI. A new library needs the
  product owner's yes (D-87-7).
- Original wording, simple English, no emoji. No blame and no pressure in any message.
- Soft delete only for plan data. Used and expired action links, and old send counts, are technical records and are
  cleaned up on a schedule, like password reset tokens.
- Rule 14: an admin never sees another person's reminders, items or answers. Counts only.
- On iPhone and iPad, web notifications work only after the person adds VMS to the Home Screen. This is Apple's rule.
- Migrations start at the next free number when the build begins (V169 today).
- Files stay under 800 lines; new-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer (23 Dec 2026) |
|---|---|---|---|---|
| D-87-1 | How does the server know the language? | **A.** Save the choice to the account when the person changes it, and once from the browser for people who already chose. **B.** Add a separate "Language for reminders" setting. | **A**: one choice, nothing new to learn | **A** |
| D-87-2 | What can a person do from an email without signing in? | **A.** Mark that one item done or move it to tomorrow, after one confirming press on a small page; the link works once per item, for 48 hours. **B.** Only **Open**; every change needs a sign-in. | **A**: it is the point of V87. The risk is small: one item, and it can be undone | **A** |
| D-87-3 | Phone notifications? | **A.** Yes, through the browser, off until turned on (changes V71's out-of-scope line). **B.** No, email only in V87. | **A**, as its own phase, so the email work does not wait for it | **A** |
| D-87-4 | What shows on a locked phone? | **A.** Counts only: "2 tasks are due today". Titles only if the person turns on **Show task names**. **B.** Task titles always. | **A**: a plan can be private | **A** |
| D-87-5 | What happens when a person stays away? | **A.** A return message on days 3, 7 and 14, no other reminders in between, then nothing until they come back. **B.** Keep the daily email, with kinder words. | **A**: silence is kinder than a daily email nobody reads | **A** |
| D-87-6 | How many messages a day? | **A.** At most one morning and one evening message; Monday, Sunday, report and Streamline lines join the morning one. **B.** Keep separate emails as today. | **A** | **A** |
| D-87-7 | How are phone notifications sent? | **A.** Our own small sender on Java's built-in cryptography, checked against the published test values; no new library. **B.** Add a web-push library to the backend. | **A**: keeps the stack as it is. **B** is less code but adds a library to watch for security fixes. Only needed if D-87-3 is A | **A** |

The product owner chose **A** for all seven on 23 Dec 2026.

## 6. Functional Requirements

### 6.1 WP1 Right words, right link

| ID | Requirement |
|---|---|
| FR-87-01 | The language choice is saved to the account (`en` or `km`). Choosing a language in the app saves it. A person who chose one before V87 has it saved once at their next visit. The browser keeps its own copy, so the sign-in page works as today. If saving fails, the app still changes language and tries again at the next visit. |
| FR-87-02 | Every reminder is written in the saved language; English when none is saved. The words live in one place for each language, not inside `ReminderService`. Dates and numbers follow the language. |
| FR-87-03 | Links use the site address the server already has (`FRONTEND_URL`). `REMINDERS_TODAY_URL`, `REMINDERS_REPORTS_URL` and `REMINDERS_WEEK_PLAN_URL` still win when they are set. |
| FR-87-04 | The morning message is one message (D-87-6). Its parts, in this order, each only when there is something to say: today's Focus or what is due; late items; "You asked to be reminded about"; reviews that are due; **Plan your week** on Monday; the Sunday review; the report; one Streamline suggestion; the AI line. |
| FR-87-05 | The message starts with one sentence that says the most useful thing, for example "3 tasks are due today. The first is Draft the project title." The subject says the same in fewer words: "3 due today, 1 late". |
| FR-87-06 | At most 5 items are listed, late items first by date, then due today by priority; the rest is "and 4 more" with a link. Late is written in words ("2 days late"), not as OVERDUE. |
| FR-87-07 | Emails have a simple layout with one solid button, **Open today**, and a plain-text part with the same words and links. No pictures are loaded from outside and nothing tracks whether the email was opened. |
| FR-87-08 | The evening message keeps its rule (only while the day has no answer) and gets a link to the evening part of the Daily Log. With the wisdom tools hidden it asks about the day instead: "How did today go? Close your day in one minute." and links to **Close the day**; it is not sent once the day is closed. |
| FR-87-09 | A reminder that could not be sent is tried again on the next runs, at most 3 times and never after 3 hours past the person's hour. A person never gets the same reminder twice. |
| FR-87-10 | Every reminder email has **Turn off these reminders**, which opens a small page with one confirming button and works without signing in. Mail programs that offer their own unsubscribe button can use it too. |

### 6.2 WP2 Act from the message

| ID | Requirement |
|---|---|
| FR-87-11 | The first 3 items in a morning email each have **Done**, **Move to tomorrow** and **Open**. Steps with tasks have **Open** only, because their progress comes from their tasks. |
| FR-87-12 | **Done** and **Move to tomorrow** open a small VMS page that names the item and shows one button to confirm. Opening the link changes nothing by itself, because mail programs open links to check them. |
| FR-87-13 | After the press, the page says what happened ("Done: Draft the project title"), offers **Undo** while the page is open and for at most 10 minutes, and **Open today**. |
| FR-87-14 | An action follows the same rules as in the app. If the app refuses the change, the page says why in one sentence and offers **Open**. **Move to tomorrow** past the step's date is allowed, as in the app today, and the page says so: "This is now after its step's date." The change is recorded like any other change by that person. |
| FR-87-15 | A link belongs to one person, one item and one action, works once, and ends after 48 hours. It stops working when the item was already done, moved or archived, when reminders are turned off, or when the account is not active. The page then says so in words and offers **Open today**. |
| FR-87-16 | **Open** goes to the item's record. A person who is signed out signs in first and then lands on that record. |

### 6.3 WP3 On the phone (D-87-3)

| ID | Requirement |
|---|---|
| FR-87-17 | The reminder settings show **Notifications on this device**, off at first, with **Turn on**. The browser's own question appears only after that press, never by itself. |
| FR-87-18 | If the browser said no before, or cannot show notifications, the card says so in one sentence and how to change it. On iPhone and iPad it first explains, in three short steps, how to add VMS to the Home Screen. |
| FR-87-19 | Each device is on its own list line ("Chrome on Android, added 23 Dec 2026") with **Remove**. Signing out on a device removes that device. |
| FR-87-20 | The person chooses where reminders go: **Email**, **This device** or **Both**. The same hours and the same rules apply to both. |
| FR-87-21 | A notification shows counts only: "2 tasks are due today" (D-87-4). **Show task names** adds the first title. Pressing it opens Today. |
| FR-87-22 | Notification buttons **Open** and **Move to tomorrow** appear only when task names are shown and only one item is due. Where a phone cannot show buttons, the notification still opens Today. |
| FR-87-23 | A device that no longer exists is removed by itself. If no device is left and email is off, the app says on Today: "Reminders have nowhere to go. Choose where to get them." |
| FR-87-24 | **Send a test** sends to the chosen places and says for each whether it was sent. |

### 6.4 WP4 A kinder return

| ID | Requirement |
|---|---|
| FR-87-25 | A quiet spell starts after 3 days without a change or a visit to Today. The daily and evening reminders then stop, and a return message goes out on day 3, day 7 and day 14 (D-87-5). |
| FR-87-26 | The return message has no counts of late work and no blame. It names one small next step (the next dream step, or the shortest open task) and has one button, **Catch up**, which opens Today with the Catch up window. |
| FR-87-27 | The day 14 message says it is the last one: "We will stop writing for now. Your plan is safe and will be here when you come back." |
| FR-87-28 | Reminders start again by themselves the day after the person's next visit. Nothing has to be turned on again. |
| FR-87-29 | A report reminder the person set still goes out during a quiet spell, because they asked for that day. |

### 6.5 WP5 One clear settings card, and knowing if it helps

| ID | Requirement |
|---|---|
| FR-87-30 | The reminder card has three groups: **What** (the morning message and its parts, the evening message), **When** (hours and time zone) and **Where** (email address, devices). Existing choices are kept. |
| FR-87-31 | **See an example** shows tomorrow's morning message as it would look now, in the person's language. Nothing is sent. |
| FR-87-32 | Growth metrics has a **Reminders** section for program admins: messages sent, actions used, people who came back within 24 hours, people who turned reminders off, by week and by channel. Any figure from fewer than 10 people reads "Too few users". |
| FR-87-33 | Counts keep the person, the day, the kind and the channel for 90 days, and no title or text. They are removed with the account. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-87-01 | Action and turn-off links use 256-bit random tokens, stored as hashes, sent only over HTTPS, never written to a log. Tries are limited per network and per token, like share links. |
| NFR-87-02 | A `GET` never changes anything. Changes need the press on the page. The page sends no address to other sites, is not kept in caches and cannot be shown inside another site. |
| NFR-87-03 | The small page shows only the item's title and the result, never the rest of the plan. |
| NFR-87-04 | The server sends notifications only to the known push services of the browsers (a fixed list), so a false device address cannot make it call other places. |
| NFR-87-05 | The notification keys are set in the server's settings, never in the repository. Without them the device part of the card is hidden. |
| NFR-87-06 | The service worker only shows notifications and opens links. It stores no page, no token and no plan data, and the site's security headers are not weakened. |
| NFR-87-07 | The run for 1,000 people with reminders on finishes within 5 minutes, and one failure never stops the rest. With two servers running, a person still gets one message. |
| NFR-87-08 | The small page and the settings card work at 320 px, from the keyboard and with a screen reader; controls are at least 44 px; one solid button per screen. |
| NFR-87-09 | Every new string has a Khmer draft in `docs/km-review-v87.csv`. Emails show Khmer correctly in Gmail, Outlook and Apple Mail. |
| NFR-87-10 | Everything is tied to the signed-in person or the link's person. Tests prove that one person's link, device or count cannot reach another person's data. |

### Business rules

| ID | Rule |
|---|---|
| BR-87-1 | Reminders stay off until the person turns them on. V87 turns nothing on for anybody. |
| BR-87-2 | At most one morning and one evening message a day on each chosen channel. A changed hour never sends a second one. |
| BR-87-3 | Nothing to say means nothing is sent. |
| BR-87-4 | **Tomorrow** is the day after the press, in the person's time zone, not the day after the email. |
| BR-87-5 | A quiet spell never hides or changes plan data. |

### Data and API (outline; final names in the build)

| Item | Purpose |
|---|---|
| `app_users.language` | FR-87-01 |
| `app_users.reminder_channel`, `reminder_show_titles` | FR-87-20, FR-87-21 |
| `reminder_links` (user, item, action, token hash, ends at, used at) | FR-87-10 to FR-87-15 |
| `push_devices` (user, address, keys, label, added at) | FR-87-17 to FR-87-23 |
| `reminder_sends` (user, day, kind, channel, state, tries); one row for each person, day, kind and channel | FR-87-09, FR-87-32, BR-87-2, NFR-87-07 |
| `GET` / `POST /api/public/reminder-links/{token}` | Read, then confirm |
| `GET` / `POST` / `DELETE /api/reminders/devices`, `GET /api/reminders/example` | Devices and the example |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-87-01 | I choose Khmer in the app. My next reminder is in Khmer. A person who chose English gets English on the same morning. |
| AC-87-02 | With only `FRONTEND_URL` set, every reminder has a link, and it opens the right page. |
| AC-87-03 | On a Monday with the morning, plan-your-week and Streamline reminders on, I get one morning message, not two. |
| AC-87-04 | I have 7 items, 2 of them late. The email lists 5, late ones first, "2 days late" in words, then "and 2 more". |
| AC-87-05 | I press **Done** in the email, then **Confirm** on the page: the task is Done in the app, without signing in. **Undo** puts it back. |
| AC-87-06 | Opening the **Done** link without pressing the button changes nothing. |
| AC-87-07 | The same link a second time, after 48 hours, or after the task was archived says why it no longer works and changes nothing. |
| AC-87-08 | **Move to tomorrow** on a task due on its step's last day moves it, and the page says it is now after its step's date. |
| AC-87-09 | On an Android phone I turn on notifications, press **Send a test** and get one. On an iPhone I get the three steps first. |
| AC-87-10 | With **Show task names** off, no title appears on the locked screen. |
| AC-87-11 | I stay away. I get one message on days 3, 7 and 14 and nothing else, then nothing. I come back; the next morning my normal reminder is back. |
| AC-87-12 | The mail server fails once at 08:00. I get the reminder on a later run, once. |
| AC-87-13 | **Turn off these reminders** in the email turns them off after one press, without signing in. |
| AC-87-14 | After the update, my old reminder choices are the same, and nobody who had reminders off gets one. |
| AC-87-15 | A program admin sees weekly counts and "Too few users" below 10, and no name, title or text. |
| AC-87-16 | With mail and notification keys unset, the app starts, the card says what is missing, and nothing fails. |

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Result |
|---|---|---|
| 1 Decide | D-87-1 to D-87-7 | Answered 23 Dec 2026: all option A. Still to confirm: mail works in production |
| 2 Right words, right link | FR-87-01 to FR-87-09 | Khmer and English, one message, a link in each |
| 3 Act from the message | FR-87-10 to FR-87-16 | **Done**, **Move to tomorrow**, turn off |
| 4 A kinder return | FR-87-25 to FR-87-29 | No more daily "not updated" line |
| 5 On the phone | FR-87-17 to FR-87-24 | Notifications for people who turn them on |
| 6 Settings, counts and checks | FR-87-30 to FR-87-33, threat model, Khmer drafts, guide, UAT script | AC-87-01 to AC-87-16 checked |

Phases 2 to 4 are useful without phase 5, so they can be released first.

### Tests to add

- Backend: each message part in both languages; grouping; the 5-item limit; retry and no second send; quiet-spell days
  with a moved clock; time zones across midnight; link once, expiry, wrong person, archived item; a `GET` changes nothing;
  counts below 10.
- The notification sender against the published test values of the web push standards.
- Frontend: the small page in every state; the settings card; the refused, not supported and iPhone cases.
- Browser: email link to done task at 360 px and 1280 px; accessibility checks on the page and the card.

**Build note (Phases 2 to 6, built on `mony070`):** built as proposed, with these differences.

- **The quiet spell rests only reminders that come every day.** Plan your week, the weekly review and a report reminder
  are for a day the person chose, so they still go out, like FR-87-29. Someone with only those gets no return messages.
- **The page behind a link keeps the token after a `#`** (`/reminder#…`), so no web server sees or logs it (NFR-87-01).
- **Counts below 10 people are withheld one figure at a time, zero included**, so a small number says nothing about anyone.
  A person who turns reminders off is counted once a day.
- **Turning on a device moves "My email" to "Email and my devices".** Otherwise the new device would stay silent.
- **Changing or resetting the password removes all devices**, not only the one in use.
- **NFR-87-07 measured:** 14 ms for each person with a morning and an evening message (one test person, 250 days, test database and a
  stand-in mail server), so about 14 seconds for 1,000 people. A real mail server adds its own time.
- **Not checked by a machine:** Khmer in Gmail, Outlook and Apple Mail, and a notification on a real phone. Both are in
  [UAT_V87.md](../UAT_V87.md).

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Somebody else opens a forwarded email and presses **Done** | One item, one action, once, 48 hours, with Undo; the page shows nothing else. D-87-2 B removes the risk and the benefit. |
| Mail programs open links by themselves | Opening never changes anything (FR-87-12). |
| Emails go to spam | Plain layout, an unsubscribe option, no tracking. The sender's domain records (SPF, DKIM, DMARC) must be set by whoever owns the domain. |
| Render or the mail service limits sending | Tries are spread over the runs; the counts show what failed. |
| Notifications feel like pressure | Off at first, counts only, two a day at most, silence after 14 quiet days. |
| iPhone users cannot find the setting | Three short steps in the card; email stays the default. |
| Khmer wording is weak | Drafts go to the reviewer before release; the words are in one place, so a fix is quick. |
| Two agents change the same files | Reminder files are not part of V86. `render.yaml`, `km.ts` and `App.tsx` changes stay small. |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-87-1 to D-87-7; confirms mail in production; UAT on their own phone |
| Khmer reviewer | Reviews `docs/km-review-v87.csv`, the emails first |
| Whoever runs Render | Sets `MAIL_HOST` and, for phase 5, the notification keys |
| Developer (Claude Code, `mony070`) | Builds phases 2 to 6, tests and documentation |

### Open questions

1. Does production have `MAIL_HOST` set, and does **Send test email** arrive? (Needed before phase 2.)
2. Is `no-reply@visionmapping.app` a domain the product owner controls? Without it, many emails will go to spam.
3. Should account emails (password, codes) use the saved language too? (Proposed: yes, in a later BRD, after the
   reminder texts are reviewed.)
4. Should a coach see that a participant has been quiet for 14 days? (Proposed: no in V87; it needs the participant's
   agreement.)

### Other candidates considered for V87

| Candidate | Why not now |
|---|---|
| Reviewing Khmer inside the app (proposed in BRD 86) | Still valuable and small. Good next BRD; V87 adds more Khmer to review. |
| Phone versions of Dashboard, Partners, Reviews and others (BRD 86, open question 2) | Better after V85 and V86 have been used for a few weeks. |
| Calendar and Gmail for the assistant (D-83-6) | Bigger, with more privacy questions. |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-87-1 to D-87-7: option A | 23 Dec 2026 |
