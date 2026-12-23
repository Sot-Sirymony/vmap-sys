# Business Requirements Document

> **Document note:** BRD **V93.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V92.0.0. Everything in those documents stays in force unless a requirement below changes it. It adds
> **email sign-in** (a link or a one-time code) and completes method **AN-M03 "Passwordless"** of the **Security
> access** page (`/settings/security-access`), group **"By method"**, which that page lists today as "Not in VMS". An
> Admin gets two switches: one turns email sign-in on or off for the whole system, the other decides whether people
> other than Admins may use it. Both start **off**. It does not remove a sign-in method, a feature, a rule, a field or
> any data.
>
> **Source:** the product owner's request of 23 Dec 2026: "Write BRD V93 for the Security Access feature under By
> method. Include an implementation plan for the Passwordless AN-M03 Not in VMS. Magic links, one-time codes, passkeys.
> Behavioral: typing rhythm, mouse movement, gait. Make sure to include configurable toggles so that admins can:
> 1. Enable or disable this security feature globally. 2. Control whether other users are allowed to use it."
>
> **How the request was read:**
> - "Behavioral: typing rhythm, mouse movement, gait" describes **AN-F05**, not AN-M03. It is fully covered by
>   [BRD V92](BRD_VisionMappingManagementSystem_v92.0.0.md) and is not repeated here.
> - **Passkeys** are designed in [BRD V91](BRD_VisionMappingManagementSystem_v91.0.0.md), with their own two switches.
>   V93 does not build them again; it puts both kinds in one "Passwordless" section.
>
> **Checked against** `main` at `924bf165` **by reading the code**. Nothing was built or run, and no email was sent.
> Files read:
> - `service/PasswordResetService.java`, `service/mail/StepUpMailer.java`, `service/oauth/GoogleAccountService.java`
> - `service/AuthService.java`, `service/twofactor/SignInChallengeService.java`, `entity/SignInChallenge.java`,
>   `entity/enums/TwoFactorMethod.java`, `entity/enums/SignInOrigin.java`
> - `service/admin/SecurityAccessService.java`, `service/stepup/StepUpService.java`, `application.yml`, `render.yaml`
> - `pages/LoginPage.tsx` (156 lines), `pages/ResetPasswordPage.tsx`, `pages/SecurityAccessPage.tsx`,
>   `utils/securityCatalogue.ts`; `versions/BRD_V24.md` (D-24-1 to D-24-6)
>
> **Document ID:** BRD_VisionMappingManagementSystem_v93.0.0 · **Status:** Decisions D-93-1 to D-93-9 answered by the
> product owner (each with the recommended option); phases 2 to 6 built on branch `mony69-agent-3` (see the build note
> at the end). Phase 1 (production mail) and phase 7 (roll-out) are still to do · **Date:** 23 Dec 2026

---

## 1. Executive Summary

With email sign-in, a person types their email address, opens the email from VMS, and presses a link or types a code.
There is no password to remember.

### The three kinds named in AN-M03

| Kind | Where | What the person does |
|---|---|---|
| Magic link | **V93** | Presses the link in the email, then **Sign in** on the page that opens |
| One-time code | **V93**, in the same email | Types 8 digits on the page where they started; useful when the email is on another device |
| Passkey | **V91** | Uses the fingerprint, face or PIN of their own device |

### The two switches

| Switch 1: Email sign-in | Switch 2: Let other users use it | Who can use it |
|---|---|---|
| **Off** (first state) | Greyed out; keeps its value | Nobody, Admins included |
| **On** | **Off** (first state) | Admins only (a safe way to try it first) |
| **On** | **On** | Everyone, under the safety rules in section 6.3 |

Password and Google sign-in stay, so nobody is locked out when a switch is turned off or when email does not arrive.

### Five things to know before approving

| # | Finding | What V93 does |
|---|---|---|
| L-1 | **Production email must work first.** `render.yaml` says email delivery is off until `MAIL_HOST` and its login are set by hand. Whether they are set now cannot be seen from the code | Switch 1 cannot be turned on without a working mail server. Phase 1 checks it |
| L-2 | **It is easier, not stronger.** Whoever controls the mailbox can sign in. The US guideline NIST SP 800-63B-4 does not allow email as a sign-in proof for systems that must follow it | Said plainly on the page; extra rules for Admins and coaches (L-3). Passkeys (V91) are the strong kind |
| L-3 | **Email twice is one proof, not two.** Participants may choose email codes as their second step. With email sign-in, both steps would be in the same mailbox | Those people cannot use email sign-in until they choose an authenticator app (D-93-5) |
| L-4 | **VMS never checks a new account's email address.** Someone can register with another person's address and a password of their own | The first email sign-in asks the owner whether they set that password, and can remove it (section 6.5) |
| L-5 | **Mail systems open links by themselves** to check them for danger, which can use up a one-time link | Opening the link does nothing; only pressing **Sign in** uses it. The code is there as a second way |

