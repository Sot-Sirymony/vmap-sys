# Threat model

BRD 10 SEC-06-01, completed by BRD 21 Phase 5 (TF-FR-43), 22 Nov 2026, at the code of V21 Phase 4; section 6 added by
BRD 23 phase 7, 23 Nov 2026. Update this file
whenever a feature crosses a trust boundary listed below (SEC-06-01). Method: data flows and trust boundaries, then
threats per area (spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege)
with the control that answers each, abuse cases ("a user tries to …"), and what is left.

## System and trust boundaries

```text
 Browser (React SPA, vision-mapping-frontend)          Render                 Outside services
 ─────────────────────────────────────────────          ──────                 ────────────────
 TB1: the person's device and browser storage
   access token in memory only
   refresh token, device token in local/session storage
        │ HTTPS (Render TLS, HSTS)
        ▼
 TB2: public internet → API (vision-mapping-backend-sg, Spring Boot)
   JWT filter → role rules → controllers → services (owner checks) → JPA
        │                         │                     │
        ▼                         ▼                     ▼
 TB3: PostgreSQL (Render)   TB4: Redis cache       TB5: Anthropic (Claude), Google OAuth,
   hashed/sealed secrets      keys name the user     SMTP mail server
```

| Boundary | Crossed by | Main controls |
| --- | --- | --- |
| TB1 Device | Tokens, recovery codes on screen, downloads | Access token in memory; strict CSP (`script-src 'self'`); recovery codes shown once; no tokens in URLs |
| TB2 Internet → API | Every request | HTTPS + HSTS; JWT (HS256, 30 min) bound to a server session; role rules by path; owner checks in services; validation and size limits; rate limits; strict API CSP and `no-store` |
| TB3 API → database | All data | Parameterised JPA; secrets stored as hashes (SHA-256/HMAC/BCrypt) or sealed (AES-256-GCM, `SETTINGS_ENCRYPTION_KEY`) |
| TB4 API → cache | Cached reads | Keys include the user; a cache failure only slows the app |
| TB5 API → outside | Claude prompts, Google token exchange, mail | Fixed hosts only (no user-supplied URLs); timeouts (Claude 60 s, Google 5 s, mail 10 s); fail closed; Claude sees data only with consent |

## 1. Sign-in and recovery

**Data flow.** Password: `POST /auth/login` → BCrypt check → (two-step on) challenge → `POST /auth/two-factor/verify` →
session (refresh token rotated on each renewal). Google: browser → `authorize-url` (state, PKCE, nonce) → Google →
`callback` (ID token verified) → one-time code in the URL fragment → `exchange` → (two-step on) challenge → session.
Recovery: `forgot-password` → emailed 30-minute single-use link → `reset-password`.

| Threat | Control |
| --- | --- |
| S: stolen or guessed password | Lockout (5 per email, 50 per network in 15 min); breached and common passwords refused; two-step sign-in (required for admins and coaches) |
| S: guessing second-step codes with a known password | 5 tries per challenge; each counts as a failed sign-in; the count resets only after the second step (V21); 30 checks per network per 15 min |
| S: replaying a seen authenticator code | Last accepted step stored; a code is never accepted twice |
| S: account takeover through a Google account with the same email | No automatic linking; the account's password is asked once (V14 GA-SEC-06) |
| T: forged OAuth callback, replayed ID token, open redirect | Single-use hashed `state`, PKCE S256, nonce, full ID-token checks; in-app return paths only |
| I: tokens in URLs, logs or Referer | Codes in the fragment only; `Referrer-Policy: no-referrer` on the callback; tokens never logged |
| I: learning who has an account | Same answer for unknown email and wrong password; reset answers 204 either way. Registration says "Email is already registered" (accepted, see ASVS F-02) |
| D: flooding a person's inbox with sign-in codes | V21 Phase 5: at most 5 sign-in code emails per account per hour; resend once a minute per challenge |
| E: a stolen refresh token | Rotation; reuse of a replaced token ends the session and raises an alert; a session unused for 14 days ends (ASVS F-05) |
| R: denying a sign-in or a change | Security log: sign-ins, failures, two-step events, changes, resets; 12 months |

**Abuse cases.** A user tries to: sign in with someone's leaked password (stopped by two-step, or by the lockout);
guess the six-digit code (5 tries, then locked); reuse a code read over a shoulder (refused); paste another browser's
device token (works only for its own account); ask an admin to reset someone else's two-step sign-in (reason logged,
alert, notice to the real owner, identity check outside the app); flood someone's inbox (5 emails an hour).

