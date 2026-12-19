# BRD detail – V14: Sign in with Google

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V14 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Executive summary | The Sign In and Sign Up pages already show a "Continue with Google" button, and the frontend already has three Google screens: a loading screen, an error screen and an account-linking screen. **The backend has no Google support at all.** When someone clicks the button, the frontend asks the backend for Google's sign-in address (`GET /api/auth/oauth/google/authorize-url`). That endpoint does not exist, so every attempt ends on "We couldn't sign you in with Google". The frontend code says so itself: *"The backend does not implement these yet"* (`frontend/src/api/oauthApi.ts`).<br>Participants in the program often use a phone and already have a Google account. Asking them to invent and remember another password adds friction at the first step of the method, and forgotten passwords are a common support request.<br>V14 builds the missing backend and the one missing frontend step:<br>- The backend becomes a Google OAuth client. It sends the browser to Google, receives Google's answer, and checks Google's signed ID token before it trusts anything in it.<br>- One Google account maps to one app account. There are three outcomes:<br>1. **Already linked:** the person is signed in.<br>2. **Email already used by a password account:** the person confirms their password once, then Google is linked to that account.<br>3. **New email:** an account is created.<br>- After that, the app issues its own access and refresh tokens, exactly as password sign-in does (BRD 10). Sessions, "remember me", sign-out and every security rule stay the same.<br>Security is the main design constraint. The plan uses the authorization code flow with PKCE, a one-time `state` value, Google's signature check, a verified email, and a one-time hand-off code so that tokens never appear in a URL. Google is never allowed to take over an existing account without that account's password. |

## 2. Project Background

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Current state (8 Nov 2026, commit `bceea65`) › Frontend (already built) | **Piece:** Google button · **File:** `components/common/GoogleSignInButton.tsx` · **What it does today:** On Sign In and Sign Up. Opens `/oauth/google`; Sign In also passes the page to return to (`from`)<br>**Piece:** Loading screen · **File:** `pages/OAuthGoogleStartPage.tsx` · **What it does today:** Calls `GET /api/auth/oauth/google/authorize-url`, expects `{ "url": "…" }`, then sends the browser there. On any failure it opens the error screen<br>**Piece:** Error screen · **File:** `pages/OAuthGoogleErrorPage.tsx` · **What it does today:** Generic message, plus a specific one passed in navigation state. "Try again" and "Use password"<br>**Piece:** Linking screen · **File:** `pages/AccountLinkingPage.tsx` · **What it does today:** Reads `linkToken` from **navigation state**, asks for the password, calls `POST /api/auth/oauth/google/link` with `{ linkToken, password }`, expects the normal sign-in answer, then opens the home page<br>**Piece:** API calls · **File:** `api/oauthApi.ts` · **What it does today:** `getGoogleAuthorizeUrl()`, `linkGoogleAccount()`<br>**Gap:** no frontend page receives the result of Google's redirect, and the linking screen cannot be reached from a redirect, because a redirect cannot set navigation state. |
| Current state (8 Nov 2026, commit `bceea65`) › Backend (missing) | - No Google endpoints, and no OAuth or JWT-verification library for third-party tokens.<br>- `/api/auth/oauth/**` is not on the public path list, so even a stub would answer 401.<br>- `app_users.password_hash` is `NOT NULL`. Every account must have a password hash today.<br>- Password sign-in (`AuthService.login`) ends with `AuthSessionService.open(user, rememberMe)`, which returns the access token, the refresh token and the user. Google sign-in will end the same way. |
| Sources | - Code review at commit `bceea65` (8 Nov 2026): `frontend/src/api/oauthApi.ts`, `frontend/src/pages/OAuthGoogleStartPage.tsx`, `OAuthGoogleErrorPage.tsx`, `AccountLinkingPage.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`; `backend/…/service/AuthService.java`, `AuthSessionService.java`, `entity/AppUser.java`, `config/SecurityConfig.java`.<br>- `docs/VMS_BRD_V10.0.0.md` – sessions, sign-in limits, security log and headers.<br>- `docs/VMS_BRD_V13.0.0.md` – Java coding rules that the new code must follow.<br>- Google's OpenID Connect documentation for web server apps (authorization code flow, PKCE, ID token validation).<br>- `CLAUDE.md` – stack, working rules and Core Business Rules 13 and 14 (user data scoped to its owner). |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

