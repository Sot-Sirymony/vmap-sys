# Business Requirements Document

> **Document note:** BRD **V91.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V90.0.0. Everything in those documents stays in force unless a requirement below changes it. It adds
> **biometric sign-in** to VMS: factor **AN-F03 "Something you are"** of the **Security access** page
> (`/settings/security-access`), which that page lists today as "Not in VMS". An Admin gets two switches: one turns
> biometric sign-in on or off for the whole system, the other decides whether people other than Admins may use it.
> Both start **off**. It does not remove a sign-in method, a feature, a rule, a field or any data.
>
> **Source:** the product owner's request of 23 Dec 2026: "Write BRD V91 for the Security Access feature under the
> Factory module. Include an implementation plan for the biometric authentication feature ('Something you are' —
> AN-F03: fingerprint, face, iris, voice, palm), which is currently not in VMS. Make sure to include configurable
> toggles so that admins can: 1. Enable or disable this security feature globally. 2. Control whether other users are
> allowed to use it."
>
> **How "Factory module" was read:** VMS has no module of that name. AN-F03 is in the group **"By factor"** of the
> Security access page (`securityCatalogue.ts`), so this BRD takes "Factory" to mean **Factor**. If a separate module
> was meant, tell us before phase 1.
>
> **Checked against** `main` at `924bf16` **by reading the code**. Nothing was run or measured. Files read:
> - `service/admin/SecurityAccessService.java`, `controller/SecurityAccessController.java`,
>   `entity/SecuritySettings.java`, `V92__security_access.sql`
> - `service/AuthService.java`, `service/twofactor/SignInChallengeService.java`, `TwoFactorRequirementService.java`,
>   `TwoFactorAdminService.java`, `service/stepup/StepUpService.java` (355 lines), `StepUpAction.java`
> - `entity/enums/SignInOrigin.java`, `security/Permission.java`, `security/audit/SecurityEventType.java`,
>   `config/SecurityConfig.java` (public paths), `pom.xml`, `render.yaml`
> - `pages/SecurityAccessPage.tsx` (386 lines), `pages/LoginPage.tsx` (156), `utils/securityCatalogue.ts`,
>   `utils/securityRules.ts`; decisions D-24-1 to D-24-6 in `versions/BRD_V24.md`; Q-08 in `versions/BRD_V21.md`
>
> **Document ID:** BRD_VisionMappingManagementSystem_v91.0.0 · **Status:** Decisions D-91-1 to D-91-8 answered by the
> product owner (each with the recommended option, section 5.3); phases 2 to 6 built on branch `mony69-agent-1` (see the
> build note in section 9). Phase 1 (real devices) and phase 7 (roll-out) still to do · **Date:** 23 Dec 2026

---

## 1. Executive Summary

People sign in to VMS today with a password or a Google account, and some also type a code. V91 lets them sign in with
the **fingerprint or face check already on their phone or computer**.

- **How it works.** The device checks the finger or face itself. If it matches, the device signs a one-time message
  with a secret key that VMS can check. This is the web standard **WebAuthn**; the saved key is called a **passkey**.
- **VMS never receives a fingerprint, a face picture or any other body data.** It stores only a public key, which is
  useless to a thief. There is nothing biometric to leak.
- **Two switches for the Admin**, on the Security access page:

| Switch 1: Biometric sign-in | Switch 2: Let other users use it | Who can use it |
|---|---|---|
| **Off** (first state) | Greyed out; keeps its value | Nobody, Admins included |
| **On** | **Off** (first state) | Admins only (a safe way to try it first) |
| **On** | **On** | Everyone |

- **Nobody can be locked out.** Biometric sign-in is always an **extra** way in. The password or Google sign-in stays,
  so either switch can be turned off at any time.

**Three limits to know before approving:**

| # | Limit | What V91 does |
|---|---|---|
| L-1 | **A website cannot see which check the device used.** It learns only "this person was verified". Separate switches for fingerprint, face, iris, voice and palm could not be enforced | One switch for all of them (D-91-2) |
| L-2 | **Most devices let the person use the device PIN instead** of the finger or face, and VMS cannot tell | Accepted and said plainly on the page (D-91-3). It is still two proofs: the device, and its PIN or biometric |
| L-3 | **A passkey is tied to one web address.** If VMS moves from `vision-mapping-frontend.onrender.com` to its own domain, passkeys made before the move stop working there | Decide the final address before switch 2 is turned on (D-91-6) |

### The five kinds named in AN-F03

