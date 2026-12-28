# Business Requirements Document

> **Document note:** BRD **V118.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the
> later BRDs up to V102.1.0. Everything in those documents stays in force unless a requirement below changes it. V118 is
> about **staying informed**: what VMS says when the connection is weak or lost while something is saved, and what it
> says through reminders and notifications. It removes no feature, no field and no data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 118 for implement UX/UI current System save to
> directory docs/ BRD Sprint2/".
>
> **How the request was read:** the request names no topic. The scope was chosen by the assistant that coordinated V117,
> V118 and V119, so that they do not overlap with each other or with the open drafts. The product owner has not confirmed
> this scope. The document advises; it decides nothing.
>
> **Checked against** the code of `main` at `8be2bda3`. The measurements were made in Chromium on 25 Dec 2026 with an app
> built from `656531a8`, at 1280 × 800 and 390 × 844, with a test account. The code of each finding is the same in both
> commits. **(M)** means measured in the browser, **(C)** read in the code. Nothing is built yet.
>
> **Advice of V102:** V102 advised to build the approved versions before writing more BRDs. The product owner asked for
> this one, so it is written; the advice still holds for the order of building.
>
> **Other versions:** on 25 Dec 2026 the documents V103, V105 to V117 and V119 are on `main`; V104 is in an open pull
> request. All are named here without links.
>
> **Document ID:** BRD_VMS_v118 · **Status:** Built on 27 Dec 2026, phases 2 to 4;
> the product owner asked for all phases, so the recommended choice (A) of D-118-1 to D-118-6 was taken. The Khmer review
> and the acceptance by users ([UAT_V118.md](../UAT_V118.md)) are still to do · **Date:** 25 Dec 2026
>
> **Where the build differs:** (1) FR-118-17 asks the server's own health address, not the release file of V100, because
> that file comes from the web server and answers also when VMS itself is stopped. (2) **Only this kind** from a morning
> message turns off the kinds of the morning; the report keeps its own switch. (3) A create without a form of its own,
> such as adding a row with Enter, is recognised by its words after a lost answer, for ten minutes.

---

## 1. Executive Summary

A person trusts a planning app when two things are true: what they save is saved once, and the app speaks up when
something needs them. V94 made the windows of VMS honest about errors, and V87 made the reminders good. Two gaps are left.

| # | Problem found | What V118 does |
|---|---|---|
| P-1 | **A weak connection can save the same thing twice.** When the server saved a task but its answer got lost, the window said "Failed to fetch" and stayed open. A second press on **Add** made a second task (M) | The second press is recognised as the same save. There is one task |
| P-2 | **Outside most windows, a lost connection is reported in the browser's own words.** "Failed to fetch" on Today and on Account, also when VMS is in Khmer. When the server restarts, the person can see a page of HTML code instead of a sentence (M) | One set of clear sentences in both languages, everywhere |
| P-3 | **Nothing is said when the answer does not come.** A reminder switch stood grey for 40 seconds without a word (M). The offline line only knows whether the device has a network, not whether VMS answers | "Still saving…" after a few seconds, then "No answer yet" with a safe **Try again** |
| P-4 | **Reminders can stop without a word.** VMS records whether each one was sent, failed or had nowhere to go, but never shows it to the person (C) | The Reminders card says when the last one was sent, and why one did not arrive |
| P-5 | **Some reminders ask or lead wrongly.** The evening message still asks after the day was closed (C). The report reminder leads to an address that does not exist, and Today opened instead of the reports (M) | The evening message knows that the day is closed; every link opens the page it names |
| P-6 | **The only way to have fewer reminders from a message is to have none.** The link in every message turns off all of them, also the report somebody asked for (C) | **Only this kind**, **Pause for a week**, or **All** |

**P-1 and P-2 matter most.** They can meet anyone on a phone network, on most pages, and doubled tasks make the
numbers of the plan wrong.

### Before and after