4 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `GBO-01` | Make starting easier · **Measure:** A new participant can create an account in two taps with Google, without choosing a password | Business objectives | Target defined; result not recorded |
| `GBO-02` | Fewer forgotten-password problems · **Measure:** Password-reset requests per active user go down after launch (tracked from the security log) | Business objectives | Target defined; result not recorded |
| `GBO-03` | No new way to break in · **Measure:** No account can be entered through Google without either an earlier link or the account's password; all BRD 10 controls still pass | Business objectives | Target defined; result not recorded |
| `GBO-04` | Nothing breaks for current users · **Measure:** Password sign-in, refresh, sign-out and every existing test behave as before | Business objectives | Target defined; result not recorded |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Scope › In scope | - Backend endpoints for Google sign-in, sign-up and account linking.<br>- Checking Google's ID token (signature, issuer, audience, expiry, nonce, verified email).<br>- One database migration: Google identities, and short-lived sign-in attempt and hand-off records.<br>- One new frontend page that finishes the sign-in. Small changes to the Sign In page (pass "remember me").<br>- An on/off switch: the feature is off until Google settings are present.<br>- Security log events, rate limits, tests with a local Google stub, and documentation, including the Google Cloud setup steps.<br>- Rollout on Render. |
| Scope › Out of scope | - Other providers (Microsoft, Apple, Facebook). The data model allows them later.<br>- Reading any Google data beyond the basic sign-in scopes `openid`, `email` and `profile` (no Drive, Calendar or Contacts).<br>- One-tap or automatic Google sign-in prompts.<br>- Removing passwords. Password sign-in stays.<br>- Mobile apps.<br>- Disconnecting Google from an account. Proposed for a later version (Q6). |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