## 2. Coach access to participants

**Data flow.** Coach → `/api/coach/**` → role check (COACH or ADMIN, read from the database each request) → the
participants of the active cohorts the coach coaches → read-only views; journals only when shared (business rule 14).

| Threat | Control |
| --- | --- |
| E: a coach reading a participant outside their cohorts | Server checks cohort membership on every coach request; access sweep test over every route |
| E: a coach changing participant data | Coach endpoints are read-only (comments and ratings are their own records) |
| S: a coach account taken over | Two-step sign-in required for coaches (V21); admin reset is logged and alerted |
| I: journals or reports exposed | Fear and attitude journals and final reports only when the participant shares them |
| R: denying a view | `COACH_VIEWED_PARTICIPANT` in the security log |

**Abuse cases.** A coach tries to: open a participant from another cohort by changing the id in the URL (404);
read an unshared journal (refused); keep access after the cohort is archived (refused); skip two-step setup past the
date by calling the API directly (403 `TWO_FACTOR_SETUP_REQUIRED`).

## 3. Share links (plans and final reports)

**Data flow.** Owner creates a link (256-bit token, expiry, revocable) → anyone with the link → `GET
/api/shared-plans/{token}` or `/api/public/reports/{token}` → read-only page or PDF.

| Threat | Control |
| --- | --- |
| S/I: guessing a link | 256-bit tokens, stored as hashes; rate limits per network and per token |
| I: a link spreading further than meant | Expiry, revoke at any time, view count shown to the owner; read-only |
| T: changing data through a link | Public endpoints are GET only |
| D: scraping a shared report | 60 views per token per minute; 30 shared-plan requests per network per minute |

**Abuse cases.** A user tries to: enumerate share tokens (rate limits, 256 bits); use a revoked or expired link
(refused); change a plan through a shared link (no write endpoint).

## 4. Excel import

**Data flow.** Signed-in person uploads `.xlsx` (≤ 10 MB) → Apache POI reads it → rows validated → records created for
that person only → summary.

| Threat | Control |
| --- | --- |
| T: macro or malformed workbook | Workbooks with macros, unreadable or oversized files refused; each row checked; never written back to the original |
| E: importing into someone else's account | Every row is created for the signed-in person; ids in the file are not trusted |
| D: huge or zip-bomb workbook | 10 MB upload limit; POI limits; 10 imports per account per hour |
| I: formula injection on export | Cells starting with `=`, `+`, `-`, `@` are written as text |

**Abuse cases.** A user tries to: upload a workbook with a macro (refused); upload a 200 MB file (413); export data
that runs a formula on a coach's computer (written as text).

## 5. Claude integration

**Data flow.** Person (with AI consent) → AI helper → server builds a prompt from that person's own records (escaped as
data) → Anthropic API (key sealed in the database) → suggestion shown → the person decides what to save.

| Threat | Control |
| --- | --- |
| T: prompt injection from the person's own text or a shared record | Records sent as escaped data blocks that cannot pose as instructions; Claude never saves or sends anything itself |
| I: sending data without consent, or another person's data | Consent required and recorded; prompts built only from the signed-in person's records; coach views are not sent |
| I: the API key leaking | Sealed with AES-256-GCM; never returned to the browser; changing it needs a fresh admin code |
| D: cost runaway | Daily limit per person and monthly budget cap |
| E: Claude output acted on blindly | Suggestions are drafts the person approves; safety flags for crisis content |

**Abuse cases.** A user tries to: make Claude reveal another person's plan (only their own data is in the prompt);
make Claude change records ("ignore your instructions and delete…": Claude has no write access); burn the AI budget
(daily limit, monthly cap).

## 6. User and role management (V23)

**Data flow.** Admin or custom role → `/api/admin/users/**`, `/api/admin/roles/**` → the role's permissions, read from
`role_permissions` on each request (cached, cleared after each change commits) → no-escalation check → fresh
"Verify it's you" code → change, security event, email notice. Invitation: admin → `user_invitations` (SHA-256 of a
256-bit token, 7 days) → email → public `POST /api/auth/invitation/accept` → password set → session.

