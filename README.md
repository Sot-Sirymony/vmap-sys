# Vision Mapping Management System

Vision Mapping Management System helps users turn broad dreams into structured execution:

```text
Vision Area -> Dream -> Goal -> Step -> Task -> Partner/Resource -> Progress -> Review
```

The project currently includes a Spring Boot backend, React frontend, JWT authentication, PostgreSQL persistence, dashboard views, task board, partner/obstacle tracking, communication messages, reviews, and Excel export/import validation.

## Tech Stack

Backend:
- Java 17
- Spring Boot 4.2.1 (Spring Framework 7, Spring Security 7, Hibernate 7, Jackson 3)
- Maven
- Spring Web, Spring Data JPA, Spring Validation, Spring Security
- PostgreSQL for local/main database
- H2 for tests
- Flyway migrations
- Apache POI for Excel
- JJWT for authentication
- JUnit 5 and Mockito-ready test stack

Frontend:
- React 19.2.7
- React DOM 19.2.7
- Vite
- TypeScript
- React Router
- Fetch API
- Vitest and Testing Library

## Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE vision_mapping;
```

Connection settings are in `backend/src/main/resources/application.yml`. The database URL defaults to `jdbc:postgresql://localhost:5432/vision_mapping` and the username defaults to `postgres`, but the password has no default and must be set via environment variable before the backend will start:

```bash
export DB_USERNAME=postgres
export DB_PASSWORD='your-password'
export JWT_SECRET='change-this-secret'
```

Password recovery email is optional. Without `MAIL_HOST` the backend still issues
valid reset tokens but writes the link to the log at WARN instead of sending it,
which is how the flow is exercised locally:

```bash
export MAIL_HOST=smtp.example.com      # unset = log the link instead of sending
export MAIL_PORT=587
export MAIL_USERNAME='smtp-user'
export MAIL_PASSWORD='smtp-password'
export MAIL_FROM='no-reply@yourdomain'
export PASSWORD_RESET_URL='http://127.0.0.1:5173/reset-password'
export PASSWORD_RESET_TTL_MINUTES=30
export INVITATION_URL='http://127.0.0.1:5173/invitation'   # V23 Add user invitations
export INVITATION_TTL_DAYS=7
```

V23 **Add user** sends an invitation by email. Without `MAIL_HOST`, a local run writes the invitation link to
the log; anywhere else, Add user refuses and creates nothing, since nobody could open the account.

V20 "Verify it's you" codes use the same mail settings. Without `MAIL_HOST`, a local run writes the code to the
backend log; in production no code is sent and risky actions keep their password checks. Optional:

```bash
export STEP_UP_ENABLED=true            # false switches email codes off (logged at start-up)
export STEP_UP_SECRET='long-random'    # HMAC key for stored codes; defaults to JWT_SECRET
```

`DB_PASSWORD` is required — the app fails fast on startup if it isn't set. `JWT_SECRET` should also be overridden with a strong value for anything beyond local development.

## Browser Tests

With the backend running on port 8080 and Chrome installed, with the
`test` profile (it does not ask for e-mailed codes):

```bash
cd frontend
npm run test:e2e
```

Each run builds the frontend, then creates and deletes its own temporary accounts.

Every pull request to `main` also runs them (`.github/workflows/e2e.yml`), in eight parts, without the screenshot
comparisons of `interface-styles`. Make those comparisons on your own machine, and after an intended change of look
renew the pictures with `npx playwright test interface-styles --update-snapshots` and look at them before committing.
A pull request that changes only documents (`docs/` and the `.md` files in the top folder) skips them.
For another small, safe change, the label `skip-browser-tests` on the pull request skips them; removing it runs them again.

The parts are shared out by the seconds in `frontend/e2e/times.json`; a new test file needs no entry. When one part becomes much
slower than the others, renew the times:

```bash
PLAYWRIGHT_JSON_OUTPUT_NAME=/tmp/e2e.json npx playwright test --ignore-snapshots --reporter=json
node scripts/e2e-parts.mjs --update /tmp/e2e.json
```