| Kind | Works with V91? | Notes |
|---|---|---|
| Fingerprint | **Yes** | Touch ID, Android fingerprint, Windows Hello fingerprint |
| Face | **Yes** | Face ID, Windows Hello face, Android phones whose face unlock is strong enough for the system to allow it |
| Iris | **If the device offers it** | Rare on everyday phones and computers. Works with no extra code when the device's own unlock uses it |
| Palm | **If the device offers it** | Mostly special hardware. Same as iris |
| Voice | **No** | No common device unlocks a passkey by voice, and NIST SP 800-63B-4 (2025) prohibits voice as a biometric check. A copied or generated voice is too easy to make |

## 2. Project Background

### Current state (read in the code at `924bf16`)

| Area | What it does today |
|---|---|
| Security access page (V24) | Real switches for password sign-in, Google sign-in and the two-step scope (Privileged or Everyone). A save needs a reason of 10 or more characters and a fresh "Verify it's you" code, and is written to the security log |
| Catalogue on the same page | Read-only reference. AN-F03 is "Not in VMS"; so are AN-M03 Passwordless and AN-M04 Passkeys / FIDO2 / WebAuthn |
| Settings row (`security_settings`) | One row: `password_sign_in`, `google_sign_in`, `two_factor_scope`, who changed it and when. Read from the database at every sign-in, so a change applies at once |
| Who may change it | Admins only (`MANAGE_ROLES`); roles with `VIEW_SECURITY_LOG` can look (D-24-2) |
| Two-step sign-in (V21) | Authenticator app, email code or recovery code after the first step; trusted devices |
| "Verify it's you" (V20) | A 6-digit email code (or authenticator code) before risky actions |
| Sessions | Each remembers the method that opened it (`auth_sessions.sign_in_method`: `PASSWORD` or `GOOGLE`), so switching a method off can end its sessions (D-24-3) |
| Libraries | Spring Boot 4.2.1 with Spring Security 7.2.1, which has an official WebAuthn module (`spring-security-webauthn`) that VMS does not use yet |

### Strengths (keep)

- Switches are enforced on the server, not only hidden on the page.
- Every change has a reason, a fresh code and a log line.
- D-24-1: a method gets a switch only when VMS really has it. V91 builds the method, so the switch is allowed.
- D-24-5: Admins can always sign in with a password.

### Gaps (change)

| ID | Gap | Effect |
|---|---|---|
| G-91-1 | No biometric sign-in (AN-F03) | People type passwords on phones; passwords can be guessed, reused and phished |
| G-91-2 | No admin control for it | The catalogue row has no switch |
| G-91-3 | `SecurityAccessService.Settings.allows()` is "Google, otherwise password". `requireAllowed()` and `requireSignUpAllowed()` use the same two-way test | A third method would **silently follow the password switch**. This must be fixed before a third method exists |
| G-91-4 | "Verify it's you" depends on email arriving | Slow, and a weak spot if the mailbox is stolen |

BRD V21 left passkeys open as Q-08 ("Should passkeys come in a later BRD as a phishing-resistant option? Draft: yes").
V91 answers it.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-91-1 | Admins control the feature | Both switches apply to the next request, with no restart or release |
| BO-91-2 | No biometric data in VMS | 0 columns, logs, requests or backups that hold a finger, face, iris, voice or palm sample or template |
| BO-91-3 | Nobody is locked out | 0 accounts left without a password or Google sign-in because of V91 |
| BO-91-4 | Faster sign-in | Median time from opening Sign In to the Dashboard under 10 s with biometrics, in UAT |
| BO-91-5 | People choose it | 30% of active people who are allowed have added a device 60 days after switch 2 is turned on (a target to confirm, not a forecast) |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Two switches on the Security access page, enforced on the server.
- Adding, naming and removing devices on **Settings → Security**.
- Signing in with a device's biometric check.
- Using it instead of the email code for "Verify it's you".
- Admin view: who has it, and removing a person's devices.
- Security log, notices by email, limits, threat model, Khmer, User Guide, UAT.

**Out of scope**

- Taking, sending or storing a fingerprint, face picture, iris scan, voice recording or palm scan on the server.
- Voice sign-in.
- A separate switch for each kind of biometric (L-1).
- Removing passwords from accounts, or making biometric sign-in compulsory.
- Switches per role, cohort or person (D-91-1 B and C).
- AN-F04 (location) and AN-F05 (behaviour).

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-91-1 | Migration `V175__biometric_sign_in.sql` (number checked at build time; V90 plans to use V174) |
| DL-91-2 | `SecurityAccessService`: the two settings, a safe check per method, ending sessions |
| DL-91-3 | New package `service/passkey`: `PasskeyRegistrationService`, `PasskeySignInService`, `PasskeyChallengeService`, `PasskeyAdminService` |
| DL-91-4 | Frontend: `BiometricAccessCard.tsx` (Admin), `BiometricDevicesCard.tsx` (Settings → Security), the button on Sign In, the option in "Verify it's you" |
| DL-91-5 | Unit, integration and browser tests; `e2e/biometricSignInV91.e2e.ts` |
| DL-91-6 | `docs/THREAT_MODEL.md`, `docs/SECURITY.md`, `docs/API.md`, CHANGELOG and User Guide sections, `docs/km-review-v91.csv`, `docs/UAT_V91.md` |