**Recommendation:** build **V91 (passkeys) first**. It is passwordless too, much stronger, and does not depend on
email. V93 is most useful for participants who forget their password and have no suitable device.

## 2. Project Background

### Current state (read in the code at `924bf165`)

| Area | What it does today |
|---|---|
| Catalogue | AN-M03 Passwordless and AN-M04 Passkeys are "Not in VMS" |
| Security access page (V24) | Switches for password, Google and the two-step scope. A save needs a reason, a fresh "Verify it's you" code, and writes a log line |
| Password reset | Emails a random link that lasts 30 minutes and works once; stores only its hash; answers the same whether the account exists or not; 3 requests per email in 15 minutes. **A good base for V93** |
| Two-step sign-in (V21) | Admins and coaches may only use an authenticator app; participants may choose email codes. Required for privileged roles, with 14 days to set it up |
| Google sign-in (V14) | Linking Google to an existing account asks for the account's password first, because the address was never checked (GA-SEC-06) |
| Mail | Without a mail server, production sends nothing (`Delivery.NONE`) |
| Sessions | Each remembers how it was opened (`PASSWORD` or `GOOGLE`), so a switch can end its sessions |

### Strengths (keep)

- The password reset pattern: hashed, single use, no hint whether an account exists.
- Two-step sign-in runs after any first step (`SignInChallengeService.start`).
- D-24-1: a method gets a switch only when VMS really has it.

### Gaps (change)

| ID | Gap | Effect |
|---|---|---|
| G-93-1 | No passwordless sign-in by email | People who forget a password must reset it, then sign in |
| G-93-2 | No admin control for it | The catalogue row has no switch |
| G-93-3 | No record of whether an account's address was ever proven (L-4) | Email sign-in could open an account that a stranger prepared |
| G-93-4 | Method checks are "Google, otherwise password" (G-91-3 in V91) | A new method would follow the password switch by mistake. Fixed once, by whichever of V91 and V93 is built first |

## 3. Business Objectives

Numbers marked * are targets to confirm in UAT, not forecasts.

| ID | Objective | Measure |
|---|---|---|
| BO-93-1 | Admins control the feature | Both switches apply to the next request, with no restart or release |
| BO-93-2 | Nobody is locked out | 0 accounts whose only way in is email sign-in |
| BO-93-3 | Never less than two proofs where two are required | 0 sessions of Admins, coaches or other privileged roles opened with the mailbox alone |
| BO-93-4 | Strangers learn nothing | The answer to a request is the same, in words and time, for known and unknown addresses |
| BO-93-5 | It is quick | * Median under 60 s from asking to the Dashboard |
| BO-93-6 | Fewer resets | * 30% fewer password resets 60 days after switch 2 is turned on |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Two switches on the Security access page, enforced on the server.
- A "Passwordless" section that shows email sign-in (V93) and passkeys (V91) together, with **Turn all off**.
- One email with a link and a code; signing in with either.
- Safety rules for privileged roles and for people who use email as their second step.
- The first-time address check.
- Security log, notices, limits, Khmer, User Guide, threat model, UAT.

**Out of scope**

- Building passkeys (V91) and the behaviour check (V92).
- Creating an account by email link. New people still use Sign Up, Google or an invitation.
- Codes by SMS, WhatsApp or Telegram.
- Removing passwords from accounts, or turning password sign-in off for everyone because of this BRD (D-93-6).
- Using the link or code for "Verify it's you", which has its own code (V20).
- Changing the account's email address (not a feature today).

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-93-1 | Migration `V177__email_sign_in.sql` (number checked at build time; V90 plans V174, V91 V175, V92 V176) |
| DL-93-2 | `SecurityAccessService`: the two settings, a safe check per method, ending sessions |
| DL-93-3 | New package `service/emailsignin`: `EmailSignInService`, `EmailSignInMailer`, `EmailSignInRules`, `AddressProofService` |
| DL-93-4 | Frontend: `PasswordlessSection.tsx` (Admin), `EmailSignInForm.tsx`, `EmailSignInCodePage.tsx`, `EmailSignInLinkPage.tsx`, `FirstEmailSignInPage.tsx` |
| DL-93-5 | Tests and `e2e/emailSignInV93.e2e.ts` |
| DL-93-6 | `docs/THREAT_MODEL.md`, `docs/SECURITY.md`, `docs/API.md`, CHANGELOG and User Guide sections, `docs/km-review-v93.csv`, `docs/UAT_V93.md` |