| | Today | After (target) |
|---|---|---|
| Tasks after one lost answer and a second press | **2** (M) | 1 |
| Places in the code that show the error text as it comes | 357 in 208 files (C) | 0 for a lost connection |
| Text when the connection fails, VMS in Khmer | "Failed to fetch" (M) | A Khmer sentence |
| Text when the server answers with a web page (502) | 135 characters of HTML code (M) | One sentence |
| Words shown after 40 seconds without an answer | None (M) | "Still saving…" after 5 seconds, a choice after 30 |
| Where a person sees that a reminder failed | Nowhere; only by sending a test (C) | On the Reminders card, and one line on Today |
| Press on **Open your reports** in the report reminder | The start page (M) | The reports |

The values under "After" are targets. They were not tried.

## 2. Project Background

### 2.1 Saving on a weak connection

The connection was broken on purpose for one request at a time. All other requests worked.

| # | Finding | How it was found |
|---|---|---|
| F-1 | **Add to today**, title "Written once". The server saved it; the answer was cut off. The window stayed open and said "Failed to fetch". After the second press on **Add** the account had **two** tasks with this title | M |
| F-2 | The same window, with the server answering 502 and a small web page, as a server in front of a restarting app does. The message box showed the code: `<!DOCTYPE html><html><head><title>502 Bad Gateway…` The reason: an answer that is not JSON is shown as it is | M; `api/apiClient.ts`, `readError` |
| F-3 | Marking the first row on **Today** as done without a connection: "Failed to fetch" and **Try again** | M |
| F-4 | A switch on the Reminders card without a connection: "Failed to fetch". The switch goes back, which is right | M |
| F-5 | F-3 and F-4 in Khmer: the same English words, beside a Khmer button | M |
| F-6 | A switch whose request gets no answer: after 1.5 and after 40 seconds it is grey, it still shows the old state, and there is no text at all | M |
| F-7 | With the device offline, a line says "You are offline. Changes will not be saved until the connection is back." After the connection came back the line went away, but the red "Failed to fetch" stayed | M |
| F-8 | The offline line follows `navigator.onLine` only. On a network that leads nowhere, or when VMS itself is away, it does not show. The page that cannot load already asks the server too (V100) | C; `hooks/useOfflineBanner.ts`, `PageErrorBoundary.tsx` |
| F-9 | `api/apiClient.ts` sets no time limit, for reading or for saving | C |
| F-10 | The server does not recognise a repeated create. `POST /tasks` has nothing that says "this is the same one" | C |

**Why V94 did not solve this.** V94 wrote the right rule: a raw browser text such as "Failed to fetch" is never shown
(FR-94-18). It built it for windows that use its shared code, and left actions made directly on a page, and pages that are
forms themselves, out of scope on purpose. 357 places in 208 files still show the message of the error as it comes. **Add
to today** is a window that kept the old way for saving. V94 also says "Check the list before you try again" after 30
seconds. That is honest, but it gives the work to the person, and a person whose request *failed at once* is not told to
look.

### 2.2 Reminders and notifications

| # | Finding | How it was found |
|---|---|---|
| F-11 | Each message is recorded as sent, failed or skipped ("nowhere to send it") for 90 days, and tried again when it failed. The answer for the Reminders card holds none of this. Only **Send a test** says how it went | C; `ReminderSendState.java`, `ReminderSettingsResponse.java` |
| F-12 | When the phone's address for notifications is no longer valid, VMS removes the device silently. With **My devices** only, Today then says that reminders have nowhere to go. With **Email and my devices**, or with a second device, nobody is told that this phone went quiet | C; `PushNotifier.java:58`, `PushDeviceService.java:69` |
| F-13 | For everyone who sees the wisdom tools, the evening message checks only whether the Daily Log question "Did I apply it?" is answered. Someone who closed the day on Today, but left that part open, still gets "How did today go?" at 19:00. The version for people without the wisdom tools does check it | C; `EveningReminder.java:30-34` |
| F-14 | The same message leads to the Daily Log only, although **Close the day** holds both the daily questions and the reflection (V71) | C |
| F-15 | The report reminder leads to `/reports`. There is no such page: the reports are at `/vision-map/reports`. The browser opened Today | C and M; `ReminderSite.java:29`, `App.tsx:200` |
| F-16 | **Turn off these reminders** opens "Turn off all your reminders?". It is honest, but there is no smaller choice. It also turns off the report reminder and the weekly review. There is no pause anywhere | C; `ReminderLinkPage.tsx:19`, `ReminderLinkActions.java`, `turnOff` |
| F-17 | The first switch, for the main morning message, is the only one that says nothing after it is saved. The five others say that the setting was saved. | M; `ReminderSettingsCard.tsx:181` |
| F-18 | Two switches begin with "Morning:" and a third belongs to the morning message as well, but its name begins with "A weekly". Which messages come, and when, has to be put together from six switches, a list and two times | M |
| F-19 | The card is 1,149 px high on a computer and 1,204 px on a phone, and starts at 1,380 and 1,588 px. V105 already moves it to its own place; V118 leaves that to V105 | M |
| F-20 | On a phone, three of the six switch rows are 38 px high; DESIGN.md asks for 44 | M |

