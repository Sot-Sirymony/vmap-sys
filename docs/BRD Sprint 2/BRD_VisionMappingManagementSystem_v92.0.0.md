# Business Requirements Document

> **Document note:** BRD **V92.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V91.0.0. Everything in those documents stays in force unless a requirement below changes it. It adds a
> **behaviour check** to VMS: factor **AN-F05 "Something you do"** of the **Security access** page
> (`/settings/security-access`), which that page lists today as "Not in VMS". An Admin gets two switches: one turns
> the behaviour check on or off for the whole system, the other decides whether people other than Admins may use it.
> Both start **off**. It does not remove a sign-in method, a feature, a rule, a field or any data.
>
> **Source:** the product owner's request of 23 Dec 2026: "Write BRD V92 for the Security Access feature under the
> Factory module. Include an implementation plan for the Something you do. Currently don't has in VMS. Behavioral:
> typing rhythm, mouse movement, gait. Make sure to include configurable toggles so that admins can: 1. Enable or
> disable this security feature globally. 2. Control whether other users are allowed to use it."
>
> **How "Factory module" was read:** as in V91, the group **"By factor"** of the Security access page
> (`securityCatalogue.ts`), where AN-F05 is listed.
>
> **Checked against** `main` at `924bf165` **by reading the code**. Nothing was built, and no typing or mouse data was
> measured. Files read:
> - `service/admin/SecurityAccessService.java`, `entity/SecuritySettings.java`, `entity/AuthSession.java`,
>   `service/stepup/StepUpService.java`, `config/TwoFactorSetupInterceptor.java`,
>   `service/twofactor/TotpSecretVault.java`, `entity/AiConsentEvent.java`, `service/AccountService.java`
> - `pages/SecurityAccessPage.tsx`, `components/step-up/useStepUp.tsx`, `utils/securityCatalogue.ts`
> - `versions/BRD_V24.md` (D-24-1 to D-24-6) and
>   [BRD V91](BRD_VisionMappingManagementSystem_v91.0.0.md) (draft)
>
> **Document ID:** BRD_VisionMappingManagementSystem_v92.0.0 · **Status:** Decisions D-92-1 to D-92-9 answered by the
> product owner (each with the recommended option); phases 2, 3, 5 and 6 built on branch `mony69-agent-2` (see the build
> note in section 9). Phases 1, 4 and 7 need people and are not done · **Date:** 23 Dec 2026

---

## 1. Executive Summary

Everybody types and moves a mouse a little differently. V92 lets VMS learn a person's usual rhythm and notice when
someone else seems to be using an open session, for example a laptop left unlocked or a stolen password.

- **It is an extra check, never a way to sign in.** Rhythm is a hint, not proof. It never opens an account and never
  blocks one by itself. When the rhythm looks unusual several times in a row, VMS asks **"Verify it's you"**, the
  check it already has (V20).
- **Two switches for the Admin**, on the Security access page:

| Switch 1: Behaviour check | Switch 2: Let other users use it | Who can use it |
|---|---|---|
| **Off** (first state) | Greyed out; keeps its value | Nobody, Admins included |
| **On** | **Off** (first state) | Admins only (a safe way to try it first) |
| **On** | **On** | Everyone who agrees |

- **"Can use" is not "is watched".** Each person, Admins included, must also turn it on for themselves after reading
  what is collected (D-92-4).

### The three kinds named in AN-F05

| Kind | In V92? | Why |
|---|---|---|
| Typing rhythm | **Yes, on computers** | Timing between key presses, never which keys. On phones, browsers do not report on-screen keys reliably, and research shows far more errors on touch screens |
| Mouse movement | **Yes, as a helper** | Weaker than typing. It can support a warning, never cause one alone. Phones have no mouse |
| Gait (how a person walks) | **No** | VMS is a website. It would need a phone's motion sensors while the person walks with the page open on screen. People do not use VMS that way, computers have no such sensor, and some phones ask for permission each time. It would need a separate phone app |

### Four limits to know before approving

