# Business Requirements Document

> **Document note:** BRD **V114.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the
> later BRDs up to V102.1.0. Everything in those documents stays in force unless a requirement below changes it. V114
> is about the **front door** of VMS: signing in, signing up, coming back after a lost password, reading VMS in your own
> language from the first page, and connecting Claude. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request: "Write new BRD 114 for implement UX/UI current System save to directory
> docs/ BRD Sprint2/".
>
> **How the request was read:** the request names no topic. The scope, "getting in, language and connecting Claude",
> was chosen by the assistant that coordinated V112, V113 and V114, so that the three do not overlap. The product owner
> has not confirmed this scope yet. The document advises; it decides nothing.
>
> **Checked against** `main` at `656531a8`, by reading the code and by **using the running app** in a browser at
> 390 × 844 px, in Khmer and English, with example accounts. "Use VMS in Claude" was also measured at 1,280 × 800 px.
> Section 2 marks what was **seen** in the app; everything else comes from the code. Google, email sign-in, two-step
> sign-in and a real Claude account were not tried. No Khmer reader judged the pages. Nothing is built yet.
>
> **Other documents:** V105 and V108 are on `main` as documents; their decisions are open. V103, V104, V106, V107, V109 to
> V113, V115 and V116 are open drafts (25 Dec 2026), named here without links. Section 4 says what belongs to them.
>
> **Document ID:** BRD_VMS_v114 · **Status:** decisions D-114-1 to D-114-6 are
> **answered: option A for each** (25 Dec 2026); the product owner asked for all phases (27 Dec 2026); what is built stands in
> [CHANGELOG.md](../CHANGELOG.md) under 114.0.0 · **Date:** 25 Dec 2026

---

## 1. Executive Summary

VMS has several safe ways in and a careful consent page for Claude. The rules behind them are good and stay as they are.
What is weak is the path around them: the language of the first pages, and what happens when something goes wrong.

| # | Problem found | What V114 does |
|---|---|---|
| P-1 | **VMS opens in English for everyone, and the first pages offer no other language.** The switch is on Account, behind sign-in. A Khmer reader has to register, sign in and find Account in English first | **English** and **ខ្មែរ** on every page before sign-in, and the first visit follows the browser |
| P-2 | **A chosen language does not follow the person.** The account knows it since V87, but only for reminders and sign-in emails. On a second device VMS is in English again | After sign-in VMS uses the language of the account |
| P-3 | **Error messages stay English in Khmer,** exactly when help is needed: wrong password, address already used, reset link expired, invitation expired, too many tries. Without a connection Sign in says "Failed to fetch" | Every message on these pages exists in both languages, and a test keeps it so |
| P-4 | **People who start in Claude can lose their way.** Whoever registers or takes the "Try again" way after a Google error lands on the start page of VMS. The question "Allow Claude?" is not shown again | The waiting question is shown right after sign-in, whichever way the person took |
| P-5 | **Some pages say what is wrong, but not what to do.** An expired reset link is noticed only after the new password was typed twice. Google errors all give the same advice, also when it cannot work | The page checks first, and each message offers the next step that fits |
| P-6 | **Registering hides its rules.** The form does not say how long a password must be or what a cohort join code is, and shows no eye to check what was typed | Rules in view, one short explanation, the eye that sign-in already has |
| P-7 | **The page "Use VMS in Claude" is a long read** with 22 example sentences that cannot be copied with a press | Four steps first, the rest folded, each example with **Copy** |

**P-1 and P-3 matter most.** V70 asks for every page and every error message in English and Khmer (FR-LNG-01).
The first pages a new person sees do not meet that.

### Before and after

| | Today | After |
|---|---|---|
| Pages before sign-in where the language can be changed | 0 of 12 | **12 of 12** |
| Language on a second device, for a person who uses Khmer | English | **Khmer, right after sign-in** |
| Server messages of section 2.2 that exist in Khmer | 0 of 12 | **12 of 12** |
| Account emails that come in the person's language | 5 of 8 kinds | **8 of 8** |
| New person who comes from Claude and registers | Start page of VMS | **"Allow Claude?"** |
| When an expired reset link is noticed | After typing the password twice | **On opening** |

"Today" comes from section 2. "After" is what the requirements ask for. It was not tried in the browser.

## 2. Project Background