### 2.3 What is good and stays

- After a failed save the switch goes back to the true state, and the window keeps its text.
- At most one message in the morning and one in the evening, silence on a day with nothing to say, and rest after three
  quiet days (V87).
- **Done** and **Move to tomorrow** from the message, without signing in, with **Undo** for 10 minutes. A dead link says
  so in one sentence and offers **Open today** (M).
- Notifications show only numbers until the person chooses otherwise.
- **Send a test** and **See an example**.
- The offline line itself: one place, clear words, both languages.
- No sideways scrolling at 390 px (M).

### 2.4 What other BRDs already cover

| Subject | Where |
|---|---|
| Errors inside the shared windows and forms | V94 (built) |
| A page that cannot load, and a new release | V100 (built) |
| Place, order and search of the settings; unsaved email address in Reminders | V105 |
| The time zone: switches of the card that change it silently, and choosing it | V111 |
| Today itself, closing the day, the line "Reminders have nowhere to go" leading to the right part | V111 |
| VMS not reachable when it is opened; language before sign-in and of account emails | V114 |
| A shared plan or report without a connection | V108, V110 |
| Due follow-ups; dates and paused dreams in reminders | V106; V112 |
| Rules for touch size, keyboard and screen readers in general | V116 |

## 3. Business Objectives

| ID | Objective | How we know |
|---|---|---|
| BO-118-1 | What is saved is saved once | A lost answer and a second press give one record, for every kind in FR-118-03 |
| BO-118-2 | A person always knows whether their work is saved | In 5 of 5 tries on a broken connection, testers say correctly whether it was saved |
| BO-118-3 | Nobody reads the browser's or server's own words | 0 raw texts in the pages of the test in section 9 |
| BO-118-4 | A person who waits for a reminder knows why it did not come | The card gives the reason for each case of FR-118-18 |
| BO-118-5 | A person who gets too many messages chooses fewer, not none | The counts of V87 show "less" and "pause" beside "off" |

No usage figures exist for these problems. How often a connection breaks while saving is not known.

## 4. Project Scope and Deliverables

### In scope

- What VMS does and says when a save or another action fails, takes long, or loses its answer, on every page.
- The offline line.
- The answer of the server to a repeated create.
- The Reminders card: names of the switches, confirmation, and the state of the last message.
- The evening and report reminders, and the page behind **Turn off these reminders**.

### Out of scope

- Everything in table 2.4.
- Working without a connection: keeping changes on the device and sending them later. See section 11.
- Keeping typed text after a page is closed (V71, V98).
- New kinds of reminders, other channels, and more than two messages a day.
- Sign-in, "Verify it's you" and the limits on tries.

### Deliverables

| ID | Deliverable |
|---|---|
| DL-118-1 | One shared way to turn a failed request into a sentence, used by windows and pages |
| DL-118-2 | A repeated create that the server recognises |
| DL-118-3 | "Still saving…" and "No answer yet", and an offline line that knows whether VMS answers |
| DL-118-4 | Reminders card with the last message, the reason when one failed, and clear names |
| DL-118-5 | Evening and report reminders corrected; a page with three choices for fewer messages |
| DL-118-6 | Tests, CHANGELOG, `docs/API.md`, User Guide, DESIGN.md rule, Khmer drafts (`docs/km-review-v118.csv`), `docs/UAT_V118.md` |

## 5. Assumptions & Constraints

### Assumptions