## 5. Assumptions & Constraints

### Assumptions

- A mail service that delivers within about a minute is available, and `visionmapping.app` can be set up so that its
  mail is trusted (SPF, DKIM and DMARC records).
- People can open their mailbox without VMS.

### Constraints

- The stack does not change and **no new library** is needed.
- V93 can be built before or after V91. The later one uses the shared method check of the first (G-93-4).
- `sign_in_challenges.origin` holds 10 characters, so the new method is called `EMAIL`.
- Files under 800 lines; new-code coverage at least 80%; the backend minimums stay (94% lines, 75% branches).
- Shared files: `km.ts` gets one `// V93 ...` block at the end; each document gets its own section; `App.tsx` gets
  its new lines only.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-93-1 | How do the switches of AN-M03 and V91 fit together? | **A.** One "Passwordless" section with two cards: email (V93) and passkeys (V91), each with its own two switches, and one **Turn all off**. **B.** One pair of switches for both. | **A**: passkeys are strong and email is weaker, so an Admin must be able to allow one without the other. **Turn all off** still gives one global stop || **A** (recommended; chosen by the product owner) |
| D-93-2 | Link, code or both? | **A.** Both, in one email. **B.** Link only. **C.** Code only. | **A**: the link is easiest on one device; the code works when the email is on another, or when a mail system breaks the link || **A** (recommended; chosen by the product owner) |
| D-93-3 | How fine is switch 2? | **A.** One switch for all people who are not Admins. **B.** A list of roles. | **A**: the request, and the same as V91 and V92 || **A** (recommended; chosen by the product owner) |
| D-93-4 | Admins, coaches and other privileged roles? | **A.** Email sign-in works for them only once they have an authenticator app, which is then asked for. **B.** Email alone is enough. **C.** Never for them. | **A**: these accounts can change other people's access, or read a coach's participants || **A** (recommended; chosen by the product owner) |
| D-93-5 | Participants whose second step is an email code? | **A.** No email sign-in until they change to an authenticator app or turn two-step sign-in off. **B.** Allow it, with a second email code. | **A**: **B** looks like two steps but is one mailbox || **A** (recommended; chosen by the product owner) |
| D-93-6 | May email sign-in count as a person's only way in? | **A.** No; password or Google must stay. **B.** Yes, so password sign-in could be turned off for everyone. | **A**: with **B**, a mail fault would lock everyone out || **A** (recommended; chosen by the product owner) |
| D-93-7 | How long do the link and code work? | **A.** 10 minutes. **B.** 30 minutes, like a password reset. | **A**: this opens an account directly, so shorter is safer || **A** (recommended; chosen by the product owner) |
| D-93-8 | Who is affected when switch 1 is turned off? | **A.** Everybody, Admins included; they use password or Google. **B.** Admins keep it. | **A**: the same as D-91-8 || **A** (recommended; chosen by the product owner) |
| D-93-9 | Order with V91? | **A.** V91 first. **B.** V93 first. **C.** V91 only. | **A** || **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

### 6.1 WP1 The switches (Admin)