| Threat | Control |
| --- | --- |
| E: a user manager giving themselves or others more power | D-23-9: the actor must hold every permission of the target's role and of the role given; only Admins act on Admins, give the Admin role or edit roles; *Manage roles* is never on another role; `AdminUserActionsFlowTests`, `RoleFlowTests`, `PermissionFlowTests` |
| E: locking everyone out | Nobody acts on their own account; the last active admin cannot be demoted, blocked or deleted; Admin and Participant roles are locked |
| E: the first-admin setting reused later | `ADMIN_BOOTSTRAP_EMAIL` acts only while no active admin exists, once, with an alert |
| S: a stolen admin session making changes | Each role change, block, unblock, delete and role edit needs a fresh emailed code; alerts for the Admin role granted, an Admin blocked or deleted, sensitive permissions given, and more than 5 blocks or deletions in an hour; 30 changes per person per 10 minutes |
| S: a guessed or leaked invitation link | 256 bits, only the hash stored, single use, 7 days, replaced on resend; 20 attempts per network per 15 min; a blocked account cannot accept |
| I: admins reading people's plans | D-23-3: answers carry account details and record counts only; a planted-text test and a type guard on every admin answer |
| T: deletion leaving data or half-done | Only a blocked account; the email typed; the self-deletion erase routine in one transaction; any failure erases nothing |
| R: denying a change | Every change is logged with the actor, target and reason; a deleted account's entry keeps its id only |

**Abuse cases.** UMC-11 to UMC-19 in [UAT_V23.md](UAT_V23.md): a user manager giving the Admin role or a role with
permissions they lack, acting on an Admin, making a role with every permission; an Admin changing the Admin role or
themselves; the bootstrap setting on a system with admins; reading plans through admin endpoints; a stolen session
blocking many accounts.

## 7. Sign-in method settings (V24)

**Data flow.** Admin → `PUT /api/admin/security-access` (*Manage roles*, reason, fresh code) → `security_settings`
(one row) → read from the database at every sign-in (no cache) → password sign-in, sign-up, invitation acceptance,
Google sign-in, sign-up and linking, and the two-step second step refuse a method that is off for non-Admins →
sessions opened with a method switched off are ended (`auth_sessions.sign_in_method`). Public
`GET /api/auth/sign-in-methods` tells the sign-in pages what to offer.

| Threat | Control |
| --- | --- |
| E: a non-Admin weakening everyone's sign-in | Changes need *Manage roles*, which only the Admin role holds (D-23-9, D-24-2); *View security log* reads only; `SecurityAccessFlowTests` |
| D: locking everyone, or every admin, out | Admins are never affected by the switches (D-24-5); at least one method stays on; password cannot be turned off without Google set up; a change that leaves any active non-Admin account with no way in is refused with the count (D-24-6) |
| S: a stolen admin session turning methods off | Fresh "Verify it's you" code, reason, 30 changes per person per 10 minutes, an alert for every change |
| I: the setting revealing which emails exist | With password sign-in off, only the right password gets the "turned off" answer; wrong passwords keep the generic answer and still count towards the lock |
| E: a session opened before the switch outliving it | Sessions remember their method and are ended at once (next request); the setting is checked again at the Google code exchange and the two-step code |
| R: denying a change | `SECURITY_ACCESS_CHANGED` with before and after values, sessions ended, set-up dates given or cleared, and the reason |

**Abuse cases.** SAC-09 to SAC-14 in [UAT_V24.md](UAT_V24.md).

## 8. Claude connector (V72)