- Part of the people use VMS on a phone network that is sometimes slow or drops.
- A server in front of the app can answer with its own web page while the app restarts.
- Most doubled records are made by a second press after an error, not on purpose.

### Constraints

- The stack does not change: React, TypeScript, Vite, Spring Boot, PostgreSQL, Flyway. No new library.
- Version 1 of the API keeps working. A caller that does not send the new header is served as today.
- DESIGN.md: one primary button on a page, notices share one area, no uppercase labels, no emoji, touch targets of 44 px,
  tested in Khmer at 390 px.
- 357 places cannot be changed by hand in one pull request. The wording is therefore corrected at the source, in
  `apiClient`, so that a page needs no change to show the right sentence.
- New-code coverage at least 80%; the backend minimums stay (94% lines, 75% branches).

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-118-1 | How much of this to build? | **A.** All, in three building phases. **B.** Only saving on a weak connection (phases 2 and 3). **C.** Only the reminders (phase 4). | **A**, with phase 2 first | **A**, taken 27 Dec 2026 because all phases were asked for |
| D-118-2 | How is a doubled save prevented? | **A.** The browser gives each save a number; the server answers a repeated number with the first record. **B.** After a lost answer VMS looks for a record with the same title and asks. **C.** Only a warning to look at the list, as V94 does after 30 seconds. | **A**: it is exact, asks nothing of the person, and two tasks with the same title on purpose stay possible | **A**, taken 27 Dec 2026 because all phases were asked for |
| D-118-3 | What happens after 30 seconds without an answer? | **A.** VMS says "No answer yet" and offers **Try again**; the first request may still arrive and counts once. **B.** VMS repeats the save by itself. **C.** VMS waits on and only says so. | **A**: the person stays in control; safe only together with D-118-2 A | **A**, taken 27 Dec 2026 because all phases were asked for |
| D-118-4 | What does the evening message do when the day is closed? | **A.** It is not sent once the day is closed or the reflection is answered; it leads to **Close the day**, which holds both. **B.** It is still sent when only the reflection is missing, but says so: "Your day is closed. One question is left." **C.** As today. | **A**: one habit in the evening, one message, no nagging | **A**, taken 27 Dec 2026 because all phases were asked for |
| D-118-5 | What can a person choose from a message? | **A.** **Only this kind**, **Pause for a week**, **Turn off all**. **B.** Only this kind, or all. **C.** All, as today. | **A**. The button of mail programs still turns off all, because those programs promise that | **A**, taken 27 Dec 2026 because all phases were asked for |
| D-118-6 | When does VMS speak up about a failed reminder? | **A.** The card always shows the last result; Today shows one line only after two failed days in a row, or when a device was lost. **B.** Only the card. **C.** An email about it. | **A**: a single failure is normal, a second one is a pattern | **A**, taken 27 Dec 2026 because all phases were asked for |

## 6. Functional Requirements

The requirements are written for option A of every decision.

### 6.1 WP1 Saved once

| ID | Requirement |
|---|---|
| FR-118-01 | When a form that creates something is opened, the browser gives that save a random number. The number stays the same for every press on the button until the save succeeded or the form is closed. |
| FR-118-02 | The number travels in the header `Idempotency-Key`. When the server has already created a record for this person with this number, it creates nothing and answers with the first record, as it is now. |
| FR-118-03 | It covers creating a vision area, dream, goal, step, task, obstacle, helper, partner, message, review, progress note, habit, gratitude entry and journal entry. Other creates can follow without a new decision. |
| FR-118-04 | When the first request is still being worked on, the second one waits for it, and both get the same answer. |
| FR-118-05 | A number is remembered for 24 hours. After a refusal (for example a missing title) it is free again, so a corrected form can be saved. |
| FR-118-06 | When something in the form was changed after a lost answer, pressing the button again opens no second record either. The record already saved is kept and VMS says: "This was already saved at {time}. Your later changes are not in it." with **Open it**. |
| FR-118-07 | Creating several things at once (Build my plan, import) keeps its own protection and is not changed. |

### 6.2 WP2 One set of sentences