34 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `GA-FR-01` | Google sign-in is configured with environment variables: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` (the backend callback address) and `FRONTEND_URL` (where the browser goes afterwards). | A. Switch and configuration | Built |
| `GA-FR-02` | When `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_SECRET` is missing, the feature is off. `authorize-url` answers HTTP 503 with "Google sign-in is not set up yet. Please use your email and password." The frontend error screen already shows this message. | A. Switch and configuration | Built |
| `GA-FR-03` | A public `GET /api/auth/oauth/google/status` should answer `{ "enabled": true/false }`, and the frontend should hide the Google button when it is off (Q5). | A. Switch and configuration | Built |
| `GA-FR-04` | The client secret is never logged, never sent to the browser and never returned by any endpoint. | A. Switch and configuration | Built |
| `GA-FR-05` | `GET /api/auth/oauth/google/authorize-url?remember=true\|false&from=/path` is public and returns `{ "url": "https://accounts.google.com/o/oauth2/v2/auth?…" }`. | B. Starting sign-in | Built |
| `GA-FR-06` | Each call creates a **sign-in attempt** that stores a random `state` (stored only as a hash), a PKCE `code_verifier`, a random `nonce`, the `remember` choice and the `from` path. It expires after 10 minutes and can be used once. | B. Starting sign-in | Built |
| `GA-FR-07` | The Google URL asks only for `openid email profile`, uses `response_type=code`, `code_challenge_method=S256`, and includes `state`, `nonce` and `prompt=select_account`, so a person on a shared phone can choose the account. | B. Starting sign-in | Built |
| `GA-FR-08` | `from` must be a path inside the app (it starts with a single `/`). Anything else is replaced by `/`, so the flow cannot be used to redirect people to another site. | B. Starting sign-in | Built |
| `GA-FR-09` | `GET /api/auth/oauth/google/callback?code=…&state=…` is public. It finds the attempt by the state's hash and refuses it when it is unknown, expired or already used. Every outcome is a redirect to the frontend, never a JSON page. | C. Google's answer | Built |
| `GA-FR-10` | When Google sends `error=access_denied` (the person pressed Cancel), the browser goes to the frontend with `#result=error&reason=cancelled`. | C. Google's answer | Built |
| `GA-FR-11` | The backend exchanges the code at Google's token endpoint with the client secret and the PKCE verifier. | C. Google's answer | Built |
| `GA-FR-12` | The backend verifies the ID token before using it: the signature against Google's published keys (cached, refreshed when a new key ID appears), `iss` is `https://accounts.google.com` or `accounts.google.com`, `aud` is our client ID, the token has not expired (2 minutes of clock leeway), `nonce` matches the attempt, and `email_verified` is `true`. Any failure leads to `#result=error&reason=verification`. | C. Google's answer | Built |
| `GA-FR-13` | The Google account is identified by the ID token's `sub` (Google's permanent user ID), never by the email address alone. | C. Google's answer | Built |
| `GA-FR-14` | **Already linked:** if a Google identity with this `sub` exists, that account is signed in. If the Google email has changed since linking, it is recorded, but the account email does not change. | D. The three outcomes | Built |
| `GA-FR-15` | **Email used by a password account:** if no identity exists but an account has the same email (compared lower-case), nothing is linked yet. The backend creates a **link token** (10 minutes, single use, stored as a hash, bound to the Google `sub` and that account) and redirects with `#result=link&code=<link token>`. | D. The three outcomes | Built |
| `GA-FR-16` | **New email:** the backend creates an account (role USER, status Active, full name from Google's `name` or the part of the email before "@"), links the Google identity, records `REGISTERED` with the detail "google", and signs the person in. The account has no usable password (see GA-FR-25). | D. The three outcomes | Built |
| `GA-FR-17` | A disabled account is never signed in through Google. The answer is the same as for a refused password sign-in (BRD 10, SEC-01-05): `#result=error&reason=unavailable`. | D. The three outcomes | Built |
| `GA-FR-18` | Coach and admin accounts may use Google once linked. Their role still comes from the database on every request (BRD 10). | D. The three outcomes | Built |
| `GA-FR-19` | For a sign-in, the backend creates a **hand-off code** (60 seconds, single use, stored as a hash) and redirects to `{FRONTEND_URL}/oauth/google/callback#result=signed-in&code=<hand-off code>`. Access and refresh tokens never appear in any URL. | E. Handing the result to the frontend | Built |
| `GA-FR-20` | `POST /api/auth/oauth/google/exchange` with `{ "code": "…" }` is public. It turns a valid hand-off code into the normal sign-in answer (`AuthResponse`, the same as `POST /api/auth/login`), opening the session with `AuthSessionService.open(user, remember)`. A used, expired or unknown code gets HTTP 400 "This sign-in link has expired. Please try again." | E. Handing the result to the frontend | Built |
| `GA-FR-21` | New frontend page `/oauth/google/callback`. It reads the fragment, clears it from the address bar at once, and then: for `signed-in`, calls `exchange`, stores the session exactly as password sign-in does ("remember me" decides localStorage or sessionStorage) and opens `from` or the home page; for `link`, opens `/oauth/google/link` with navigation state `{ linkToken: code }`, so the existing linking screen works unchanged; for `error`, opens the error screen with the message for that reason. | E. Handing the result to the frontend | Built |
| `GA-FR-22` | The Sign In page passes its "remember me" choice and the `from` page to `/oauth/google`, which passes them to `authorize-url`. The Sign Up page uses `remember=true`. | E. Handing the result to the frontend | Built |
| `GA-FR-23` | `POST /api/auth/oauth/google/link` with `{ "linkToken": "…", "password": "…" }` is public. It checks the link token, then the password with the same attempt limits as password sign-in (BRD 10, SEC-07-01). On success it links the identity, records `GOOGLE_LINKED`, and returns the normal sign-in answer. | F. Linking to an existing account | Built |
| `GA-FR-24` | A wrong password counts as a failed sign-in for that email. The link token stays usable until it expires, so the person can try again. A token that is used, expired or bound to another account gets HTTP 400 "This link has expired. Please sign in with Google again." | F. Linking to an existing account | Built |
| `GA-FR-25` | An account created through Google gets a password hash of a random 256-bit secret that nobody knows. The `password_hash` column stays `NOT NULL`, and no password check can ever succeed for that account. To add a password, the person uses "Forgot password" (BRD 10), which already works for any email. | G. Accounts created with Google | Built |
| `GA-FR-26` | "Change password" for an account that has never had a real password should explain: "You signed up with Google. Use 'Forgot password' to set one." (Q3). | G. Accounts created with Google | Built |
| `GA-FR-27` | The Account page should show "Google: connected as name@gmail.com" for linked accounts. | G. Accounts created with Google | Built |
| `GA-FR-28` | New table `external_identities`: `id`, `user_id` (references `app_users`), `provider` (`GOOGLE`), `subject` (Google `sub`), `email_at_link`, `last_email`, `linked_at`, `last_used_at`, `created_at`, `updated_at`; unique on (`provider`, `subject`) and on (`user_id`, `provider`). | H. Data | Built |
| `GA-FR-29` | New table `oauth_login_attempts`: `id`, `state_hash` (unique), `code_verifier` (encrypted with the existing `SecretCipher`), `nonce`, `remember_me`, `return_path`, `expires_at`, `used_at`, `created_at`. | H. Data | Built |
| `GA-FR-30` | New table `oauth_handoffs`: `id`, `code_hash` (unique), `kind` (`SIGN_IN` or `LINK`), `user_id`, `provider_subject`, `remember_me`, `return_path`, `expires_at`, `used_at`, `created_at`. | H. Data | Built |
| `GA-FR-31` | Expired attempts and hand-offs are deleted daily, in the same way old sessions are (`AuthSessionService.deleteOldSessions`). | H. Data | Built |
| `GA-FR-32` | "Delete my account" (`AccountService.deleteAccount`) and the account data export include Google identities: the export shows provider, email and link date (never the `sub`), and deletion removes the link. "Delete my account" asks for the password today, which a Google-only account does not have; until Q3 is decided, the delete screen tells such a person to set a password with "Forgot password" first. | H. Data | Built |
| `GA-FR-33` | New security events: `GOOGLE_SIGN_IN_SUCCEEDED`, `GOOGLE_SIGN_IN_FAILED` (with a reason code, never the token), `GOOGLE_LINKED`, plus `REGISTERED` with detail "google". They appear in the admin security log (BRD 10, SEC-09). | I. Security log | Built |
| `GA-FR-34` | Repeated failed Google callbacks or exchanges from one network raise the existing security alert, using the same thresholds as failed sign-ins. | I. Security log | Built |

### 6.39 Decision register, V1 to V70 (current system only)

5 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-14-1` | **Answers:** Q1 · **Decision:** Google's ID token is checked with `spring-security-oauth2-jose` (Spring's Nimbus decoder, version managed by Spring Boot). Only that module is added: no resource-server or OAuth client auto-configuration. · **Effect on requirements:** GA-NFR-07 satisfied | Decisions recorded by this BRD (21 Nov 2026) | In force |
| `D-14-2` | **Answers:** Q2 · **Decision:** Signing up with Google creates a plain account. The participant enters a cohort join code afterwards, in the app, as today. · **Effect on requirements:** None | Decisions recorded by this BRD (21 Nov 2026) | In force |
| `D-14-3` | **Answers:** Q3 · **Decision:** An account created with Google has no password anyone knows. Where the app asks for the current password (change password, delete account), such an account uses the V20 step-up email code **instead of** the password, and can set a first password with only a step-up code. "Forgot password" still works but is no longer required. This keeps D-20-1 for accounts that have a password. · **Effect on requirements:** GA-FR-26 and GA-FR-32 change: no "use Forgot password first" message | Decisions recorded by this BRD (21 Nov 2026) | In force |
| `D-14-4` | **Answers:** Q5 · **Decision:** When Google sign-in is off, the Sign In and Sign Up pages hide the button, using `GET /api/auth/oauth/google/status`. · **Effect on requirements:** GA-FR-03 becomes required | Decisions recorded by this BRD (21 Nov 2026) | In force |
| `D-14-5` | **Answers:** Found in Phase 5 · **Decision:** Google sign-in is on only when the Google settings are present **and** "Verify it's you" codes can be sent (mail set up and `STEP_UP_ENABLED` on). Otherwise the button stays hidden and the endpoints answer 503, and a start-up warning says why. Without codes, an account created with Google would have no proof at all for setting a first password or deleting the account (D-20-4 skips the code when mail is missing). *(Approved 21 Nov 2026.)* · **Effect on requirements:** GA-FR-02 tightened | Decisions recorded by this BRD (21 Nov 2026) | In force |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| Target flow | [code] Browser (frontend)          Backend                                   Google ⏎ ──────────────────          ───────                                   ────── ⏎ 1. Click "Continue with Google" ⏎    /oauth/google ──GET /api/auth/oauth/google/authorize-url?remember=…──▶ ⏎                             2. create sign-in attempt: ⏎                                state, PKCE verifier, nonce (10 min) ⏎    ◀──────── { url: accounts.google.com/…&state&code_challenge&nonce } ─ ⏎ 3. browser goes to Google ───────────────────────────────────────────▶ person signs in, ⏎                                                                         agrees to share ⏎                                                                         name and email ⏎ 4. Google redirects ──GET /api/auth/oauth/google/callback?code&state──▶ ⏎                             5. check state (once, not expired) ⏎                                exchange code + PKCE verifier ────────▶ token endpoint ⏎                                ◀──────────────────────────── ID token ⏎                                verify ID token (signature, iss, aud, ⏎                                exp, nonce, email_verified) ⏎                             6. decide the outcome: ⏎                                a) Google ID already linked → sign-in ⏎                                b) email has a password account → link ⏎                                c) new email → create account ⏎                             7. redirect to the frontend with a one-time ⏎                                code in the URL fragment (never a token) ⏎    ◀── 302 {FRONTEND}/oauth/google/callback#result=signed-in&code=… ⏎        or  #result=link&code=…   or  #result=error&reason=… ⏎ 8. /oauth/google/callback (NEW page) ⏎    POST /api/auth/oauth/google/exchange { code } ─────────────────────▶ ⏎    ◀──────────── normal sign-in answer (access + refresh token, user) ─ ⏎    store session as for password sign-in, open `from` or home ⏎    (link case: open /oauth/google/link with state { linkToken: code })<br>The URL fragment (`#…`) is never sent to any server, so it does not appear in server logs, Render logs or Referer headers. |
| Functional requirements | "Must" is required for acceptance; "should" is done if the phase has room. |
| Decisions recorded by this BRD (21 Nov 2026) | V14 was paused on 8 Nov 2026 and resumed on 21 Nov 2026, after V15 to V20 shipped. V20 added "Verify it's you" email codes (step-up), which changes the answer to Q3.<br>Q4 (Google Cloud project owner) and Q6 (Disconnect Google, proposed for later) remain open. Q4 is needed before Phase 6 only. |
| Appendix A – Google Cloud setup (for the project owner) | 1. Go to &lt;https://console.cloud.google.com/>, create or choose a project (for example "Vision Mapping").<br>2. **APIs & Services → OAuth consent screen**: user type **External**; app name "Vision Mapping"; support email; app domain and privacy policy link (Q4); scopes `openid`, `email`, `profile` only.<br>3. **APIs & Services → Credentials → Create credentials → OAuth client ID**, type **Web application**:<br>- **Authorised JavaScript origins:** `https://vision-mapping-frontend.onrender.com`, `http://localhost:5173`.<br>- **Authorised redirect URIs:** `https://vision-mapping-backend.onrender.com/api/auth/oauth/google/callback`, `http://localhost:8080/api/auth/oauth/google/callback`.<br>- Use the real Render addresses if Render added a suffix to the service names.<br>4. While testing, add test users on the consent screen. Before launch, press **Publish app**. The basic scopes need no Google security review.<br>5. Copy the **Client ID** and **Client secret**. In Render, on **vision-mapping-backend → Environment**, set:<br>- `GOOGLE_CLIENT_ID` = the client ID<br>- `GOOGLE_CLIENT_SECRET` = the client secret (never commit it)<br>- `GOOGLE_REDIRECT_URI` = `https://vision-mapping-backend.onrender.com/api/auth/oauth/google/callback`<br>- `FRONTEND_URL` = `https://vision-mapping-frontend.onrender.com`<br>6. Save and deploy. Local development uses the same variables, with the localhost addresses. |
| Appendix B – Endpoint summary | **Method and path:** `GET /api/auth/oauth/google/status` · **Access:** Public · **Answer:** `{ "enabled": boolean }` (should)<br>**Method and path:** `GET /api/auth/oauth/google/authorize-url?remember&from` · **Access:** Public · **Answer:** `{ "url": "…" }`, or 503 when off<br>**Method and path:** `GET /api/auth/oauth/google/callback?code&state` (or `?error=…`) · **Access:** Public, called by Google · **Answer:** 302 to `{FRONTEND_URL}/oauth/google/callback#result=…`<br>**Method and path:** `POST /api/auth/oauth/google/exchange` `{ code }` · **Access:** Public · **Answer:** `AuthResponse` (as `/api/auth/login`), or 400<br>**Method and path:** `POST /api/auth/oauth/google/link` `{ linkToken, password }` · **Access:** Public · **Answer:** `AuthResponse`, 400, or 429 when locked |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

19 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `GA-SEC-01` | Authorization code flow with PKCE (S256); the client secret stays on the server · **Why:** The standard safe flow for a web app with a backend | Security requirements | Built |
| `GA-SEC-02` | `state`: random, 10 minutes, single use, stored only as a hash · **Why:** Stops a forged callback (login CSRF) | Security requirements | Built |
| `GA-SEC-03` | `nonce` checked in the ID token · **Why:** Stops a replayed ID token | Security requirements | Built |
| `GA-SEC-04` | ID token verified with Google's keys, issuer, audience and expiry before any use · **Why:** Nothing from Google is trusted unchecked | Security requirements | Built |
| `GA-SEC-05` | Only a verified Google email counts (`email_verified = true`) · **Why:** An unverified email could belong to someone else | Security requirements | Built |
| `GA-SEC-06` | No automatic linking to an existing password account; the password must be confirmed once · **Why:** Stops account takeover through a Google account with the same email | Security requirements | Built |
| `GA-SEC-07` | Tokens never in URLs; the one-time hand-off code goes in the URL fragment and lives 60 seconds · **Why:** Keeps tokens out of logs, history and Referer headers | Security requirements | Built |
| `GA-SEC-08` | `from` accepts only in-app paths · **Why:** No open redirect | Security requirements | Built |
| `GA-SEC-09` | Rate limits on `authorize-url`, `callback`, `exchange` and `link`, per network · **Why:** Abuse and brute-force protection, consistent with BRD 10 | Security requirements | Built |
| `GA-SEC-10` | All OAuth answers keep the strict API security headers; the callback redirect adds `Referrer-Policy: no-referrer` · **Why:** No leakage on the redirect | Security requirements | Built |
| `GA-SEC-11` | Calls to Google have short time-outs (5 seconds) and fail closed with a friendly error · **Why:** Google being slow never hangs sign-in | Security requirements | Built |
| `GA-SEC-12` | The Google client secret is a secret like `JWT_SECRET`: set in the Render dashboard (`sync: false`), never committed · **Why:** Secret management (BRD 10, SEC-04) | Security requirements | Built |
| `GA-NFR-01` | Password sign-in, refresh, sign-out, password reset and every existing test behave exactly as before. | Non-functional requirements | Built |
| `GA-NFR-02` | Tests never call Google. A local stub (like `ClaudeStubServer`) serves the token endpoint and the key set, and signs test ID tokens with a test key. Both test suites pass with outside network access off. | Non-functional requirements | Built |
| `GA-NFR-03` | Backend coverage stays at or above the BRD 12 minimums; the SonarQube quality gate stays green. | Non-functional requirements | Built |
| `GA-NFR-04` | BRD 13 rules apply: the new code passes `EffectiveJavaRulesTest` (injected `Clock`, no public null returns, records copy their collections) and compiles without warnings. | Non-functional requirements | Built |
| `GA-NFR-05` | All new screens and messages exist in English and Khmer. | Non-functional requirements | Built |
| `GA-NFR-06` | The whole Google round trip takes under 3 seconds of our own server time (the person's time at Google is not counted). | Non-functional requirements | Built |
| `GA-NFR-07` | Stack: one new library, for checking Google's token, needs approval (Q1). The code exchange uses Spring's built-in `RestClient`. | Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

12 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `GAC-01` | A new person can sign up with Google and lands on the home page, signed in, with no password asked. | Acceptance criteria | Built; UAT result not recorded |
| `GAC-02` | A person whose Google account is linked signs in with Google in one step, and "remember me" decides whether the session survives closing the browser. | Acceptance criteria | Built; UAT result not recorded |
| `GAC-03` | A person with a password account who uses Google with the same email is asked for their password once; after that, Google signs them straight in. | Acceptance criteria | Built; UAT result not recorded |
| `GAC-04` | A wrong password on the linking screen links nothing, counts toward the sign-in lock, and can be retried until the link token expires. | Acceptance criteria | Built; UAT result not recorded |
| `GAC-05` | A forged, expired or reused `state`, hand-off code or link token is refused (automated tests). | Acceptance criteria | Built; UAT result not recorded |
| `GAC-06` | An ID token with a wrong signature, audience, issuer or nonce, or with `email_verified=false`, is refused (automated tests). | Acceptance criteria | Built; UAT result not recorded |
| `GAC-07` | No access or refresh token appears in any URL, server log line or Render log during the flow. | Acceptance criteria | Built; UAT result not recorded |
| `GAC-08` | A disabled account cannot sign in with Google. | Acceptance criteria | Built; UAT result not recorded |
| `GAC-09` | With the Google settings removed, the feature answers 503 and password sign-in works normally. | Acceptance criteria | Built; UAT result not recorded |
| `GAC-10` | Pressing Cancel at Google returns the person to a clear message with "Try again" and "Use password". | Acceptance criteria | Built; UAT result not recorded |
| `GAC-11` | The security log shows Google sign-ins, failures and links; account export and deletion include the Google link. | Acceptance criteria | Built; UAT result not recorded |
| `GAC-12` | All tests pass with network access off; coverage minimums and the SonarQube quality gate pass; every new screen is available in Khmer. | Acceptance criteria | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Nov 8, 2026 |
| Document control | This is draft 14.0.0. It keeps every requirement in BRD 13.0.0 (Java Code Quality to Effective Java Practice), BRD 12.0.0 (Test Coverage to 80%), BRD 11.0.0 (AI Plan Builder Improvements), BRD 10.0.0 (Security Hardening to the OWASP Top 10), BRD 9.0.0 (Dream Conversion Program with Claude AI Integration) and earlier versions. Where this BRD is silent, the earlier BRDs still apply.<br>V14 makes the existing "Continue with Google" button work. Participants can sign up and sign in with their Google account. A person who already has a password account can link Google to it after confirming their password once. Password sign-in keeps working exactly as before.<br>**Item:** Document · **Value:** Business Requirements Document (BRD) – Google sign-in<br>**Item:** Version · **Value:** 14.0.0 – Draft<br>**Item:** Parent documents · **Value:** BRD 13.0.0 (8 Nov 2026), BRD 10.0.0 (6 Nov 2026)<br>**Item:** Business owner · **Value:** To be confirmed<br>**Item:** Product owner · **Value:** To be confirmed<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Engineering lead, Security lead, QA lead<br>**Version:** 14.0.0 · **Change:** First draft: current state at commit `bceea65`, sign-in flow, requirements GA-FR-01 to GA-FR-34, security requirements, phased plan, Google Cloud setup and acceptance criteria · **Author:** BA<br>**Version:** 14.0.0 (21 Nov 2026) · **Change:** Resumed after V20. Decisions D-14-1 to D-14-5 answer Q1, Q2, Q3 and Q5 and close the mail gap; GA-FR-26 and GA-FR-32 now use the V20 step-up code. Phase 1 built (migration V85) · **Author:** BA |
| Implementation phases | Following `CLAUDE.md`, work stops at the end of each phase for confirmation.<br>**Phase:** 1 · **Name:** Setup and data · **Requirements:** GA-FR-01, 02, 04, 28–31; Google Cloud setup guide (appendix); library decision (Q1) · **Exit check:** Migration runs on H2 and PostgreSQL; feature off without settings (503); guide reviewed<br>**Phase:** 2 · **Name:** Start and Google's answer · **Requirements:** GA-FR-05–13; GA-SEC-01–05, 08, 11; local Google stub · **Exit check:** Callback verifies a stub-signed ID token; every bad token, state or nonce is refused (tests)<br>**Phase:** 3 · **Name:** The three outcomes and linking · **Requirements:** GA-FR-14–20, 23–25; GA-SEC-06, 07 · **Exit check:** Flow tests for linked, link-needed, new and disabled accounts; hand-off and link tokens single-use<br>**Phase:** 4 · **Name:** Frontend · **Requirements:** GA-FR-21, 22, 03, 26, 27; Khmer text · **Exit check:** Page tests for each fragment result; manual run against a real Google test client locally<br>**Phase:** 5 · **Name:** Hardening and docs · **Requirements:** GA-FR-32–34; GA-SEC-09, 10, 12; README, `docs/API.md`, `docs/SECURITY.md`, `docs/USER_GUIDE.md` · **Exit check:** Security review checklist passes; coverage and quality gate green<br>**Phase:** 6 · **Name:** Production rollout · **Requirements:** Render variables, Google consent screen published, production redirect URI · **Exit check:** End-to-end sign-in, sign-up and linking on production with a real Google account; security log shows the events |

## 10. Risks and Mitigation Strategies

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| Assumptions, dependencies and risks › Assumptions | - Participants' Google accounts have verified email addresses (true for Gmail and most Google Workspace accounts).<br>- The frontend stays on its own domain and the backend on another (Render); the flow above works across domains because the callback goes straight to the backend. |
| Assumptions, dependencies and risks › Dependencies | - A Google Cloud project with an OAuth client of type "Web application" and a published consent screen (appendix).<br>- Product owner decisions Q2–Q6; Engineering lead decision Q1.<br>- The Render environment variables in GA-FR-01. |
| Assumptions, dependencies and risks › Risks | **Risk:** Consent screen left in "Testing" mode · **Impact:** Only listed test users can sign in (Google limits this to 100) · **Mitigation:** Publish the app before launch (appendix, step 4); the basic scopes need no Google review<br>**Risk:** Wrong redirect URI in Google Cloud · **Impact:** Google shows `redirect_uri_mismatch` and nobody can sign in · **Mitigation:** Exact URIs listed in the appendix; Phase 6 checklist<br>**Risk:** Google changes its signing keys · **Impact:** Verification fails if keys are cached forever · **Mitigation:** Keys are re-fetched when an unknown key ID appears (GA-FR-12)<br>**Risk:** Render free plan sleeps · **Impact:** The first sign-in after a quiet period waits for the backend to wake · **Mitigation:** Existing behaviour; the loading screen covers it<br>**Risk:** Someone owns both a Gmail and a different password-account email · **Impact:** Two separate accounts · **Mitigation:** Expected; linking only joins accounts with the same email. Merging accounts is out of scope<br>**Risk:** Shared phones · **Impact:** The wrong Google account is picked · **Mitigation:** `prompt=select_account` always shows the account chooser |

## 12. Project Sign Off Sheet

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Open questions | **ID:** Q1 · **Question:** Library for checking Google's ID token: `spring-security-oauth2-jose` (Spring's own, version managed by Spring Boot, recommended) or Google's `google-api-client`? Both are outside the `CLAUDE.md` list. · **Owner:** Engineering lead<br>**ID:** Q2 · **Question:** Should signing up with Google accept a cohort join code (V9, D-7), for example from a join link, or does the participant enter the code afterwards? · **Owner:** Product owner<br>**ID:** Q3 · **Question:** May a Google-only account set a password from the Account page, without "Forgot password"? · **Owner:** Product owner<br>**ID:** Q4 · **Question:** Who owns the Google Cloud project and its consent screen (name, logo, support email, privacy policy link)? · **Owner:** Sponsor<br>**ID:** Q5 · **Question:** When Google sign-in is off, hide the button (GA-FR-03) or keep it and show the "not set up" message? Recommendation: hide it. · **Owner:** Product owner<br>**ID:** Q6 · **Question:** Is "Disconnect Google" needed in V14, or later? It needs a rule for accounts that have no password. · **Owner:** Product owner |
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Engineering lead<br>**Role:** Security lead<br>**Role:** QA lead |