| ID | Requirement |
|---|---|
| FR-93-01 | The Security access page gets a section **Passwordless sign-in** after "Sign-in methods". Its card **Email sign-in** has **switch 1**: "Email sign-in: people can sign in with a link or code sent to their email." Off at first. |
| FR-93-02 | **Switch 2** sits under it: "Let other users use it: everyone who is not an Admin." Off at first. While switch 1 is off, switch 2 is greyed out with "Turn on email sign-in first" and **keeps its value**. |
| FR-93-03 | "Other users" means every account whose role is not Admin: participants, coaches and custom roles. |
| FR-93-04 | The card says who can use it now ("Nobody", "Admins only", "Everyone") and shows counts: signed in this way in the last 30 days, signed in this way now, people who cannot use it because of FR-93-17 or FR-93-18. |
| FR-93-05 | The card says: "Whoever can open the mailbox can sign in. Fingerprint or face sign-in is safer." The second sentence appears once V91 is built. |
| FR-93-06 | When V91 is built, its card is in the same section. **Turn all off** sets switch 1 of both cards to off, in one save. |
| FR-93-07 | Without a working mail server, switch 1 cannot be turned on and shows "Email is not set up on this server". **Send me a test email** lets the Admin check it. |
| FR-93-08 | Saving uses the V24 way: unsaved-changes bar, a list of what will change with the number of people affected, a reason of at least 10 characters, a fresh "Verify it's you" code (`ADMIN_SECURITY_ACCESS`), one `SECURITY_ACCESS_CHANGED` log line with old and new values. |
| FR-93-09 | Turning **switch 1 off** cancels every unused link and code, and ends all sessions opened with email sign-in, except the session making the change. Turning **switch 2 off** does the same for people who are not Admins. |
| FR-93-10 | Admins only may change it; roles with "View security log" see it read-only (D-24-2). |
| FR-93-11 | V24's rule "at least one sign-in method must stay on" and its count of people who would be left with no way in do not count email sign-in (D-93-6 A). |

### 6.2 WP2 Enforcing the switches

| ID | Requirement |
|---|---|
| FR-93-12 | `SignInOrigin` gets `EMAIL`, and every method is checked **by name** (G-93-4). |
| FR-93-13 | One server check, `emailSignInAllowed(user)`, is true when switch 1 is on **and** (the person is an Admin **or** switch 2 is on) **and** the rules of section 6.3 are met. |
| FR-93-14 | The check runs twice: before the email is sent and again when the link or code is used. |
| FR-93-15 | Sign In shows **Email me a sign-in link** when both switches are on. With only switch 1 on, it shows a small link, "Admin: sign in by email". With switch 1 off, nothing. |

### 6.3 WP3 Safety rules

| ID | Requirement |
|---|---|
| FR-93-16 | Email sign-in is the **first** step only. With an authenticator app set up, its code is asked for next, exactly as after a password, with the same trusted-device rule. |
| FR-93-17 | A person with a privileged role (Admin, coach or a role with admin permissions) and no authenticator app cannot use email sign-in, even during the 14 days they have to set it up (D-93-4 A). |
| FR-93-18 | A person whose second step is an email code cannot use email sign-in (D-93-5 A). |
| FR-93-19 | In both cases Sign In gives the normal answer (FR-93-21), so a stranger learns nothing. The **email** explains it: "Email sign-in is not available for your account. Sign in with your password or Google. To use it, set up an authenticator app in Settings, Security." It has no link or code. |
| FR-93-20 | A blocked account gets no email, and its links and codes stop working. |

### 6.4 WP4 Asking and signing in

| ID | Requirement |
|---|---|
| FR-93-21 | The person types an address and presses **Email me a sign-in link**. The answer is always: "If this address can use email sign-in, an email is on its way. It works for 10 minutes." The email is sent in the background, so the time taken gives no hint. |
| FR-93-22 | The next page has a field for the code, "Send again" after 60 seconds, and "Use your password instead". |
| FR-93-23 | The email, in the person's language, has: a **Sign in** button (the link), the 8-digit code, the time, the browser and kind of device that asked, "If you did not ask, ignore this email. Never give this code to anyone, including VMS staff." |
| FR-93-24 | A new request cancels the earlier link and code. Using one cancels the other. |
| FR-93-25 | **Link:** it opens a page that shows part of the address ("so•••@gmail.com") and the button **Sign in**. Opening it, by a person or a mail system, uses nothing. The secret is in the part of the address after `#`, which browsers do not send to servers or other sites, and the page removes it from the address bar at once. |
| FR-93-26 | The link signs in the browser where **Sign in** is pressed, never the page where the request was made. So a stranger who asks for a link in someone's name and waits gets nothing. |
| FR-93-27 | **Code:** it works only in the browser that asked, five tries per code. |
| FR-93-28 | "Keep me signed in" follows the choice on Sign In in the same browser. In another browser it starts unticked and can be ticked. |
| FR-93-29 | After signing in, the person goes to the page they wanted, in the same browser, or to the Dashboard. |
| FR-93-30 | Used, old, cancelled or wrong links all say: "This link no longer works. Ask for a new one." with a button that does so. |
| FR-93-31 | After a sign-in by email in a browser not seen before, the person gets a short notice by email, with "This was not me", which opens the password reset. |
| FR-93-32 | Signing in to approve the Claude connector (V72) works with the code, and with the link when it is opened in the same browser. |