## 5. Assumptions & Constraints

### Assumptions

- Most people's phones and computers have a fingerprint or face check. People without one keep today's sign-in.
- An Admin tries the feature first (switch 1 on, switch 2 off) before opening it to everyone.

### Constraints

- **One new backend library:** `spring-security-webauthn`, in the version Spring Boot manages, which brings
  WebAuthn4J. It is needed because checking these signatures by hand is unsafe. No new frontend library: browsers have
  this built in. The product owner approves it with D-91-7.
- **VMS keeps no server session** (it uses tokens), while Spring's ready-made setup stores its one-time challenge in
  the server session. V91 therefore uses the module's checking code behind VMS's own endpoints and keeps challenges in
  the database. Phase 1 proves this works before anything else is built.
- **The address (L-3).** `onrender.com` is on the Public Suffix List, so the passkey address must be the full
  `vision-mapping-frontend.onrender.com`; the shared `onrender.com` part is refused by browsers.
- HTTPS is required (`localhost` is allowed for development).
- The site's `Permissions-Policy` header blocks the camera and microphone. V91 needs neither, and leaves it as it is.
- Files under 800 lines; new-code coverage at least 80%; the overall backend minimums stay (94% lines, 75% branches).
- Shared files: `km.ts` gets one `// V91 ...` block at the end; each document gets its own section.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-91-1 | How fine is "whether other users are allowed"? | **A.** One switch: all people who are not Admins, yes or no. **B.** A list of roles. **C.** A setting per person. | **A**: exactly the request, easy to understand and test; **B** can be added later without redoing A | **A** (recommended; chosen by the product owner) |
| D-91-2 | One switch for all biometrics, or one per kind? | **A.** One switch. **B.** Five switches. | **A**: a website cannot see which kind was used, so **B** would show switches that do nothing | **A** (recommended; chosen by the product owner) |
| D-91-3 | The device's PIN instead of a finger or face? | **A.** Accept it, and say so on the page. **B.** Refuse it. | **A**: VMS cannot detect it, so **B** cannot be built on normal devices | **A** (recommended; chosen by the product owner) |
| D-91-4 | Does biometric sign-in still ask for the two-step code? | **A.** No: it already proves the device and the person. The person must still set up two-step sign-in if their role requires it, because their password still works. **B.** Yes, always ask. | **A**: **B** makes the safest way in the slowest one | **A** (recommended; chosen by the product owner) |
| D-91-5 | When a switch is turned off, what happens to people's devices? | **A.** Sessions opened with biometrics end; saved devices are kept but do not work, and work again if the switch is turned back on. **B.** Delete the saved devices. | **A**: a short pause does not make everyone set up again. Admins can still remove devices | **A** (recommended; chosen by the product owner) |
| D-91-6 | Which web address will VMS keep? | **A.** Choose VMS's own domain and move to it **before** switch 2 is turned on. **B.** Start on the `onrender.com` address; people add their devices again after a later move. | **A** if a move is planned within a year; otherwise **B** | **A if a move is planned within a year; otherwise B** (recommended; chosen by the product owner). The build works either way: the passkey address is the `WEBAUTHN_RP_ID` setting, so the choice is made at roll-out (phase 7), before switch 2 is turned on |
| D-91-7 | The new library `spring-security-webauthn`? | **A.** Yes. **B.** No (V91 stops). | **A**: official part of the framework VMS already uses | **A** (recommended; chosen by the product owner) |
| D-91-8 | Does switch 1 Off also stop Admins? | **A.** Yes: off means off for everybody; Admins use their password. **B.** Admins keep it, as D-24-5 does for the other methods. | **A**: a "disable globally" switch must work fully, for example if a flaw is found. D-24-5 keeps its purpose: no Admin is locked out | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

### 6.1 WP1 The two switches (Admin)