| ID | Requirement |
|---|---|
| FR-118-08 | `apiClient` turns every failure into one of the cases of table 6.5 before a page sees it. The browser's own words, web pages and codes are never shown, on any page. |
| FR-118-09 | Actions made directly on a page, such as marking done, moving a card or switching a setting, show the sentence where they show errors today, with **Try again** where it repeats the same action. |
| FR-118-10 | Each sentence exists in English and Khmer. |
| FR-118-11 | An answer that is not JSON counts as "VMS is not ready". Its text goes into the page's list of problems for support (cut after 300 characters), not onto the page. |
| FR-118-12 | An error that came from a lost connection goes away when **Try again** works. When the connection is back it is not repeated by itself, because the person may have moved on. |
| FR-118-13 | A check in CI fails when new code shows the message of an error without the shared function. The present places stand in one list that can only get shorter. |

### 6.3 WP3 When it takes long

| ID | Requirement |
|---|---|
| FR-118-14 | After 5 seconds without an answer to a save, "Still saving…" stands beside the control or the button. Nothing jumps when it appears. |
| FR-118-15 | After 30 seconds it says "No answer yet. Trying again is safe: it is saved only once." with **Try again**. The control can be used again. For an action that is not a create, such as a switch, the text is "No answer yet." with **Try again**. |
| FR-118-16 | Reading a page gets the same time limit: after 30 seconds the part that waits shows "This is taking long." with **Try again**. Long work with its own progress (AI, import, export, plan batches) keeps its own limit. |
| FR-118-17 | The offline line also shows when the device has a network but VMS did not answer two requests in a row: "VMS cannot be reached. Changes are not saved until it is back." VMS then asks the address of V100 for the release every 15 seconds, only while the page is in view, and the line goes when an answer comes. For 4 seconds it then says "You are connected again." |

### 6.4 WP4 Reminders that explain themselves

| ID | Requirement |
|---|---|
| FR-118-18 | The Reminders card begins with one line on the last message: "Last reminder: today at 08:00, by email." When it did not arrive it gives the reason: the mail server did not take it, no device is turned on, this device no longer accepts notifications, or no mail server is set up. |
| FR-118-19 | When nothing was sent because there was nothing to say, or because reminders rest after quiet days, the line says so: "Nothing to say today, so nothing was sent." or "Your reminders rest. They start again tomorrow." |
| FR-118-20 | When a device stops accepting notifications, its row stays in **Your devices** for 30 days with "Stopped on {date}" and **Turn on again** (on that device) or **Remove**. |
| FR-118-21 | Today shows one line, "Your reminders do not arrive", with **See why**, after two failed days in a row or when a device was lost. **Not now** hides it for 7 days. It replaces the line "Reminders have nowhere to go" when both would show, and counts within the three notices of Today. |
| FR-118-22 | Every switch confirms its save in the same way, also the first one. |
| FR-118-23 | The switches are ordered by message: **Morning message** (due work and focus; Daily Log; Streamline suggestion; plan the week on Mondays; weekly review on Sundays; report) and **Evening message**. The time stands beside each of the two. The names no longer begin with the time of day. |
| FR-118-24 | The evening message is not sent when the day is closed or the reflection is answered. It leads to **Close the day**. |
| FR-118-25 | The report reminder leads to `/vision-map/reports`. The old address `/reports` leads there too, for messages already sent and for anyone who saved it. |
| FR-118-26 | A test checks that every address the reminders can contain is a page of the app. |
| FR-118-27 | **Fewer or no reminders** at the foot of each message opens a page with three choices: **Only this kind** (named, for example "Evening message"), **Pause for a week** and **Turn off all**. Each needs one press, no sign-in, and has **Undo** for 10 minutes. |
| FR-118-28 | A pause can also be set and ended on the card: "Paused until {date}" with **Start again now**. A pause stops every kind, also the report. It ends by itself. |
| FR-118-29 | The button that mail programs offer turns off all reminders, as today. |

### 6.5 The sentences