### 6.5 WP5 Has this address been proven?

| ID | Requirement |
|---|---|
| FR-93-33 | VMS records when an address was first proven: by email sign-in, password reset, an accepted invitation, an emailed "Verify it's you" code, or Google with the same address. |
| FR-93-34 | Existing accounts with Google linked under the same address start as proven. Others are proven the next time one of these happens. |
| FR-93-35 | When the **first** proof is an email sign-in and the account has a password but **no authenticator app**, the person sees one page before the Dashboard: "This is the first time you open VMS from your email. Did you create the password of this account?" **Yes, keep it** or **No, remove it**. |
| FR-93-36 | **No, remove it** ends all other sessions and removes the password, trusted devices and saved passkeys made before. The person then sets a new password (or links Google) before going on, so BO-93-2 holds. |
| FR-93-37 | The page has no "later": the account opens only after an answer. The answer is in the security log. Email sign-in **never** removes or skips an authenticator app, so a stolen mailbox cannot weaken an account that has one. If a stranger set up that app, an Admin resets it (V21). |

### 6.6 WP6 Admin view and the catalogue

| ID | Requirement |
|---|---|
| FR-93-38 | The security log records: asked, sent, refused (with the reason), signed in, failed, address proven, password removed. Never a link, a code or the full address of someone without an account. |
| FR-93-39 | Admins are warned (as with other alerts) when one network asks for many addresses, or when mail fails 5 times in 15 minutes. |
| FR-93-40 | AN-M03 changes to **"In VMS today"** when both V91 and V93 are built, and to **"Partly in VMS"** after the first of them. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-93-01 | The link secret has 256 random bits. The link is stored as a SHA-256 hash and the code as a keyed hash, as VMS does today. Neither is ever in a log in production. |
| NFR-93-02 | Limits per address: 3 emails in 15 minutes and 10 a day. Per network: 20 requests and 30 code checks in 15 minutes. They count the same for unknown addresses. |
| NFR-93-03 | Ten wrong codes for one account in 24 hours stop **codes** for that account for 24 hours. Links, password and Google keep working, so nobody can lock another person out. With 8 digits, a guesser's chance is then about 1 in 10 million per account per day. |
| NFR-93-04 | Failed email sign-ins never count towards the password lock. |
| NFR-93-05 | The mail service must not rewrite links or track opens and clicks for these emails. |
| NFR-93-06 | 95 of 100 emails are handed to the mail service within 10 seconds. |
| NFR-93-07 | The link page is not stored by the browser, loads nothing from other sites, and works at 360 px, with the keyboard and a screen reader; the code field accepts pasting and the phone's own code suggestion. |
| NFR-93-08 | Every new string, and the emails, have a Khmer draft in `docs/km-review-v93.csv`. |
| NFR-93-09 | Used and old requests are deleted after 24 hours by a daily job. |

### Business rules

| ID | Rule |
|---|---|
| BR-93-1 | Switch 1 off: nobody can use email sign-in, whatever switch 2 says. |
| BR-93-2 | Switch 1 on and switch 2 off: Admins only. |
| BR-93-3 | Email sign-in is never an account's only way in. |
| BR-93-4 | The mailbox never counts as two proofs. |
| BR-93-5 | A link or code works once, for 10 minutes, for one account. |
| BR-93-6 | Email sign-in never creates an account. |

### Who can use it, when both switches are on

| Person | Second step they have | Email sign-in |
|---|---|---|
| Participant | None | Yes: the link or code is enough |
| Participant | Authenticator app | Yes, then the app's code |
| Participant | Email code | No (FR-93-18) |
| Admin, coach, other privileged role | Authenticator app | Yes, then the app's code |
| Admin, coach, other privileged role | None yet | No (FR-93-17) |

If two-step sign-in is required for **everyone** (V24), participants without it keep email sign-in until their set-up
date; after that date they must set it up, as today.

### Data and API (outline; final names in the build)