| ID | Requirement |
|---|---|
| FR-91-01 | The Security access page gets a card **Biometric sign-in**, under "Sign-in methods", with **switch 1**: "Biometric sign-in: people can sign in with the fingerprint or face check on their own device." Off at first. |
| FR-91-02 | **Switch 2** sits under it: "Let other users use it: everyone who is not an Admin." Off at first. While switch 1 is off, switch 2 is greyed out with "Turn on biometric sign-in first" and **keeps its value**. |
| FR-91-03 | "Other users" means every account whose role is not Admin: participants, coaches and custom roles. |
| FR-91-04 | The card says in one line who can use it now: "Nobody", "Admins only" or "Everyone". |
| FR-91-05 | The card shows counts, like the other methods: people who added a device, devices, and people signed in this way now. |
| FR-91-06 | The card says: "VMS never receives a fingerprint or face. A device may let the person use its PIN instead." |
| FR-91-07 | Saving uses the V24 way: unsaved-changes bar, a list of what will change, a reason of at least 10 characters, a fresh "Verify it's you" code (`ADMIN_SECURITY_ACCESS`), one `SECURITY_ACCESS_CHANGED` log line with old and new values, the reason and the number of sessions ended. |
| FR-91-08 | The confirm window states the effect in numbers. Example: "Stop other users using biometric sign-in. 14 people signed in this way will be signed out. They can still use their password or Google." |
| FR-91-09 | Turning **switch 1 off** ends all sessions opened with biometrics, Admins' included (D-91-8 A), except the session making the change. Turning **switch 2 off** ends those of people who are not Admins. |
| FR-91-10 | Admins only may change the switches; roles with "View security log" see them read-only (D-24-2). |
| FR-91-11 | If the server's passkey address is not set or not valid, switch 1 cannot be turned on and shows "Not set up on this server", as Google does today. |
| FR-91-12 | The rule "at least one sign-in method must stay on" counts only password and Google. Biometric sign-in never counts, because each device must first be added from inside the account. |

### 6.2 WP2 Enforcing the switches

| ID | Requirement |
|---|---|
| FR-91-13 | `SignInOrigin` gets `BIOMETRIC`. Every place that chooses between Google and password handles each method **by name**, with no "otherwise password" (G-91-3). A test fails if a method is added without a rule. |
| FR-91-14 | One server check, `biometricAllowed(user)`, is true when switch 1 is on **and** (the person is an Admin **or** switch 2 is on). It is read from the database each time. |
| FR-91-15 | The check runs at all five points: starting to add a device, finishing adding it, signing in, starting "Verify it's you" with biometrics, and finishing it. A switch turned off between two steps stops the second. |
| FR-91-16 | A role change applies at once: an Admin who becomes a coach loses biometric sign-in while switch 2 is off. |

### 6.3 WP3 Adding and managing devices

| ID | Requirement |
|---|---|
| FR-91-17 | **Settings → Security** shows a card **Fingerprint or face sign-in** only to people who are allowed. Others see nothing, unless they have saved devices; then the card says "Turned off by your administrator" and still lets them remove devices. |
| FR-91-18 | **Add this device** asks for "Verify it's you" first (new action `BIOMETRIC_SETTINGS`, fresh code), then the device asks for the finger or face. |
| FR-91-19 | The server accepts a new device only when the device says it **verified the person**, the address and one-time challenge match, and the device is not already saved. |
| FR-91-20 | The person names the device (1 to 60 characters; a suggested name such as "iPhone" or "Windows computer"). Up to 10 devices per person. |
| FR-91-21 | The list shows name, date added and date last used. A person can rename a device, or remove it after "Verify it's you". Removing also ends sessions that device opened, except the current one. |
| FR-91-22 | Adding or removing a device sends a notice to the account's email, as other security changes do (V20). |
| FR-91-23 | On a browser or device without support, the button is replaced by "This device has no fingerprint or face sign-in." |
| FR-91-24 | After a password sign-in on a device that supports it, an allowed person sees one offer: "Sign in faster next time?" with **Set up** and **Not now**. "Not now" hides it for 90 days on that device. |

### 6.4 WP4 Signing in