| Case | English | Khmer (draft) |
|---|---|---|
| No connection | VMS could not be reached. Check your internet connection and try again. *(exists since V94)* | មិនអាចភ្ជាប់ទៅ VMS បានទេ។ សូមពិនិត្យអ៊ីនធឺណិតរបស់អ្នក រួចព្យាយាមម្តងទៀត។ |
| Server restarting (502, 503, 504, or an answer that is not JSON) | VMS is not ready. Wait a minute and try again. | VMS មិនទាន់រួចរាល់ទេ។ សូមរង់ចាំមួយនាទី រួចព្យាយាមម្តងទៀត។ |
| 5 seconds | Still saving… | កំពុងរក្សាទុកនៅឡើយ… |
| 30 seconds, creating | No answer yet. Trying again is safe: it is saved only once. | មិនទាន់មានចម្លើយទេ។ អ្នកអាចព្យាយាមម្តងទៀតបាន៖ វានឹងត្រូវរក្សាទុកតែម្តងប៉ុណ្ណោះ។ |
| VMS does not answer | VMS cannot be reached. Changes are not saved until it is back. | មិនអាចភ្ជាប់ទៅ VMS បានទេ។ ការផ្លាស់ប្ដូរមិនត្រូវបានរក្សាទុកទេ រហូតដល់វាត្រឡប់មកវិញ។ |
| Connection back | You are connected again. | អ្នកបានភ្ជាប់ឡើងវិញហើយ។ |
| Last reminder failed | Your last reminder did not arrive. | ការរំលឹកចុងក្រោយរបស់អ្នកមិនបានមកដល់ទេ។ |
| Fewer messages | Only this kind · Pause for a week · Turn off all | តែប្រភេទនេះ · ផ្អាកមួយសប្តាហ៍ · បិទទាំងអស់ |

A refusal by VMS itself (400, 403, 404, 409, 429) and a server fault with a reference keep the texts of V94.

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-118-01 | Two requests with the same number at the same moment never create two records. The database enforces it, not only the code. |
| NFR-118-02 | A number is random, belongs to one person and is useless to others: the same number from another account creates that person's own record and shows nothing of the first. |
| NFR-118-03 | A create takes at most 10 ms longer on the server than before. |
| NFR-118-04 | The new texts are announced to screen readers politely (`role="status"`); errors as today (`role="alert"`). "Still saving…" is announced once. WCAG 2.2 AA, success criterion 4.1.3. |
| NFR-118-05 | Colour never carries the state alone. Focus stays where it is when a line appears or goes. |
| NFR-118-06 | Every new control and every switch row of the card is at least 44 px high at 390 px, in Khmer too, with no sideways scrolling at 360 px or at 200% zoom. |
| NFR-118-07 | With reduced motion, lines appear without movement. |
| NFR-118-08 | The state of a reminder never shows the text of the message, the address of a device or an email address in a log. |
| NFR-118-09 | The question whether VMS answers carries no name, token or plan data, and stops when the page is not in view. |

### Business Rules

| ID | Rule |
|---|---|
| BR-118-1 | VMS never says "Saved" before the server has said so. |
| BR-118-2 | VMS never repeats a save by itself. The person presses. |
| BR-118-3 | At most one message in the morning and one in the evening stays the limit (V87). News about a failed reminder is never a message of its own. |
| BR-118-4 | A pause or a smaller choice never turns anything on. |
| BR-118-5 | Two records with the same title stay allowed when the person fills in the form twice. |

### Data and API

| Subject | Change |
|---|---|
| New table `saved_requests` | Person, number, kind, record, time; unique for person and number; rows older than 24 hours are removed each night. One Flyway migration, with the next free number at the time of building |
| Creates in FR-118-03 | Read the optional header `Idempotency-Key`; no change to body or answer. The header is allowed in CORS |
| `GET /api/account/reminders` | Gains `last` (when, where, result, reason) and `pausedUntil`; no field is lost |
| `PUT /api/account/reminders` | Accepts `pausedUntil`, at most 31 days ahead |
| Reminder devices | A device gains "stopped on" instead of being deleted at once |
| Reminder links | The link for turning off gains the choices **this kind** and **pause**; old links go on working as "all" |

### Examples

> *The bus.* A person adds "Call the mentor" on the phone. The bus enters a tunnel after the server has saved it. VMS says
> "VMS could not be reached. Check your internet connection and try again." They press **Add** again behind the tunnel.
> There is one task.