| Item | Purpose |
|---|---|
| `security_settings.email_sign_in`, `email_for_users` (both `BOOLEAN NOT NULL DEFAULT FALSE`) | Switches 1 and 2 |
| `email_sign_in_requests` (user, link hash, code hash, browser hash, tries, remember, return path, expires, used, cancelled, created) | One row per email; none for unknown addresses |
| `app_users.email_proven_at` (empty until proven) | FR-93-33 to FR-93-36 |
| `GET`, `PUT /api/v1/admin/security-access` | Two more fields and the counts; a missing field means "no change" |
| `POST /api/v1/admin/security-access/test-email` | FR-93-07 |
| `GET /api/v1/auth/sign-in-methods` | Adds `email`: `OFF`, `ADMINS` or `EVERYONE` |
| `POST /api/v1/auth/email/request`, `/code`, `/link` (public, limited) | Ask; sign in with the code; sign in with the link |
| `POST /api/v1/auth/email/first-answer` | FR-93-35, before a session exists |
| Log events: `EMAIL_SIGN_IN_REQUESTED`, `_REFUSED`, `_SUCCEEDED`, `_FAILED`, `EMAIL_ADDRESS_PROVEN`, `PASSWORD_REMOVED_BY_OWNER` | FR-93-38 |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-93-01 | After the release and before any change, both switches are off and Sign In looks as it did before. |
| AC-93-02 | As Admin with an authenticator app I turn on switch 1 only. I sign in with the link, then the app's code. A participant sees no option, and a direct request sends no email. |
| AC-93-03 | I turn on switch 2. A participant without two-step sign-in signs in with the link, and another time with the code. |
| AC-93-04 | I turn off switch 2. The participant's email session ends at its next request; an email already sent no longer works; the password works. |
| AC-93-05 | I turn off switch 1. It stops for everyone, me included. Switch 2 is grey and keeps its value. |
| AC-93-06 | **Turn all off** stops email sign-in and passkeys together (when V91 is built). |
| AC-93-07 | A save without a reason or a fresh code is refused; a good save is in the security log. |
| AC-93-08 | A known, an unknown and a blocked address get the same answer in about the same time. |
| AC-93-09 | A coach without an authenticator app, and a participant with email as second step, get an email that explains what to do and has no link. |
| AC-93-10 | A program opens the link before I do. My press on **Sign in** still works. |
| AC-93-11 | A link or code used once, older than 10 minutes, or replaced by a newer one is refused. |
| AC-93-12 | I ask on my computer and open the link on my phone: my phone is signed in, my computer is not. The code signs in the computer. |
| AC-93-13 | Ten wrong codes stop codes for that account for a day; the link and the password still work. |
| AC-93-14 | Someone registered with my address. I sign in by email for the first time, answer "No, remove it", and their session and password no longer work. |
| AC-93-15 | Without a mail server, switch 1 cannot be turned on and says why. |
| AC-93-16 | Turning password sign-in off is still refused when it would leave someone with only email sign-in. |
| AC-93-17 | All screens and emails work in Khmer, with the keyboard, and at 360 px. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase ends in its own pull request to `main` and waits for the product owner (CLAUDE.md). Both switches stay off
in production until phase 7.

| Phase | Work | Result |
|---|---|---|
| 1 Decide and check mail | D-93-1 to D-93-9; production mail working, with SPF, DKIM and DMARC; test delivery to Gmail, Outlook and Yahoo | Go or no-go; answers recorded here |
| 2 Switches | Migration; FR-93-01 to FR-93-14 without V91's part; the safe check per method if V91 has not done it | Admin card and server rules, tested; nothing for people to use yet |
| 3 Address check | FR-93-33 to FR-93-37 | A stranger's password cannot survive the owner's first email sign-in |
| 4 Email and sign-in | FR-93-15 to FR-93-32; limits; deletion job | Full sign-in on the test server |
| 5 Admin view | FR-93-38 to FR-93-40; FR-93-06 when V91 is built | Log, alerts, one Passwordless section |
| 6 Finish | Threat model, security review, Khmer drafts, docs, UAT script | AC-93-01 to AC-93-17 checked |
| 7 Roll-out | **Switch 1 on** for Admins for 2 weeks; check delivery, the log and questions; then **switch 2 on** | Live for everyone; can be turned off in one step |

Phase 3 comes before phase 4 on purpose: email sign-in must not reach people without it.

### Where the work goes