| # | Limit | What V92 does |
|---|---|---|
| L-1 | **It makes mistakes.** The best published systems, trained on 168,000 people, are wrong about 2% of the time on real keyboards and 9% on touch screens. VMS will be less accurate | Asks only after several unusual results in a row; tests silently first (phases 3 and 4); stops if the numbers are not good enough (D-92-6) |
| L-2 | **VMS would store behaviour data for the first time.** This differs from V91, where nothing about the body reaches VMS. In EU and UK law, data that identifies people by how they behave is biometric data | Consent per person, summary numbers only, encrypted, deleted on request (section 6.4) |
| L-3 | **It needs time and typing.** Older methods need about 500 characters for a fair result. A person who only reads gives no signal | Says "Learning" until there is enough; no signal is never treated as suspicious |
| L-4 | **A skilled attacker can avoid it.** A program using a stolen session need not send any rhythm | It is an extra layer; two-step sign-in (V21) and V91 stay the main protection |

**Recommendation:** build **V91 first**. A fingerprint or face check gives much stronger protection, for less risk and
with no behaviour data stored. V92 is worth starting as a **test for Admins**, and phase 4 decides with real numbers
whether it goes further.

## 2. Project Background

### Current state (read in the code at `924bf165`)

| Area | What it does today |
|---|---|
| Catalogue | AN-F05 "Behavioral: typing rhythm, mouse movement, gait" is "Not in VMS". So is AN-M17 Continuous authentication; AN-M16 Risk-based is "Partly in VMS" |
| Security access page (V24) | Switches for password, Google and the two-step scope. A save needs a reason, a fresh "Verify it's you" code, and writes a log line |
| After sign-in | A session lasts until it expires or is ended. **Nothing checks that the same person is still there** |
| "Verify it's you" (V20) | Email or authenticator code before risky actions; five tries; ten wrong tries in an hour end the other sessions |
| Holding a person at one step | `TwoFactorSetupInterceptor` already stops every request except a short list until two-step sign-in is set up. V92 reuses the pattern |
| Secrets | `SecretCipher` (AES-256-GCM) already encrypts authenticator secrets |
| Consent | AI features already record each time a person agrees or withdraws (`ai_consent_events`) |

### Strengths (keep)

- A working "Verify it's you", session ending, security log, consent history and account export.
- D-24-1: a method gets a switch only when VMS really has it.

### Gaps (change)

| ID | Gap | Effect |
|---|---|---|
| G-92-1 | No check during a session | Someone who sits down at an unlocked computer can read and change the whole plan |
| G-92-2 | No behaviour factor (AN-F05) and no control for it | The catalogue row has no switch |
| G-92-3 | No way to ask for "Verify it's you" because of a warning; today only a chosen action asks | V92 needs a small new gate |

## 3. Business Objectives

The numbers are **targets to confirm in phase 4**, not forecasts.

| ID | Objective | Measure |
|---|---|---|
| BO-92-1 | Admins control the feature | Both switches apply to the next request, with no restart or release |
| BO-92-2 | People are rarely disturbed by mistake | At most 1 wrong "Verify it's you" per person per 20 working days (median) |
| BO-92-3 | It notices another person | In a test where two people swap seats, at least 70% are noticed within 300 key presses |
| BO-92-4 | Nobody is locked out | 0 people who cannot get back in with their normal sign-in |
| BO-92-5 | Nothing typed is ever collected | 0 letters, words, key names or screen positions in requests, logs or the database |
| BO-92-6 | Only with consent | 0 measurements from anyone who has not agreed |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Two switches on the Security access page, plus the choice "Only record" or "Ask to verify" (FR-92-05).
- A personal setting with consent, pause, delete and a plain status.
- Learning and comparing typing rhythm, with mouse movement as support, on computers.
- "Verify it's you" after repeated unusual results.
- Counts for Admins; security log; notices; Khmer; User Guide; UAT; threat model; privacy review.

**Out of scope**