> *The quiet phone.* A person changed the browser on the phone. The next morning no notification comes. Two days later
> Today says "Your reminders do not arrive". **See why** shows: "Chrome on Android. Stopped on 27 Dec." and **Turn on again**.

> *Too much this week.* From the evening email a person opens **Fewer or no reminders** and presses **Pause for a week**.
> The page says until when, and offers **Undo**. The weekly report comes again after the pause without a further step.

## 8. Acceptance Criteria

| ID | Criterion | Requirement |
|---|---|---|
| AC-118-01 | The answer to **Add** in **Add to today** is cut off after the server saved. I press **Add** again: the plan has one task. | FR-118-01, 02 |
| AC-118-02 | The same for each kind of FR-118-03. | FR-118-03 |
| AC-118-03 | Two requests with one number are sent at the same moment 50 times: 50 records, not 100. | FR-118-04, NFR-118-01 |
| AC-118-04 | A form refused for a missing title can be corrected and saved. After 24 hours a number is forgotten. | FR-118-05 |
| AC-118-05 | After a lost answer I change the title and press again: I read that it was already saved, and **Open it** opens it. | FR-118-06 |
| AC-118-06 | The same number from a second account creates a record there and shows nothing of the first. | NFR-118-02 |
| AC-118-07 | Build my plan and import give the same results as before. | FR-118-07 |
| AC-118-08 | Without a connection I mark a row on Today, move a card on the Tasks board and switch a reminder, in English and in Khmer: I never read "Failed to fetch". | FR-118-08, 09, 10 |
| AC-118-09 | The server answers 502 with a web page: I read "VMS is not ready. Wait a minute and try again." The list of problems holds the shortened text. | FR-118-11 |
| AC-118-10 | The connection is back and **Try again** works: the error is gone. | FR-118-12 |
| AC-118-11 | A new line that shows the message of an error directly makes the check in CI fail. | FR-118-13 |
| AC-118-12 | A switch gets no answer: "Still saving…" at 5 seconds, "No answer yet." with **Try again** at 30, and I can use the switch. | FR-118-14, 15 |
| AC-118-13 | A list gets no answer: after 30 seconds I can try again. An import that takes a minute is not stopped. | FR-118-16 |
| AC-118-14 | The device is online but VMS is stopped: the line shows after two failed requests, and goes with "You are connected again." when VMS is back. In a page out of view no requests are made. | FR-118-17, NFR-118-09 |
| AC-118-15 | The card shows time and place of the last message, and the right sentence for each reason, for a quiet day and for resting reminders. | FR-118-18, 19 |
| AC-118-16 | A device whose address is gone stays in the list with its date and can be turned on again. | FR-118-20 |
| AC-118-17 | After one failed day Today says nothing; after two it shows one line. **Not now** hides it for 7 days. | FR-118-21 |
| AC-118-18 | Each switch confirms its save. Morning and evening stand as two groups with their times. | FR-118-22, 23 |
| AC-118-19 | I close the day at 18:00 without the reflection: no evening message comes. When I did nothing, it comes and opens **Close the day**. | FR-118-24 |
| AC-118-20 | **Open your reports** opens the reports, also from an old message. The test fails for an address that is not a page. | FR-118-25, 26 |
| AC-118-21 | From an evening message I choose **Only this kind**: the morning message still comes. **Undo** brings the evening back. | FR-118-27 |
| AC-118-22 | I pause for a week: nothing comes for 7 days, then all kinds that were on come again. **Start again now** ends it earlier. | FR-118-27, 28 |
| AC-118-23 | The button of the mail program turns off all. An old link still turns off all. | FR-118-29 |
| AC-118-24 | With a screen reader I hear "Still saving…" once and each error, and the focus does not move. | NFR-118-04, 05, 07 |
| AC-118-25 | At 390 px in Khmer all rows of the card are at least 44 px high, and nothing scrolls sideways at 360 px. | NFR-118-06 |
| AC-118-26 | No log line holds a device address, an email address or the text of a message. The measured extra time of a create is at most 10 ms. | NFR-118-03, 08 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request, can be used alone, and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-118-1 to D-118-6 | – |
| 2 Clear words | WP2, and FR-118-25 and 26 (the wrong address) | Small to medium; no migration |
| 3 Saved once | WP1 and WP3 | Medium; one migration |
| 4 Reminders | The rest of WP4 | Medium; one migration |