### 2.1 Language before and at sign-in

| # | Finding | Where |
|---|---|---|
| L-1 | The language is read from this browser only: Khmer when it was chosen here before, otherwise English. The language of the browser or phone is not looked at. **Seen:** a new visitor whose browser asks for Khmer gets English | `i18n/translate.ts` |
| L-2 | The switch stands on one page, **Account**. The frame of the pages before sign-in (`AuthLayout`) has none | `AccountSettingsPage.tsx`, `AuthLayout.tsx` |
| L-3 | The account has a language since V87. The browser **sends** it and never asks for it. So a person who works in Khmer on the computer gets English on the phone, until they find Account there as well. **Seen:** the account had Khmer saved; a second browser showed English after sign-in | `LanguageSync.tsx`, `AccountController.java` |
| L-4 | On a shared computer the next person gets the language of the one before, also after sign-in | The same files |

### 2.2 Texts that stay English in Khmer

**Messages of the server.** The pages show them as they come. For these twelve there is no Khmer text:

| Page | Message |
|---|---|
| Sign in | "Invalid email or password." · "Too many sign-in attempts for this email. Try again in {n} minutes, or reset your password." · "Too many sign-in attempts from this network. Try again in {n} minutes." |
| Create account | "Email is already registered." |
| Forgotten password | "Too many reset requests for this address. Try again later." · "Too many reset requests from this network. Try again later." |
| New password | "This reset link is not valid. …" · "… has already been used. …" · "… has expired. Request a new one." |
| Invitation | "This invitation link was used, replaced or has expired. Ask your program admin for a new one." |
| Allow Claude | "The Claude connector is turned off." · "The Claude connector isn't turned on for your account yet. Ask your admin." |

**Seen** in Khmer: wrong password, address already used, wrong reset link, wrong invitation link, connector not on for the
account. Each message was English on a page that was otherwise Khmer.

Sign in, Forgotten password, New password and Allow Claude do not look for a translation at all. Other messages of the
server stay English there even when a Khmer text exists, for example "Password updated. Sign in with your new password."

**No connection. Seen:** when the server cannot be reached, pressing **Sign in** shows "Failed to fetch". These are words of
the browser, not of VMS, in any language.

**Sentences written into the page:** "No account yet?", "If … has an account, a reset link is on its way. The link works
once and expires in 30 minutes.", "Didn't get it? Check the spam folder, or …", "Remembered it?", "Link expired?" **(all seen)**.

**Pages after sign-in.** A search through the code found more texts of the same kind:

| Page or part | Text |
|---|---|
| Report an issue | "The page you're on (…) and app version (…) are attached automatically." · "Thanks — your report was received." |
| The guided forms for a vision area and a dream | "Step", "… is on the map. What dreams belong under it?", "… is on the map. What major results would make it real?" |
| Dream page, Dreams, Steps | "target", "goal(s)", "Rank", "Seq", "task(s)" |
| Edit a dream on the Vision Map | "Visual anchor (image link)" |
| Partner | "No messages yet." |

**Dates.** VMS has one function for dates that knows Khmer. 7 parts for people who are not admins go around it and show
the date the way the browser is set: Streamline on the Dashboard, the list of Streamline reviews, the Streamline label
on tasks, repeating tasks, the partner page, the history of a record and the list of page problems.

**Why it comes back.** The check of V71 (FR-71-22) finds texts without a Khmer entry, but only in files that someone put
on its list, and only texts that already go through the translation. A sentence written straight into a page is not seen.

### 2.3 Emails (from the code)

| Email | Languages |
|---|---|
| Sign-in link and code; explanation of email sign-in; notice of a new browser; two-step code; security notice | English and Khmer |
| Reset your password | English only |
| Invitation | English only |
| Account notices, such as a changed role | English only |

V87 already proposed account emails in the saved language for a later BRD (its open question 3).

### 2.4 Getting in