- Gait, phone motion sensors, and touch or swipe behaviour.
- Signing in by behaviour, or blocking an account because of it.
- Collecting what is typed, which keys, page content, screenshots or mouse positions.
- Using the data for anything except this check: not for productivity, mood, health, coaching or grading.
- AN-F04 (location).
- Sessions of the Claude connector (V72), where nobody types in VMS.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-92-1 | Migration `V178__behaviour_check.sql` (built as V176, renumbered because V177 of V93 was deployed first) |
| DL-92-2 | `SecurityAccessService`: the settings and their rules |
| DL-92-3 | New package `service/behaviour`: `BehaviourConsentService`, `BehaviourProfileService`, `BehaviourCompare`, `BehaviourCheckService` |
| DL-92-4 | Frontend: `utils/rhythm/` (collects and summarises), `BehaviourAccessCard.tsx` (Admin), `BehaviourCheckCard.tsx` (Settings → Security), `BehaviourGate.tsx` |
| DL-92-5 | The phase 4 test report `docs/BEHAVIOUR_TEST_V92.md` with the go or no-go numbers |
| DL-92-6 | Tests, `e2e/behaviourCheckV92.e2e.ts`, `docs/THREAT_MODEL.md`, `docs/SECURITY.md`, `docs/API.md`, CHANGELOG and User Guide sections, `docs/km-review-v92.csv`, `docs/UAT_V92.md` |

## 5. Assumptions & Constraints

### Assumptions

- People who plan in detail type enough on a computer for a profile; people who mostly tick tasks do not.
- V91 is built first (D-92-9 A). V92 does not depend on it: it adds no sign-in method, so it can also be built alone.

### Constraints

- The stack does not change. **No new library and no outside service** (D-92-8): the comparison is plain statistics in
  Java, small enough for the present server (512 MB, half a CPU).
- Everything happens on VMS's own server. No behaviour data goes to Claude or any other company.
- Files under 800 lines; new-code coverage at least 80%; the backend minimums stay (94% lines, 75% branches).
- Shared files: `km.ts` gets one `// V92 ...` block at the end; each document gets its own section; `App.tsx` gets one
  line for the gate.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-92-1 | What is behaviour used for? | **A.** An extra check after sign-in. **B.** A way to sign in. | **A**: it is too uncertain to open an account. The US guideline NIST SP 800-63B-4 also lists typing rhythm under watching a session, not under ways to sign in || **A** (recommended; chosen by the product owner) |
| D-92-2 | Which kinds? | **A.** Typing on computers, with mouse as support; no gait. **B.** Typing only. **C.** All three. | **A**; **C** cannot be done by a website in any useful way || **A** (recommended; chosen by the product owner) |
| D-92-3 | How fine is switch 2? | **A.** One switch for all people who are not Admins. **B.** A list of roles. | **A**: the request, and the same as V91 || **A** (recommended; chosen by the product owner) |
| D-92-4 | Must each person agree? | **A.** Yes: off for each person until they turn it on. **B.** On for everyone the switches allow. | **A**: this is sensitive personal data, and in some countries **B** would break the law || **A** (recommended; chosen by the product owner) |
| D-92-5 | What happens when it looks unusual? | **A.** Ask "Verify it's you"; if it fails, end that session. **B.** Only record it. **C.** End the session at once. | **A** after the test period, **B** during it; **C** would punish people for mistakes the system makes || **B** during the test, **A** after it (recommended; chosen by the product owner). Built with "Only record" as the first state |
| D-92-6 | When may it go from "Only record" to "Ask"? | **A.** Only if phase 4 meets BO-92-2 and BO-92-3 with at least 10 people over 4 weeks; otherwise stop or stay on "Only record". **B.** After 4 weeks, whatever the numbers. | **A** || **A** (recommended; chosen by the product owner). "Ask to verify" is built but stays marked as waiting for phase 4 |
| D-92-7 | What happens to profiles when a switch is turned off? | **A.** Collecting and checking stop at once; profiles are deleted after 30 days off. **B.** Delete at once. **C.** Keep. | **A**: a short pause does not lose the learning, and data is not kept without a use || **A** (recommended; chosen by the product owner) |
| D-92-8 | Build or buy? | **A.** Build a simple comparison. **B.** Pay an outside service. | **A**: **B** may be more accurate, but costs money and sends behaviour data to another company || **A** (recommended; chosen by the product owner) |
| D-92-9 | Order with V91? | **A.** V91 first, then V92. **B.** V92 first. **C.** V91 only; keep V92 as an idea. | **A**, or **C** if time is short || **A** (recommended; chosen by the product owner). V92 was built alongside V91 on its own branch; see the build note |