The fingerprint or face test (`e2e/biometricSignInV91.e2e.ts`, Chromium only) also needs:

- an Admin account, in `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD`; without them the test is skipped;
- the backend started with `WEBAUTHN_RP_ID=localhost` and `WEBAUTHN_ORIGINS=http://localhost:5174`;
- with the `local` profile, which asks for "Verify it's you" codes, `E2E_BACKEND_LOG` set to the backend's log
  file: with no mail server the backend writes each code there, and the test types it.

## Version 8 Features

Today, Journal, Assessment, Modules, Plan, milestones, plan PDF, data export, account
deletion, optional daily reminders, and a Khmer language option under Account. See
[the consolidated BRD](docs/BRD%20Sprint%202/BRD_VMS_v70.md) and [docs/CHANGELOG.md](docs/CHANGELOG.md).
Reminder emails need `MAIL_HOST`, described above, and `FRONTEND_URL` for their links.

V87 phone notifications are off until the server has a key pair. Make it once with
`node scripts/make-notification-keys.mjs` and set it only in the server's settings, never in the repository:

```bash
export VAPID_PUBLIC_KEY='...'
export VAPID_PRIVATE_KEY='...'
export VAPID_CONTACT='https://your-site'   # optional; defaults to FRONTEND_URL
```

V90 saves the assistant's batches of changes in the background, with no setup. `BATCH_PARALLEL` (default 3) is how many
items one server saves at once; keep it at 3 while the server has 5 database connections.

## Run Backend

```bash
cd backend
mvn spring-boot:run
```

Backend runs on:

```text
http://localhost:8080
```

Health check:

```text
GET http://localhost:8080/api/health
```

## Run Frontend

```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1
```

Frontend runs on:

```text
http://127.0.0.1:5173/
```

## Demo Account

Mock data was inserted for:

```text
Email: demo.vision.mapping@example.com
Password: Password123
```

## Run Tests

Backend:

```bash
cd backend
mvn test
```

Frontend:

```bash
cd frontend
npm test
```

Frontend production build:

```bash
cd frontend
npm run build
```

### Test coverage (BRD 12)

Coverage on `main` from SonarQube Cloud (lines and branches together), commit `f7e7666`, 7 Nov 2026:

| Area | Coverage |
| --- | --- |
| Whole project | 85.1% |
| Backend | 88.1% |
| Frontend | 83.3% (pages 83.4%, vision map 82.2%, other 83.3%) |

About 945 frontend tests (Vitest and React Testing Library) and 590 backend tests (JUnit 5 and Mockito).
CI fails when coverage falls below the minimum, on either side:

```bash
cd backend && mvn verify                 # tests, JaCoCo report and check (target/site/jacoco/index.html)
cd frontend && npm run test:coverage     # tests with coverage and thresholds (coverage/lcov-report/index.html)
```

| Side | Minimum | Where it is set |
| --- | --- | --- |
| Backend | lines 94%, branches 75% | `backend/pom.xml` (`coverage.line.minimum`, `coverage.branch.minimum`) |
| Frontend | lines 85%, statements 84%, branches 78%, functions 78% | `frontend/vite.config.ts` (`test.coverage.thresholds`) |

The minimums are never lowered without the product owner's approval. New code must also reach 80% on
SonarQube's quality gate.

The figure for the current `main`, by area:

```bash
node scripts/coverage-report.mjs            # or --markdown for a table
```

How the tests are written (BRD 12 COV-NFR-01 to COV-NFR-08):

- **Behaviour, not lines.** Each test checks something a user or the business cares about: what is shown,
  what is saved, what is refused. Tests find elements by role and label, as a user would.
- **No outside calls.** Claude, Google sign-in and mail are mocked or stubbed. The Claude client is tested
  against a local stub of the Claude API (`backend/src/test/java/com/visionmapping/service/ai/ClaudeStubServer.java`).
  Both suites pass with outside network access turned off.
- **Shared helpers.** Frontend page tests use `src/test/render.tsx` (`renderPage`: router, signed-in user and
  toasts), `src/test/apiMocks.ts` (empty answers by default) and `src/test/builders.ts` (valid records).