| Phase | Backend | Frontend |
|---|---|---|
| 2 | `V177__email_sign_in.sql`, `SecuritySettings`, `SecurityAccessService`, `SecurityAccessUpdateRequest`, `SecurityAccessResponse`, `SignInOrigin`, `AuthSessionRepository` | `SecurityAccessPage.tsx` (small), new `components/admin/PasswordlessSection.tsx`, `types/securityAccess.ts` |
| 3 | New `AddressProofService`; one line each in `PasswordResetService`, `StepUpService`, `InvitationService`, `GoogleAccountService` | New `pages/FirstEmailSignInPage.tsx` |
| 4 | New `service/emailsignin/*` and controller, `SecurityConfig` (public paths), `RequestRateLimiter` | `LoginPage.tsx`, new code and link pages, `api/authApi.ts`, `App.tsx` (new routes) |
| 5 | `SecurityEventType`, `SecurityAlertService` | `securityCatalogue.ts` |

### Tests to add

- Unit: all combinations of the two switches with the table "Who can use it"; every `SignInOrigin` has its own rule;
  missing fields in `PUT` change nothing.
- Integration (with GreenMail, already used in tests): one email with link and code; used, old, cancelled and replaced
  ones; five tries; ten wrong codes in a day; switch turned off between email and sign-in; same answer for unknown
  addresses; sessions ended as in FR-93-09.
- Address check: a stranger's account, both answers, proof by each way in FR-93-33, and an account with an
  authenticator app, which is never asked the question and keeps its app.
- Regression: password, Google, invitation, reset, two-step and connector sign-in with both switches off.
- Browser: Playwright for AC-93-02 to AC-93-14 at 1,280 px and 360 px.
- By hand: real mail to Gmail, Outlook and Yahoo, on a computer and a phone.
- Rebuild the upgrade baselines and the API contract snapshot (CLAUDE.md rule 7).

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| A stolen mailbox opens the account | Already possible through password reset; now quicker. Authenticator app for privileged roles, notice after a new browser, V91 as the stronger kind |
| A false site asks for the code and uses it at once | The code works only in the browser that asked, clear warning in the email. A clever false site can still do it; only passkeys fully stop this |
| Emails are late or in the spam folder | Phase 1 tests; SPF, DKIM and DMARC; password and Google stay |
| Someone floods a mailbox with emails | Limits per address and per network (NFR-93-02) |
| A shared mailbox (family, office) | Warning in the User Guide; anyone who can read it can sign in |
| People press "No, remove it" by mistake | The page explains the effect; they set a new password straight away; the plan is never touched |
| Email becomes a habit and passwords are forgotten | If email is turned off, the password reset helps only while mail works. Offer V91 devices as a second way |
| Another agent changes sign-in files or takes the migration number | Own package; small edits; merge `origin/main` and check the number before each pull request |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-93-1 to D-93-9; provides the mail service and the DNS records |
| Admin | Turns the switches on in phase 7; watches delivery and the security log |
| Security reviewer | Reviews phases 3 and 4 before switch 1 is turned on |
| Khmer reviewer | Reviews the emails first, then `docs/km-review-v93.csv` |
| Developer (Claude Code, branch `mony69`) | Builds phases 2 to 6, tests and documentation |

### Open questions

1. Is a mail service already set up in production (`MAIL_HOST` in the Render dashboard)?
2. Must VMS follow NIST or a similar rule for a customer or partner? If so, email sign-in may not be allowed for them.
3. Should a new account's address be checked at sign-up as well? (Proposed: yes, in a small BRD of its own; it was
   left open as Q-06 in BRD V20.)

### Other candidates considered for V93

| Candidate | Why not now |
|---|---|
| Codes by SMS | Cost per message, phone numbers can be stolen, needs a provider (also refused in V21) |
| The waiting page signs in by itself when the link is pressed elsewhere | Lets a stranger ask in someone's name and wait for them to press |
| Accounts without any password | Needs a second safe way in for everyone; look again when most people have a passkey |
| Behaviour (typing, mouse, gait) | BRD V92 |

### References

- NIST SP 800-63B-4, section 3.1.3 (email is not allowed for out-of-band authentication; 10 minutes; single use): <https://pages.nist.gov/800-63-4/sp800-63b/authenticators/>
- Microsoft, Safe Links (links in email are checked and rewritten): <https://learn.microsoft.com/en-us/defender-office-365/safe-links-about>
- Auth0 community, one-time links used up by mail scanners: <https://community.auth0.com/t/safelinks-process/90806>

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-93-1 to D-93-9 | |

## Build note (phases 2 to 6, branch `mony69-agent-3`)

Decisions D-93-1 to D-93-9 were answered with the recommended option (all **A**). Migration `V177__email_sign_in.sql`
(V175 and V176 are taken by parallel work). Both switches start **off**: nothing changes for anyone until an Admin turns
email sign-in on.