| ID | Requirement |
|---|---|
| FR-91-25 | With both switches on, Sign In shows **Sign in with fingerprint or face** above the password form. No email address is needed; the device offers the saved accounts. |
| FR-91-26 | With only switch 1 on, Sign In shows a small link, "Admin: sign in with fingerprint or face". With switch 1 off, nothing is shown. |
| FR-91-27 | The server checks the signature, address, one-time challenge, that the person was verified, that the account is active and `biometricAllowed(user)`. Only then does it open a session marked `BIOMETRIC`. |
| FR-91-28 | No two-step code is asked (D-91-4 A). The person's set-up date for two-step sign-in, if they have one, does not change. |
| FR-91-29 | "Keep me signed in" works as it does for a password. |
| FR-91-30 | Messages: cancelled: "Sign-in cancelled. Try again or use your password."; device not known: "This device is not set up for VMS. Sign in another way, then add it in Settings, Security."; not allowed: "Biometric sign-in is turned off. Use your password or Google." The last is shown only after a correct signature, so a stranger learns nothing about an account. |
| FR-91-31 | If a device's use counter goes backwards (a sign of a copied key), sign-in is refused, the event is logged and the person gets an email. Devices that always report 0 are normal and are accepted. |
| FR-91-32 | Signing in to approve the Claude connector (V72) works with biometrics too, as it uses the same Sign In page. |

### 6.5 WP5 "Verify it's you" with biometrics

| ID | Requirement |
|---|---|
| FR-91-33 | An allowed person with a saved device sees **Use fingerprint or face** in the "Verify it's you" window, with "Send a code instead" below. |
| FR-91-34 | The proof is tied to the person, the session and the one action, and follows the same rule as a code (used once, or the 10-minute window for settings actions). |
| FR-91-35 | It is **not** offered for `CONFIRM_REMINDER_EMAIL`: that code proves the person owns the new address, which a finger cannot. |

### 6.6 WP6 Admin help and recovery

| ID | Requirement |
|---|---|
| FR-91-36 | The Two-step sign-in admin page gets a column **Biometric devices** (a count, never details of the device). |
| FR-91-37 | A role with "Reset two-step sign-in" can **remove all biometric devices** of another person, with a reason and a fresh code. Resetting two-step sign-in also removes them. The person's sessions end and they get an email. |
| FR-91-38 | A person who lost a device signs in with password or Google and removes it. The User Guide explains this. |
| FR-91-39 | Changing or resetting a password does not remove devices; the email notice lists how many are saved, with a link to check them. |
| FR-91-40 | Blocking an account stops biometric sign-in at once; deleting an account deletes its devices. |

### 6.7 WP7 The catalogue

| ID | Requirement |
|---|---|
| FR-91-41 | AN-F03 changes from "Not in VMS" to **"Partly in VMS"**, with "Fingerprint and face through the person's own device; iris and palm if the device has them; no voice". |
| FR-91-42 | AN-M04 (Passkeys / FIDO2 / WebAuthn) becomes "In VMS today"; AN-M03 (Passwordless) becomes "Partly in VMS". |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-91-01 | **Privacy:** no biometric sample or template is requested, received, logged or stored. The privacy text says so. |
| NFR-91-02 | One-time challenges are random (at least 32 bytes), live 5 minutes, work once, and are stored only as a hash with their purpose. |
| NFR-91-03 | VMS does not ask for the device's make or certificate ("attestation: none"), so it collects nothing that identifies the hardware. |
| NFR-91-04 | Limits: 30 sign-in attempts per network address in 15 minutes (as two-step codes today); 10 device additions per person per hour. |
| NFR-91-05 | A failed biometric attempt never counts towards the password lock of an account, so nobody can lock another person out with it. |
| NFR-91-06 | The server answers each step in under 300 ms (95 of 100 requests), not counting the time the person needs. |
| NFR-91-07 | Accessibility: everything works with a keyboard and screen reader, 44 px controls on touch, and there is always another way to sign in. |
| NFR-91-08 | Every new string has a Khmer draft in `docs/km-review-v91.csv`. |
| NFR-91-09 | Expired challenges are deleted daily. |
| NFR-91-10 | Browsers: the current and previous versions of Chrome, Edge, Safari and Firefox. Phase 1 records what each supports. |

### Business rules

| ID | Rule |
|---|---|
| BR-91-1 | Switch 1 off: nobody can use biometrics, whatever switch 2 says. |
| BR-91-2 | Switch 1 on and switch 2 off: Admins only. |
| BR-91-3 | Biometric sign-in is never an account's only way in. |
| BR-91-4 | A device is added only by its owner, from inside a signed-in account. No Admin can add one for someone else. |
| BR-91-5 | An Admin can remove another person's devices, never use or read them. |
| BR-91-6 | VMS never holds biometric data. |

### Data and API (outline; final names in the build)