## 6. Functional Requirements

### 6.1 WP1 The switches (Admin)

| ID | Requirement |
|---|---|
| FR-92-01 | The Security access page gets a card **Behaviour check**, in its own section "Checks during a session" (not under "Sign-in methods"), with **switch 1**: "Behaviour check: notice when someone else seems to be using an open session." Off at first. |
| FR-92-02 | **Switch 2** sits under it: "Let other users use it: everyone who is not an Admin." Off at first. While switch 1 is off, switch 2 is greyed out with "Turn on the behaviour check first" and **keeps its value**. |
| FR-92-03 | "Other users" means every account whose role is not Admin: participants, coaches and custom roles. |
| FR-92-04 | The card says who can use it now ("Nobody", "Admins only", "Everyone who agrees") and shows counts: people who agreed, still learning, ready, and people asked to verify in the last 7 days. |
| FR-92-05 | A choice under the switches: **When it looks unusual**: "Only record (test)" (first state) or "Ask to verify". "Ask to verify" shows a note until the phase 4 result is recorded in this BRD. |
| FR-92-06 | The card says: "VMS measures timing only, never what is typed. It can be wrong. Each person must agree first." |
| FR-92-07 | Saving uses the V24 way: unsaved-changes bar, a list of what will change, a reason of at least 10 characters, a fresh "Verify it's you" code (`ADMIN_SECURITY_ACCESS`), one `SECURITY_ACCESS_CHANGED` log line with old and new values. |
| FR-92-08 | Admins only may change it; roles with "View security log" see it read-only (D-24-2). |
| FR-92-09 | Turning a switch off ends **no** session, because nobody signed in with behaviour. Any open request to verify caused by the check disappears. |

### 6.2 WP2 Enforcing the switches

| ID | Requirement |
|---|---|
| FR-92-10 | One server check, `behaviourAllowed(user)`, is true when switch 1 is on **and** (the person is an Admin **or** switch 2 is on) **and** the person has agreed. It is read from the database each time. |
| FR-92-11 | The server refuses and throws away measurements when the check is false. The page does not collect them in the first place. |
| FR-92-12 | An open page stops collecting at its next exchange with the server after a switch, a role or the consent changes, at most 1 minute later. |
| FR-92-13 | A role change applies at once: an Admin who becomes a coach is no longer checked while switch 2 is off. |

### 6.3 WP3 The person's own setting

| ID | Requirement |
|---|---|
| FR-92-14 | **Settings → Security** shows the card **Behaviour check** only to people the switches allow, or who still have a saved profile. |
| FR-92-15 | Before turning it on, the person reads five short points: what is measured, what is never collected, what it is used for, how long it is kept, that it can be wrong. Then **I agree, turn it on** or **Not now**. Nothing is ticked in advance. |
| FR-92-16 | The card shows the state in words: "Off", "Learning (40%)", "Ready", "Paused until 30 Dec", "Turned off by your administrator". |
| FR-92-17 | **Pause for 7 days** (for example a hurt hand or a new keyboard), **Start learning again**, **Turn off and delete my data**. None asks for a reason. |
| FR-92-18 | Saying no has no effect on any other feature. No reminder is shown for 90 days, and nobody else is told. |
| FR-92-19 | Each agreement and withdrawal is recorded with its date and the version of the text, as AI consent is. A changed text asks again. |

### 6.4 WP4 Measuring, with as little data as possible

| ID | Requirement |
|---|---|
| FR-92-20 | **Typing:** the page measures how long keys are held, the time between keys, pauses, and how often Backspace is used. It keeps **no letter, key name or order of keys**. |
| FR-92-21 | **Mouse:** speed, smoothness, pauses before a click and length of a click. It keeps **no position and nothing about what was clicked**. |
| FR-92-22 | Single timings stay in the page's memory. The page turns each **block** of 100 key presses into about 20 summary numbers, sends those and forgets the rest. |
| FR-92-23 | Never measured: password, code and email fields on Sign In, "Verify it's you", keys and other secrets; pasted, dictated and automatically filled text; on-screen keyboards. |
| FR-92-24 | The page notes only "Khmer" or "other" script and "computer keyboard", so that each has its own profile. At most 5 profiles per person. |
| FR-92-25 | Profiles are encrypted with `SecretCipher`. A block's numbers are deleted after 14 days; the profile holds only averages and spreads. |
| FR-92-26 | The account export includes the consent history, states, dates and the profile numbers. Deleting the account deletes everything. |