| Phase | Built | Where |
|---|---|---|
| 2 Switches | Passwordless section with the email card; the two switches saved the V24 way; off cancels emails and ends email sessions; no switch 1 without mail; test email; usage counts | `SecurityAccessService`, `service/emailsignin/EmailSignInSwitches`, `EmailSignInRules`, `PasswordlessSection.tsx` |
| 3 Address check | `email_proven_at` set by reset, invitation, emailed "Verify it's you" code, Google with the same address, email sign-in; the owner's question | `AddressProofService`, `EmailFirstQuestionService`, `EmailFirstQuestionPage.tsx` |
| 4 Email and sign-in | Request, code, link check, link; limits; new-browser notice; daily clean-up | `EmailSignInService`, `EmailSignInLimiter`, `EmailSignInMailer`, `EmailSignInPage.tsx`, `EmailSignInLinkPage.tsx` |
| 5 Admin view | Log events, two alerts, **Turn all off**, AN-M03 "Partly in VMS" | `SecurityAlertService`, `SecurityLogPage.tsx`, `securityCatalogue.ts` |
| 6 Finish | Threat model 11, SECURITY, API, USER_GUIDE, CHANGELOG, `UAT_V93.md`, `km-review-v93.csv`, `e2e/emailSignInV93.e2e.ts` (written, not run in the build) | `docs/`, `frontend/e2e/` |

### Differences from the BRD, and why

1. **Own limiter.** The limits live in `EmailSignInLimiter` (Redis when set up, else a bounded table), not in
   `RequestRateLimiter`, so the shared limiter file is untouched by this branch.
2. **Extra endpoint `/auth/email/link/check`.** The link page needs the masked address before **Sign in** (FR-93-25);
   it reads and uses nothing.
3. **The browser key.** "The browser that asked" is a random key kept in the browser's local storage; only its SHA-256 is
   stored (`email_sign_in_requests.browser_hash`, `email_sign_in_browsers`). Clearing storage makes the browser "new".
4. **One answer for code failures.** Wrong, expired, other browser and locked codes all say "That code did not work",
   without tries left, so the page reveals nothing about an account.
5. **No logging of links or codes anywhere**, not even on a local or test run (unlike the password reset). Trying email
   sign-in locally needs an SMTP server (for example a local test mail server).
6. **"No, remove it"** asks for the new password on the same page. Linking Google instead (FR-93-36 "or links Google") is
   not built; the person can link Google later from Account.
7. **Test email** answers 200 with `sent: false` and a reason, so the card can say what went wrong.
8. **New API file** `api/emailSignInApi.ts` instead of adding to `authApi.ts`, to keep the shared file unchanged.
9. **NFR-93-07 "not stored by the browser"** is met for the API answers (`no-store`); the static link page is served by
   the web host, whose headers this build does not change.

### When V91 (passkeys) is merged

- Put the passkeys card in `PasswordlessSection.tsx` where the comment marks it (FR-93-06), and let **Turn all off** set
  its switch 1 off as well in the same draft.
- Add "Fingerprint or face sign-in is safer." to the email card's warning (FR-93-05).
- In `EmailFirstQuestionService.removeStrangersPassword`, remove the account's passkeys saved before now (FR-93-36).
- Change AN-M03 in `securityCatalogue.ts` to `'yes'` (FR-93-40).

### Phase 1 checklist (production mail; not done by the build)

- [ ] Mail service chosen and `MAIL_HOST`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` set on the backend.
- [ ] SPF, DKIM and DMARC records published for the sending domain; DMARC passes.
- [ ] Link rewriting and open or click tracking turned off for these emails (NFR-93-05).
- [ ] Delivery tested to Gmail, Outlook and Yahoo: inbox, not spam; the link and code arrive intact.
- [ ] 95 of 100 emails handed over within 10 seconds (NFR-93-06).
- [ ] **Send me a test email** works on production.

### Phase 7 checklist (roll-out; not done by the build)

- [ ] Security review of phases 3 and 4 signed off; Khmer review of the emails and `docs/km-review-v93.csv` done.
- [ ] UAT (`docs/UAT_V93.md`) passed on the test server.
- [ ] **Email sign-in** (switch 1) on for Admins only; watch delivery, the security log and questions for 2 weeks.
- [ ] Then **Let other users use it** (switch 2) on. Turning switch 1 off stops everything in one step.