- **Access control.** Backend flow tests check every resource for 400 on invalid input, 401 without a token
  and 404 for another user's record; `AccessControlSweepTests` covers every route.
- **Both languages.** Each page area has at least one test in Khmer.
- **Not flaky.** No fixed sleeps; long form pages set their own time limit.

### Java code quality (BRD 13)

The backend follows *Effective Java*. The rules live as tests in
`backend/src/test/java/com/visionmapping/architecture/` (`EffectiveJavaRulesTest`, `RecordCopiesTest`), and they are
checked on every build:

```bash
cd backend
mvn test -Dtest='EffectiveJavaRulesTest,RecordCopiesTest'   # the guard-rail tests on their own
mvn clean verify                                            # everything; compiler warnings fail the build
```

`EffectiveJavaRulesTest` fails when, for example, a core entity gets a public status setter, a class reads
the system clock directly, a public method returns null without `@Nullable`, or a response builder leaves
a field unset. Fix the code; do not add an exception to the test.

The measures from BRD 13's target-state table, read from the source tree (no build needed):

```bash
node scripts/effective-java-report.mjs            # or --markdown for a table
```

### Plan builder sample run (V11, PB-NFR-08)

Before changing plan builder prompts or the model, run the 20 sample dreams in
`backend/src/test/resources/plan-builder-eval/dreams.json` against the real
Claude API. It costs money, so it only runs with a key:

```bash
cd backend
PLAN_EVAL_ANTHROPIC_KEY=sk-ant-... PLAN_EVAL_MODEL=claude-opus-5-5 mvn test -Dtest=PlanBuilderEvalRunTests
```

It fails on rule breaks (dates outside their limits, Khmer dreams answered in
English) and writes `backend/target/plan-builder-eval.md` with counts and cost.

### Khmer review (V11, PB-NFR-06)

Export the Khmer drafts of one version for a Khmer speaker to review. The argument is the comment prefix of that
version's section in `src/i18n/km.ts` (for example `V38`), and each version gets its own file:

```bash
cd frontend
node scripts/export-km-review.mjs V38 > ../docs/km-review-v38.csv
```

## API Summary

**Interactive documentation (Swagger UI).** With the backend running on the `local` profile, open
<http://localhost:8080/swagger-ui.html>. The machine-readable OpenAPI description is at
<http://localhost:8080/v3/api-docs>. To call protected endpoints from the page: run `POST /api/auth/login`,
copy the `token` from the answer, choose **Authorize** and paste it (without `Bearer`).