| # | Finding |
|---|---|
| G-1 | **Create account** says nothing about the length of the password, nor that common passwords, the address and the name of the app are refused. The person learns each rule from an error. The pages for a new password and for an invitation do say "Use at least 8 characters." |
| G-2 | "Cohort join code (optional)" is not explained |
| G-3 | The eye that shows a password is only on Sign in and Link your accounts. Where a **new** password is typed twice, on three pages, it is missing |
| G-4 | An expired or used **reset link** opens a normal form. The person types the password twice and then reads that the link is too old. The invitation page checks on opening |
| G-5 | "Forgot password?" does not take along the address already typed on Sign in |
| G-6 | An expired **invitation** says "Ask your program admin". It does not say what to do when one does not know who that is |
| G-7 | Every **Google error** says "Please try again or use your password", also when the person cancelled, when the account is blocked, when password sign-in is off, or when the account has no password. The line below may say the opposite |
| G-8 | After a Google error **Try again** forgets the page the person wanted and whether to stay signed in |
| G-9 | When the **two-step** question has ended, the way back to the wanted page is lost too |
| G-10 | When VMS cannot be reached on opening, a signed-in person sees the sign-in page without a word. Their session is still there. **Seen:** Tasks opened as an empty sign-in page; when the server was back, the same address opened Tasks without a password |
| G-11 | With password sign-in off, Sign in says "Sign in with Google." even if email sign-in is offered just below |

### 2.5 Connecting Claude

| # | Finding |
|---|---|
| C-1 | Claude sends the person to VMS with a question that is valid for 10 minutes. VMS keeps it during sign-in, but shows it only if the person returns to `/connect`. After **Create account**, after **Try again** on a Google error and after an ended two-step question they arrive on the start page instead. Nothing there says that Claude is waiting. **Seen:** a new person came from Claude, registered and signed in, and landed on Today, though VMS still held the question. After a plain sign-in with a password the question did show |
| C-2 | Sign in does not say that this is about Claude **(seen)** |
| C-3 | The page says who is signed in, but offers no way to use another account |
| C-4 | An expired question shows a message and nothing to press **(seen)** |
| C-5 | When the connector is not on for the account, the only button is **Cancel**. It does not say that it leads back to Claude |
| C-6 | **Use VMS in Claude** shows the four steps also when the connector is not on for the account **(seen)** |
| C-7 | On that page 22 examples and 17 ready-made conversations stand as plain lists. Only the address has **Copy**; when copying fails, nothing is said |
| C-8 | If the table of what Claude can reach cannot be loaded, it is left out without a word |

**Measured in the app:** Use VMS in Claude is 5,389 px high at 1,280 × 800 px and 9,428 px at 390 × 844 px, with 13
headings. "Everything Claude can reach" alone takes about 3,500 px and 6,460 px. The first example stands below it, more
than 4,300 px and 7,800 px from the top.

### 2.6 Small mistakes

| # | Finding |
|---|---|
| S-1 | Example values are English names and foreign addresses: "John Doe", "you@company.com" |
| S-2 | "Expires in 30 minutes" is written into the page, though the time can be set on the server. The email uses the real one |
| S-3 | The app calls itself "Vision Map" on Sign in and in the invitation, "Vision Mapping" on Allow Claude and in the reset email |
| S-4 | "Sign in to continue to your dashboard": many people start on Today |

### 2.7 Strengths to keep

- Sign-in, forgotten password and email sign-in never tell a stranger whether an address has an account.
- The consent page asks little: only reading is fixed, everything else has its own box, and none is ticked for private
  reflections. It says what Claude will **not** see.
- Two-step sign-in explains itself well and helps with a lost device.
- After an expired session the person returns to the page they were on, with an explanation.
- Links and codes are never shown on the page, and are taken out of the address bar.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-114-1 | People read VMS in their language from the first page | A person with a Khmer phone registers and signs in without one English sentence of the app |
| BO-114-2 | The language belongs to the person | On a second device it is right after sign-in, without a visit to Account |
| BO-114-3 | No dead ends at the door | Each message of section 2.4 offers a next step that works |
| BO-114-4 | Connecting Claude works at the first try, also for a new person | 4 of 5 testers without an account connect Claude without help |
| BO-114-5 | English texts do not creep back | A check in CI fails when a text of the app has no Khmer entry |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The 12 pages before sign-in: Sign in; Create account; Forgotten password; New password; Invitation; Google, waiting;
  Google error; Link your accounts; Two-step sign-in; Sign in by email; the page of the link in that email; the question at the
  first sign-in by email.