| Item | Purpose |
|---|---|
| `security_settings.biometric_sign_in`, `biometric_for_users` (both `BOOLEAN NOT NULL DEFAULT FALSE`) | Switches 1 and 2 |
| `user_passkeys` (id, user, credential id (unique), public key, use counter, backed-up flag, name, created, last used) | Saved devices; deleted with the account |
| `app_users.passkey_handle` (random, unique, empty until the first device) | The account id given to devices; never the email or real id |
| `webauthn_challenges` (hash, purpose ADD/SIGN_IN/VERIFY, user, session, action, expires, used) | One-time challenges |
| `auth_sessions.passkey_id` (empty for other methods) | Ends the sessions of a removed device (FR-91-21) |
| `GET`, `PUT /api/v1/admin/security-access` | Two more fields and the counts |
| `GET /api/v1/auth/sign-in-methods` | Adds `biometric`: `OFF`, `ADMINS` or `EVERYONE` |
| `POST /api/v1/auth/biometric/options`, `/verify` (public, limited) | Sign in |
| `GET /api/v1/account/biometric-devices`; `POST .../options`; `POST`, `PATCH /{id}`, `DELETE /{id}` | Manage devices |
| `POST /api/v1/account/step-up/biometric/options`, `/verify` | "Verify it's you" |
| `POST /api/v1/admin/users/{id}/biometric-devices/remove` | Admin removal |
| `WEBAUTHN_RP_ID`, `WEBAUTHN_ORIGINS` | The passkey address and allowed site addresses |
| Log events: `BIOMETRIC_DEVICE_ADDED`, `_REMOVED`, `_REMOVED_BY_ADMIN`, `BIOMETRIC_SIGN_IN_SUCCEEDED`, `_FAILED`, `BIOMETRIC_KEY_SUSPECT` | Never a key, challenge or signature |

`PUT /admin/security-access` treats a missing new field as "no change", so an older open page cannot switch the
feature off by accident.

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-91-01 | After the release and before any change, both switches are off and Sign In looks as it did before. |
| AC-91-02 | As Admin I turn on switch 1 only. I can add my phone and sign in with my finger or face. A participant and a coach see no option, and a direct request to the API is refused. |
| AC-91-03 | I turn on switch 2. A participant adds a device, signs out, and signs in with it without typing an email, password or code. |
| AC-91-04 | I turn off switch 2. The participant's biometric session ends at its next request; signing in with it is refused with a clear message; the password works. My own still works. |
| AC-91-05 | I turn off switch 1. Biometric sign-in stops for everyone, me included. Switch 2 is grey and keeps its value. I can sign in with my password. |
| AC-91-06 | I turn both on again. The participant's saved device works without being added again. |
| AC-91-07 | Turning off password sign-in while biometrics is on keeps V24's checks: people whose only other way is a password still block the change. |
| AC-91-08 | A save without a reason or a fresh code is refused; a good save appears in the security log with old and new values. |
| AC-91-09 | A role with only "View security log" sees both switches but cannot change them. |
| AC-91-10 | I use my finger or face for "Verify it's you" when exporting my data. Confirming a new reminder address still asks for the emailed code. |
| AC-91-11 | I remove a lost phone from my account; it can no longer sign in, and I get an email. |
| AC-91-12 | An admin removes a person's devices with a reason; the person is signed out, told by email, and can sign in with a password. |
| AC-91-13 | A used, expired or altered challenge, a wrong address and an unverified person are each refused. |
| AC-91-14 | A search of the database, logs and requests finds no biometric data. |
| AC-91-15 | A blocked account cannot sign in with biometrics. |
| AC-91-16 | On a device without support, no broken button appears. All screens work in Khmer, with the keyboard, and at 360 px. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase ends in its own pull request to `main` and waits for the product owner (CLAUDE.md). Both switches stay off
in production until phase 7, so an unfinished phase is never visible to people.

| Phase | Work | Result |
|---|---|---|
| 1 Decide and prove | D-91-1 to D-91-8. A small test that Spring's WebAuthn module works with VMS's tokens and database challenges, on a real iPhone, Android phone, Windows PC and Mac. Record browser support | Go or no-go; answers recorded here |
| 2 Switches | Migration; the two settings; FR-91-13 (safe check per method); FR-91-01 to FR-91-12 and FR-91-14. Switch 1 shows "Not set up on this server" until phase 4 | Admin card and server rules, tested, nothing to use yet |
| 3 Devices | Challenges; FR-91-17 to FR-91-24 except the offer in FR-91-24; email notices | People who are allowed can add and remove devices (test server) |
| 4 Sign-in | FR-91-25 to FR-91-32; limits; FR-91-24 offer; ending sessions | Full sign-in; both switches work end to end |
| 5 Verify it's you | FR-91-33 to FR-91-35 | Finger or face instead of an email code |
| 6 Admin help and finish | FR-91-36 to FR-91-42; threat model, security review, Khmer drafts, docs, UAT script | AC-91-01 to AC-91-16 checked |
| 7 Roll-out | Production address set; **switch 1 on** for Admins for 2 weeks; check the log and support questions; then **switch 2 on** | Live for everyone; can be turned off in one step |