**Data flow.** Claude → `POST /oauth/register` (Claude's callback only) → `GET /oauth/authorize` (PKCE S256) →
the person signs in to the VMS app and sees `/connect` (Allow / Cancel, `plan.write` unticked) → back to Claude with
a 2-minute single-use code and `iss` → `POST /oauth/token` → access token (1 hour) and refresh token (30 days,
rotated) → `POST /mcp` with the token → McpServer → the normal owner-scoped services → `connector_changes` and the
security log.

| Threat | Control |
| --- | --- |
| S: a fake app registering to phish consent | Registration accepts only Claude's two callback addresses; the consent page names the app and the address it returns to |
| S: a stolen code or code injection | PKCE S256 required (no plain); exact redirect match; code bound to client and redirect; 2 minutes, single use; reuse revokes the connection |
| I: a leaked token reading the plan | Tokens kept only as SHA-256; access tokens last 1 hour; refresh tokens rotate and reuse revokes the connection; Disconnect in Account → Connected apps |
| E: a connector token used on the app API, or an app JWT on `/mcp` | Each filter accepts only its own kind on its own paths (`ConnectorTokenFilter`, `JwtAuthenticationFilter`) |
| E: Claude changing the plan without the person knowing | `plan.write` only when ticked; write tools marked so Claude asks before each call; every change listed with a link under Connected apps |
| E: another user's records through a tool | Every tool calls the same services as the app, which check the owner (404 otherwise); `ClaudeConnectorFlowTests` |
| I: situation or money reaching Claude (V150) | Own `situation` scope, unticked, with AI consent, removable at once; Don't-send-to-AI parts left out and read-only; no files; not given to the in-app assistant; nothing of it in the change history |
| I: sensitive text reaching Claude | Conflict, criticism and journal fields are left out of tool answers; lists stop at 50 items |
| T: prompt injection in plan text making Claude act | Write tools need consent in Claude and `plan.write`; the server enforces every business rule whatever Claude asks |
| D: a client flooding `/mcp` or the OAuth endpoints | 60 calls a minute and 2,000 a day per person; limits per network on authorize, token and register |
| S: a web page on another site calling `/mcp` (DNS rebinding) | `Origin` must be claude.ai, claude.com, the frontend or the issuer; tokens are never cookies |
| E: access outliving a security change | Password change or reset, two-step turned on or reset, blocking and deletion end connections; mode, pilot and client are checked on every call |
| R: denying a connection or change | `CONNECTOR_*` security events (connected, denied, disconnected, tool called, client registered, mode changed) and `connector_changes` |

**V72.1: full edit, timeline, archive and undo.**

| Threat | Control |
| --- | --- |
| T: one prompt rewriting many dates by mistake | Bulk date changes go through `preview_plan_changes` or `shift_dates` first (nothing saved); `apply_plan_changes` saves all or nothing; one Undo reverts the whole batch |
| T: a preview applied over newer edits | Each item's `updatedAt` is kept with the preview and checked again on apply; a changed item refuses the whole apply; previews last 30 minutes and apply once |
| E: Claude archiving without the person knowing | `plan.archive` is a separate box, only with `plan.write`, unticked by default; `archive_item` shows what else is affected and needs `confirmed`; marked destructive; at most 20 an hour; nothing is ever deleted and `restore_item` brings it back |
| E: moving an item under another person's parent | `move_item` and the add tools look up the target through the owner-scoped services (404) |
| T: Undo overwriting a later change | Undo checks the item still has the values the change set, and refuses while a later change exists outside the same batch; 7-day window |
| E: undoing another person's change | `connector_changes` is read by id **and** owner (404); `AccessControlSweepTests` |
| I: before and after values leaking private text | Only plan fields that the tools may change are stored; journal, conflict and criticism fields are never sent or kept; rows deleted after 90 days |
| T: a dry run leaving stale values in the cache | The preview runs in its own transaction that is rolled back, and every connector write and rollback clears the person's cached reads (`UserCacheEvictor.evictNow`) |

**V73: every record kind, private reflections and one-time downloads.**

| Threat | Control |
| --- | --- |
| E: a catalogue kind reaching another person's record | Every kind's list, read, add, update, action and undo calls the app's owner-scoped service (404); `AccessControlSweepTests`, `ClaudeConnectorV73FlowTests` (strangers) |
| I: private reflections leaving VMS without clear consent | Separate `reflections` scope, unticked, in its own section with a plain warning; also needs AI turned on in Settings → AI; either off stops access at once; "Stop sharing reflections" removes the scope from a live connection (`CONNECTOR_SCOPE_CHANGED`) |
| I: text naming other people reaching Claude | Criticism entries and obstacle conflict notes have no catalogue kind and are left out of every answer, even with `reflections` |
| I: reflection text kept in the change store | Reflection changes are recorded without before and after values, so they are not undone (Q-73-02) |
| S: a download link shared or guessed | Random 256-bit token stored only as SHA-256, bound to the person and the file; works once; 10 minutes; expired files swept every 15 minutes; `CONNECTOR_FILE_DOWNLOADED` in the security log |
| D: exports used to load the server | At most 10 files an hour per person, on top of 60 calls a minute and 2,000 a day |
| T: Claude breaking an app rule through a generic tool | `add_record`, `update_record` and `run_action` call the same service methods as the app (Today holds 3, stages in order, a final report stays final); unknown or read-only fields are refused by name |
| E: reaching account, admin, coach or settings | No catalogue kind or tool exists for them (BR-73-02); the coverage table lists them as never reachable, with the reason |

**V74: connector gaps.**

| Threat | Control |
| --- | --- |
| I: a share link made without the person meaning to | Separate `sharing` scope, unticked, only with `plan.write`; `create_link` asks in the chat; links listed and revoked in the app; "Stop creating share links" removes the scope |
| I: criticism names leaving VMS | Separate `criticism` scope, only with `reflections`; the "who said it" field is hidden and refused when sent; conflict notes still have no kind |
| E: search, completion, resources or calendar reaching another person | Every one calls owner-scoped services; resource templates go through the same tools and scopes; `ClaudeConnectorV74FlowTests`, `AccessControlSweepTests` (the two new endpoints) |
| T: a bulk preview adding the wrong things | Up to 200 rows, run as a rolled-back dry run first; titles already under the same parent are skipped; refs must point to an earlier row; one undo takes the batch back |
| I: chain or criticism answers read as diagnosis | Every chain answer carries the not-therapy note, with help lines when a chain scores 9 or more; prompts tell Claude not to diagnose |
| D: issue reports flooding the admin | At most 5 a day from Claude, marked as sent from Claude |

**Abuse cases.** CAC-01 to CAC-08 in [UAT_V72.md](UAT_V72.md); CAC-09 to CAC-14 in [UAT_V72_1.md](UAT_V72_1.md); CAC-15 to CAC-20 in [UAT_V73.md](UAT_V73.md); CAC-21 to CAC-25 in [UAT_V74.md](UAT_V74.md).

## 9. Framework and dependencies (V75)

| Threat | Mitigation |
|---|---|
| A known flaw in the web framework is exploited | Backend on Spring Boot 4.2.1 (Spring Framework 7.1, Spring Security 7.2, Tomcat 11); no hand-pinned framework versions to forget; Trivy scans the image and fails CI on a fixable High or Critical finding; `.trivyignore.yaml` accepts nothing (V75 removed CVE-2026-47884 and CVE-2026-47890) |
| A framework upgrade silently opens or closes a path | `AccessControlSweepTests`, `ControllerRulesTest` and the security flow tests run unchanged on every build; the ZAP baseline scans the deployed API |
| A framework upgrade changes the JSON a client trusts (dates, nulls, field names) | Jackson 3 runs with Spring Boot's Jackson 2 defaults (`spring.jackson.use-jackson2-defaults`); `UpgradeBaselineFlowTests` compares the OpenAPI document and the MCP answers with recorded files |
| Migrations stop running after the module split and the app starts on an old schema | `spring-boot-starter-flyway`; Hibernate `validate` refuses to start on a schema that does not match; `UpgradeBaselineFlowTests` checks that every migration ran |
| A library keeps an old Jackson 2 with its own flaws | Only `anthropic-java` and `jjwt-jackson` use Jackson 2, at the version Spring Boot manages (2.21.9); VMS code imports no Jackson 2 databind class |

## 10. Reminders (V87)

**Data flow.** The reminder run writes a message → the person's mail server, or the push service of their browser → the
person → `/reminder#token` → `POST /api/v1/public/reminder-links/{token}` changes one item or turns reminders off.

| Threat | Control |
| --- | --- |
| S: guessing a link | 256-bit random tokens, only the SHA-256 stored; 30 tries a minute for each network and each token |
| T: a mail scanner opening links | A `GET` never changes anything; one press on the page is needed |
| T: using a link twice, or late | One use, checked in the database; 48 hours (turn off: 60 days); nothing happens when the item has moved, is done or is archived |
| E: a link doing more than it says | A link is tied to one person, one action and one item. It gives no session and opens no other page of the plan |
| I: the token in logs or other sites | It stands after the `#`, so the web server never sees it; the page sends no referrer and is not indexed; answers are `no-store` |
| I: titles on a locked screen | Notifications have counts only unless the person turns on **Show task names** |
| I: a push service reading messages | Encrypted for the one browser (RFC 8291); signed with the server's key (RFC 8292) |
| S/T: a false device address making the server call other places (SSRF) | HTTPS only, to a fixed list of push service hosts; no redirects followed |
| I: a shared browser showing another person's reminders | The device ends at sign-out, at a new password and when someone else signs in |
| I: Growth metrics pointing to one person | Counts only; withheld below 10 people, zero included; deleted after 90 days |

**Abuse cases.** A user tries to: use another person's link or remove their device (404 or unknown); register an internal
address as a device (refused); see counts of a small group (withheld).

## 11. Biometric sign-in with passkeys (V91)

**Data flow.** The person's device (phone, computer or security key) checks the finger, face or device PIN locally and
signs a one-time challenge with a private key that never leaves it → `POST /api/v1/auth/biometric/verify` (or the
device, or "Verify it's you", endpoints) → VMS checks the signature with the public key it saved when the device was
added. VMS never receives a fingerprint, a face or any template (NFR-91-01).

| Threat | Control |
| --- | --- |
| S: a stranger signing in with their own device | The device must be saved in the account (only from inside a signed-in session, after a fresh "Verify it's you", BR-91-4); an unknown device gets one plain message that names no account |
| S: a phishing site relaying the prompt | The browser binds the signature to the origin and the passkey address (`WEBAUTHN_RP_ID`); both are checked against `WEBAUTHN_ORIGINS`. Shared hosting suffixes and IP addresses are refused as the passkey address |
| T: replaying a captured answer | 32 random bytes per challenge, stored only as SHA-256 with its purpose, person, session and action; 5 minutes; used up atomically before any other check, so a failed answer cannot be retried |
| T: a challenge used for another purpose | ADD, SIGN_IN and VERIFY challenges are kept apart; VERIFY is tied to one action and one session |
| S: a cloned key | The device's use counter must go up; a counter that goes backwards is refused, logged as `BIOMETRIC_KEY_SUSPECT` and emailed. Devices that always report 0 are accepted (synced passkeys) |
| S: someone else's finger on a shared device | The device must say it verified the person (`userVerification: required`); the page warns to add only a device the person alone uses |
| E: biometrics as a way around a switch or a block | `biometricAllowed(user)` and the account status are read from the database on every sign-in, after the signature; switch 1 off ends every biometric session, switch 2 off those of everyone but Admins; blocking ends sessions and stops sign-in |
| E: an Admin using another person's device | An Admin can only remove devices (with a reason and a fresh code), never add, read or use one (BR-91-5) |
| D: locking someone out by failing on purpose | A failed biometric attempt never counts towards the password lock (NFR-91-05); 30 attempts per network in 15 minutes |
| I: identifying the hardware | Attestation `none`: VMS asks nothing about the make or model (NFR-91-03). The account id given to devices is a random handle, never the email or the database id |
| I: secrets in logs | Keys, challenges and signatures are never logged; events name the device id and the outcome only |

**Abuse cases.** A user tries to: rename or remove another person's device (404); answer another person's or another
session's challenge (410); use a sign-in challenge to verify a risky action (410); use a device of another account in
"Verify it's you" (refused); keep signing in after an Admin turned the switch off (refused, sessions ended).

## 12. Passwordless email sign-in (V93)

**Data flow.** Sign In → `POST /api/v1/auth/email/request` (same answer for every address) → background email with a
link (`/sign-in/email/link#secret`) and an 8-digit code → `POST /auth/email/link` or `/auth/email/code` → the
authenticator app's code when one is set up → session (`sign_in_method = EMAIL`). Both switches start off.

| Threat | Control |
| --- | --- |
| S: whoever reads the mailbox signs in | Accepted and said on the card (FR-93-05); never for privileged accounts without an app (D-93-4); an app is always asked for after the email; a notice for every new browser |
| S: guessing a link or code | 256-bit link secret, SHA-256 stored; 8-digit code, HMAC stored; 10 minutes, once; 5 tries per code; 10 wrong codes stop codes for the account for 24 hours; 30 code checks per network in 15 minutes |
| S: someone asks in your name and waits for you to press the link | The link signs in the browser where **Sign in** is pressed, never the page that asked; the code works only in the browser that asked |
| T: a mail scanner opening the link | Opening uses nothing (`/link/check` only reads); only **Sign in** uses it |
| T: an old, used or replaced email | Each request cancels the earlier one; using the link cancels the code and back; switches off cancel unused emails and end email sessions |
| I: learning who has an account | Same answer and timing for every address (email in the background); limits counted before the lookup; same code error for every failure |
| I: the secret in logs or other sites | It stands after `#`, the page removes it from the address bar; links and codes are never logged, not even locally; answers are `no-store` |
| E: a stranger's password on someone's address | The owner's first email sign-in asks about it; **No, remove it** replaces it and ends every other session and remembered device (FR-93-35 to FR-93-37) |
| D: flooding a mailbox | 3 emails per address in 15 minutes, 10 a day; 20 requests per network in 15 minutes; an alert for one network asking for many addresses |
| D: locking someone out | Wrong codes stop only codes; links, password and Google keep working; email sign-in never counts towards the password lock |

**Abuse cases.** A stranger tries to: sign in with a code from another browser (refused); use a link after the switch
went off (refused); ask for 4 emails for one address (429); learn if an address exists (same answer).

## 13. Behaviour check (V92)

**Data flow.** The browser keeps single key and mouse timings in memory → every 100 key presses it sends summary numbers
to `POST /api/v1/account/behaviour-check/blocks` → the server compares them with the person's sealed profile and answers
only "go on", "stop" or "verify" → with "Ask to verify", the session is held until "Verify it's you".

| Threat | Control |
| --- | --- |
| I: typed text, passwords or codes leaving the page | Only timings are measured; no letter, key name, order or position is kept or sent; password, code, email and `data-rhythm-off` fields, input methods, repeats and shortcuts are skipped |
| I: the database or a backup read by someone else | Profiles and blocks are sealed with AES-256-GCM (`SecretCipher`); blocks are deleted after 14 days, profiles 30 days after the check is off for a person |
| I: an Admin or coach watching a person | Admins see counts only, withheld below 10 people; coaches see nothing; the security log holds consent changes, "asked to verify" and "session ended", never numbers |
| S: a stranger teaching the profile their own rhythm | Learning only in a session with two-step sign-in or "Verify it's you", and only from usual blocks |
| S: skipping the request by closing the window or calling the API | The server refuses that session's other calls with `BEHAVIOUR_CHECK_REQUIRED` until verified |
| D: a wrong warning locking someone out | Warnings never sign anyone in or block an account; three unusual blocks in a row are needed; five wrong codes end only that session; "Only record" is the default until the 4-week test |
| D: floods of blocks | At most one a minute from the page; 120 a session an hour kept; a fault counts as "no data" |
| E: measuring someone who did not agree | Both switches and the person's own choice are checked on every block; the switches are off after the release |

**Abuse cases.** A user tries to: send blocks without agreeing (`STOP`, nothing stored); send text in a block (unknown
fields are ignored and never stored); read another person's status (only their own exists); turn the switches on without
`MANAGE_ROLES` or a fresh code (refused and logged).

## 14. Batches of plan changes (V90)

**Data flow.** The Assistant or Claude's connector plans rows → the server tries them and rolls the trial back → the person
approves → rows wait in `plan_batch_items` → a worker saves each as that person → the change log → Undo.

| Threat | Control |
| --- | --- |
| S/E: a stolen or guessed batch id | The id is random, and it is not a key: every read, approval, stop, retry, undo and live stream also checks the signed-in person. A connector batch is tied to its own connection. Anyone else gets 404 |
| T: stopping or approving another person's batch | The same check; `AccessControlSweepTests` covers every path |
| T: the same request sent again (a double press, a client that retries, a replay) | A second approval does nothing. `request_id` is unique for a person for 24 hours and returns the first answer. Each item has its own id, checked before it is saved |
| T: two servers, or one that was stopped, saving an item twice | A claim has a token and a lease; the save and the item's end are one transaction, so an old claim cannot finish |
| E: saving more than the person allows | Each item runs as its person with the boxes and rules of that moment, not of the approval. A box turned off stops the rest |
| T: text in the plan that tells the assistant to change things | Nothing is saved before the person approves the table. Only the rows shown are saved, minus the ones unticked |
| I: plan text in logs, phone messages or admin counts | Logs have the batch id and row number; phone messages and counts have numbers only; a week below 10 people is withheld |
| I: plan text sent to the AI service | Only the short end summary, and only with the person's AI consent |
| D: huge or endless batches | 200 rows a batch, one batch at a time for a person, 3 items at once, 5 tries, a limit on open live streams; ended batches are deleted after 90 days |

**Abuse cases tested.** Another person opens, approves, stops, retries, undoes or follows a batch (404); a connection reads
the batch of another connection (refused); a read-only connection starts a batch (refused).

## 15. Resume and cover letter (V134)

**Data flow.** The signed-in person uploads a Word or PDF file, or pastes a text → checked → sealed in
`situation_file_contents`. **Read it for me** → the text without contact details is shown → the person shortens it and sends it
→ Claude proposes facts → each is saved only when the person presses **Use this**.

| Threat | Control |
| --- | --- |
| T: a harmful or disguised file | The content must match the name; macros, passwords and damaged files are refused; the file is never opened in the browser, only downloaded |
| D: a zip bomb or an endless document | 5 MB, limits on the unpacked size and the pages, a time limit on reading, 10 uploads an hour. What a PDF unpacks to is counted before PDFBox opens it, and its drawing commands are counted while it is read |
| I: another person, a coach or an admin reads the file | Every path checks the owner (404 for anyone else); no coach, share, report or connector path reads the tables |
| I: the database is copied | The bytes are sealed with a key that is not in the database; the file name is not sealed |
| I: contact details reach the AI service | Emails, phone numbers and web addresses are taken out, the person sees and can shorten the exact text, and AI consent is needed. Names and street addresses cannot be found reliably, so the page asks the person to remove them |
| T: text in the resume that instructs the AI | The text is data in the request; the answer is only a list of facts; a fact whose words are not in the text is dropped; nothing is saved without a press |

## 16. Costs and money for a dream (V134)

| Threat | Answer |
| --- | --- |
| I: a coach, a shared plan, a report, the PDF or the connector shows an amount | Amounts are in tables of their own (`step_costs`, `dream_money`), not on steps or dreams. Only the owner's endpoints, Excel file and data export read them; a test fails when any other class does |
| I: amounts in logs | No log line and no error text has an amount; a hidden warning keeps a fingerprint, not its figures |
| T, E: another person's step or dream | Every endpoint finds the step or dream of the caller first and answers 404 for any other |

## 17. My situation shared with a coach (V134)

| Threat | Answer |
| --- | --- |
| I: a coach reads more than the person meant | The preview and the coach's page are the same record, made in one place (`SituationShareService`). It has no field for a file or an amount. When anything is private, examples that a comparison copied are left out too |
| I: a former or new coach reads it | The share names one coach. Leaving the cohort deletes it, and another coach gets 404 |
| R: a coach denies having read it | The coach opens it with a press, and that is a line of its own in the security log; so are turning it on and off |

## Residual risks

| Risk | Why accepted or open | Owner |
| --- | --- | --- |
| Anyone who has a forwarded reminder email can use its links | Chosen in D-87-2 so that no sign-in is needed: a link can only finish or move one item or turn reminders off, works once, ends in 48 hours (turn off: 60 days) and can be undone; the user guide says so | Product owner accepted in D-87-2 |
| A refresh token or device token in browser storage could be read by a script that runs in the page | The SPA and API are on different domains, so an HttpOnly cookie would be a third-party cookie that browsers block; mitigated by `script-src 'self'`, no inline script, React escaping, and rotation with reuse detection (ASVS F-03) | Product owner to accept |
| Registration says when an email is already registered | Clear feedback for people signing up; limited to 10 registrations per network per hour (ASVS F-02) | Product owner to accept |
| Database and Redis connections inside Render have no TLS of their own | Traffic stays on Render's private network, which is not reachable from the internet. Rate-limit and lockout counts moved to Redis on 22 Nov 2026, so they now survive restarts; while Redis is down they fall back to memory (ASVS F-04) | Product owner to accept |
| A passkey synced by Apple or Google can be used on the person's other devices | That is how passkeys work; the device list says "Saved in your cloud account", and removing it in VMS stops all its copies (V91) | Product owner accepted in D-91-3 |
| A device's PIN can stand in for a finger or face | A website cannot tell which was used; the page says so (V91, D-91-3) | Product owner accepted in D-91-3 |
| The behaviour check can be wrong, and is unfair if it warns some groups more | Built as an extra check only, never to sign in or block; "Only record" until the 4-week test (BRD 92 phase 4) compares Khmer and English typing and assistive tools (NFR-92-06); a written privacy review comes first (NFR-92-01) | Product owner, at phase 1 and phase 4 |
| Email is not confirmed at sign-up | Planned in a separate small BRD (BRD 20 Q-06) (ASVS F-01) | Follow-up BRD |