- What a person sees when a session has ended or VMS cannot be reached on opening.
- The language of the app: how it is chosen, texts and dates that stay English for people who are not admins.
- The language of the reset, invitation and notice emails.
- Allow Claude (`/connect`) and Use VMS in Claude (`/connect/claude`).

**Out of scope**

- Any change to who may sign in, to two-step sign-in, "Verify it's you", limits on tries, how long links and sessions last,
  permissions, and what Claude may do.
- Telling anyone whether an address has an account.
- Checking the address of a new account (proposed in V93 as its own BRD).

**In other documents**

| Document | What it covers |
|---|---|
| V104 | Admin pages, also in Khmer |
| V105 | Line height, fonts and text size of Khmer; the soft colours on Sign in; where Language stands on Account |
| V106 | The language of messages to a partner |
| V107 | What "Use VMS in Claude" says about the Criticism Log |
| V108, V110 | The language of a shared plan and a shared report; English texts on Past reviews and Import / Export |
| V112, V113 | Dates, timeline and reminders; Build my plan, Streamline and the assistant |

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-114-1 | A language switch before sign-in, and a language that follows the account |
| DL-114-2 | Khmer texts, translated server messages and one form of dates, with a check in CI |
| DL-114-3 | Reset, invitation and notice emails in both languages |
| DL-114-4 | Sign-in, sign-up and recovery pages without dead ends |
| DL-114-5 | A connection to Claude that survives sign-up, and a shorter help page |
| DL-114-6 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v114.csv`), `docs/UAT_V114.md` |

## 5. Assumptions & Constraints

### Assumptions

- Part of the people who are invited read Khmer better than English. How many is not known.
- Many of them open VMS first on a phone, from a link in an email.
- A browser set to Khmer belongs to a person who wants to read Khmer. A browser set to English says little: many phones
  in Cambodia are set to English. That is why the switch must be visible as well.

### Constraints

- The stack does not change. No new library. No migration is expected: the account already has a language.
- Sign-in, "Verify it's you", permissions and the limits on tries stay as strict as today.
- Existing calls of the API go on working (API version 1).
- New Khmer texts are drafts until a Khmer reader has checked them.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-114-1 | How much of this to build? | **A.** All, in three building phases. **B.** Only language (phase 2). **C.** Language and Claude (phases 2 and 4). | **A**, with phase 2 first | **A** (recommended; chosen by the product owner) |
| D-114-2 | In which language does VMS open for a new visitor? | **A.** Khmer when the browser prefers Khmer to English, otherwise English; the switch is always in view. **B.** Always English, with the switch. **C.** Always Khmer, with the switch. | **A**: right for most people without a press, and one press for the others | **A** (recommended; chosen by the product owner) |
| D-114-3 | Which language counts after sign-in? | **A.** The language of the account, unless the person pressed the switch in this browser just before signing in; then that one is saved. **B.** The language of the device, as today. | **A**: the last choice a person made always wins, on every device | **A** (recommended; chosen by the product owner) |
| D-114-4 | In which language do the invitation and the reset email come? | **A.** Reset and notices: the language of the account. Invitation: the admin chooses **English**, **Khmer** or **Both**, with Both at first. **B.** Always both languages in one email. **C.** English, as today. | **A**: short emails where VMS knows the person, and no guess where it does not | **A** (recommended; chosen by the product owner) |
| D-114-5 | What does a person see after sign-in when Claude is waiting? | **A.** The question "Allow Claude?" at once. **B.** The start page with a line "Claude is waiting for your answer" and a button. | **A**: they came for this, and nothing is allowed without their press | **A** (recommended; chosen by the product owner) |
| D-114-6 | How is "Use VMS in Claude" made shorter? | **A.** The four steps and 5 examples open; four further topics folded. **B.** As today, with a list of links at the top. | **A**: most visits are for connecting | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

The requirements are written for option A of every decision, which the product owner chose on 25 Dec 2026.

### 6.1 WP1 Your language from the first page

| ID | Requirement |
|---|---|
| FR-114-01 | Every page before sign-in and the page Allow Claude show **English** and **ខ្មែរ**, in the same place, at least 44 px high. The present one is marked, not by colour alone. |
| FR-114-02 | A press changes the page at once and keeps what is typed, except passwords and codes. The link, the code in the address and the page the person wanted stay valid. |
| FR-114-03 | On the first visit VMS opens in the language of D-114-2. Opening alone does not count as a choice and is not saved to the account. |
| FR-114-04 | After sign-in, whichever way, VMS uses the language of the account (D-114-3). If the page has to load again for that, it happens before the first page is shown, once. |
| FR-114-05 | If the person pressed the switch in this browser since the last sign-out, that language is used and saved to the account. |
| FR-114-06 | An account without a language gets the one the person was using when they first signed in. |
| FR-114-07 | When a person signs out, the sign-in page stays in their language. The next person gets the language of their own account. |
| FR-114-08 | When the language of the account cannot be loaded, VMS goes on in the present one, without an error. |

### 6.2 WP2 One language on every page

| ID | Requirement |
|---|---|
| FR-114-09 | All twelve messages of section 2.2 exist in Khmer. Messages with a number, such as the minutes to wait, are translated as a whole sentence. |
| FR-114-10 | All pages in scope translate every message of the server in the same way. A message without a Khmer text shows a general Khmer sentence for the action that failed, with the English text below it. Without a connection every page says "Vision Map cannot be reached. Check your connection and try again.", never words of the browser. |
| FR-114-11 | The sentences written into the pages, and the texts after sign-in listed in section 2.2, exist in Khmer. Whole sentences are translated, not pieces around a name. |
| FR-114-12 | The seven parts of section 2.2 show dates and times through the common function, in the language of the app. |
| FR-114-13 | A check in CI reads **all** pages and components for people who are not admins. It fails on text written straight into a page, on `tr()` with a text without a Khmer entry, and on dates that go around the common function. Exceptions, such as names of products, stand in one short list with a reason. |
| FR-114-14 | A second check compares the messages of the server that can reach these pages with the Khmer texts. |
| FR-114-15 | The reset email, the invitation and the account notices exist in both languages (D-114-4). |
| FR-114-16 | In the dialog for inviting a person the admin chooses the language of the email. Accepting the invitation in one language saves it to the account. |

### 6.3 WP3 A front door without dead ends

| ID | Requirement |
|---|---|
| FR-114-17 | **Create account** shows the rules for a password before typing: "Use at least 8 characters. Common passwords, your email address and the app's name are not accepted." The same line stands on New password and Invitation. |
| FR-114-18 | On these three pages both password fields have the eye of Sign in. "The passwords do not match" shows at the second field when the person leaves it, not only after the press. |
| FR-114-19 | The join code has a line: "From your coach or program admin. You can also add it later." When the code came with the link, the page says "Join code from your link". |
| FR-114-20 | **New password** checks its link on opening. An expired, used or wrong link shows one message and **Send a new link**, without a form. The check needs the whole link, counts toward the limit on tries, does not use the link up, and never shows an address or a name. |
| FR-114-21 | "Forgot password?" takes along the address typed on Sign in. The page after sending shows the real time the link works. |
| FR-114-22 | An invitation that no longer works says: "Ask the person who invited you for a new one. Their name is in the email." It keeps **Sign in** for people who already chose a password. |
| FR-114-23 | The Google error page has one message for each cause, and only ways that can work, as in the table below. |
| FR-114-24 | **Try again**, an ended two-step question, and the ways between password, email and Google keep the wanted page and "Remember me on this device". |
| FR-114-25 | When VMS cannot be reached on opening, a person with a kept session sees "Vision Map cannot be reached. You are still signed in on this device." with **Try again**, not the sign-in form. It tries again by itself when the connection is back. |
| FR-114-26 | With password sign-in off, Sign in names the ways that are really offered. |
| FR-114-27 | S-1 to S-4 are corrected: neutral examples, the real time, one name for the app, and "Sign in to continue". |

**Google errors (FR-114-23):**

| Cause | Main button | Second way |
|---|---|---|
| Cancelled by the person; took too long; Google did not answer; address not confirmed | Try again with Google | Other ways to sign in |
| Google sign-in turned off, or not available for this account | Other ways to sign in | – |
| Too many tries | Other ways to sign in | – (the text says how long to wait) |
| Account blocked | Back to sign in | – (the text says whom to ask) |

"Other ways to sign in" leads to Sign in, which shows only what an admin has turned on.

### 6.4 WP4 Connecting Claude

| ID | Requirement |
|---|---|
| FR-114-28 | When a question from Claude is waiting in this tab, every successful sign-in leads to **Allow Claude?** (D-114-5): password, Google, email, fingerprint, two-step, a new account and an accepted invitation. |
| FR-114-29 | While a question is waiting, Sign in and Create account say: "Sign in to connect Claude." |
| FR-114-30 | A waiting question is used once. It is forgotten after an answer, when it has expired, and when the person signs out. |
| FR-114-31 | Under "Signed in as {name}" stands the email address and **Use another account**. That signs out and keeps the question. |
| FR-114-32 | An expired question says: "This question from Claude is older than 10 minutes. Go back to Claude and choose Connect again." with **Go to Today** and **How to use VMS in Claude**. |
| FR-114-33 | **Cancel** reads "Don't allow". When the connector is off for the account the button reads "Back to Claude". |
| FR-114-34 | **Use VMS in Claude** opens with the four steps, then 5 examples. Folded below: **More examples**, **What Claude can and cannot do**, **Everything Claude can reach**, **Privacy and disconnecting**. No text is removed. |
| FR-114-35 | Each example has **Copy**. When copying is not possible, VMS says so and marks the text, so that the person can copy it. |
| FR-114-36 | When the connector is off for the account, the page says so in place of the four steps. When Claude is already connected, it says since when, with a link to Connected apps. |
| FR-114-37 | When a part of the page cannot be loaded, its topic says so and offers **Try again**. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-114-01 | **Security stays the same.** Every existing test for sign-in, limits on tries, two-step sign-in, email sign-in, Google and the connector passes without a change to what it checks. |
| NFR-114-02 | Sign in, Forgotten password and email sign-in answer the same for a known and an unknown address: same text, same status, in both languages. A test compares them. |
| NFR-114-03 | Passwords, codes and links are never kept in the storage of the browser, never sent with the language, never in a log or an error report. |
| NFR-114-04 | After sign-in VMS goes only to addresses inside the app. The rule of today for the wanted page also holds for the waiting question. |
| NFR-114-05 | The first page is not slower: Khmer texts are loaded only when Khmer is shown (V100). An English visitor loads nothing more. |
| NFR-114-06 | WCAG 2.2 AA: the page says its language to screen readers, each word of the switch says its own; messages are read out; the focus goes to the message or the first field that needs attention. |
| NFR-114-07 | All pages in scope work at 360 px, with Khmer texts and with text at 200%, without cut-off words or sideways scrolling. |
| NFR-114-08 | Light and dark mode and all three interface styles follow DESIGN.md: sign-in stays plain, with one solid button on a page. |
| NFR-114-09 | All new texts exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-114-1 | The last language a person **chose** counts. What VMS guessed never replaces a choice. |
| BR-114-2 | No page before sign-in says whether an address has an account beyond what it says today. |
| BR-114-3 | A message offers only ways that can work for this person and with the present settings. |
| BR-114-4 | Claude gets nothing without a press on **Allow** by the signed-in person. No box is ticked for them that is not ticked today. |
| BR-114-5 | An email that carries a link or a code never says more about the account than today, in any language. |

### Data and API

| Item | Change |
|---|---|
| Database | None expected. `app_users.language` exists (V87). The language of an invitation is needed only for sending |
| Server, sign-in answers | The person in the answer gets one more field, `language` (`en`, `km` or empty). The same when a session is renewed |
| Server, reset link | A new public call that answers only "works" or "does not work", with the limit of FR-114-20. The link travels in the body, not in the address |
| Server, invitation | An optional `emailLanguage` when an admin invites a person or sends the invitation again |
| Server, emails | Reset, invitation and notices in both languages |
| Browser | The switch in the frame of the pages before sign-in; one function for messages of the server; one place that decides where to go after sign-in |
| Baselines | `openapi.json` and the contract snapshot are made again |

### Example: from Claude to VMS, for a new person

| Step | Today | After |
|---|---|---|
| 1 | Claude opens VMS; Sign in shows in English | Sign in in Khmer, on a phone set to Khmer: "Sign in to connect Claude." |
| 2 | Create account, then Sign in | The same |
| 3 | The start page. Claude is not mentioned | **Allow Claude to use your plan?** |
| 4 | The person goes back to Claude and starts again | Allow, and back in Claude |

## 8. User Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-114-01 | On a phone set to Khmer, never used for VMS, Sign in is in Khmer. On one set to English it is in English, and one press on **ខ្មែរ** changes it. | FR-114-01, 03 |
| AC-114-02 | I type my name and address on Create account, change the language, and both are still there; the password fields are empty. A join code from the link is still filled in. | FR-114-02 |
| AC-114-03 | I use Khmer on the computer. I sign in on a new phone set to English: VMS is in Khmer, without a flash of English pages. | FR-114-04 |
| AC-114-04 | I press **English** on Sign in and sign in: VMS is in English, and so is my next reminder. | FR-114-05 |
| AC-114-05 | A new account made on a Khmer page has Khmer as its language. | FR-114-06 |
| AC-114-06 | Two people with different languages share a computer: each sees their own after sign-in. | FR-114-07 |
| AC-114-07 | With the language call failing, I can sign in and work. | FR-114-08 |
| AC-114-08 | In Khmer I cause each message of section 2.2: every one is in Khmer. A message unknown to the app shows a Khmer sentence first. Without a connection I read a Khmer sentence, not "Failed to fetch". | FR-114-09, 10 |
| AC-114-09 | In Khmer I go through the pages in scope, the guided forms, Report an issue and a partner: no English sentence of the app, and dates in Khmer. | FR-114-11, 12 |
| AC-114-10 | A developer writes an English sentence, a wrong date or a server message without Khmer into the code: CI fails and names the file. | FR-114-13, 14 |
| AC-114-11 | A person with Khmer gets the reset email and a notice in Khmer. An invited person gets the language the admin chose, or both. | FR-114-15, 16 |
| AC-114-12 | Before I type a password I can read its rules, and I can look at what I typed, on all three pages. A difference is shown at the second field. | FR-114-17, 18 |
| AC-114-13 | I can say what the join code is for and where to get one. | FR-114-19 |
| AC-114-14 | I open an old reset link: the page says so at once and I can ask for a new one. A good link still works after the check. | FR-114-20 |
| AC-114-15 | My typed address is on the Forgotten password page. With another time set on the server, the page names that time. | FR-114-21 |
| AC-114-16 | An old invitation tells me whom to ask. | FR-114-22 |
| AC-114-17 | For each cause in the table of Google errors I see its own text and only ways that work. | FR-114-23 |
| AC-114-18 | I open the link of a goal while signed out. I cancel at Google, try again, and pass the two-step question: I am on the goal. | FR-114-24 |
| AC-114-19 | I open VMS while the server is down: it says that I am still signed in. When the server is back, my page opens without a password. | FR-114-25 |
| AC-114-20 | With only email sign-in and Google turned on, Sign in names both. S-1 to S-4 are gone. | FR-114-26, 27 |
| AC-114-21 | Without an account I start in Claude, register, sign in and see "Allow Claude?". The same with Google, email sign-in, two-step sign-in and an invitation. | FR-114-28, 29 |
| AC-114-22 | After my answer, a second sign-in in the same tab leads to the start page. | FR-114-30 |
| AC-114-23 | I am signed in with the wrong account, choose **Use another account**, sign in and see the same question. | FR-114-31 |
| AC-114-24 | After 11 minutes the question says that it is too old and what to do. With the connector off I can go back to Claude. | FR-114-32, 33 |
| AC-114-25 | On a phone the four steps of "Use VMS in Claude" are on the first two screens. All texts of today are still on the page. | FR-114-34 |
| AC-114-26 | I copy an example with one press; with copying blocked, the text is marked and VMS says so. | FR-114-35 |
| AC-114-27 | The page says whether Claude is off, not connected or connected. When the table cannot be loaded, it says so. | FR-114-36, 37 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-114-1 to D-114-6: answered, option A | – |
| 2 Language | WP1 and WP2 | Medium; the Khmer texts need a reader |
| 3 Front door | WP3 | Medium |
| 4 Claude | WP4 | Small |

Phase 2 is recommended first: it helps every Khmer reader from the first page, and phases 3 and 4 write new texts that its
check should watch from the start. FR-114-28 (a question from Claude that does not get lost) is small and can be moved into
phase 2 if connecting Claude is urgent.

### Place among the other versions

- V102 advised to write no further BRD before the approved versions are in use. This document was asked for since then. The
  advice still holds for **building**: of V98 to V102, phases 3 and 4 of V102 are still to be built, and the CHANGELOG
  names UAT and Khmer review as open for the versions already merged.
- V103 to V113, V115 and V116 wait for decisions. The product owner should put all of them in one order. V114 needs none
  of them.
- **One thing is worth doing early:** the switch of FR-114-01. Every Khmer review and every UAT in Khmer starts on Sign in.
- If V105 is built first, its new place for Language on Account stays; V114 only adds the switch before sign-in. If V108 or
  V110 is built first, the same switch is used on the shared pages, so that VMS has one.

### Where the work goes

| Phase | Files |
|---|---|
| 2, browser | `i18n/translate.ts`, `languageChoice.ts`, `I18nContext.tsx`, `km.ts`; `LanguageSync.tsx`; `AuthLayout.tsx`; `AuthContext.tsx`; the pages before sign-in; `ReportIssueModal.tsx`, `DreamWizard.tsx`, `VisionAreaWizard.tsx`, `DreamEditDialog.tsx`, `DreamDetailPage.tsx`, `DreamsPage.tsx`, `StepsPage.tsx`, `PartnerDetailPage.tsx`; the seven parts with dates |
| 2, server | The answers of sign-in and renewal; `PasswordResetMailer`, `InvitationMailer`, `AccountNoticeMailer`; the dialog and call for inviting |
| 3 | `RegisterPage.tsx`, `ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx`, `AcceptInvitationPage.tsx`, `OAuthGoogleErrorPage.tsx`, `TwoFactorChallengePage.tsx`, `LoginPage.tsx`, `ProtectedRoute.tsx`; `PasswordResetService` and its limiter |
| 4 | `utils/connectRequest.ts`, `utils/continueSignIn.ts`, `ConnectPage.tsx`, `ConnectClaudeHelpPage.tsx` |

### Tests to add

- Backend: the language in each sign-in answer; the check of a reset link (good, used, expired, wrong, too many tries, and
  that it does not use the link up); both languages of each email; the same answer for known and unknown addresses.
- Unit: which language counts, for every line of D-114-2 and D-114-3; each Google error; messages with numbers; where to go
  after sign-in, with addresses outside the app refused.
- CI: the two checks of FR-114-13 and FR-114-14.
- Browser: the 12 pages in Khmer at 360 px with the accessibility check; a second device; sign-up from a Claude question;
  the server gone and back.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| A change on the sign-in pages opens a gap | No rule of sign-in changes (NFR-114-01, 02); a security review of phases 3 and 4 before merging |
| The check of a reset link helps someone who guesses links | Links stay as long and random as today; the check has a limit and gives no name or address (FR-114-20) |
| Someone gets VMS in a language they cannot read | The switch stands on every page before sign-in, each language in its own script |
| VMS jumps from one language to the other after sign-in | The language comes with the answer of sign-in, before the first page is drawn (FR-114-04) |
| Khmer texts are wrong | Drafts are marked for review; error messages are reviewed first |
| The check in CI stops work on other branches | It starts with the pages in scope and the texts of section 2.2; the exceptions stand in one list |
| A person allows Claude by habit because the question comes at once | The page, its boxes and its buttons stay as careful as today (BR-114-4) |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answered D-114-1 to D-114-6; confirms the scope, approves building and accepts each phase |
| Program admin | Tries the invitation in both languages |
| UAT testers | Two Khmer readers with their own phones, one of them new to VMS; one person who connects Claude for the first time |
| Khmer reviewer | Checks the new texts, error messages and emails first |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V114

| Candidate | Why not now |
|---|---|
| Signing in directly after Create account | Decided otherwise on purpose: the person uses the new password once. Worth a fresh look when addresses are checked |
| Checking the address of a new account | Security; proposed in V93 as its own small BRD |
| Keeping typed text when a session ends | V71 removes drafts on purpose, to protect the person on a shared computer |
| Longer sessions or links | Weakens security for little comfort |
| More languages | No request for one; the texts are ready for it |
| A tour of the sign-in page | A page that needs a tour should be simpler |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-114-1 to D-114-6: option A | 25 Dec 2026 |
| | Product owner | Scope: not confirmed separately; building not approved | |
| | Product owner | Asked for all phases to be built | 27 Dec 2026 |