Phase 2 is useful on its own: it closes G-91-3.

### Where the work goes

| Phase | Backend | Frontend |
|---|---|---|
| 2 | `V175__biometric_sign_in.sql`, `SecuritySettings`, `SecurityAccessService`, `SecurityAccessUpdateRequest`, `SecurityAccessResponse`, `SignInOrigin`, `AuthSessionRepository` | `SecurityAccessPage.tsx` (small), new `components/admin/BiometricAccessCard.tsx`, `types/securityAccess.ts` |
| 3 | `pom.xml`, new `service/passkey/*`, `StepUpAction` (one line), `AccountNotices` | `SecuritySettingsPage.tsx`, new `components/security/BiometricDevicesCard.tsx`, new `utils/webauthn.ts` |
| 4 | New controller, `SecurityConfig` (two public paths), `RequestRateLimiter`, `SecurityEventType` | `LoginPage.tsx`, `api/authApi.ts` |
| 5 | `StepUpService` (small), `StepUpController` | `components/step-up/*` |
| 6 | `TwoFactorAdminService`, new `PasskeyAdminService` | `TwoFactorAdminPage.tsx`, `securityCatalogue.ts` |

### Tests to add

- Unit: all combinations of the two switches with Admin, coach, participant and custom role; every `SignInOrigin` has
  its own rule; missing fields in `PUT` change nothing.
- Integration: add, sign in, rename, remove; replayed, expired and altered challenges; wrong address; person not
  verified; counter going backwards; switch turned off between two steps; sessions ended and kept as in FR-91-09.
- Regression: password, Google, invitation, two-step and connector sign-in behave as before with both switches off.
- Browser: Playwright with Chrome's virtual authenticator for AC-91-02 to AC-91-06 at 1,280 px and 360 px.
- By hand on real devices: Touch ID, Face ID, Android fingerprint, Windows Hello.
- Rebuild the upgrade baselines and the API contract snapshot (CLAUDE.md rule 7).

**Build note (Phases 2 to 6, built on `mony69-agent-1`):** built as proposed on D-91-1 to D-91-8 (each the recommended
option), with these differences.

- **The library (D-91-7 A, with the fallback of section 10).** `spring-security-webauthn` is added, and VMS uses the
  engine it is built on, **WebAuthn4J** (`WebAuthnManager`), behind VMS's own endpoints, not Spring's ready-made
  `Webauthn4JRelyingPartyOperations` and filters. Spring's operations keep the options object in the HTTP session and
  find people by `Authentication.getName()`, but VMS has no server session (JWT), keeps challenges in its own database
  tied to person, session and action, and needs "Verify it's you" as a third purpose. Spring's defaults also ask for
  user verification only as *preferred* and give no separate signal for a counter going backwards (FR-91-31). Calling
  WebAuthn4J directly is the smallest sound way: the same checks (signature, challenge, origin, RP ID, user present and
  verified, counter), set to *required*, with attestation `none`.
- **Migration `V175__biometric_sign_in.sql`** (the planned number was free). Challenges are 32 random bytes, kept only as
  a SHA-256 hash with their purpose (`ADD`, `SIGN_IN`, `VERIFY`), person, session and action, used up atomically before
  any other check, so a refused answer cannot be tried again; deleted a day after they expire (NFR-91-09).
- **The admin service is `BiometricAdminService`** (planned as `PasskeyAdminService`), next to the other services in
  `service/passkey/`. The admin removal endpoint lives in its own small controller beside the two-step reset.
- **The Two-step sign-in page also lists people who only have a device** (no two-step sign-in), so an Admin can find
  them to remove it (FR-91-37). The column shows only when the server reports it.
- **The password notice says how many devices are saved and where to check them**, but has no link: VMS's security
  notices never carry links (V20), so a phishing copy cannot look like one (FR-91-39). A password reset sends no notice
  today, so only a change mentions devices.
- **"Verify it's you" with a device** records a verified proof in the same table as a typed code, with a random,
  untypeable code hash, so every protected action keeps its single check. It is refused for every action that proves an
  address, which today is only `CONFIRM_REMINDER_EMAIL` (FR-91-35).
- **The "Sign in faster next time?" offer** shows once after a password sign-in, on the next page, when the device has
  its own reader, the person is allowed and has no device yet.