Swagger is on in the `local` and `test` profiles, and in production because `render.yaml` sets
`SWAGGER_ENABLED=true` (<https://vision-mapping-backend-sg.onrender.com/swagger-ui.html>). This makes the
map of every endpoint public; remove the variable to turn it off (`SWAGGER_ENABLED=false` turns it off locally). The docs pages get their own Content-Security-Policy;
every API answer keeps the strict one.

Public:
- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/forgot-password` — email a reset link
- `POST /api/auth/reset-password` — redeem the link and set a new password
- `/api/auth/oauth/google/*` — Sign in with Google (V14): `status`, `authorize-url`, `callback`, `exchange`, `link` (see [docs/API.md](docs/API.md))

Protected:
- `POST /api/auth/change-password` — set a new password, current password required (an account created with Google sets its first one with the email code only)
- `GET /api/account/sign-in-methods` — whether a password is set, and any linked Google account (V14)
- `/api/auth/two-factor/*` and `/api/account/two-factor/*` — two-step sign-in (V21, see [docs/API.md](docs/API.md))
- `/api/vision-areas`
- `/api/dreams`
- `/api/goals`
- `/api/steps`
- `/api/tasks`
- `/api/partners`
- `/api/communication-messages`
- `/api/reviews`
- `/api/obstacles`
- `/api/progress-logs`
- `/api/dashboard`
- `/api/issue-reports`
- `/api/preferences/appearance`
- `/api/excel/import`
- `/api/excel/export`
- `GET /api/reports/management` — the Management Report summary (V18); `?areaId=` or `?dreamId=`
- `GET /api/reports/management.xlsx` and `GET /api/reports/management.pptx` — the report as Excel and PowerPoint

Protected endpoints require:

```text
Authorization: Bearer <token>
```

## Excel Import / Export

Export:
- Open `Import / Export`
- Click `Export workbook`
- The app downloads `vision-mapping-export-YYYY-MM-DD.xlsx`

Import:
- Open `Import / Export`
- Choose an `.xlsx` workbook
- Before anything is imported, the app saves a backup of your current data to `data/backup` (`EXCEL_BACKUP_DIR`).
  The backup is deleted after 30 days (`EXCEL_BACKUP_RETENTION_DAYS`). If the backup cannot be saved, nothing is imported.
- Import then **creates records** for the signed-in user from these sheets, in this order: Vision Areas, Dreams,
  Goals, Steps, Tasks, Obstacles, and (when present) Helpers and Obstacle Helpers.
- Imported records are always added as new records; existing records are never changed or overwritten.
- The workbook's ID column only links rows to each other. A child row can name its parent by that ID or by the
  parent's Code (for example `G-002`), so rows you type by hand can be linked too.
- A row with invalid data, or whose parent was skipped, is skipped with the reason; the rest are imported.
- A Resolved or Accepted obstacle is skipped, because the workbook has no root cause or alternatives. An obstacle
  with only a Dream or Goal is imported and flagged "needs a step".
- The summary shows the records created per sheet, the rows skipped, errors and warnings.
- Partners, Communication, Reviews and Progress Logs are not imported yet. Those sheets are only checked.
- Files must be plain `.xlsx` (no macros), at most 10 MB, at most 30 sheets and 5,000 rows per sheet.
  Each user may import at most 10 times an hour.

Required sheets (a missing sheet or header row is reported as an error):
- Dashboard
- Vision Areas
- Dreams
- Goals
- Steps
- Tasks
- Partners
- Communication
- Reviews
- Obstacles
- Progress Logs
- Instructions

## Deploying to Render

The repo includes a `render.yaml` blueprint that provisions all three pieces — the Spring Boot API, the React static site, and a managed Postgres database — from a single file.

### One-time setup

1. Push this repo to GitHub (already done if you're reading this from the remote).
2. In the Render dashboard: **New > Blueprint**, point it at the repo. Render reads `render.yaml` and proposes three resources: `vision-mapping-db-sg`, `vision-mapping-backend-sg`, `vision-mapping-frontend`.
3. Apply the blueprint. Render provisions the database first, then builds the backend (via `backend/Dockerfile`) and the frontend (static build from `frontend/`).

### How the environment variables are wired

Everything that differs between local dev and Render is env-driven — nothing in `render.yaml` or the app code needs editing for a first deploy, **except** the two placeholder URLs described below.

| Variable | Where it's set | Purpose |
|---|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD` | Auto-injected from `vision-mapping-db-sg` via `fromDatabase` | Backend builds `spring.datasource.url` from these at runtime (`prod` profile) |
| `JWT_SECRET` | Set in the Render dashboard (`sync: false`); a long random value | Signs auth tokens; never reuse the local dev default in production |
| `SETTINGS_ENCRYPTION_KEY` | Set in the Render dashboard (`sync: false`); a long random value | Encrypts the Claude API key saved on the AI settings page. **Required in `prod` (V10):** at least 32 characters and different from `JWT_SECRET`, or the backend refuses to start. Locally, blank falls back to `JWT_SECRET`. A key saved before V10 still opens; changing this key later means the Claude key must be entered again |
| `JWT_EXPIRATION_MINUTES` | `30` in `render.yaml` (default 30) | V10: access-token lifetime. The frontend renews it in the background with a refresh token |
| `SESSION_REMEMBER_ME_DAYS`, `SESSION_HOURS`, `SESSION_REFRESH_GRACE_SECONDS` | Optional (defaults 30, 12, 30) | V10 sessions: how long a "remember me" session and a tab-only session last, and how long a just-replaced refresh token is treated as two tabs racing rather than theft |
| `RATE_LIMIT_STORE` | Optional (defaults to `CACHE_TYPE`) | ASVS F-04: `redis` keeps sign-in lockouts and rate-limit counts in Redis (they survive restarts; falls back to memory while Redis does not answer); anything else keeps them in memory |
| `AI_BUDGET_WARN_PERCENT`, `AI_BUDGET_SPIKE_MIN_USD`, `AI_BUDGET_SPIKE_FACTOR` | Optional (defaults 80, 1.00, 5) | V10 SEC-09-04: alert when AI spend reaches this percent of the monthly budget (and 100%), or when one hour costs at least the minimum and this many times the week's average hour |
| `EXCEL_BACKUP_DIR`, `EXCEL_BACKUP_RETENTION_DAYS` | Optional (defaults `data/backup`, 30) | BRD C-7 / V10 SEC-04-06: where the snapshot taken before each Excel import is saved, and after how many days the daily clean-up deletes it |
| `SETTINGS_ENCRYPTION_KEY_PREVIOUS`, `TWO_FACTOR_SECRET_PREVIOUS` | Only during a rotation | V10 SEC-04-04: the old value while a secret is rotated, so stored secrets and recovery codes keep working. See `docs/SECURITY.md`, *Rotating secrets* |
| `ADMIN_BOOTSTRAP_EMAIL` | Optional, new installations only | V23 UM-FR-41: at start-up, makes this existing account the first admin, once, and only while no active admin exists (logged and alerted). Remove it after the first start |
| `BCRYPT_COST` | Optional (default 12) | V10 SEC-04-02: BCrypt cost for password hashes. Production refuses to start below 12; older hashes are upgraded at the person's next sign-in |
| `SESSION_IDLE_DAYS` | Optional (default 14) | ASVS F-05: a session that has not been used for this many days ends, even before its lifetime is up |
| `SECURITY_ALERT_EMAIL` | Set in the Render dashboard (`sync: false`) | V10: where security alerts are emailed (needs `MAIL_HOST`). Alerts always go to the log as `SECURITY ALERT` lines. See [docs/SECURITY.md](docs/SECURITY.md) |
| `SECURITY_EVENTS_RETENTION_DAYS`, `SECURITY_ALERT_WINDOW_MINUTES`, `SECURITY_ALERT_FAILED_LOGINS_PER_ACCOUNT`, `SECURITY_ALERT_FAILED_LOGINS_PER_IP`, `SECURITY_ALERT_REFUSALS_PER_USER` | Optional (defaults 365, 15, 10, 50, 20) | V10 security log retention and alert thresholds |
| `LOGIN_MAX_FAILURES_PER_ACCOUNT`, `LOGIN_MAX_FAILURES_PER_IP`, `LOGIN_WINDOW_MINUTES`, `LOGIN_LOCK_MINUTES` | Optional (defaults 5, 50, 15, 15) | V10 sign-in limits: wrong passwords per email and per network before a lock, and how long it lasts. A password reset lifts an email's lock |
| `RATE_LIMIT_REGISTRATION_PER_IP`, `RATE_LIMIT_JOIN_CODE`, `RATE_LIMIT_SHARED_PLAN_PER_IP`, `RATE_LIMIT_EXCEL_IMPORT` (each with a matching `..._WINDOW` in minutes) | Optional (defaults 10 per 60, 10 per 15, 30 per 1, 10 per 60) | V10 repetition limits: new accounts per network, join code attempts per account and per network, share link openings per network, Excel imports per account. Over a limit the API answers 429 with `Retry-After` |
| `MAIL_CONNECT_TIMEOUT_MS`, `MAIL_READ_TIMEOUT_MS`, `MAIL_WRITE_TIMEOUT_MS`, `DB_CONNECT_TIMEOUT_MS`, `DB_QUERY_TIMEOUT_MS` | Optional (defaults 10000, 10000, 10000, 5000, 30000) | V10 timeouts for the mail server and the database, so a slow or dead one answers an error instead of holding the request |
| `UPLOAD_MAX_FILE_SIZE`, `UPLOAD_MAX_REQUEST_SIZE` | Optional (defaults `10MB`, `11MB`) | V10 upload limit for Excel import; larger files get 413 |
| `ANTHROPIC_API_KEY` | Optional | Fallback Claude API key. A key saved on **Settings → AI settings** (admins only) takes priority and can be changed without a restart |
| `PORT` | Set by Render automatically | Backend binds to it via `server.port: ${PORT:8080}` |
| `SPRING_PROFILES_ACTIVE` | `prod` (in `render.yaml`) | Activates the Postgres-from-parts profile instead of `local`/`test` |
| `CACHE_TYPE`, `REDIS_URL` | Set in `render.yaml`; `REDIS_URL` auto-injected from `vision-mapping-cache-sg` via `fromService` | FR-30 Redis cache. Both unset → the backend runs uncached, exactly as before. Locally: start Redis and set `CACHE_TYPE=redis` to enable |
| `SWAGGER_ENABLED` | `true` in `render.yaml` | Turns on Swagger UI and `/v3/api-docs`, which makes the API description public. Remove it to turn them off |
| `CORS_ALLOWED_ORIGINS` | Set in `render.yaml`, defaults to the predicted frontend URL | Comma-separated list; must include the frontend's real Render URL |
| `VITE_API_BASE_URL` | Set in `render.yaml`, defaults to the predicted backend URL + `/api` | Baked into the frontend bundle at **build** time, not runtime |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Set in the Render dashboard (`sync: false`); never commit the secret | V14 Sign in with Google. On only when both are set **and** mail is set up (`MAIL_HOST`) with "Verify it's you" on (D-14-5); otherwise off (the button is hidden and the endpoints answer 503, and the log says why). Create them in Google Cloud as in BRD 14 Appendix A |
| `GOOGLE_REDIRECT_URI`, `FRONTEND_URL` | Set in `render.yaml` (defaults `http://localhost:8080/api/auth/oauth/google/callback`, `http://localhost:5173`) | V14: the backend callback registered in Google Cloud (must match exactly), and where the browser goes afterwards. Update both if Render added a suffix to a service name |
| `RATE_LIMIT_GOOGLE_SIGN_IN_PER_IP`, `RATE_LIMIT_GOOGLE_SIGN_IN_WINDOW` | Optional (defaults 60 per 15 minutes) | V14: Google sign-in steps per network |
| `CONNECTOR_ISSUER` | Set in `render.yaml` (default `http://localhost:8080`) | V72 Claude connector: the backend's public address. Claude is given `<CONNECTOR_ISSUER>/mcp`, and the OAuth metadata names this address as issuer. It must match the address people reach the backend on. Admins turn the connector Off, Pilot or Everyone in **Security access**; a new database starts in Pilot |
| `TWO_FACTOR_ENABLED`, `TWO_FACTOR_SECRET` | Optional (defaults `true`, `JWT_SECRET`) | V21 two-step sign-in. The secret keys the HMAC of recovery and email codes. Turning it off is logged at start-up |
| `TWO_FACTOR_CHALLENGE_MINUTES`, `TWO_FACTOR_TRUSTED_DEVICE_DAYS`, `TWO_FACTOR_GRACE_DAYS` | Optional (defaults 5, 30, 14) | V21: how long the second step waits, how long a remembered device lasts, and how long admins and coaches may skip setup |
| `RATE_LIMIT_TWO_FACTOR_VERIFY_PER_IP`, `RATE_LIMIT_TWO_FACTOR_VERIFY_WINDOW` | Optional (defaults 30 per 15 minutes) | V21: second-step code checks per network |
| `RATE_LIMIT_TWO_FACTOR_EMAIL_PER_USER`, `RATE_LIMIT_TWO_FACTOR_EMAIL_WINDOW` | Optional (defaults 5 per 60 minutes) | V21: sign-in code emails per account, so a known password cannot flood a mailbox |
| `STEP_UP_SECRET`, `TWO_FACTOR_SECRET` | Set in the Render dashboard (`sync: false`); long random values | V20/V21: keys for the code hashes, separate from `JWT_SECRET` (ASVS F-08). Changing `TWO_FACTOR_SECRET` makes saved recovery codes stop working |
| `WEBAUTHN_RP_ID`, `WEBAUTHN_ORIGINS`, `WEBAUTHN_RP_NAME` | Set in the Render dashboard (`sync: false`); empty by default | V91 fingerprint or face sign-in (passkeys). `WEBAUTHN_RP_ID` is the site's own domain (no `https://`, no port; never a shared suffix such as `onrender.com`), `WEBAUTHN_ORIGINS` the frontend address(es) on it, comma-separated. Until both are valid, an Admin cannot turn biometric sign-in on. Passkeys are tied to the domain: choose the final one before letting everyone use it (D-91-6). See `docs/SECURITY.md` |

**The one manual step:** Render assigns each service a URL of the form `https://<service-name>.onrender.com`, but only if that name isn't already taken by another Render user — otherwise it appends a suffix. `render.yaml` *predicts* `vision-mapping-backend-sg`/`vision-mapping-frontend` for these URLs. After the first deploy, check the two actual URLs Render assigned:

- If they match the prediction, you're done.
- If either differs, update the other service's env var to match (`CORS_ALLOWED_ORIGINS` on the backend, `VITE_API_BASE_URL` on the frontend) and redeploy that service. A frontend env var change requires a rebuild (it's compiled into the bundle), not just a restart.

### Local Docker build (optional sanity check before pushing)

```bash
cd backend
docker build -t vision-mapping-backend .
docker run -p 8080:8080 \
  -e SPRING_PROFILES_ACTIVE=prod \
  -e DB_HOST=host.docker.internal -e DB_PORT=5432 -e DB_NAME=vision_mapping \
  -e DB_USERNAME=postgres -e DB_PASSWORD='your-password' \
  -e JWT_SECRET='a-long-random-string' \
  -e SETTINGS_ENCRYPTION_KEY='another-long-random-string-of-32-plus-chars' \
  -e CORS_ALLOWED_ORIGINS='http://localhost:5173' \
  vision-mapping-backend
```

## Management Report (V18)

Under the Vision Map, `Management Report` shows plan health for all dreams, one vision area or one dream, and exports it:
- **Excel** (`Management_Report_{scope}_{date}.xlsx`): Summary, Report (one row per task with Goals, Steps, Tasks,
  Blockers / Management Issues, Progress (%), Priority, Due Date, Next Action) and Blockers sheets.
- **PowerPoint** (`Management_Report_{scope}_{date}.pptx`): a 7 to 8 slide deck for management review.

Both are built on the server with Apache POI from one report model (no AI) and written straight to the response, never
to disk. Downloads are limited per account: `RATE_LIMIT_REPORT_EXPORT` (default 30) per
`RATE_LIMIT_REPORT_EXPORT_WINDOW` minutes (default 10). Requirements: [BRD 18.0.0](docs/BRD%20Sprint%202/BRD_VMS_v70.md); acceptance
checklist: [UAT_V18.md](docs/UAT_V18.md).

To look at sample files without running the app, run the report tests with a folder for the downloads:

```bash
cd backend
mvn test -Dtest='ManagementReport*FlowTests' -Dreport.sample.dir=/tmp
```

## Known Limitations

- Excel import creates vision areas, dreams, goals, steps, tasks, obstacles and helpers only. Partners, communication,
  reviews and progress logs are not imported yet.
- Tests cover key flows but are not exhaustive.

## Future Improvements

- Import the remaining sheets (partners, communication, reviews, progress logs).
- Richer dashboard charts.
- More backend business-rule unit tests.
- Frontend tests for forms and API error states.


https://claude.ai/code/artifact/199cd8cd-8af3-4bd9-b68f-9c2d414def2f?via=auto_preview


** Fixing
DATA-1


TRUNCATE TABLE flyway_schema_history  RESTART IDENTITY CASCADE;