Phase 2 comes first because it changes one shared place and helps on every page. **Try again** of FR-118-15 for creates
must not be built before WP1: without it, it would invite the doubling it is meant to end.

### Place among the other versions

- V102 is not completely built, and most drafts of this group wait for decisions. The product owner should put them in one
  order. V118 needs none of them.
- Phases 2 and 3 are best built **before** V103 and V106: both add more saving directly in lists and pages, and would use
  the shared sentences and the number from the start.
- If V105 is built first, the card is changed in its new place. If V111 is built first, its time zone row stays beside the
  two times.
- V116 checks sizes and announcements over all pages; V118 meets the same rules for its own parts.

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `api/apiClient.ts`, `utils/formErrors.ts`, `hooks/useCrudEntity.ts`, `components/today/useTodayDay.ts`, `AddToTodayDialog.tsx`, `App.tsx`, `ReminderSite.java`, a new check beside the one of V94 |
| 3 | `apiClient.ts`, `hooks/useDialogAction.ts`, `components/common/SaveState.tsx`, `hooks/useOfflineBanner.ts`; on the server one filter or service for the number, the creates of FR-118-03, the CORS setting, one migration |
| 4 | `ReminderSettingsCard.tsx`, `ReminderDevicesList.tsx`, `ReminderLinkPage.tsx`, `NoticesBlock.tsx`; `EveningReminder`, `ReminderLinkActions`, `ReminderClaims`, `PushNotifier`, `ReminderService`; `reminders/en.properties` and `km.properties`; one migration |

### Tests to add

- Backend: the same number twice, at the same time, from two people, after a refusal, after 24 hours; the evening message
  for each mix of closed and answered; each result and reason of the last message; pause over the change of a month.
- Unit: every case of table 6.5, with an answer in HTML, an empty answer, and no answer.
- Browser: connection cut before the request, after the request and during the answer, on Today, the Tasks board, one
  window and the Reminders card, in both languages, at 1280 and 390 px, with the accessibility check.
- UAT on a real phone: airplane mode, a weak network, and a removed notification permission.

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| The number hides a real second record | It lives only as long as one open form; a new form has a new number (BR-118-5) |
| A changed form is thought to be saved | VMS says that the later changes are not in it, and opens the record (FR-118-06) |
| The table grows | 24 hours, removed each night |
| The line about VMS not answering flickers on a weak network | Two failures in a row before it shows; one answer before it goes |
| Asking for the server costs battery or requests | Only while the line shows and the page is in view, every 15 seconds |
| A stricter time limit stops long work | Work with its own progress keeps its own limit (FR-118-16) |
| Pages that look at the old text of an error change their behaviour | A search for such places before phase 2; codes and status stay as they are |
| People who hide the evening reflection miss it | It stands in **Close the day**, and D-118-4 B is there if the product owner prefers a hint |
| Khmer texts are wrong | They are drafts; a Khmer reader checks them before each phase is accepted |

## 11. Project Team

| Role | Responsibility |
|---|---|
| Product owner | Confirms the scope, answers D-118-1 to D-118-6, accepts each phase |
| UAT testers | Two people with their own phones, one of them on a phone network; one reads Khmer first |
| Khmer reviewer | Checks the sentences of section 6.5 and the reminder texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V118

| Candidate | Why not now |
|---|---|
| Working without a connection and sending later | A much larger change: two devices can change the same record, and private text would stay on the device. Worth its own BRD if phase 3 is not enough |
| VMS repeats a failed save by itself | The person may have moved on or changed their mind (BR-118-2) |
| Choosing the days of the week for reminders | No request for it; a pause and the smaller choices cover the common case |
| A list of all past messages inside VMS | One line on the last message answers the question "Why did nothing come?" |
| Reminders by SMS or a chat app | Cost, a new service and phone numbers of people |

## 12. Project Sign Off Sheet

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | Scope and D-118-1 to D-118-6: *Waiting* | |
| | UAT tester | After each building phase: *Waiting* | |
| | Khmer reviewer | Sentences of section 6.5: *Waiting* | |