- **Not measured:** NFR-91-06 (300 ms per step) under load; the test database answers each step in a few milliseconds.
  The Playwright file `frontend/e2e/biometricSignInV91.e2e.ts` (Chrome's virtual authenticator) is written but was not
  run here: other agents share this machine's ports and database.

**Phase 1 checklist (real devices; not faked here):**

1. Deploy to a test server on its own domain; set `WEBAUTHN_RP_ID` and `WEBAUTHN_ORIGINS`; turn on switch 1.
2. On an iPhone (Face ID, Safari), an Android phone (fingerprint, Chrome), a Windows PC (Windows Hello, Edge and Chrome)
   and a Mac (Touch ID, Safari and Chrome): add the device, sign out, sign in with it, use it for "Verify it's you",
   remove it.
3. Also try Firefox, a hardware security key and a passkey synced through iCloud Keychain or Google Password Manager
   ("Saved in your cloud account").
4. Record for each browser what worked, and the result of AC-91-13 and AC-91-16, here (NFR-91-10). Go or no-go.

**Phase 7 checklist (roll-out; not done here):**

1. Answer D-91-6 for production: choose the domain VMS will keep and move to it before switch 2.
2. Set `WEBAUTHN_RP_ID` and `WEBAUTHN_ORIGINS` in Render; check Security access no longer says "Not set up on this server".
3. The security reviewer reads `docs/THREAT_MODEL.md` section 11 and phase 4.
4. Turn on **switch 1** with a reason; Admins add their devices; watch the security log (`BIOMETRIC_*`) and support
   questions for 2 weeks.
5. Turn on **switch 2**; tell people in the user guide's words. If anything goes wrong, switch 1 off stops it at once.
6. UAT with [UAT_V91.md](../UAT_V91.md) and the Khmer review of `docs/km-review-v91.csv`.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| VMS changes its web address and saved devices stop working | D-91-6 before roll-out; password and Google always work. Browsers have a way to link two addresses (Related Origin Requests), but not all support it, so V91 does not rely on it |
| People fear VMS keeps their fingerprint | Plain words on every screen where it is offered; privacy text; NFR-91-01 |
| Someone else whose finger or face is saved on a shared device can sign in | Warning when adding: "Only add a device that is yours. Anyone who can unlock it can open your VMS account." |
| A stolen phone and its PIN | The person removes the device, or an Admin does (FR-91-37); "Delete account" still needs its own fresh check |
| Passkeys copied to a cloud account (Apple, Google) | Normal and useful for a new phone; the list marks devices as "Saved in your cloud account" |
| Spring's module does not fit VMS's tokens | Phase 1 tests it first; the fallback is to use WebAuthn4J directly |
| A fault in the new sign-in | Switch 1 turns it off for everybody at once, without a release |
| Another agent changes sign-in files or takes the migration number | Own package; small edits; merge `origin/main` and check the number before each pull request |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-91-1 to D-91-8; UAT with own phone and computer |
| Admin | Turns the switches on in phase 7; watches the security log |
| Security reviewer | Reviews the threat model and phase 4 before switch 1 is turned on |
| Khmer reviewer | Reviews `docs/km-review-v91.csv` |
| Developer (Claude Code, branch `mony69`) | Builds phases 1 to 6, tests and documentation (phases 2 to 6 built on `mony69-agent-1`) |

### Open questions

1. Is "Factory module" the "By factor" group, as read here? (Proposed: yes.)
2. Does the program's privacy notice or local law need a line about passkeys, although no biometric data is held?
   (Proposed: add one line; the product owner checks with a lawyer.)
3. Should Admins be **required** to use biometrics later? (Proposed: a later BRD, after three months of use.)

### Other candidates considered for V91

| Candidate | Why not now |
|---|---|
| Matching faces, voices or fingerprints on the VMS server | VMS would hold data people can never change if it leaks; needs a paid service, consent rules and the camera or microphone the site blocks |
| Voice sign-in | Easy to fake; prohibited by NIST SP 800-63B-4 |
| One switch per biometric kind | Cannot be enforced (L-1) |
| Access by role or person | More to manage; can be added after D-91-1 A |
| Removing passwords | Too early; some people have no suitable device |

### References

- W3C, *Web Authentication* (WebAuthn): <https://www.w3.org/TR/webauthn-3/>
- web.dev, user verification: <https://web.dev/articles/webauthn-user-verification>
- web.dev, passkey addresses (RP ID): <https://web.dev/articles/webauthn-rp-id>
- Spring Security 7.2, Passkeys: <https://docs.spring.io/spring-security/reference/7.2/servlet/authentication/passkeys.html>
- NIST SP 800-63B-4, change log (voice): <https://pages.nist.gov/800-63-4/sp800-63b/changelog>

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-91-1 to D-91-8 | |