### 6.5 WP5 Learning and comparing

| ID | Requirement |
|---|---|
| FR-92-27 | Learning needs at least 10 blocks on at least 3 different days. Nothing is flagged before that. |
| FR-92-28 | Learning starts only in a session where the person passed two-step sign-in or "Verify it's you", so that a stranger cannot teach the profile. |
| FR-92-29 | Each new block gets one of three results: usual, unsure or unusual. Only **three unusual typing blocks in a row** raise a warning. Mouse movement can turn "unusual" into "unsure", or support it; alone it never raises a warning. |
| FR-92-30 | The profile follows slow, natural change by learning only from "usual" blocks, and from unusual ones after the person has passed "Verify it's you". |
| FR-92-31 | No data, too little data or an error is never "unusual". |

### 6.6 WP6 What happens on a warning

| ID | Requirement |
|---|---|
| FR-92-32 | With "Only record", a warning is counted and nothing is shown. |
| FR-92-33 | With "Ask to verify", the page shows: "Is it still you? Your typing looks different from usual. This can happen. Please verify to go on." with the existing "Verify it's you" (and V91's fingerprint or face, when the person has it) and **Sign out**. |
| FR-92-34 | Until then the server answers that session's other requests with `BEHAVIOUR_CHECK_REQUIRED`, so the check cannot be skipped by closing the window. The person's unsaved text stays on the page and is saved after verifying. |
| FR-92-35 | After a right code, work goes on, and the person is not asked again for 8 hours in that session. |
| FR-92-36 | After five wrong codes, **that session** ends and the account's email gets a notice. The person can sign in again normally. The account is never blocked. |
| FR-92-37 | If no code can be sent and the person has no other way to verify, the warning is only recorded. |
| FR-92-38 | The person can press **This was me, stop asking** after verifying, which pauses the check for 7 days. |

### 6.7 WP7 Admin view and the catalogue

| ID | Requirement |
|---|---|
| FR-92-39 | Admins see counts only: agreed, learning, ready, warnings, verified, failed, by week. Never a person's profile, numbers or result. Counts of people below 10 show as "fewer than 10". |
| FR-92-40 | The security log records consent changes, "asked to verify" and "session ended". It never records measurements. Coaches see nothing at all. |
| FR-92-41 | AN-F05 changes to **"Partly in VMS"**, with "Typing rhythm and mouse movement on computers, as an extra check; no gait". AN-M17 (Continuous authentication) becomes "Partly in VMS". |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-92-01 | **Privacy review first:** a written privacy risk review is finished before phase 3 collects anything, even from Admins. |
| NFR-92-02 | The page stays fast: under 1 ms per key press, under 2 KB per block, at most one request a minute. |
| NFR-92-03 | Comparing a block takes under 50 ms and one database write. |
| NFR-92-04 | A fault in the check never stops anyone from working: it counts as "no data". |
| NFR-92-05 | Limits: 120 blocks per session per hour; more are thrown away. |
| NFR-92-06 | Fairness: phase 4 compares wrong warnings for Khmer and English typing, and for people who use assistive tools and agree to test. A group with more than twice the average keeps "Only record". |
| NFR-92-07 | Accessibility: the request to verify works with a keyboard and screen reader, has no time limit shorter than the code's own, and 44 px controls on touch. |
| NFR-92-08 | Every new string has a Khmer draft in `docs/km-review-v92.csv`, and the consent text is reviewed by a Khmer reader **before** anyone is asked to agree. |
| NFR-92-09 | Old blocks, and profiles after 30 days off, are deleted by a daily job. |

### Business rules

| ID | Rule |
|---|---|
| BR-92-1 | Switch 1 off: nobody is measured, whatever switch 2 or a person's own setting says. |
| BR-92-2 | Switch 1 on and switch 2 off: only Admins who agreed. |
| BR-92-3 | No Admin can agree for someone else, or see who refused. |
| BR-92-4 | Behaviour never signs a person in and never blocks an account. |
| BR-92-5 | Only three unusual typing blocks in a row raise a warning. |
| BR-92-6 | Behaviour data has one use: this check. |

### Data and API (outline; final names in the build)

| Item | Purpose |
|---|---|
| `security_settings.behaviour_check`, `behaviour_for_users` (`BOOLEAN NOT NULL DEFAULT FALSE`), `behaviour_action` (`RECORD` or `ASK`, first `RECORD`) | Switches 1 and 2, and FR-92-05 |
| `behaviour_consent_events` (user, action, text version, created) | FR-92-19 |
| `behaviour_profiles` (user, kind, script, blocks, days, sealed numbers, state, paused until, updated) | FR-92-24 to FR-92-30 |
| `behaviour_blocks` (user, session, profile, sealed numbers, result, created) | Kept 14 days |
| `auth_sessions.behaviour_check_required_at`, `behaviour_quiet_until` | FR-92-34, FR-92-35 |
| `GET`, `PUT /api/v1/admin/security-access` | Three more fields and the counts; a missing field means "no change" |
| `GET /api/v1/account/behaviour-check`; `POST .../agree`, `/pause`, `/restart`; `DELETE` | The person's setting |
| `POST /api/v1/account/behaviour-check/blocks` | Sends a block; the answer says only "go on", "stop collecting" or "verify", never a score |
| New step-up action `BEHAVIOUR_CHECK` | FR-92-33 |
| Log events: `BEHAVIOUR_CONSENT_GIVEN`, `_WITHDRAWN`, `BEHAVIOUR_VERIFY_ASKED`, `BEHAVIOUR_SESSION_ENDED` | FR-92-40 |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-92-01 | After the release and before any change, both switches are off, and the browser sends no measurement. |
| AC-92-02 | As Admin I turn on switch 1 only. I can agree and see "Learning". A participant and a coach see no card, and a direct request to the API is refused. |
| AC-92-03 | I turn on switch 2. A participant sees the card, still set to off. Nothing is measured until they agree. |
| AC-92-04 | I turn off switch 2. Within 1 minute the participant's page stops sending; the server refuses blocks at once. Nobody is signed out. |
| AC-92-05 | I turn off switch 1. It stops for everyone, me included. Switch 2 is grey and keeps its value. |
| AC-92-06 | A save without a reason or a fresh code is refused; a good save is in the security log. |
| AC-92-07 | I look at everything the page sends while I type a sentence. No letter, key name, order of keys or mouse position is in it. |
| AC-92-08 | Nothing is sent while I type a password or a code, or paste text. |
| AC-92-09 | With "Only record", another person types on my session: the count goes up, and nothing is shown. |
| AC-92-10 | With "Ask to verify", the same test shows "Is it still you?". After the right code my unsaved text is still there. |
| AC-92-11 | I close that window or call the API directly: other requests are refused until I verify. |
| AC-92-12 | Five wrong codes end that session only, I get an email, and I can sign in again. |
| AC-92-13 | I press Pause, then Turn off and delete my data. The database has no profile or block of mine; the consent history shows both dates. |
| AC-92-14 | The admin card shows counts only; no screen or export shows an Admin or coach another person's result. |
| AC-92-15 | Phase 4's report shows wrong warnings, people noticed, and the Khmer and English comparison, next to BO-92-2 and BO-92-3. |
| AC-92-16 | On a phone, the card says "This works on a computer with a keyboard." All screens work in Khmer, with the keyboard, and at 360 px. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase ends in its own pull request to `main` and waits for the product owner (CLAUDE.md). Both switches stay off
in production until phase 4.

| Phase | Work | Result |
|---|---|---|
| 1 Decide | D-92-1 to D-92-9; privacy risk review (NFR-92-01); consent text in English and Khmer | Go or no-go; answers recorded here |
| 2 Switches and consent | Migration; FR-92-01 to FR-92-19; the delete and export parts of FR-92-26 | Admin card and personal card work; nothing is measured yet |
| 3 Measure and learn | FR-92-20 to FR-92-32; deletion job | "Only record" works on the test server |
| 4 **Test with real people** | Switch 1 on in production, "Only record", Admins and at least 10 volunteers in all, 4 weeks (switch 2 on if volunteers are not Admins); seat-swap test; report | **Go, stay on "Only record", or stop** (D-92-6) |
| 5 Ask to verify | FR-92-33 to FR-92-38 | Only if phase 4 says go |
| 6 Finish | FR-92-39 to FR-92-41; threat model, security review, Khmer, docs, UAT script | AC-92-01 to AC-92-16 checked |
| 7 Roll-out | "Ask to verify" for Admins for 2 weeks; check wrong warnings; then switch 2 on | Live for everyone who agrees; can be turned off in one step |

If phase 4 says stop, both switches go off, the data is deleted after 30 days, and phases 5 to 7 are not built.

### Where the work goes

| Phase | Backend | Frontend |
|---|---|---|
| 2 | `V178__behaviour_check.sql`, `SecuritySettings`, `SecurityAccessService`, `BehaviourConsentService`, `AccountService` (export and delete) | `SecurityAccessPage.tsx` (small), new `components/admin/BehaviourAccessCard.tsx`, `SecuritySettingsPage.tsx` (one line), new `components/security/BehaviourCheckCard.tsx` |
| 3 | New `service/behaviour/*`, one controller, `RequestRateLimiter` | New `utils/rhythm/typingRhythm.ts`, `mouseRhythm.ts`, `summary.ts`, `useBehaviourCheck.ts` |
| 5 | New `BehaviourCheckInterceptor` (pattern of `TwoFactorSetupInterceptor`), `StepUpAction` (one line), `AuthSession`, `AccountNotices` | New `components/security/BehaviourGate.tsx`, `App.tsx` (one line) |
| 6 | `SecurityEventType`, counts | `securityCatalogue.ts` |

### Tests to add

- Unit: all combinations of switches, role, consent and pause; summaries from fixed timings; three-in-a-row rule;
  mouse alone never warns; missing data never warns; learning only from allowed blocks.
- Privacy: a test types known text and fails if any letter, key name or position appears in a request or a table.
- Integration: refused blocks; the gate and its list of allowed paths; five wrong codes; deletion job; export; account
  deletion.
- Browser: Playwright types with two different fixed rhythms for AC-92-02 to AC-92-12.
- By hand: seat-swap test with at least 10 people, in Khmer and English.
- Rebuild the upgrade baselines and the API contract snapshot (CLAUDE.md rule 7).

**Build note (phases 2, 3, 5 and 6, built on `mony69-agent-2`):** built as proposed on the recommended answers, with
these differences.

- **The switches have their own endpoint.** `GET` and `PUT /api/v1/admin/security-access/behaviour-check`, with its own
  card on the Security access page, instead of three more fields on `PUT /api/v1/admin/security-access`. It keeps the
  same rules (reason, fresh `ADMIN_SECURITY_ACCESS` code, `SECURITY_ACCESS_CHANGED` in the log) and leaves
  `SecurityAccessService` and `types/securityAccess.ts`, which V91 and V93 also change, untouched.
- **Three more pieces of data:** `behaviour_enrolments` (each person's current choice and pause), `behaviour_week_counts`
  (counts by week with no person in them, for FR-92-39) and `auth_sessions.behaviour_verified_at` (the session passed
  the check, so it may teach, FR-92-28).
- **The gate is mounted in `AppLayout.tsx`**, next to the two-step set-up gate, not in `App.tsx`, so it runs only on
  signed-in screens. It has its own `BehaviourCheckWebConfig`; `TwoFactorWebConfig` is unchanged.
- **The page asks the server for the status every 5 minutes**, so AC-92-04 ("within 1 minute") holds for blocks, which
  the server refuses at once, but the page itself can take up to 5 minutes to stop measuring.
- **While a session is asked to verify, an Admin in that session cannot change the switches** until they verify (it is
  held like any other call); another Admin can.
- **"Ask to verify" is built but not opened (D-92-6).** "Only record" is the first value, and the card marks "Ask to
  verify" as waiting for the 4-week test (`BehaviourSettingsService.PHASE_4_GO = false`). Change that one line when
  phase 4 says go.
- **FR-92-33, fingerprint or face:** only the existing "Verify it's you" code is offered. When V91 is merged, add its
  biometric option to `BehaviourGate.tsx` and let `BehaviourSessions.mayTeach` count a V91 check as trusted.
- **Not run here:** the browser tests in `e2e/behaviourCheckV92.e2e.ts` (written, not run on the shared machine), and
  anything that needs people.

**Still to do, with people (not built and not faked):**

- [ ] **Phase 1:** the written privacy risk review (NFR-92-01) is finished and signed before anything is collected.
- [ ] **Phase 1:** a Khmer reader reviews `docs/km-review-v92.csv`, the five consent points first (NFR-92-08).
- [ ] **Phase 4:** switch 1 on in production with "Only record"; Admins and at least 10 volunteers in all; 4 weeks;
  the seat-swap test; a report on wrong warnings, people noticed, and Khmer, English and assistive-tool typing
  (NFR-92-06, AC-92-15); the product owner decides go, stay on "Only record", or stop.
- [ ] **Phase 7 (only after go):** "Ask to verify" for Admins for 2 weeks, check wrong warnings, then switch 2 on.
- [ ] UAT with [UAT_V92.md](../UAT_V92.md).

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Too many wrong warnings. Example: 20 checks a day that are each wrong 5% of the time give about one wrong result every day | Three in a row, 8 quiet hours, silent test first, and a stop rule (D-92-6) |
| People feel watched | Own choice, plain words, counts only for Admins, one use only (BR-92-6) |
| Consent is not free, for example when a coach or employer expects it | Nobody can see who refused; saying no changes nothing (FR-92-18) |
| The law treats this as sensitive data | Privacy review before any collection; the product owner checks with a lawyer for each country where people use VMS |
| Injury, illness, a new keyboard or age changes a person's typing | Pause, slow learning, verify and go on; never a block |
| Timing data gives away what was typed | No keys or order; single timings never leave the page; password fields never measured |
| A stranger teaches the profile | FR-92-28 and FR-92-30 |
| Profiles are stolen | Encrypted; averages only; cannot be used to sign in |
| Effort for little gain | V91 first; phase 4 can stop the work before the larger part is built |
| Another agent changes the same files or takes the migration number | Own package; small edits; merge `origin/main` and check the number before each pull request |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-92-1 to D-92-9; reads the phase 4 report and decides |
| Admins and volunteers | Take part in the 4-week test, by their own choice |
| Privacy or legal adviser | Reviews the consent text and the privacy risk review |
| Khmer reviewer | Reviews the consent text first, then `docs/km-review-v92.csv` |
| Developer (Claude Code, branch `mony69`) | Builds the phases, tests and documentation |

### Open questions

1. In which countries do people use VMS? This decides which privacy law applies. (Needed in phase 1.)
2. Are any people under 18? (Proposed: if so, they are not offered this check.)
3. Can 10 people take part in the test? With fewer, phase 4 cannot show if the check works.

### Other candidates considered for V92

| Candidate | Why not now |
|---|---|
| Gait | Needs a phone app that runs while the person walks |
| Touch and swipe behaviour on phones | Higher error rates; could be a later test if typing works |
| Signing in by typing a fixed sentence | Slower than a password and weaker than V91 |
| Locking the screen after some minutes without use | Simple and useful against G-92-1. **Worth its own small BRD**, whatever happens to V92 |
| An outside service | Cost, and behaviour data leaves VMS (D-92-8) |

### References

- NIST SP 800-63B-4, section 5.3 Session Monitoring: <https://pages.nist.gov/800-63-4/sp800-63b/session/>
- *TypeNet: Deep Learning Keystroke Biometrics* (error rates on keyboards and touch screens): <https://arxiv.org/abs/2101.05570>
- *Fast Free-text Authentication via Instance-based Keystroke Dynamics* (how much typing is needed): <https://arxiv.org/abs/2006.09337>
- UK Information Commissioner, what biometric data is: <https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/biometric-data-guidance-biometric-recognition/key-data-protection-concepts/>
- MDN, device motion permission: <https://developer.mozilla.org/en-US/docs/Web/API/DeviceMotionEvent/requestPermission_static>
- Can I use, `KeyboardEvent.key` on mobile keyboards: <https://www.caniuse.com/keyboardevent-key>

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-92-1 to D-92-9 | |
