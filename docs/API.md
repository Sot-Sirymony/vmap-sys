# API Reference

Base URL:

```text
http://localhost:8080/api
```

Interactive documentation: <http://localhost:8080/swagger-ui.html> (OpenAPI description at
`/v3/api-docs`). It is generated from the controllers, so it is always current. It is on in the `local`
and `test` profiles, and in production because `render.yaml` sets `SWAGGER_ENABLED=true`
(<https://vision-mapping-backend-sg.onrender.com/swagger-ui.html>). In Swagger UI, sign in with
`POST /api/auth/login`, then use **Authorize** and paste the `token`.

Protected endpoints require:

```text
Authorization: Bearer <token>
```

Auth failures are distinguished:

| Status | Meaning |
|---|---|
| **401** Unauthorized | No token, or a malformed/expired/tampered one — authenticate and retry |
| **403** Forbidden | Authenticated, but lacking the role for this action (e.g. admin-only issue triage) |

Both return the standard error body.

### Error body (V33)

Every error is an RFC 9457 problem, sent as `application/problem+json`:

```json
{
  "type": "urn:vms:problem:step-up-required",
  "title": "Forbidden",
  "status": 403,
  "detail": "Enter your code to continue.",
  "instance": "/api/account/export",
  "reference": "a1b2c3d4e5f6",
  "timestamp": "2026-11-27T08:00:00Z",
  "code": "STEP_UP_REQUIRED",
  "action": "TOTP",
  "message": "Enter your code to continue.",
  "error": "Forbidden",
  "path": "/api/account/export"
}
```

- `type` is `about:blank` for a plain HTTP error, and `urn:vms:problem:<code>` when there is a VMS `code`.
- `detail` is the message to show. `reference` matches the server log line.
- `code`, `triesLeft`, `action` and `errors` (`[{ "field", "message" }]` for a body that failed validation) are
  sent only when they apply.
- `message`, `error` and `path` repeat `detail`, `title` and `instance`. They are kept for all of API version 1.

### Which rule a field broke (V94)

Each entry of `errors` may also say the rule and its limits, so the app can write its own sentence in the person's
language ("Use at most 220 characters."). `min` and `max` are left out when the rule has none. The rejected value is
never sent back.

```json
{ "field": "title", "message": "size must be between 0 and 220", "rule": "Size", "max": 220 }
```

`rule` is the name of the check, for example `NotBlank`, `NotNull`, `Size`, `Min`, `Max`, `Positive` or `Email`. Nothing
else in the answer changed, so an older app keeps working.

### Version 1 paths (V33)

The API is moving to `/api/v1/...` (BRD 33). A controller that has moved answers on `/api/v1/...`. For 30 days
after the move, its old `/api/...` path is forwarded to `/api/v1/...` with `Deprecation: true` and a `Sunset`
date. `/api/health` is never versioned. `docs/CONTROLLER_AUDIT_V33.md` shows which endpoints have moved.

Moved so far:
- the plan core, rhythm and journal endpoints (phase 2): vision areas, dreams, goals, steps, tasks, obstacles,
  partners, messages, reviews, habits, the journals, the dashboard and the daily plan;
- the AI, Streamline, report, sharing, Excel and learning module endpoints (phase 3);
- the account, sign-in, admin and coaching endpoints (phase 4). Every endpoint except `/api/health` is now under
  `/api/v1`.

"Verify it's you": an endpoint that needs a code is marked in Swagger with the `X-Step-Up` header (and
`X-Step-Up-Confirm` when it also needs a confirmation code). Admin endpoints name the permission they need.

### Paged lists (V33)

These lists answer one page at a time: `GET /tasks`, `/progress-logs`, `/reviews`, `/obstacles`, `/fear-entries`,
`/gratitude-entries`, `/attitude-checkins`, `/tasks/{id}/history`, `/partners`, `/communication-messages`,
`/reports/saved` and `/admin/client-errors`. The admin user list (`users`) and the security log (`events`) answer
the same page shape inside their answer, beside their counts and alerts.

- They take `page` (from 0), `size` (20 by default, at most 200) and `sort` (for example `sort=dueDate,desc`).
- Each list accepts only its own sort properties. Any other property answers 400. `id` is always added as the last
  sort, so pages never repeat or skip rows.
- The answer is:

```json
{
  "content": [],
  "page": 0,
  "size": 20,
  "totalElements": 0,
  "totalPages": 0,
  "first": true,
  "last": true,
  "sort": [{ "property": "id", "direction": "ASC" }]
}
```

Other changes in v1: every create answers **201** with a `Location` header, and every answer without a body is
**204**. `GET /dreams/{id}/has-linked-partner` and `GET /goals/{id}/has-linked-partner` answer `{ "linked": true }`.

## Public

### Health

```text
GET /health
```

Response:

```json
{
  "status": "UP",
  "service": "Vision Mapping Management System Backend"
}
```

### Register

```text
POST /auth/register
```

Body:

```json
{
  "fullName": "Demo User",
  "email": "demo@example.com",
  "password": "Password123"
}
```

### Forgot password

```text
POST /auth/forgot-password
```

Public. Body: `{ "email": "pat@example.com" }`

Always answers `204`, whether or not the address has an account. Answering
differently would make this a membership oracle — submit addresses, learn which
are registered — and that list is exactly what is worth having before attacking
passwords. The UI wording must not claim more than the API does.

Issuing a link retires any the same user still has outstanding, so asking twice
never leaves two working links alive in two inboxes.

**Rate limited.** Three requests per address per 15 minutes, and twenty per
client IP per hour, both checked *before* the account lookup so neither can
reveal which addresses are registered. Exceeding either answers `429` with a
message. The per-address limit stops the endpoint being used to flood one
inbox; the per-IP limit stops one caller working through a list of addresses.

Limits are held in memory, so they are per instance rather than per cluster —
correct for the current single-instance deployment, but behind multiple replicas
the effective limit multiplies and this should move to Redis.

**Sending is asynchronous.** The SMTP round trip runs on a separate executor so
it cannot make the response measurably slower for an address that has an account
than for one that does not.

### Reset password

```text
POST /auth/reset-password
```

Public, and authorised by the token rather than a session: someone who has
forgotten their password has no other credential. Body:

```json
{
  "token": "<from the emailed link>",
  "newPassword": "BrandNewPassword456"
}
```

Answers `204`. There is no email field — the token identifies the account by
itself, and accepting an address alongside it would let one be paired with the
other's token.

Errors, all `400`:

| Case | Message |
|---|---|
| Unknown token | `This reset link is not valid. Request a new one.` |
| Already redeemed | `This reset link has already been used. Request a new one.` |
| Past expiry | `This reset link has expired. Request a new one.` |
| New password under 8 chars | validation error |

Unlike the request endpoint, this one *does* distinguish its failures: the user
is holding a link they believe works, and "expired" versus "already used" is the
difference between requesting a new one and realising the reset already
happened. The token is unguessable, so saying which tells an attacker nothing.

**Storage.** The emailed token is never stored — only its SHA-256 — so read
access to `password_reset_tokens` does not let anyone reset an account. A token
is single-use and expires after `PASSWORD_RESET_TTL_MINUTES` (default 30).

**Delivery.** Requires `MAIL_HOST` (plus `MAIL_USERNAME` / `MAIL_PASSWORD`).
Without it the backend still issues valid tokens but writes the link to the log
at WARN instead of sending it, so the flow can be exercised locally.

### Change password

```text
POST /auth/change-password
```

Protected — requires a valid token. The current password is required even so: a
token proves a session was opened at some point, not that the person holding it
now is the account owner.

Body:

```json
{
  "currentPassword": "Password123",
  "newPassword": "BrandNewPassword456"
}
```

Answers `204 No Content`. There is no user identifier in the body — the password
changed is always that of the token's owner, so one account cannot re-password
another.

Errors, all `400` with the message in `message`:

| Case | Message |
|---|---|
| Current password wrong | `Current password is incorrect.` |
| New password same as old | `New password must be different from the current password.` |
| New password under 8 chars | validation error |

A wrong current password is deliberately **not** a `401`: that status means "sign
in again", and the frontend acts on it by ending the session. Mistyping the old
password is an ordinary form error, not an expired session.

Since V10, a password change ends every other session of the account at once;
the session that made the change stays signed in. A password reset ends all of
them.

Since V20 (SV-FR-01) it also needs "Verify it's you": send the verified
challenge id in the `X-Step-Up` header, or rely on the session's 10-minute
verified window. Without either it answers `403` with `"code": "STEP_UP_REQUIRED"`,
**before** the current password is checked, so the endpoint cannot be used to
test passwords. A password change closes every verified window.

### Login

```text
POST /auth/login
```

Body:

```json
{
  "email": "demo@example.com",
  "password": "Password123",
  "rememberMe": true
}
```

`rememberMe` (optional, default `true`) keeps the session for 30 days, ending it
earlier if it goes unused for 14 days (`SESSION_IDLE_DAYS`); `false`
keeps it for 12 hours and the client stores it only for the browser tab. After 5
wrong passwords in 15 minutes the email is locked for 15 minutes (429 with
`Retry-After`).

Auth response:

```json
{
  "token": "...",
  "tokenType": "Bearer",
  "userId": 1,
  "fullName": "Demo User",
  "email": "demo@example.com",
  "role": "USER",
  "appearance": {
    "themePreset": "FLUENT_SYSTEM",
    "themeMode": "SYSTEM",
    "themeAccent": "BLUE",
    "uiDensity": "COMFORTABLE",
    "fontSize": "MEDIUM",
    "fontFamily": "SYSTEM",
    "backgroundTone": "NEUTRAL",
    "interfaceStyle": "MODERN",
    "interfaceStyleSource": "DEFAULT",
    "highContrast": false,
    "reduceMotion": false
  },
  "refreshToken": "...",
  "expiresIn": 1800
}
```

`token` is a short-lived access token (30 minutes; `expiresIn` is in seconds).
Send it as `Authorization: Bearer <token>`. Keep it in memory only.

### Sessions (V10)

```text
POST /auth/refresh   { "refreshToken": "..." }
POST /auth/logout    { "refreshToken": "..." }
```

Both are public. `refresh` returns a new auth response with a new access token
**and a new refresh token**; the one sent stops working. Answers:

| Status | Meaning |
| --- | --- |
| 200 | New tokens. Store the new refresh token in place of the old one. |
| 409 | The token was replaced a moment ago (two tabs refreshed together). Read the newer token and retry. |
| 401 | The session has ended (logged out, password changed or reset, expired, or a replaced token was used again later, which ends the session as stolen). Sign in again. |

`logout` ends the session on the server and always answers 204. Every request
checks that the access token's session is still open, so ending a session stops
its access tokens at once.

`appearance` (FR-39.6) is included on both register and login so the client can
apply the user's saved theme on first paint, instead of rendering the default and
swapping it once a follow-up request returns.

### Two-step sign-in (V21)

| Method and path | Access | Answer |
| --- | --- | --- |
| `POST /auth/login`, `POST /auth/oauth/google/exchange`, `POST /auth/oauth/google/link` | Public | The session as before, or `{ "status": "TWO_FACTOR_REQUIRED", "challengeToken", "method", "sentTo"?, "emailUnavailable", "expiresAt" }`. The body may carry `deviceToken` |
| `POST /auth/two-factor/verify` `{ "challengeToken", "code"?, "recoveryCode"?, "rememberDevice" }` | Public | The session (plus `deviceToken` when remembered); 400 `TWO_FACTOR_WRONG_CODE` with `triesLeft`; 410 `TWO_FACTOR_ENDED` |
| `POST /auth/two-factor/resend` `{ "challengeToken" }` | Public | A new email code; 429 within a minute |
| `GET /account/two-factor` | Signed in | Status, method, recovery codes left, set-up-by date, `emailMethodAvailable`, `canTurnOff`, trusted devices |
| `POST /account/two-factor/totp` → `POST /account/two-factor/totp/confirm` `{ "code" }` | Signed in, `X-Step-Up` for the first | The key and `otpauth://` address; then the ten recovery codes, once |
| `POST /account/two-factor/email` | Signed in, `X-Step-Up`; participants | The ten recovery codes |
| `POST /account/two-factor/recovery-codes`, `POST /account/two-factor/disable` | Signed in, `X-Step-Up` | New codes; 204 |
| `POST /account/two-factor/skip` | Admins and coaches before their date | 204 (logged) |
| `DELETE /account/trusted-devices/{id}`, `DELETE /account/trusted-devices` | Signed in | 204; another person's device 404 |
| `GET /admin/two-factor` | Admin | Admins, coaches and anyone with it on |
| `POST /admin/users/{id}/two-factor/reset` `{ "reason" }` | Admin, `X-Step-Up` (`ADMIN_TWO_FACTOR_RESET`) | 204; never the admin's own account |

An admin or coach past their set-up-by date gets 403 `TWO_FACTOR_SETUP_REQUIRED` on every call except the two-step
sign-in, "Verify it's you", `/auth/*` and the few calls that draw the page. "Verify it's you" also accepts a current
authenticator code instead of the emailed one.

### Sign in with Google (V14)

All public except `sign-in-methods`. Off until `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` are set and "Verify it's you" codes can be emailed (D-14-5). Every step is limited per network (60 per 15
minutes by default; 429 with `Retry-After`).

| Method and path | Answer |
| --- | --- |
| `GET /auth/oauth/google/status` | `{ "enabled": true }` or `false`; the frontend hides the Google button when false |
| `GET /auth/oauth/google/authorize-url?remember=true&from=/tasks` | `{ "url": "https://accounts.google.com/…" }`; 503 "Google sign-in is not set up yet…" when off. `from` must be an in-app path, otherwise `/` is used |
| `GET /auth/oauth/google/callback?code&state` (or `?error=`) | Called by Google. Always a 302 to `{FRONTEND_URL}/oauth/google/callback#…`, with `Referrer-Policy: no-referrer` and `Cache-Control: no-store` |
| `POST /auth/oauth/google/exchange` `{ "code" }` | The same answer as `POST /auth/login`; 400 "This sign-in link has expired. Please try again." |
| `POST /auth/oauth/google/link` `{ "linkToken", "password" }` | The same answer as login; 400 "That password is not correct." (counts as a failed sign-in; the link code stays usable) or "This link has expired. Please sign in with Google again."; 429 when the email is locked |
| `GET /account/sign-in-methods` (signed in) | `{ "passwordSet": false, "linkedAccounts": [{ "provider": "GOOGLE", "email": "…", "linkedAt": "…" }] }` |

The callback fragment is one of:

```text
#result=signed-in&code=<60-second code>&remember=true&from=%2Ftasks
#result=link&code=<10-minute code>&remember=true&from=%2F
#result=error&reason=cancelled|expired|verification|google|unavailable|too-many
```

A fragment is never sent to a server, and no access or refresh token is ever in
a URL. Each code works once and only its SHA-256 is stored.

Accounts created with Google have no password anyone knows (`passwordSet:
false`). For them, `POST /auth/change-password` takes only `newPassword` (with
the "Verify it's you" code) and sets their first password, and `POST
/account/delete` takes `{}` (with the code). The account export has a
`linkedAccounts` section (provider, email, link date; never Google's user ID).

## Standard CRUD Pattern

Most resources support:

```text
GET    /{resource}
POST   /{resource}
GET    /{resource}/{id}
PUT    /{resource}/{id}
PATCH  /{resource}/{id}/status
DELETE /{resource}/{id}
```

Delete usually archives, pauses, closes, or accepts instead of permanent deletion.

## Resources

### Vision Areas

```text
/vision-areas
```

Create body:

```json
{
  "name": "Career Development",
  "description": "Professional growth area",
  "priority": "HIGH",
  "status": "ACTIVE"
}
```

### Dreams

```text
/dreams
```

Create body:

```json
{
  "visionAreaId": 1,
  "title": "Become a strong AI-assisted public health researcher",
  "description": "Build skill and confidence",
  "whyImportant": "Supports practical health research impact",
  "successDefinition": "A concept note is reviewed by a mentor",
  "dreamType": "LONG_TERM",
  "priority": "HIGH",
  "targetDate": "2026-12-31",
  "status": "ACTIVE"
}
```

### Goals

```text
/goals
```

### Steps

```text
/steps
```

Use Java/API entity name `VisionStep` in backend code, but API route is `/steps`.

### Typed and custom progress (V38.6, V38.13)

| Method | Path | What it does |
| --- | --- | --- |
| PATCH | `/api/v1/{dreams\|goals\|steps}/{id}/progress` | Body `{ "progressPercent": 0-100 }`. With nothing under the item, sets its progress. With active children, the value becomes a **custom progress**: `progressCustom` turns `true` and the children's average no longer replaces it. |
| DELETE | `/api/v1/{dreams\|goals\|steps}/{id}/progress` | Removes the custom progress: `progressCustom` turns `false` and the progress is worked out from the children again. |

A custom step or goal still counts in its parent's average with its custom value. Tasks have no children, so their progress goes through `/progress-logs`. Another user's item returns 404.

### Tasks

```text
/tasks
```

Blocked task rule:

```json
{
  "status": "BLOCKED",
  "blockerReason": "Need mentor feedback"
}
```

If `status` is `BLOCKED`, `blockerReason` is required.

Task order. There are two separate orders:

| Method | Path | Body | Purpose |
|---|---|---|---|
| PATCH | `/api/tasks/reorder` | `{ "parentId": stepId, "orderedIds": [...] }` | Order of tasks inside one step (Vision Map). Must list exactly that step's current tasks. Sets `sortOrder` |
| PATCH | `/api/tasks/list-order` | `{ "orderedIds": [...] }` | The user's own order across all tasks (Tasks page: "this first, that second"). Lists tasks front to back; current tasks left out keep their relative place after the listed ones. Another user's task, an archived task or a repeated id answers 400. Sets `listOrder`. 204 on success |

Task responses carry both `sortOrder` and `listOrder` (0-based, or null before the first reorder; null sorts last).

### Partners

```text
/partners
```

Supports linking to Vision Area, Dream, Goal, Step, or Task.

### Communication Messages

```text
/communication-messages
```

Supports draft, sent, followed up, replied, and closed statuses.

### Reviews

```text
/reviews
```

Review types:
- DAILY
- WEEKLY
- MONTHLY
- QUARTERLY

V81 phase 2 (BRD 81.0.0, FR-81-01 to FR-81-07):
- `POST /reviews` needs only `reviewType`. `reviewDate` left out is now in the
  user's time zone (on `PUT`, left out keeps the saved date). A new `WEEKLY`
  review without `weekStart` is of the week of its `reviewDate`.
- `draft` (boolean): `true` saves a `WEEKLY` or `MONTHLY` review unfinished
  (other types answer 400 "Only a weekly or monthly review can be saved as a
  draft."). Left out: finished on `POST`, kept on `PUT`. One draft per type and
  period (the week, or the calendar month of `reviewDate`); a second answers 400
  "You already have an unfinished weekly review for this week. Continue that
  one." A draft does not clear a due review (`GET /reviews/due`), does not reset
  the daily plan's weekly review prompt and is not counted in Growth metrics.
  The diligence checkup is all ten or none for a draft too.
- `topItems`: up to three `{ "kind": "TASK" | "STEP", "id": 12 }`, in order
  (a fourth answers 400 "Choose up to three."). A newly chosen item must be
  open; one already linked to the review stays when it is done or archived.
  Left out keeps them; `[]` clears them. Another user's item answers 404.
- `dreamDecisions` (`MONTHLY` only, else 400 "Dream decisions belong to a
  monthly review."): `{ "dreamId", "decision": "KEEP" | "REVISE" | "PAUSE",
  "note" }`, one per dream. Left out keeps them; `[]` clears them. `PAUSE` sets
  the dream to Paused (through the usual dream status rules) when the review is
  saved finished, and only once: saving the finished review again does not
  pause a dream the user has since resumed.
- Responses add `draft`, `topItems` (`kind`, `id`, `code`, `title`, `status`,
  `done`, `archived`) and `dreamDecisions` (`dreamId`, `dreamCode`,
  `dreamTitle`, `decision`, `note`).
- `GET /reviews/period?type=WEEKLY|MONTHLY&date=YYYY-MM-DD` (`date` is any day
  in the period, today when left out; other types answer 400): `start`, `end`,
  `completed` (tasks and steps completed in the period, in the user's time
  zone), `stuck` (open tasks and steps that are Blocked or held up by an open
  obstacle, today; `reason` is the blocker reason or the obstacle's title,
  `obstacleId` when an obstacle holds it up, with V80's `nextStep` (FIND_HELP,
  ASK, WAITING, FOLLOW_UP or CLOSE) and `nextStepHelperName`), `overdue` (open tasks due before
  today, not already in `stuck`) and `waitingRequests` (Sent or Followed up
  requests: `subject`, `partnerName`, `followUpDate`, `followUpDue`). Each item
  carries `line`, for example `T-004 Search PubMed`, the text saved in
  `completedTasks` or `blockedTasks` when it is ticked (FR-81-04). A monthly
  period also lists `missing` (FR-81-19, empty for a week): important gaps of
  a dream with no way to cover them (`kind` GAP, with `dreamId` and
  `dreamTitle`), then open obstacles with no helper (`kind` OBSTACLE).

### Obstacles

```text
/obstacles
```

V17 placement (BRD 17.0.0):
- `POST` and `PUT` need `relatedStepId` or `relatedTaskId`; otherwise 400
  "Put this blocker on a step or a task." A task from another step answers 400
  "That task is not part of the chosen step." Another user's step or task
  answers 404. Exception: a `PARTNER` obstacle with any conflict, expectation,
  checklist or criticism answer may have neither (it may keep `relatedDreamId`).
- With a step or task, `relatedGoalId` and `relatedDreamId` are worked out by
  the server; values sent by the client are ignored.
- An obstacle saved before V17 with only a dream or goal can still be updated
  without a step as long as its dream and goal are sent back unchanged.
- Responses add `placement` (`TASK`, `STEP`, `NONE`), `placementExempt` and
  `anchorArchived`.
- `GET /obstacles?placement=UNPLACED`: Open and In Progress obstacles that still
  need a step (not placed and not exempt, or on an archived step or task).
- `GET /dashboard`: `attention.unplacedObstacleCount`.
- Excel: the Obstacles sheet ends with a **Placed on** column (`Task`, `Step`,
  `Not placed`). Import now reads the Obstacles sheet: rows with a Task or Step
  ID are placed there; rows with only a Dream or Goal ID are imported unplaced
  and reported in `warnings`; Resolved and Accepted rows are skipped with a
  reason (the sheet holds no root cause or alternatives).

V17 phase 3, gaps become steps (BRD 17.0.0, BL-FR-18 to BL-FR-22):
- Steps: `POST`/`PUT /steps` accept `gapKind` (an obstacle type name; left out
  keeps it, `""` clears it). Step responses add `gapKind`, `coversStepId`,
  `coversStepCode`, `coversObstacleId` and `createdPartnerId`.
- `POST /steps/{id}/gap-step` (201): body `{ title, description?, owner,
  priority, targetDate, gapKind?, createPartner, partnerName?,
  partnerSupportType? }`. Needs gap text on the step (else 400 "Write what is
  missing on this step first."). The new step goes just before the step in the
  same goal; later steps move down one. Returns `{ step, partner, obstacle }`
  (`obstacle` null). Without `partnerSupportType` the server suggests one from
  the gap kind; without `partnerName` it uses "To find: {step title}".
- `POST /obstacles/{id}/convert-to-step` (201): the same body plus `goalId`,
  needed only when the obstacle is not on a live step (else 400 "Choose the goal
  this step belongs to."). On a step, the new step goes just before it. The
  obstacle is anchored to the new step and set to In Progress. Partner conflicts
  (exempt) and Resolved or Accepted obstacles answer 400.
- `DELETE /steps/{id}?removePartner=true` also archives the partner that step
  created (BL-FR-21).
- Plan check (`/ai/plan/dreams/{id}/check` and the plan assistant's Resources
  section): new rule kind `GAP_NEEDS_HELP` for a step whose gap kind is
  Knowledge, Skill or Money with no linked partner, no "find help" step made for
  it and no open obstacle on it: "Step S-014 is missing a skill. Who could help?"

V17 phase 4, break it down (BRD 17.0.0, BL-FR-25 to BL-FR-29):
- `POST /tasks/{id}/split` (201): body `{ rows: [{ title, dueDate, owner?,
  priority? }] (2 to 5), originalOutcome: KEEP | REPLACE }`. New tasks are Not
  Started, under the same step, placed right after the original in the step's
  order (and on the Tasks page order, once the participant has one). Owner and
  priority default to the original's. `REPLACE` archives the original, adds
  "Split into T-041 to T-043" to its description and to its progress log.
  Returns `{ created, original }`. Nothing is deleted.
- `PATCH /tasks/{id}/status` now takes `{ status, manualOverride, changeNote? }`.
  `changeNote` (max 1000) is saved as the progress-log note when the task
  leaves Blocked, and ignored otherwise. `PUT /tasks/{id}` accepts the same
  `changeNote`.
- V122: `PATCH /tasks/{id}/status` also takes an optional `progressPercent` (0 to 100), saved with the status, such as
  Not started at 0. Without it the progress stays as it is; a Completed task is always 100.
- Task responses add `blockedCount`: each move into Blocked counts once
  (staying Blocked does not).
- `POST /ai/plan/tasks/{taskId}/smaller-tasks?language=en`: 2 to 5 smaller
  tasks for one task, from its title, step and blocker reason, never asking a
  question. Suggestions only (same shape as `task-suggestions`); same consent,
  daily limit and monthly cap as other AI calls. Another user's task answers
  404 before AI is checked.

V51, saved reports (BRD 51.0.0):
- Every saved report response (`GET /reports/saved`, `GET /reports/saved/{id}`,
  …) now carries `seriesId` (the id of the series' first report) and, in the
  list and on one report, `sharing: { openLinks, views, coach }`: open links
  only (a stopped or expired link does not count), their views added up, and
  whether the coach can see it (FR-51-01, FR-51-03).
- `GET /reports/saved/series?includeArchived=false`: the user's series, the
  one changed most recently first: `[{ seriesId, scopeKind, scopeLabel,
  cadence, reports, finals, latest }]`. cadence is MONTHLY, WEEKLY, QUARTERLY,
  MIXED or OTHER, read from the final reports' periods (all reports while none
  is final). latest is the newest report, without figures, with `sharing`.
- `GET /reports/saved/series/{seriesId}/trend`: the series' final reports
  (archived ones left out) in period order: `{ seriesId, scopeKind,
  scopeLabel, points: [{ reportId, code, name, periodKind, periodFrom,
  periodTo, finalizedAt, verified, overallProgress, onTrack, atRisk, offTrack,
  done, overdueTasks, blockedTasks }] }`, from each frozen snapshot, never
  recomputed. An unknown or another user's series = 404.
- `PUT /reports/saved/{id}/series` `{ "seriesId": 12 }` moves a report to
  another series on the same scope; `{ "seriesId": null }` starts a new series
  with it. A series on another scope, or not the user's = 400. Allowed on a
  final report: the report itself does not change.
- `POST /reports/saved/{id}/commentary-draft?…&every=true` (rules only):
  suggestions for all four sections, written or not, for "Replace with a
  suggestion". Saves nothing.
- File downloads: a name that is not plain ASCII (a Khmer report name) is sent
  as `Content-Disposition: attachment; filename*=UTF-8''…` (RFC 6266). Names
  keep letters, combining marks and digits of any script, `-` and `_`; spaces
  become `_`; at most 80 characters before `_{yyyy-MM-dd}` (RM-FR-38 changed).

V50, the Management Report as a briefing (BRD 50.0.0, FR-50-02, FR-50-10):
- `GET /reports/management?…&language=en|km` (default `en`; anything else =
  400): the Summary now also carries `executiveSummary`, the 2 to 4 opening
  sentences the PDF and the deck start with (goal health, overdue work,
  support needed), built by one server source (NFR-50-05). The same field is
  on `GET /reports/saved/{id}` (above), on the public shared view and on the
  coach's view (in the report's language). It is never stored in a final
  report's snapshot, so stored figures and their checksums are unchanged.
- `GET /reports/saved/{id}/preview?sections=COMMENTARY,GOAL_HEALTH,…`: the
  owner's own report, in progress or final, exactly as a reviewer or coach
  would see it with those sections (the `GET /public/reports/{token}` shape:
  no attention list, no owners, goals only with GOAL_HEALTH). No sections =
  the share defaults. Makes no link and counts no visit. Another user's
  report = 404.
- The PDF now follows the briefing order: the opening sentences, your words,
  what changed, goal health, then the figures (FR-50-16). No content was added
  or removed beyond the opening sentences.

V18 phase 1, the Management Report (BRD 18.0.0, MR-FR-03 to MR-FR-13):
- `GET /reports/management?areaId=` or `?dreamId=` (neither = all dreams; both
  = 400 "Choose either a vision area or a dream, not both."; another user's id =
  404). Read-only, no AI. Returns `scope` (`kind` ALL, AREA or DREAM, `label`),
  `asOf`, `headline` (`overallProgress`, `goalsByHealth` RED/AMBER/GREEN/DONE,
  `totalTasks`, `completedTasks`, `overdueTasks`, `blockedTasks`,
  `openBlockers`, `dueSoonTasks`), `tasksByStatus` (all six statuses),
  `openTasksByPriority` (`priority`, `onTrack`, `overdue`), `blockersByKind`,
  `unplacedObstacles`, `goals` (health rows, most urgent first),
  `attention` (up to 10: `kind`, `itemType`, `itemId`, `title`, `context`,
  `stepId`, `goalId`) and (phase 4) `trend` (`weekEnd`, `progress`: average
  task progress per week for the last 12 weeks, from the progress log of the
  tasks in scope; empty without history).
- Definitions follow BRD 18.0.0 "Definitions": only unarchived goals, steps
  and tasks; blockers are Open or In Progress obstacles on a step or task in
  scope.
- `GET /reports/management.xlsx?areaId=|dreamId=&language=en|km` (V18 phase 2):
  the Excel report, same scope rules and 404s. `language` other than `en` or
  `km` answers 400. Sheets Summary, Report and Blockers (MR-FR-16 to MR-FR-21).
  Over 10,000 rows answers 400 asking to narrow the filter. Limited per account
  (429 with Retry-After): `app.security.rate-limit.report-export-per-user`
  (30) per `report-export-window-minutes` (10). File name
  `Management_Report_{All_dreams|Area_{id}|Dream_{id}}_{yyyy-MM-dd}.xlsx`.
- `GET /reports/management.pptx?areaId=|dreamId=&language=en|km&title=&includeName=true|false`
  (V18 phase 3): the deck, same scope rules, 404s and download limit. `title`
  is at most 80 characters (400 otherwise; default "Progress report");
  `includeName=false` leaves the participant's name off the title slide. 8
  slides, or 7 when nothing needs a decision or support (MR-FR-24, MR-FR-26).

V19 phase 4, PDF, share links and download history (BRD 19.0.0, RM-FR-25, RM-FR-42, RM-FR-46 to RM-FR-52):
- `GET /reports/management.pdf?…same query…&language=&sections=` and
  `GET /reports/saved/{id}.pdf?language=&sections=`: an A4 landscape PDF
  (`application/pdf`) with the chosen sections, page numbers and the status
  in every footer ("Final · frozen …", "DRAFT · …" or "Live report · …").
  Download limit applies. Khmer prints with the embedded Noto Sans Khmer.
- `GET /reports/saved/{id}/exports`: the report's downloads (Excel,
  PowerPoint and PDF), newest first, at most 50: `id`, `format` (xlsx, pptx,
  pdf), `language`, `createdAt`. The live report keeps none.
- `GET /reports/saved/{id}/shares`: its share links: `id`, `sections`,
  `createdAt`, `expiresAt`, `revokedAt`, `open`, `viewCount`,
  `lastViewedAt` (`token` is always null here).
- `POST /reports/saved/{id}/shares` (201) with `{ "expiresInDays": 7|30|90,
  "sections": [...] }` (30 days, and COMMENTARY, GOAL_HEALTH and CHANGES, when
  left out): a read-only link. The answer's `token` is shown only this once;
  only its SHA-256 is stored. A draft, an archived report or one whose
  snapshot fails its check = 409; another expiry = 400; 20 links a day per
  account (429 after).
- `PATCH /reports/saved/{id}/shares/{shareId}/revoke`: stops a link at once.
  Archiving a report stops all its open links; restoring does not reopen them.
- Public, no sign-in: `GET /public/reports/{token}` (the shared view: `name`,
  `code`, `sharedBy` (first name), `language`, `finalizedAt`, `expiresAt`,
  `sections`, `report` (the frozen Summary without `attention` or `owners`;
  `goals` empty unless GOAL_HEALTH and `comparison` null unless CHANGES are
  shared), `commentary` (null unless COMMENTARY) and `rows` (null unless
  DETAILS)) and `GET /public/reports/{token}.pdf` (the PDF with the shared
  sections). Both answer `X-Robots-Tag: noindex, nofollow`,
  `Referrer-Policy: no-referrer` and `Cache-Control: no-store`; 60 requests a
  minute per link. An unknown, expired or stopped token, an archived report
  or one that fails its check all answer the same 404 "This report is no
  longer shared.". Only the view counts a visit.
- The security log records `SHARE_LINK_CREATED` and `SHARE_LINK_REVOKED`
  (target `report_share`, with the participant), and `SHARE_LINK_OPENED` for
  every view or refused token with no actor and no network address.

V19 phase 3, comparison, What changed and file options (BRD 19.0.0, RM-FR-32 to RM-FR-44):
- `GET /reports/management?…&compareTo={reportId}`: the live Summary compared
  with one of the participant's FINAL saved reports on the same scope.
  A draft or another scope = 400 "Choose a final report on the same scope to
  compare with."; another user's report = 404.
- The Summary adds `comparison` (null when not compared): `reportId`, `code`,
  `name`, `asOf` (the compared report's frozen date); `headline` (each figure
  now minus then); `goals` (`goalId`, `isNew`, `healthBefore`,
  `progressChange` in points, `targetBefore` only when the date changed,
  `previousTitle` only when renamed); `removed` (`goalId`, `title`, `reason`:
  COMPLETED_ARCHIVED, ARCHIVED, MOVED or null); `changes` (most important
  first: GOAL_WORSE, DUE_LATER, NEW_BLOCKER, BLOCKER_CLOSED, GOAL_BETTER,
  TASK_COMPLETED; with `itemType`, `itemId`, `title`, `context`, `before`,
  `after` and `renamed`; at most 500 kept) and `totalChanges`. Items are
  matched by id.
- A draft is compared with its `compareToReportId` (set by `POST` or `PUT
  /reports/saved/{id}`, which must name a FINAL report of the participant's on
  the same scope, else 400), or, when that is null or no longer fits, the
  latest FINAL report on its scope. **Finalise** freezes the comparison in the
  snapshot and sets `compareToReportId`; a final report answers 409 to a new
  one. `POST /reports/saved/{id}/commentary-draft` adds "moved to On track"
  lines to Highlights when compared.
- `PUT /reports/saved/{id}/sections` with `{ "sections": [...] }` (COMMENTARY,
  SUMMARY, GOAL_HEALTH, DETAILS, BLOCKERS, CHANGES, NEXT_ACTIONS, SUPPORT;
  null or empty = all): the sections the report's files include, remembered
  for the next download. Allowed on a final report. Saved reports add
  `sections`.
- All `.xlsx` and `.pptx` downloads (live and saved) take
  `sections=A,B` (a saved report defaults to its remembered sections) and
  `language=en|km` (a saved report defaults to its own language). Excel: a
  **Commentary** sheet first when there is commentary, a **Changes** sheet
  when compared, and a "Change since R-…" column on the Summary headline and a
  Change column on the goal table. Deck: a **Highlights** slide second, a
  **What changed** slide after the executive summary, the participant's own
  text first on the support slide and goal notes in the progress slide's
  notes. Files from a draft say "DRAFT" in the Excel title row and on the
  title slide. The Report sheet's columns never change.

V19 phase 2, filters, Details rows and saved reports (BRD 19.0.0, RM-FR-10 to RM-FR-31):
- The live report endpoints also take `priority` (comma-separated: LOW,
  MEDIUM, HIGH, CRITICAL), `owner`, `health` (comma-separated health values)
  and `includeCompleted` (default true). The Summary adds `filters` and
  `owners` (task owners in scope before filtering). Goal health is judged
  before filtering and never changes with it.
- `GET /reports/management/rows?…same query…&language=en|km`: the Details
  tab, `{ rows: [...] }`, the same rows as the Excel Report sheet with
  `goalId`, `stepId`, `taskId`, `issues`, `completed`, `blocked`, `overdue`,
  `dueSoon`. Over 10,000 rows answers 400.
- `GET /reports/saved?status=DRAFT|FINAL&includeArchived=&q=`: saved reports,
  newest change first, without the Summary.
- `POST /reports/saved` (201): `name` (blank = "{scope} – {period}"),
  `areaId` or `dreamId`, `period`, `from`, `to`, `priorities`, `owner`,
  `healths`, `includeCompleted`, `language`. Another user's area or dream =
  404; at 200 reports = 400.
- `GET /reports/saved/{id}`: the report, its commentary and `report` (the
  Summary: live for a DRAFT, frozen for a FINAL). `verified` is null for a
  draft and false when a final report's snapshot fails its checksum.
  V50: optional `language=en|km` sets the language of `report.executiveSummary`
  (the report's own language when left out).
- `PUT /reports/saved/{id}`: a draft's settings; a final report's name only
  (anything else = 409). `PUT /reports/saved/{id}/commentary`: `highlights`,
  `risks`, `decisionsNeeded`, `nextFocus` (each up to 2,000 characters),
  `nothingNeeded`, `goalNotes` ({goalId: text up to 500}); 409 when final.
- `POST /reports/saved/{id}/commentary-draft?language=&mode=RULES|AI`: text
  for the sections still empty (null otherwise); nothing is saved. `RULES`
  (default) uses fixed rules (RM-FR-28). `AI` (V19 phase 5, RM-FR-29) asks
  Claude, reading only the report's fact sheet (period; each goal's title,
  progress, health and reasons; the rule-based draft), under the V15 rules:
  400 without AI consent, 429 at the daily limit, 503 when AI is off or the
  budget is reached. Lines are cut to "- " bullets, at most eight and 2,000
  characters a section. Logged as `REPORT_DRAFT`. Another user's report
  answers 404 and a final report 409, both before any AI check; any other
  `mode` is 400.
- `GET`, `PUT`, `DELETE /reports/saved/{id}/coach-share` (V19 phase 5,
  RM-FR-50, D-19-3): `{ "available", "coachName", "shared", "sections",
  "sharedAt" }`. `available` is false outside an active cohort with a coach.
  `PUT { "sections": [...] }` shares the report with the coach of the
  participant's active cohort, or changes the sections (default
  `COMMENTARY`, `GOAL_HEALTH`, `CHANGES`): 400 without a coach, 409 for a
  draft, an archived report or one that fails its check. `DELETE` stops
  sharing at once. Archiving the report, leaving the cohort or joining
  another also stops it.
- `GET /coach/participants/{id}/reports` (coach or admin): the final reports
  this participant shared with the current coach, newest first: `{ reportId,
  code, name, scopeLabel, periodKind, periodFrom, periodTo, finalizedAt,
  sharedAt }`. `GET /coach/participants/{id}/reports/{reportId}`: the same
  read-only view as `GET /api/public/reports/{token}`, with `expiresAt` null.
  Both follow the V9 D-6 check; a participant outside the coach's active
  cohorts, or a report not shared with this coach, archived or unverified,
  answers 404. Logged as a coach view of the participant.
- `GET /reports/saved/reminder` (V19 phase 5, RM-FR-49): `{ "due",
  "cadence": "NONE|WEEKLY|MONTHLY", "dueOn", "latestFinalId",
  "latestFinalName" }`. `dueOn` is the latest reminder day on or before today
  in the reminder time zone; `due` is true from that day for 7 days, until a
  report is finalised on or after it. `latestFinal*` is the newest unarchived
  final report (for **New report from this**), or null.
- `POST /reports/saved/{id}/finalize?language=`: freezes the snapshot; 409
  when already final. `POST /reports/saved/{id}/copy` (201): a new draft for
  the next period with the commentary and `compareToReportId`.
- `PATCH /reports/saved/{id}/archive` and `/restore`. `DELETE
  /reports/saved/{id}` (204): drafts only; a final report = 409.
- `GET /reports/saved/{id}/rows`, `GET /reports/saved/{id}.xlsx` and
  `.pptx` (same options as the live files, download limit applies): from the
  snapshot once final. File name `{Report name}_{yyyy-MM-dd}`, letters,
  digits, dash and underscore only.
- Another user's report id answers 404 on every endpoint
  (`AccessControlSweepTests`).

V19 phase 1, the report's period and health reasons (BRD 19.0.0, RM-FR-01 to RM-FR-09):
- All three report endpoints also take `period` (`THIS_WEEK`, `LAST_WEEK`,
  `THIS_MONTH`, `LAST_MONTH`, `THIS_QUARTER`, `LAST_QUARTER` or `CUSTOM`;
  default `THIS_MONTH`) and, for a custom period, `from` and `to`
  (yyyy-MM-dd, inclusive). Dates without `period` mean `CUSTOM`. A custom
  period without both dates, starting after its end, ending after today or
  longer than 366 days answers 400 with the reason; an unknown `period`
  answers 400 "Unknown report period.".
- The Summary adds `period` (`kind`, `from`, `to`, `statusAsOfToday`: the
  period ended before today, so status figures are today's;
  `closedBeforeRecording`: the period starts before closing dates were
  recorded) and `periodFigures` (`tasksCompleted`, `progressGained` in points
  of average task progress, `blockersOpened`, `blockersClosed`,
  `tasksBecameOverdue`), counted on the tasks and placed blockers in scope.
- `goalsByHealth` and a goal's `health` may be `DONE_OPEN_WORK` (Completed, but
  tasks are still open). Each goal row adds `reasons` (`code`, `value`,
  `elapsed`, `title`): COMPLETED, COMPLETED_OPEN_WORK (value = open tasks),
  GOAL_OVERDUE (value = days), BLOCKED_TASKS, CRITICAL_BLOCKER (value = how
  many, title = the first), OVERDUE_WORK, OPEN_BLOCKERS, BEHIND_SCHEDULE
  (value = progress %, elapsed = time gone %) or ON_TRACK.
- `attention` may hold `REOPEN_OR_FINISH` items with `itemType` GOAL and a
  null `stepId`.
- The files' as-of line names the period ("All dreams · This month · as of
  17 Nov 2026"). The Excel Summary sheet adds a "This period" table and a
  **Why** column on the goal health table; the deck's progress slide shows each
  goal's reasons.
- Obstacles now record `resolved_at` when moved to Resolved or Accepted
  (cleared when reopened; migration V79 back-fills closed rows with their last
  update). It is not in the obstacle API response.

V17 phase 5, the six chains (BRD 17.0.0, BL-FR-30 to BL-FR-35):
- `PUT /chain-assessments` now takes `settlingScore`, `fearScore`,
  `criticismScore`, `prioritiesScore`, `persistenceScore` and `visionScore`
  (all required, 1 to 5). `knowledgeScore` and `resourcesScore` are no longer
  accepted; a request without the two new scores answers 400.
- Responses add `prioritiesScore` and `persistenceScore` (null on takes from
  before V17); `knowledgeScore` and `resourcesScore` are null on new takes.
  `averageScore` covers the chains that take measured. `improvementPercent`
  compares baseline and latest over the chains both measured.
- The account export's `assessments` rows add `priorities` and `persistence`;
  `knowledge` and `resources` may be null.
- Module helpers: "Which module next?" maps misplaced priorities to module 13
  and lack of persistence to module 12. Assessment practices for them use the
  Today page (letter rank A, one daily habit).

Obstacle types:
- KNOWLEDGE
- SKILL
- TIME
- MONEY
- MOTIVATION
- PARTNER
- SYSTEM
- DECISION
- OTHER

### Progress Logs

```text
/progress-logs
```

### Dashboard

```text
GET /dashboard
```

Returns:
- totalVisionAreas
- activeDreams
- activeGoals
- activeTasks
- completedTasks
- overdueTasks
- blockedTasks
- averageProgress
- tasksDueThisWeek
- goalsByStatus
- dreamsByVisionArea
- tasksDueInPeriod, completedTasksInPeriod (for the `from`/`to` window)
- tasksByStatus, tasksByPriority, activeObstaclesByType, partnersByStatus, reviewCadence
- progressTrend, visionAreaProgress
- priorityTasks: the five open tasks with the highest priority (earliest due date first among equals)
- nextUpTasks (V25, DA-FR-02): up to five open tasks for the dashboard's *Next up*: overdue first, then due today,
  then the rest; within each group highest priority, then earliest due date. Unlike `priorityTasks`, an overdue Low
  task comes before a Critical task due next month
- weeksWithDiligence, moonshotGoals, moonshotDreams, attention, energyBudget, gratitude

Query parameters: `visionAreaId` (optional scope), `from` and `to` (the period window, `YYYY-MM-DD`).

### Appearance Preferences

FR-39.6. Neither call takes a user id: the caller is resolved from the token, so
there is no request that could read or write another user's settings (BR-33).

```text
GET /preferences/appearance
PUT /preferences/appearance
```

`PUT` is a partial update — the Appearance UI changes one control at a time, and
any field omitted keeps its stored value. An all-null body is a no-op, not a
reset.

```json
{
  "themePreset": "MIDNIGHT",
  "themeMode": "DARK",
  "themeAccent": "PURPLE",
  "uiDensity": "COMPACT",
  "fontSize": "LARGE",
  "fontFamily": "INTER",
  "backgroundTone": "WARM",
  "interfaceStyle": "MODERN",
  "highContrast": true,
  "reduceMotion": true
}
```

Allowed values:

| Field | Values |
|---|---|
| `themePreset` | `FLUENT_SYSTEM`, `FLUENT_LIGHT`, `FLUENT_DARK`, `OCEAN`, `FOREST`, `SLATE`, `MIDNIGHT`, `CUSTOM` |
| `themeMode` | `LIGHT`, `DARK`, `SYSTEM` |
| `themeAccent` | `BLUE`, `TEAL`, `PURPLE`, `GREEN`, `ORANGE`, `MAGENTA`, `RED`, `BRASS`, `STEEL`, `PINK`, `VERMILION`, `VIOLET` |
| `uiDensity` | `COMFORTABLE`, `COMPACT` |
| `fontSize` | `SMALL`, `MEDIUM`, `LARGE` |
| `fontFamily` | `SYSTEM`, `PUBLIC_SANS`, `INTER`, `DM_SANS`, `NUNITO_SANS` |
| `backgroundTone` | `NEUTRAL`, `WARM`, `COOL`, `SOFT`, `TINTED`, `FLAT` |
| `interfaceStyle` | `MODERN` (default for new accounts since V93), `CLASSIC`, `LIQUID_GLASS` |
| `highContrast`, `reduceMotion` | `true`, `false` |

**`interfaceStyleSource`** (V26, response only; requests never send it): `DEFAULT`
until the user changes the style, then `CHOSEN`. A request that carries the style
the account already holds does not count as a choice, because the app sends the
whole appearance on every save. Accounts that held `CLASSIC` before V93 keep it
with source `DEFAULT` (Q-26-1).

A new account starts with `themeMode` `LIGHT` and `themePreset` `FLUENT_LIGHT` (V127).

A value outside these sets is rejected with **400** rather than stored, so the
database can only ever hold something the UI can render (BR-33). `CUSTOM` is
computed from a mode/accent pair that matches no preset — it is a result, not
something a client needs to select.

## Daily Execution (V8)

All dates are the user's local day as `YYYY-MM-DD`. A date more than one day past
the server's date is rejected for check-ins and habit checks.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/daily-plan?date=&tz=` | Due and overdue steps and tasks, attitude, habits, weekly review prompt. V52: also `late` (due before the date, oldest first), `dueToday` (most important first), `doneToday` (steps and tasks completed on the date, in the `tz` time zone, else the reminder time zone, else the server's), `nextDue` (first open item due after the date, or null) and `dailyReviewId` (the date's Daily review, or null). Each item carries `progressPercent`; each habit `lastSevenDays` (seven booleans, oldest first). `items` is kept for older clients. V55: also `groups` (`focus`, `focusDone`, `focusTotal`, `stuck`, `waiting`, `inProgress`, `comingUp`; each item in one group only, first match: Focus, Stuck, Waiting, Late, Due today, In progress, Coming up; Stuck and Waiting look 7 days ahead and include late items; `late` and `dueToday` no longer hold Focus, Stuck or Waiting items), `load` (`plannedHours` of Focus, Late and Due today, `unestimated` count, `dailyHours` = hours a week ÷ 5 or null), `week` (Monday to Sunday: `done`, `closed`, the done `items`), `focusPlanned` and `yesterdayFocus` (yesterday's unfinished Focus items). Each open item carries `details`: `estimatedHours`, `startedOn`, `blockerReason`, `nextAction`, `helpers`, `helpersAsked`, `obstacleId`, `followUpDate`, `followUpMessageId`, `dreamWhy`, `stepId`. V71: also `daysSinceActivity` (whole days since the latest change to one of the user's steps, tasks or check-ins, in the time zone used for the date; counted from the account's creation when there is none; never below 0), which Today uses to offer Catch up. V81: also `weekTopItems`, this week's top three as chosen in the finished weekly review of the week before the date's week (`kind`, `id`, `code`, `title`, `status`, `done`, `archived`), empty without one |
| PUT | `/api/daily-plan/{date}/focus` | V55: replace the day's Focus with `{ "items": [{ "kind": "STEP" \| "TASK", "id": 1 }] }`, at most 3, in the user's order; an empty list clears it. **204**. **400** for more than three; **404** when an item is not the user's own or is archived. Focus never changes an item |
| GET, PUT | `/api/today-preferences` | V55: `{ "hiddenBlocks": ["CHECK_IN" \| "HABITS" \| "ALSO_TODAY" \| "WEEK" \| "WHY" \| "DAILY_LOG"], "startOnToday": false }`, stored on the user (all devices). V71: `DAILY_LOG` hides the Daily Log card (at most 6 blocks, duplicates kept once); new accounts start with `startOnToday` true |
| GET | `/api/attitude-checkins` | Last 30 check-ins |
| PUT | `/api/attitude-checkins/{date}` | Save the day's score (1 to 5) and note. V52: the score is optional, so a note can be saved on its own |
| GET, POST | `/api/habits?date=` | List habits, or add one (at most 3 active) |
| PUT | `/api/habits/{id}?date=` | Rename |
| PUT, DELETE | `/api/habits/{id}/checks/{date}` | Mark or unmark a day |
| DELETE | `/api/habits/{id}` | Archive (`POST .../restore`, `DELETE .../permanent`) |
| GET, POST | `/api/fear-entries` | List or add fear log entries |
| PUT, DELETE | `/api/fear-entries/{id}` | Update or archive (`POST .../restore`, `DELETE .../permanent`) |
| POST | `/api/dreams/{id}/commitment` | Sign or replace the commitment |

`POST` and `PUT /api/steps` now require `owner` and `targetDate`.
`PATCH /api/steps/{id}/status` does not. Partner status also accepts `AGREED`.

## Assessment, Modules and Plan (V8)

| Method | Path | Purpose |
|---|---|---|
| GET, PUT | `/api/chain-assessments` | History with improvement from baseline, or save one day's scores |
| GET | `/api/modules` | All modules in order, with status for this user |
| GET | `/api/modules/{number}` | Content, saved rows, and what is missing. **400** while locked |
| PUT | `/api/modules/{number}/completion` | Save `{ "rows": [...] }`. Data-proven modules send an empty list |
| GET | `/api/plan-status/{dreamId}` | The eight plan stages and `planReady`. The `STRENGTHS` stage (V8.1) and the `INNER` stage (V35, after `STRENGTHS`: done when an active inner blocker is linked to this dream or to all dreams; a count only, never the text) never affect `planReady`. V54 (FR-54-10) adds `coreDone`, `coreTotal`, `extrasDone`, `extrasTotal`, `reachedGoals` (completed goals: `id`, `code`, `title`, `goalId`, `date`), and on each stage `group` (`CORE` or `EXTRA`), `state` (`DONE`, `TODO`, `NOTHING_NEEDED`), `numbers` (e.g. `goals`, `steps`, `goalsWithoutSteps`, `undatedSteps`, `innerBlockers`, `uncoveredGaps`, `started`), `missing` (up to 10 goals without steps or steps without a date: `id`, `code`, `title`, `goalId`), `nothingNeededNote` and `nothingNeededOn`. `label` and `detail` stay one release (NFR-54-05); `DATES` is now labelled "Dates". Opening the status also clears a "nothing needed" choice that a real obstacle or partner has replaced |
| GET | `/api/plan-status` | V54 (FR-54-02): every active dream as `{ dreamId, title, coreDone, coreTotal, planReady, updatedAt }`, for the dream switcher |
| PUT | `/api/plan-status/{dreamId}/nothing-needed` | V54 (FR-54-09): `{ "row": "RESOURCES\|PEOPLE", "note": "optional, ≤ 500" }`. The row becomes `NOTHING_NEEDED` and done, and counts towards complete plans (Q-54-3). Returns the plan status. 404 for another user's dream |
| DELETE | `/api/plan-status/{dreamId}/nothing-needed?row=` | V54: takes the choice back (204) |
| GET, POST | `/api/milestones` | List with `?dreamId=`, or add one |
| DELETE | `/api/milestones/{id}` | Archive |
| POST | `/api/milestones/{id}/restore` | V54 (FR-54-14): Undo after Remove; 404 for another user's milestone |

## Strengths and Gaps (V8.1)

Private to the account (BR-64). The one exception (V134, D-134-4): a coach reads them while the person shares My situation.

| Method | Path | Purpose |
|---|---|---|
| GET, POST | `/api/self-assessment-items` | List with `?dreamId=` (and `includeArchived`), or add a strength or weakness. Only `dreamId`, `kind` and `description` are required; `evidence` is optional and `relevance` defaults to `HIGH` (V79) |
| PUT | `/api/self-assessment-items/{id}` | Update. Changing a weakness to a strength clears its cover but keeps the linked record |
| PUT | `/api/self-assessment-items/{id}/cover` | Choose the one way a high-relevance weakness is covered: `PARTNER` (`partnerName`), `DELEGATE` or `RESOURCE` (`note`), `LEARN` (`goalId`, `targetDate`; at most 2 at once, BR-62) or `ACCEPT` (`note`). **400** if it already has one |
| POST | `/api/v1/self-assessment-items/{id}/move-to-inner-blocker` | V36: body is an inner blocker request (BRD 34). Creates the inner blocker and archives the item in one transaction; records its cover created are kept. **201** with the blocker and `Location` at it; **400** unless it is a not archived weakness from the six-chain check (`SIX_CHAIN`); **404** for another user's item; **409** at 10 active inner blockers |
| DELETE | `/api/self-assessment-items/{id}/cover` | Clear the cover. `?removeLinked=true` also archives the partner or step, or removes the exercise row. Returns `{ linkedItemRemoved, note }` |
| DELETE | `/api/self-assessment-items/{id}` | Archive, with the same `removeLinked` choice (`POST .../restore`, `DELETE .../permanent`) |
| GET | `/api/strengths-profiles/{dreamId}` | The one-page profile: what I bring, what I lack, recorded only, `complete`, `uncoveredGaps`, `missingExamples` (important items without an example, V79), Learn use, and changes since the last earlier save |
| POST | `/api/strengths-profiles/{dreamId}/snapshots` | Save the profile today (a second save that day replaces it). **400** with no items |

## Progress and Account (V8)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/progress-metrics?date=` | BO-01 to BO-06 for this user |
| GET | `/api/dreams/{id}/plan.pdf` | The dream's plan as a PDF |
| GET | `/api/dreams/{id}/clarity` | V56 (FR-56-17): `dreamId`, `clearCount`, `partCount` (4), `parts[]` (`part`: `TITLE`, `WHY_IMPORTANT`, `SUCCESS_DEFINITION`, `TARGET_DATE`, `PRIORITY`; `state`: `CLEAR`, `COULD_BE_CLEARER`, `MISSING`; `hint`: a key such as `TITLE_VAGUE`, `WHY_SHORT`, `SUCCESS_NOT_MEASURABLE`, `DATE_PASSED`, or null when clear). Rules only, no AI; the same check feeds R-02 (`DREAM_VAGUE_TITLE`, `DREAM_SHORT_WHY`, `DREAM_SUCCESS_NOT_MEASURABLE`, `DREAM_DATE_PASSED`, all Should) and the Plan checklist's `STATEMENT` row (`numbers.unclearParts`). Another user's dream is **404** |
| GET, PUT | `/api/account/reminders` | V20 (SV-FR-04): a **different** `reminderEmail` needs `X-Step-Up` (a code verified for `CHANGE_REMINDER_EMAIL`, or the verified window) and, unless it is cleared, `X-Step-Up-Confirm` (a code verified for `CONFIRM_REMINDER_EMAIL` with `target` = the new address). Each missing check answers `403` `"code": "STEP_UP_REQUIRED"` with `"action"` naming the code to ask for. The same address in another case, and every other field, need no code. A change sends a notice to the account email and the old address. Reminder setting: `{ "enabled": true, "timeZone": "Asia/Phnom_Penh", "reminderEmail": "me@example.org" }`. A blank `reminderEmail` uses the login email; the reply's `sendsTo` says where mail goes. V19 (RM-FR-49): optional `reportReminder` (`NONE`, `WEEKLY`, `MONTHLY`) and `reportReminderDay` (1 = Monday to 7 = Sunday, required for `WEEKLY`, cleared otherwise); left out, the report reminder is unchanged. The reply always carries both |
| POST | `/api/account/reminders/test` | Sends a test reminder to `sendsTo` now; 400 when no mail server is set up |
| POST | `/api/account/step-up?language=en` | V20 (SV-FR-10 to SV-FR-14): `{ "action", "target"? }` sends a six-digit "Verify it's you" code. Actions: `CHANGE_PASSWORD`, `EXPORT_DATA`, `CHANGE_REMINDER_EMAIL` (settings group, verified window), `CONFIRM_REMINDER_EMAIL` (needs `target`, the new address, where the code goes), `DELETE_ACCOUNT`, `ADMIN_ROLE_CHANGE`, `ADMIN_AI_KEY`, `ADMIN_COHORT_COACH`. 201 `{ "challengeId", "sentTo" (masked), "expiresAt", "resendAfter", "delivery" }`; `delivery` is `EMAIL`, `LOG` (local/test run, code in the server log) or `NONE` (no mail server: `challengeId` null, the action keeps its password checks). 400 for a `target` on another action or a bad address; 429 within 60 s of the last code for the same action, over 5 codes an hour or 20 a day; 503 `"code": "STEP_UP_MAIL_FAILED"` when sending fails (nothing is kept) |
| POST | `/api/account/step-up/{challengeId}/verify` | V20 (SV-FR-13, SV-FR-16): `{ "code" }` (spaces and dashes ignored). 200 `{ "verified": true, "challengeId", "windowUntil" }` (`windowUntil` set for the settings group). 400 `"code": "STEP_UP_WRONG_CODE"` with `triesLeft`; 410 `"code": "STEP_UP_CODE_ENDED"` when used, ended (10 minutes) or out of tries; 404 for another person's or another session's code. Ten wrong tries within an hour end the person's other sessions. Error bodies may carry `code` and `triesLeft` |
| GET | `/api/account/export` | All of this user's data as JSON. Never includes the password hash. V20 (SV-FR-03): needs the `X-Step-Up` header with a code verified for `EXPORT_DATA`, or the verified window; otherwise `403` `"code": "STEP_UP_REQUIRED"` |
| POST | `/api/account/delete` | Permanently delete the account: `{ "password": "..." }`. **400** if wrong. V20 (SV-FR-02): needs `X-Step-Up` with a code verified for `DELETE_ACCOUNT` within 5 minutes (never the window), checked before the password; a wrong password does not use the code up |

## Module Content (V8, ADMIN only)

Every other role gets **403**. `GET /api/modules` and `GET /api/modules/{number}` also
accept `?language=km`; a language with no text falls back to English.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/admin/modules?language=` | All modules' text in one language (`en`, `km`) |
| PUT | `/api/admin/modules/{number}/content/{language}` | Save text and optional `fieldLabels` |
| PUT | `/api/admin/modules/order` | `{ "orderedNumbers": [...] }`, every module exactly once |
| GET | `/api/ui-text?language=` | Public. Interface text an admin changed, as `{ "English text": "replacement" }` |
| GET | `/api/admin/ui-text?language=` | Admin. The changes for one language, with ids |
| PUT | `/api/admin/ui-text` | Admin. `{ "language": "km", "sourceText": "Today", "text": "..." }`; placeholders such as `{count}` must be kept |
| DELETE | `/api/admin/ui-text/{id}` | Admin. Removes a change, restoring the app's own text |

### V9: cohorts and coaches

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/cohort` | The signed-in person's cohort, coach and journal sharing setting |
| POST | `/api/cohort/join` | `{ "joinCode": "ABCD2345" }`; also accepted as `joinCode` on `POST /api/auth/register` |
| POST | `/api/cohort/leave` | Leaves the cohort |
| PUT | `/api/cohort/sharing` | `{ "shareJournalsWithCoach": true }` |
| GET | `/api/coach-comments` | Comments from the coach, newest first |
| POST | `/api/coach-comments/{id}/read` | Marks one as read |
| GET | `/api/coach/participants` | Coach or admin. Participants of the active cohorts they coach, with objectives, last activity and `atRisk` (7 quiet days) |
| GET | `/api/coach/participants/{userId}` | Coach. Read-only plan; `fearEntries` and `attitudeCheckIns` are null unless shared. 404 outside the coach's cohorts |
| POST | `/api/coach/participants/{userId}/comments` | Coach. `{ "targetType": "GENERAL" \| "DREAM" \| "GOAL" \| "STEP", "targetId": 12, "body": "..." }`; the target must be in that participant's plan |
| GET, POST | `/api/admin/cohorts` | Admin. List, or create `{ "name", "coachEmail", "startDate" }`; naming a coach gives them the COACH role. V20: naming a coach needs `X-Step-Up` with a fresh code: `ADMIN_ROLE_CHANGE` when it makes a USER a coach, else `ADMIN_COHORT_COACH` (the `403` names which) |
| PUT | `/api/admin/cohorts/{id}` | Admin. Update name, coach and start date. V20: a **different** coach needs a fresh code as above; other edits need none |
| POST | `/api/admin/cohorts/{id}/join-code` | Admin. New join code; the old one stops working |
| POST | `/api/admin/cohorts/{id}/archive`, `/restore` | Admin. An archived cohort's coach loses access and its code stops working |
| GET, POST | `/api/admin/cohorts/{id}/members` | Admin. List, or add `{ "email" }` (moves them from any other cohort) |
| DELETE | `/api/admin/cohorts/{id}/members/{userId}` | Admin. Removes them from the cohort |
| PUT | `/api/coach/participants/{userId}/pitch-rating` | Coach. `{ "rating": 1-5, "feedback": "..." }` on the participant's module 11 pitch (v0.1 FR-11); 400 if no pitch is saved. The participant sees it in `GET /api/modules/11` as `coachRating`, `coachFeedback`, `coachName`, `coachRatedAt`; saving a changed pitch clears it |

### V9: AI settings (AI-FR-24, admin only)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/admin/ai-settings` | `enabled`, `model`, `models` (choices), `monthlyBudgetUsd`, `keySource` (`DATABASE`, `ENVIRONMENT`, `NONE`), `keyReadable`, `apiKeyLast4`, last test result. The key itself is never returned |
| PUT | `/api/admin/ai-settings` | `{ "enabled", "model", "monthlyBudgetUsd": 0-1000 }`; turning AI on needs a key |
| PUT | `/api/admin/ai-settings/api-key` | `{ "apiKey": "sk-ant-..." }`; stored AES-GCM encrypted; takes priority over `ANTHROPIC_API_KEY`. V20 (SV-FR-07): needs `X-Step-Up` with a fresh code for `ADMIN_AI_KEY`, every time |
| DELETE | `/api/admin/ai-settings/api-key` | Removes the saved key; AI turns off unless `ANTHROPIC_API_KEY` is set. V20: needs a fresh `ADMIN_AI_KEY` code |
| GET | `/api/admin/step-up` | V20 (SV-FR-34). Admin. `{ "enabled", "delivery": "EMAIL|LOG|NONE", "active" }`: whether risky actions ask for an email code; the admin pages warn when `enabled` and `NONE` |
| POST | `/api/admin/ai-settings/test` | Looks up the chosen model with the key through the Models API (no tokens used) and stores the result |

### V9: Dream Coach (Phase 3)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/ai/status` | `available`, `reason` (`OK`, `OFF`, `BUDGET_REACHED`, `NO_CONSENT`, `DAILY_LIMIT`), `consentGiven`, `consentAt`, `dailyLimit`, `messagesLeftToday` |
| PUT | `/api/ai/consent` | `{ "consent": true \| false }`; each change is recorded |
| GET | `/api/ai/conversations` | The signed-in person's conversations, newest first, each with `dreamId` and `section` (set for plan assistant conversations). `?dreamId=12&section=GOALS` lists only the plan assistant's conversations for that dream and section |
| DELETE | `/api/ai/conversations` | Clears all of the signed-in person's Dream Coach conversations (204). The usage log keeps cost and ratings, never text |
| GET, DELETE | `/api/ai/conversations/{id}` | One conversation with its messages, or delete it (404 for anyone else's) |
| POST | `/api/ai/chat` | `{ "conversationId": null, "message": "...", "language": "en" \| "km", "page": "/dreams/12", "dreamId": 12, "moduleNumber": null }` (page, dreamId and moduleNumber pick the context). 400 without consent, 429 at the daily limit, 503 "AI help is temporarily unavailable." when off, over budget or unreachable (nothing saved). A crisis message gets the help lines without calling Claude; `safetyFlag` is `CRISIS` |
| POST | `/api/ai/chat/stream` | Same body; answers `text/event-stream`: `delta` events `{ "text" }`, then `done` (the saved turn, whose reply text is final) or `error` `{ "message" }`. Errors before streaming starts answer as JSON, like `/chat`. Replies carry `contextSources` (`plan`, `dream`, `tasks`, `attitude`, `fears`, `obstacles`, `module`) |
| PUT | `/api/ai/messages/{id}/rating` | `{ "rating": 1 \| -1 \| 0, "comment" }` on a reply; 0 clears it |
| GET | `/api/coach/ai-alerts` | Coach: wellbeing alerts for their participants; an admin also sees those with no coach. No message text |
| POST | `/api/coach/ai-alerts/{id}/acknowledge` | Marks that someone checked in |

`PUT /api/admin/ai-settings` also takes `dailyMessageLimit` (1-500) and `helpLines`; the response adds `spendThisMonthUsd` and `requestsThisMonth`.

### V9: vision area, dream, goal and plan builders (Phase 5)

All take `?language=en|km`. They only suggest; adding uses `POST /api/vision-areas`, `POST /api/dreams`, `POST /api/goals` and `POST /api/steps`. Each AI call needs consent and counts toward the daily limit.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/ai/plan/vision-area-suggestions` | `areas[]` (`name`, `description`, `visionStatement`, `priority`, `reason`), up to 5, none repeating the user's areas |
| POST | `/api/ai/plan/vision-areas/{visionAreaId}/dream-suggestions` | `dreams[]` (`title`, `description`, `whyImportant`, `successDefinition`, `dreamType`, `priority`, `targetDate`, `moonshot`, `reason`) or a `clarifyingQuestion`. `?stretch=true` returns one moonshot dream |
| POST | `/api/ai/plan/dreams/{dreamId}/goal-suggestions` | `goals[]` (`title`, `description`, `successCriteria`, `targetDate`, `priority`, `moonshot`, `reason`) or a `clarifyingQuestion`. `?stretch=true` returns one stretch goal |
| POST | `/api/ai/plan/goals/{goalId}/step-suggestions` | `steps[]` (`title`, `description`, `owner`, `targetDate`, `resources`, `people`, `reason`) or a `clarifyingQuestion` |
| POST | `/api/ai/plan/dreams/{dreamId}/check` | `issues[]` (`kind`, `itemType`, `itemId`, `itemTitle`, `problem`, `fix`, `fromAi`) and `aiChecked`. Works without AI, with the rule-based checks only |
| GET | `/api/ai/plan/slipping-steps` | Unfinished steps overdue again after being given a new date while overdue |
| POST | `/api/ai/plan/steps/{stepId}/rescue` | `smallerStep`, `newDate`, `helper`, `reason` |

Steps now take and return `resources` (left out on update keeps the saved value; blank clears it) and return `overdueReschedules`.

### V11: plan builder feedback and safe adding (Phase 1)

Every suggestion answer above now also returns `requestId` (the plan check returns it only when the AI review ran). Suggested dates are kept only when they are after today and not after the parent's date: a goal not after its dream, a step not after its goal (or its dream when the goal has none). Other dates come back empty for the participant to pick.

| Method | Path | Notes |
| --- | --- | --- |
| PUT | `/api/ai/plan/requests/{id}/rating` | `{ "rating": 1 \| -1 \| 0, "comment" }`; 0 clears. 204. Another user's answer, or one that is not a plan builder answer, answers 404 |
| POST | `/api/ai/plan/requests/{id}/outcome` | `{ "added", "edited" }` for vision areas and dreams added through the normal endpoints. Counts never pass what the answer suggested. 204 |
| POST | `/api/ai/plan/add` | `{ "requestId", "goals": [{ "goal": GoalRequest, "edited" }], "steps": [{ "step": VisionStepRequest, "edited" }] }` (up to 10 goals, 20 steps) → 201 `goalIds[]`, `stepIds[]`. One transaction: if any item fails its checks, nothing is saved. With `requestId`, goals must come from a goal answer and steps from a step answer |
| POST | `/api/ai/plan/undo` | `{ "requestId", "goalIds", "stepIds" }` archives those records (soft delete) and resets that answer's outcome counts. Every id is checked first; one that is not the caller's answers 404 and nothing changes. 204 |
| GET | `/api/admin/ai/plan-metrics?days=30` | Admins only. Per plan builder feature: `requests`, `suggestedItems`, `addedItems`, `editedItems`, `acceptanceRate`, `editRate`, `ratings`, `thumbsUpRate`, `costUsd`, `averageCostUsd`. `days` is 1 to 365 |
| GET | `/api/admin/ai/plan-accuracy?days=30` | Admins only (V31 DC-FR-65). `checkedSessions`, `firstCheckPassRate` (DCM-01), `rules[]` (`rule`, `firstRuns`, `firstPassRate` DCM-02, `saves`, `acceptedShould`), `savedPlans`, `savedValidRate` (DCM-03), `aiItemsChecked`, `aiDateConflictRate` (DCM-06), `aiOwners`, `inventedOwnerRate` (DCM-07). Rates 0 to 1, null when nothing was measured. `days` is 1 to 365 |

### V11: Build my plan drafts (Phase 2)

One draft per user per dream. Only its owner can read it; another user's dream answers 404. A draft is not plan data and does not appear in lists, dashboards, exports, coach views or share links. It is removed 90 days after its last change (V113; 14 days before), when the plan is added, when discarded, with its dream and with the account.

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/ai/plan/drafts/{dreamId}` | `dreamId`, `stage`, `content`, `updatedAt`, `expiresAt`, `aiRequestsUsed`, `aiRequestLimit` (V11 Phase 8); 204 when there is none |
| PUT | `/api/ai/plan/drafts/{dreamId}` | `{ "stage": "DREAM\|INNER\|GOALS\|STEPS\|TASKS\|WHEN\|REVIEW", "content": { "goals": [...] } }`. V53: the old names are still accepted and saved as the new ones (CLARIFY → DREAM; HELPERS → STEPS; DATES, SCHEDULE → WHEN); GET returns the new name for an old draft. V57 (D-57-1, FR-57-17): INNER is a step of its own again and is kept as INNER. `content.innerBlockers` READY means Looked and SKIPPED means Skipped; new optional `content.innerLookedOn` (`YYYY-MM-DD` or empty) is the day the user chose Continue on that step, used for the fast path. The Assessment page (frontend only) reads `?from=build&dreamId={id}` to offer Back to your plan. V58 (FR-58-18): a draft goal may carry `reason` (up to 1000 characters, the AI's reason, never saved to the plan); `content.goalsCover` is empty, `YES` or `NOT_YET` (anything else is 400) and `content.coverageNote` up to 300 characters. A suggested step or task may carry `approved: true`, which counts as confirmed by you for R-07. A goal or step with `existingId` stands for one already in the plan and only carries new children. Up to 15 goals, 25 steps per goal, 15 tasks per step. Fields may be blank while drafting. Refused for an archived dream |
| DELETE | `/api/ai/plan/drafts/{dreamId}` | Discards the draft. 204 |
| POST | `/api/ai/plan/drafts/{dreamId}/add` | Saves every new goal, step and task in one transaction with the normal create rules (V58, FR-58-11: new goals get `sortOrder` after the dream's other goals, in draft order; the other goals keep their order, now written out, and the plan status lists goals by `sortOrder`, then creation) (a step needs title, owner and date; a task title, owner and due date) → 201 `goalIds`, `stepIds`, `taskIds`. A problem answers 400 naming the item (for example `Step "Visit banks" needs an owner.`) and nothing is saved; the draft stays. An `existingId` that is not this dream's live goal (or that goal's live step) is refused. On success the draft is removed and outcome counts are recorded for items carrying a `requestId`. **V31 (DC-FR-56):** the server first re-runs the rules R-01 to R-08 and refuses any MUST fail with 400 `Fix this before saving: "{item}": {problem} (and N more)`. Optional body `{ "acceptedShould": ["R-02", "R-06"] }` names the rules whose SHOULD fails the participant accepted (only `R-01` to `R-08`; counted in `plan_check_events`, not required). New draft fields saved: goal `approved`, step `gapKind`, task `status` (empty = Not started) and `blockerReason` |
| POST | `/api/ai/plan/dreams/{dreamId}/draft-step-suggestions` | `{ "title", "successCriteria", "targetDate" }` for a goal that exists only in the draft → the same answer as step suggestions, with dates kept within the goal's date (or the dream's) |

`POST /api/ai/plan/undo` also takes `taskIds` (up to 500).

### V11: clarify and refine (Phase 3)

`POST /api/ai/plan/dreams/{dreamId}/goal-suggestions` and `POST /api/ai/plan/goals/{goalId}/step-suggestions` now take an optional body, and `draft-step-suggestions` takes the same object as `ask`:

```json
{ "answers": [{ "question": "...", "answer": "..." }], "suggestAnyway": false,
  "refine": "FEWER|MORE|SMALLER|BOLDER|EARLIER|LATER|ANOTHER", "note": "...", "keep": ["..."], "replace": ["..."] }
```

`answers` (up to 6) are used in the suggestion. After `suggestAnyway`, a refinement, or three answers, no clarifying question comes back. `refine` replaces the items in `replace` and leaves those in `keep`; `FEWER` returns fewer than were replaced, `ANOTHER` exactly one. All text in the body is sent to Claude as the participant's data, never as instructions.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/ai/plan/dreams/{dreamId}/clarify` | `{ "answers": [...] }` (up to 3) → `question`, `field` (`TITLE`, `WHY_IMPORTANT`, `SUCCESS_DEFINITION`, `TARGET_DATE` or null), `done`, `requestId`. With three answers it answers `done` without asking Claude. V56: optional `parts` (up to 4 of `TITLE`, `WHY_IMPORTANT`, `SUCCESS_DEFINITION`, `TARGET_DATE`), the unclear parts most important first; the server keeps only parts its own clarity check finds unclear and asks about the first |
| POST | `/api/ai/plan/dreams/{dreamId}/restate` | V56 (FR-56-11): `{ "answers": [...] }` (notes, up to 3) → `sentence`, `rejected`, `requestId`. One sentence from the dream's title, why, success, date and the notes only; nothing is saved. When the sentence holds a number not in the user's words, `sentence` is null and `rejected` true (Q-56-8). Uses one AI request of the plan session |
| PUT | `/api/ai/plan/dreams/{dreamId}/clarified-field` | `{ "field", "value" }` saves one answer into the dream → the dream. `TARGET_DATE` takes YYYY-MM-DD and follows the dream form's date rule. V56: also `TITLE` (up to 220 characters) |

Drafts also keep `clarifications` (up to 6) and a `locked` flag on goals and steps. V56: and `dreamPlannedAnyway` (true after **Plan anyway** on Your dream).

### V11: richer steps and the task builder (Phase 4)

Steps take and return `estimatedHours` (0 to 999.99) and `startsAfterStepId` (a step of the same goal; another user's step answers 404, another goal's 400). On update, leaving either out keeps the saved value; `startsAfterStepId: 0` clears it.

Step suggestions now also return `priority`, `complex`, `estimatedHours` and `startsAfter` (the 1-based position of an earlier step in the same answer, or null). A suggested date before the step it waits for comes back empty.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/ai/plan/steps/{stepId}/task-suggestions` | Optional `PlanAsk` body → `tasks[]` (`title`, `owner`, `dueDate`, `priority`, `estimatedHours`, `reason`), up to 8, or a `clarifyingQuestion`, and `requestId`. Due dates are kept within the step's date (or its goal's, or its dream's) |
| POST | `/api/ai/plan/dreams/{dreamId}/draft-task-suggestions` | `{ "goalTitle", "goalTargetDate", "stepTitle", "stepDescription", "stepTargetDate", "ask" }` for a step that exists only in the draft; same answer |

### V11: helpers and risks (Phase 5)

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/ai/plan/dreams/{dreamId}/helpers-and-risks` | `{ "items": [{ "key", "kind": "GOAL\|STEP", "title", "resources", "goalKey" }], "useFears": false, "ask": PlanAsk }` → `helpers[]` (`role`, `supportType`, `forKey`, `reason`, `matches[]` of the caller's own partners: `partnerId`, `name`, `role`, `supportType`, `status`), `risks[]` (`title`, `description`, `obstacleType`, `severity`, `solution`, `forKey`, `helperType`, `helperLabel`, `fromFears`), `resources[]` (approved ones first, others `checkBeforeUse`), `requestId`. Partners are matched on the server; their names and contact details are never sent to Claude. The fear journal (fears of this dream or of none) is read only with `useFears: true` |

Drafts take `helpers` (up to 10: `key`, `role`, `supportType`, `name`, `partnerId`, `partnerName`, `linkKey`, `requestId`, `edited`) and `risks` (up to 10: `key`, `title`, `description`, `obstacleType`, `severity`, `solution`, `linkKey`, `helperKey`, `fromFears`, `requestId`, `edited`). V17 (BL-FR-37): a risk's `linkKey` must be a draft step's key, or `newstep:{goalKey}`, which adds a step "Deal with: {title}" under that goal (dated by the goal, else the dream); otherwise Add answers 400 "Choose the step this risk holds up: {title}" and saves nothing. Suggested risks' `forKey` is a step key or null. On add, a helper with `partnerId` links that partner to its goal or step only where the partner has no link yet; one without becomes a new partner with status To Contact. Each risk becomes an Open obstacle on its goal or step, with `helperKey`'s partner as the required partner. The add result also returns `partnerIds`, `obstacleIds` (archived by Undo, which takes them too) and `linkedPartnerIds`.

### V11: draft check, fixes, capacity and the plan model (Phase 6)

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/ai/plan/dreams/{dreamId}/draft-check` | Checks the saved draft (save it first) → `issues[]` (`kind`, `itemType`, `itemKey`, `parentKey`, `itemTitle`, `problem`, `fix`, `fixAction`, `fixValue`, `fromAi`), `aiChecked`, `requestId`. Rule kinds: `MISSING_OWNER`, `MISSING_DATE`, `PAST_DATE`, `AFTER_GOAL_DATE`, `BEFORE_WAITED_STEP`, `TASK_AFTER_STEP`, `MISSING_RESOURCE`, `COMPLEX_NO_TASKS`, `NO_STEPS`; with AI also `VAGUE_STEP`, `UNREALISTIC_TIMING`, `GAP`. `fixAction`: `SET_OWNER_ME`, `SET_DATE` (to `fixValue`), `GO_TO_STEPS`, `GO_TO_TASKS`, `FIX_WITH_AI`. Rule checks work without AI. Saves nothing. **V31:** every issue adds `rule` (`R-01` to `R-08`) and `level` (`MUST` blocks Save my plan, `SHOULD` needs "I understand", `INFO` is advice; AI issues are `INFO`). New kinds: `GOAL_NOT_IN_DREAM`, `STEP_NOT_IN_GOAL` (R-01); `DREAM_NO_WHY`, `DREAM_NO_SUCCESS`, `DREAM_NO_DATE`, `DREAM_NO_PRIORITY`, `MISSING_TITLE`, `GOAL_NO_MEASURE`, `GOAL_NO_DATE`, `TOO_MANY_GOALS` (R-02); `TASK_NO_PRIORITY` (R-03); `GOAL_AFTER_DREAM` (R-04); `BLOCKED_NO_REASON`, `RISK_NOT_ON_STEP` (R-05); `GAP_NO_KIND`, `GAP_NO_HELPER` (R-06); `GOAL_NOT_APPROVED`, `AI_UNCHANGED` (R-07). New `fixAction`s: `SET_PRIORITY`, `APPROVE`, `GO_TO_CLARIFY`, `GO_TO_GOALS`, `GO_TO_HELPERS`. `?rulesOnly=true` runs the rules alone and never calls Claude (the live pass/fail list). Each run writes one `plan_check_events` row per rule (counts only). **V31 v1 step 2:** a date conflict may carry `altFixAction` (`MOVE_PARENT_DATE` for a new parent goal or step, `MOVE_DREAM_DATE` for a dream that is not a fixed deadline) and `altFixValue` (the child's date). New kind `INNER_SKIPPED` (R-05, SHOULD) unless the draft's `innerBlockers` is `READY`. `GAP_NO_HELPER` and `RISK_NOT_ON_STEP` now fix with `GO_TO_STEPS` |
| POST | `/api/ai/plan/vision-statement?language=en` | V31 v1 (DC-FR-12). Body `{ areaName, sentence }` → `statement`, `requestId`. Words the participant's sentence as a vision statement; adds no details. Feature `COACH_AREA`. Needs AI consent (400 without, 503 when AI is off). Saves nothing |
| POST | `/api/ai/plan/dream-intake?language=en` | V31 v1 (DC-FR-15, DC-FR-16). Body `{ areaName?, words, answers[] (≤3: question, answer, field?), suggestAnyway? }` → `done`, `question`, `field` (`WHY_IMPORTANT`, `SUCCESS_DEFINITION`, `TARGET_DATE`), and when done `title`, `description` (the participant's words), `whyImportant`, `successDefinition`, `targetDate` (only a future date the participant gave as a `TARGET_DATE` answer). No question after 3 answers or with `suggestAnyway`. Feature `COACH_DREAM`. Saves nothing |
| GET | `/api/dreams/{dreamId}/review-rhythm` | V31 v1 step 3 (DC-FR-48). The dream's rhythm: `dreamId`, `daily`, `weeklyDay` (MON–SUN or null), `monthlyDay` (1–28 or null), `quarterly`; 204 when it has none; another user's dream answers 404 |
| PUT | `/api/dreams/{dreamId}/review-rhythm` | Body `{ daily, weeklyDay, monthlyDay, quarterly }`; empty `weeklyDay` clears it. Creates or replaces the rhythm. Also saved by `POST /api/ai/plan/drafts/{dreamId}/add` from the draft's `reviewRhythm` |
| GET | `/api/reviews/due` | V31 v1 step 3 (DC-FR-50). The caller's reviews due today: `dreamId`, `dreamTitle`, `reviewType`, `dueSince`. Due from the start of the period until a review of that type with that dream is written on or after it |
| PUT | `/api/admin/ai-settings` (V31 v2) | Adds `ownerRoles`: extra roles the AI owner check accepts, one per line or comma-separated, up to 2,000 characters; left out keeps them, blank removes them. Returned as `ownerRoles` |
| GET | `/api/coach/participants/{id}` (V31 v2) | Adds `guidePlans[]` (`dreamId`, `finishedAt`): the latest plan saved from Build my plan per dream. Nothing about the draft, chat, check or cost |
| POST | `/api/ai/plan/dreams/{dreamId}/draft-fix` | `{ "itemKey", "kind": "VAGUE_STEP\|UNREALISTIC_TIMING\|GAP", "problem" }` → `title` (vague), `targetDate` (timing, within the goal's date) or `newStepTitle`, `newStepOwner`, `newStepTargetDate` (gap, `itemKey` is the goal), `note`, `requestId`. Saves nothing |
| GET | `/api/ai/plan/capacity` | `hoursPerWeek` (or null) and `planned[]` (`weekStart` Monday, `hours`) for the next 26 weeks: open tasks by due date, and open steps without tasks by date |
| PUT | `/api/ai/plan/capacity` | `{ "hoursPerWeek": 0.5 to 100 \| null }` |

`/api/admin/ai-settings` takes and returns `planModel`: the model for plan building (goal, step and task suggestions, clarify, helpers and risks, plan checks and fixes). Left out keeps it; blank or null uses the main model.

Draft steps take `estimatedHours` and `startsAfterKey` (the key of an earlier step of the same goal in the draft); draft tasks take `requestId`, `edited` and `locked`. On add, `startsAfterKey` becomes the saved step's `startsAfterStepId`.

### V11: plan assistant (Phase 7)

Helps with one section of the Plan page (`surface` `PLAN`, sections `WHOLE`, `STATEMENT`, `GOALS`, `STEPS`, `DATES`, `RESOURCES`, `PEOPLE`, `MILESTONES`) or of Build my plan (`BUILDER`, sections `WHOLE`, `CLARIFY`, `GOALS`, `STEPS`, `TASKS`, `HELPERS`, `REVIEW`). A section not on that page answers 400. Another user's dream answers 404, before AI is checked. Only the section's items go to Claude, never partner names or contacts. Items have a ref: `dream`, `goal:12` or `step:34` on the Plan page, the draft key in Build my plan.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/ai/chat` and `/api/ai/chat/stream` | Add `"surface"`, `"section"`, optional `"itemRef"` and `"dreamId"` to send the message to the plan assistant. The answer's `contextSources` is `["section"]`; usage is logged as `PLAN_ASSISTANT_CHAT`. A new conversation is tagged with the dream and section |
| POST | `/api/ai/plan/dreams/{dreamId}/assistant/section-check` | `{ "surface", "section", "itemRef" }` → `issues[]` (`kind`, `itemType`, `itemRef`, `itemTitle`, `problem`, `fix`) from the rule-based plan check for that section, and `canPropose`. Never uses AI |
| POST | `/api/ai/plan/dreams/{dreamId}/assistant/proposals?language=en` | Same body → `changes[]`, `note`, `requestId` (feature `PLAN_ASSISTANT`, rated and counted like other plan answers). A change has `kind`: `EDIT` (`itemRef`, `itemTitle`, `field` `TITLE\|SUCCESS\|WHY\|DATE\|OWNER`, `value`), `ADD_STEP` or `ADD_TASK` (`parentRef`, `parentTitle`, `title`, `owner`, `date`, null when it broke a date limit) or `ADD_RISK` (`title`, `obstacleType`, `severity`, `solution`, `parentRef` of a step; V17 BL-FR-38 drops risks on the dream or a goal); and `reason`. Up to 5. Changes outside the section, to items already in the plan (Build my plan), or with a date past the parent's are dropped. 400 for a section that only explains (`PEOPLE`, `MILESTONES`, `WHOLE`). Saves nothing |
| POST | `/api/ai/plan/dreams/{dreamId}/assistant/apply` | Plan page only: one change as the participant left it, plus `requestId` and `edited` → 201 `itemType`, `id`. Saved through the normal dream, goal, step and obstacle rules (a new step needs a date; V17: `ADD_RISK` needs a `step:` parent, else 400 "Choose the step this risk holds up."). Every ref must be in this dream's plan; others answer 404. `ADD_TASK` answers 400 (tasks are changed in Build my plan) |

In Build my plan, cards are applied to the draft in the browser and counted with `POST /api/ai/plan/requests/{id}/outcome`.

### V15: page assistant (Phase 1)

Helps with one area of the Modules list (`page` `MODULES`), a module (`MODULE`, `itemId` = module number), the Assessment (`ASSESSMENT`), Obstacles (`OBSTACLES`), Communication (`COMMUNICATION`) or Work Style (`WORK_STYLE`) page. `area` names the part of the page, for example `page`, `list`, `item`, `form`, `message`, `field:hook`, `statement:fearScore`, `result`, `question:3` or `exercise`. `itemId` is the open obstacle or message; another user's answers 404, before AI is checked. `form` is the unsaved form as `{ "field": "text" }` (up to 60 fields), sent as data and never stored. What goes to Claude follows BRD 15 section B: never partner names or contacts on the Obstacles page, only a partner's name and role on the Communication page, never the obstacle's private reaction note, and the subjects, dates and statuses (never bodies) of earlier messages to the same partner.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/ai/chat` and `/api/ai/chat/stream` | Add `"assistantPage"`, `"area"`, optional `"itemId"` and `"form"` to send the message to the page assistant. Usage is logged as `PAGE_ASSISTANT_CHAT`. A new conversation is tagged `PAGE:{page}` or `PAGE:{page}:{itemId}`. The Assessment and Work Style pages carry their answer guards (never suggest a score or pick a quiz answer) |
| GET | `/api/ai/conversations?section=PAGE:OBSTACLES:12` | The page assistant's conversations for that page and item, newest first |
| POST | `/api/ai/pages/assistant/check` | `{ "page", "area", "itemId", "form" }` → `canPropose` and `issues[]` (`field`, `problem`, `fix`). Rule checks only, never AI: obstacles without a description, root cause or solution; messages with no request, no benefit to the partner, no call to action, or a body over 250 words; empty module exercise fields. `canPropose` is false on the Modules list, Assessment and Work Style |
| POST | `/api/ai/pages/assistant/proposals?language=en` | Same body → `changes[]` (`field`, `value`, `reason`), `note`, `requestId` (feature `PAGE_ASSISTANT`), `sources`. Only the page's own form fields are kept: obstacle `title`, `description`, `obstacleType`, `severity`, `rootCause`, `solution`, `creativeAlternatives`; the message text fields and `status`; a module's `row{n}.{fieldKey}` (n 0 to 2, ratings 1 to 5). Values outside an enum, unknown fields and empty values are dropped; at most two versions of one field and five changes. With `area` `field:{name}`, only that field. Saves nothing |
| POST | `/api/ai/pages/assistant/requests/{id}/outcome` | `{ "added", "edited" }` → 204. Cards applied as suggested or after editing; the rest count as dismissed. Ratings use `PUT /api/ai/plan/requests/{id}/rating` |
| GET | `/api/ai/pages/metrics?days=30` | Admin only. Per V15 feature (AH-FR-55): `requests`, `suggestedItems`, `appliedItems`, `editedItems`, `dismissedItems`, `appliedRate`, `ratings`, `thumbsUpRate`, `costUsd`, `averageCostUsd`; and `baselines` for AHBO-01 (next module within 7 days), AHBO-03 (open obstacles with a root cause, solution or task) and AHBO-04 (drafts, sent, follow-ups past their date) |

The page assistant and helpers use the simple-task model (`planModel`) when the admin has set one (AH-NFR-02).

### V15: obstacle helpers (Phase 2)

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/ai/obstacles/help?language=en` | `{ "mode", "obstacleId", "form", "answers" }`. Modes: `CLASSIFY` (cards for `obstacleType` and `severity`), `ROOT_CAUSE` (with up to three `answers` `{ question, answer }`: returns the next `question`, or a `rootCause` card; after three answers always the card), `SOLUTIONS` (up to three cards for `solution` or `creativeAlternatives`, each "idea First step: ..."), `NEXT_TASK` (`task`: `title`, `description`, `owner` always `Me`, `dueDate` between today and the linked step's date or null, `priority`, `stepId`, `stepTitle`, `latestDate`; the step comes from the form's or saved `relatedStepId`, else the linked task's step) and `PRIORITISE` (`ranking` in the rule order below, with a `reason` on up to the top three). Reads the obstacle exactly as the page assistant does: never partner names or contacts, never the private reaction note; resolved obstacles of the same type are included (AH-FR-38). Another user's obstacle or linked record answers 404 before AI is checked; 400 with no obstacle and no form. Logged as `OBSTACLE_HELP`; cards are counted with `POST /api/ai/pages/assistant/requests/{id}/outcome`. Saves nothing and never changes an obstacle's status |
| GET | `/api/obstacles/partner-matches?obstacleType=KNOWLEDGE` | No AI. `suggestedSupportType` (the CLAUDE.md partner rule; `OTHER` for partner, system and other gaps) and up to five of the participant's own partners, To Contact to Waiting, whose support type or role fits: `id`, `name`, `role`, `supportType`, `status` |
| GET | `/api/obstacles/helper-matches?obstacleType=KNOWLEDGE&obstacleId=&title=` | No AI. V133: up to ten of the participant's active helpers that fit the obstacle, best first, each with `id`, `code`, `name`, `kind`, `category`, `sameCategory`, `openObstacles`, `named` and `matchedOn` (the shared codes or words); and `partners` as below that stand for no helper yet. Helpers already on the obstacle are left out. `title` is used only without an `obstacleId` |
| GET | `/api/obstacles/helper-fits` | No AI. V133: `obstacleId`, `fits` for each Open or In Progress obstacle with no helper and at least one that fits, by the same rule |
| GET | `/api/obstacles/priority` | No AI. Open and In Progress obstacles: severity first, then Blocked tasks they hold up (V17: for an obstacle on a task or step, only that task or the tasks under that step; for an unplaced one, the goal or dream it names), then days open, then placed before unplaced (BL-FR-10). `id`, `title`, `severity`, `blockedTasks`, `daysOpen`, `reason` (null) |
| GET | `/api/tasks/blocked-without-obstacle` | No AI. Blocked tasks with a blocker reason that no unarchived obstacle names: `id`, `code`, `title`, `blockerReason`, `stepId`, `stepTitle`, `goalId`, `dreamId` |

### V15: Communication helpers (Phase 3)

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/ai/communication/help?language=en` | `{ "mode", "messageId", "form", "intent", "tone" }`. Modes: `FILL` (needs `intent`, one sentence up to 300 characters: cards only for structured fields that are empty; never the body or status; `MESSAGE_FIELD_HELP`), `CHECK` (`issues[]`: `problem` and an optional `fix` card for one text field; `MESSAGE_CHECK`), `TONE` (needs `tone` `SHORTER`, `WARMER`, `FORMAL`, `KHMER` or `ENGLISH`: one `messageBody` card; `KHMER` and `ENGLISH` answer in that language; `MESSAGE_BODY`), `BODY` (the body rebuilt from the fields only, one `messageBody` card; `MESSAGE_BODY`), `OBJECTIONS` (one `objectionsAndAnswers` card; `MESSAGE_OBJECTIONS`), `FOLLOW_UP` and `THANK_YOU` (need a saved `messageId`: `message` with `partnerId`, `subject`, `request` (empty for a thank-you), `messageBody` and the same linked dream, goal and task, for a new message; `FOLLOW_UP_DRAFT`, `THANK_YOU_DRAFT`), `MEETING_PREP` (`task`: `title` "Meet {partner role}", never the name, `description` with the outcome, three questions, what to bring and the closing ask, `owner` `Me`) and `PRIORITISE` (`ranking` in the draft order below, with a `reason` on up to the top three). Reads the message exactly as the page assistant does. Another user's message, partner or linked record answers 404 before AI is checked. Saves and sends nothing, and never changes a status or follow-up date |
| GET | `/api/communication-messages/follow-up-due` | No AI. Sent or Followed Up messages whose follow-up date has passed, longest overdue first: `id`, `subject`, `request`, `status`, `followUpDate`, `partnerId`, `partnerName`, `daysOverdue` |
| GET | `/api/communication-messages/draft-priority` | No AI. Draft messages: a Blocked linked task first, then the linked task's due date (none last), then days waiting. `id`, `subject`, `partnerName`, `taskDueDate`, `taskBlocked`, `daysWaiting`, `reason` (null) |

Help with one message field through the page assistant (`area` `field:{name}`) is logged as `MESSAGE_FIELD_HELP`. Without AI, the follow-up and thank-you open the program's templates, and Rebuild message uses Generate message.

### V15: Modules helpers (Phase 4)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/modules/next?language=en` | No AI. `moduleNumber`, `title`, `reason`, `rule`, `source` `RULE`, `requestId` null. `rule` is `LOW_CHAIN` (the latest assessment scored a barrier 1 or 2 and its module (settling 1, fear 2, criticism 3, vision 4, knowing how 5, resources 6) is open; the lowest score first), `PROGRAM_ORDER` (the first open module) or `ALL_DONE` (every open module is done; number and title null) |
| POST | `/api/ai/modules/next?language=en` | Claude picks one open (unlocked, not completed) module with a two-sentence reason from the participant's own data (`source` `AI`, `rule` `AI`). A pick outside the open modules, or with no reason, returns the rule answer with `source` `RULE`. `requestId` for rating; logged as `MODULE_NEXT`. Modules unlock one at a time, so there is usually one open module |
| GET | `/api/modules/journey?language=en` | No AI. `done`, `total`, `stages[]` (`stage`, `done`, `total`, in program order), `assessments` (how many takes), `chains[]` (`key`, `label`, `first`, `latest`; empty with no assessment) and `nextStage` (the first stage not finished, or null) |
| POST | `/api/ai/modules/{number}/help` | V15 adds modes and fields. `answers` (up to three `{ question, answer }` from Help me start) are used by `DRAFT` and `REFINE` and never saved. `EXPLAIN` returns `explanation`, `whyItMatters` and an `example` about a made-up person. `REFINE` needs rows in the form and `refine` (`SHORTER`, `SPECIFIC`, `MY_WORDS`, `ANOTHER`) or a `note` (up to 300 characters); rows listed in `keepRows` (0 to 2) come back exactly as sent. `CHECK` returns `checks[]` (`row` from 0, `field`, `tip`) for fields that are empty or too short. `REFINE` and `CHECK` answer 400 for a module done on another page. Nothing is saved or unlocked |

### V15: Assessment and Work Style helpers (Phase 5)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/chain-assessments` | Adds `retakeAfterModule`: true when the latest take is 28 days old or more and a module was completed after it (AH-FR-28). No AI |
| POST | `/api/ai/assessment/explain?language=en` | Adds `lowChains[]` (`key`, `label`, `score`, `note`) for each barrier scored 1 or 2 (other keys are dropped) and `trend` across every take (null with one take). Describes scores, never the person (AH-FR-25, AH-FR-30) |
| POST | `/api/ai/assessment/practice?language=en` | `requestId`, `practices[]` (`chainKey`, `label`, `score`, `practice`, `habit`) for each barrier scored 3 or less, each tied to the program's app action for that barrier; other keys dropped. No AI request when none is 3 or less; 400 with no assessment. `ASSESSMENT_PRACTICE` |
| POST | `/api/ai/assessment/what-changed?language=en` | `requestId`, `summary`, `modulesBetween[]` (titles of modules completed after the previous take, up to the latest). 400 with fewer than two takes. `ASSESSMENT_EXPLAIN` |
| PUT | `/api/work-style-profile/ai-use` | `{ "enabled": true }` → the profile, with `aiUseWorkStyle`. Off by default (migration V73). While on, the step and task builders, next step, module help, the assessment practice and message adaptation get the dominant and secondary style only; while off, none of them gets the style (AH-FR-76) |
| GET | `/api/work-style-profile/partner-balance` | No AI. `dominant`, `complementary` (FR-49.4), `counts` per style, `noStyle`, `missing` (complementary styles no active partner has) and `partners[]` (`id`, `name`, `role`, `supportType`, `workStyleType`, `primaryMotivator`) |
| POST | `/api/ai/work-style/help?language=en` | `{ "mode", "partnerId", "partnerNotes" }`. `EXPLAIN` (`text`, from the pole counts; `WORK_STYLE_EXPLAIN`), `BALANCE` (`text`, why a missing complementary style would help; `WORK_STYLE_EXPLAIN`), `TIPS` (up to three `practices[]` with `text`, `action` `UNDATED_STEPS`, `STEPS`, `TASKS`, `PARTNERS`, `TODAY` or `PLAN` (null otherwise) and `habit`; `WORK_STYLE_TIPS`), `PARTNER` (needs a partner with a style: two or three `tips[]`; the partner's style estimate, role and support type only, and `partnerNotes` for this request only; `WORK_STYLE_PARTNER`). 400 before the quiz is taken; another user's partner answers 404 |
| POST | `/api/ai/communication/help` | Adds mode `ADAPT` (AH-FR-59): cards for `hook`, `benefitToPartner` and `callToAction` only, fitted to the partner's work style and primary motivator (category values only; never email, phone or notes). 400 when the partner has neither. `MESSAGE_ADAPT` |

The page assistant on Work Style also accepts `area` `partner:{id}` and reads that partner's style estimate, role and support type, never the name. Pre-filled links: `/today?habit=` fills the new-habit box; `/partners?edit={id}&workStyleType=` opens that partner's form with the estimate filled in.

### V15: sensitive helpers and page switches (Phase 6)

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/ai/obstacles/help` | Adds mode `CONFLICT` (AH-FR-40): cards for `criticismSubstance`, `conflictOtherPerspective` and `conflictNextAction` only. The private reaction (`conflictPrivateNote` in `form`) is sent only with `"includePrivateNote": true`, for that request. Crisis wording in the conflict or criticism text returns `mode` `CRISIS` with the safety response in `note`, raises the coach alert, logs `CRISIS_HANDLED` and never calls Claude |
| POST | `/api/ai/communication/help` | Adds mode `REPLY` (AH-FR-51): needs `reply` (up to 4000 characters), wrapped as data. Returns `note` (two-sentence summary), `reading` (`kind` `YES`, `NO`, `QUESTION` or `LATER`, and `nextAction`), a `status` card (`REPLIED` or `CLOSED` only) and a reply draft in `message`. The reply is never stored or logged. `REPLY_HELP` |
| PUT | `/api/admin/ai-settings` | Adds `pagesOff` (AH-FR-57): page keys where the page assistant and helpers are off for everyone. Left out keeps the list |
| POST, PUT | `/api/admin/cohorts`, `/api/admin/cohorts/{id}` | Adds `aiPagesOff`: the same, for one cohort. Left out keeps it |
| GET | `/api/ai/status` | Adds `pagesOff`: the pages off for this person (everyone's list plus their cohort's). Every V15 AI endpoint on such a page answers 400 "AI help is switched off on this page. The program's own help still works."; the rule checks and lists still work |

Program help text (guiding questions, statement explanations, the field guide, templates, practices and tips) goes through
the interface text, so admins can change it in English and Khmer on **Interface text** (AH-FR-58). The Khmer drafts for
review are in `docs/km-review-v15.csv` (`node frontend/scripts/export-km-review.mjs V15`). The quality test set is
`backend/src/test/resources/page-assistant-eval/cases.json`; run it with
`PAGE_EVAL_ANTHROPIC_KEY=sk-ant-... mvn test -Dtest=PageAssistantEvalRunTests` (writes `target/page-assistant-eval.md`).

Pre-filled forms opened from an obstacle (nothing is saved until the participant saves there): `/tasks?create=task&parent=&title=&description=&owner=&dueDate=&priority=`, `/partners?create=partner&supportType=&status=TO_CONTACT`, `/communication?create=message&partnerId=&audience=&purpose=&problem=&request=`.

### V11: session limit, finished plans, arranging (Phase 8)

- **Session limit (PB-NFR-03).** While a live draft exists for a dream, it allows 15 AI requests: goal, step and task suggestions (saved or draft), clarify, helpers and risks, draft fixes, plan assistant proposals and chat with `surface` `BUILDER`, and the AI part of both plan checks. Past the limit these answer 429 "This plan session has used its 15 AI requests. ..."; the plan check and draft check return their rule issues with `aiChecked` false. A crisis chat message is still answered. `PUT` and `GET /api/ai/plan/drafts/{dreamId}` return `aiRequestsUsed` and `aiRequestLimit`. Adding or discarding the draft ends the session.
- **Finished plans (PB-FR-36).** Every AI request counted in a session carries the session's key. `POST /api/ai/plan/drafts/{dreamId}/add` records the session's exact requests and cost. `GET /api/admin/ai/plan-metrics` adds `finishedPlans`, `requestsPerFinishedPlan` and `costPerFinishedPlan` (null when there are none), and each feature adds its own `requestsPerFinishedPlan` and `costPerFinishedPlan`. `PLAN_ASSISTANT_CHAT` is listed with the plan features.
- Reordering, merging and splitting (PB-FR-22) happen in the draft in the browser; no endpoint changes.

### V9: daily use (Phase 6)

All need AI consent and count toward the daily limit. Suggestions only.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/ai/daily/next-step?minutes=30&language=en` | `minutes` 5 to 480. `picks[]` (`itemType` STEP or TASK, `itemId`, `title`, `dueDate`, `reason`, `minutes`), best first, and a `note`. Empty with a note, and no AI call, when nothing is open |
| POST | `/api/ai/daily/weekly-review-draft?language=en` | `summary`, `completedTasks`, `delayedTasks`, `blockedTasks`, `lessonsLearned`, `nextActions` |
| POST | `/api/ai/daily/pitch-feedback` | `{ "audience": "PARTNER" \| "BUYER" \| "SPONSOR", "pitch", "language" }` → `reaction`, `clarity`, `benefit`, `ask` (1 to 5), `improvedPitch`, `tip` |
| POST | `/api/ai/daily/outreach-draft` | `{ "partnerId", "relatedDreamId", "purpose", "request", "language" }` → `subject`, `message`. Uses the partner's name, role and organisation, never email or phone |
| POST | `/api/ai/daily/goals/{goalId}/resource-ideas?language=en` | `resources[]` (`kind`, `name`, `why`, `checkBeforeUse`), without links |

`PUT /api/admin/ai-settings` also takes `aiReminders` (AI encouragement in reminder emails); the response returns it.

### V9: module help (Phase 7)

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/ai/modules/{number}/help` | `{ "mode": "START" \| "DRAFT" \| "FEEDBACK", "rows": [...], "language" }`. START → `questions` (up to 3) and `example`; DRAFT → `rows` keyed by the module's fields (forms only; rating fields blank); FEEDBACK → `feedback` and `improvements` (needs typed rows). 400 for a locked module. Nothing is saved |
| POST | `/api/ai/assessment/explain?language=en` | `explanation`, `focusModule`, `focusTitle`, `reason`. 400 before the first assessment |

### V9: coach co-pilot (Phase 8)

Coach only, for participants of the coach's own active cohorts (404 otherwise). Participant summaries and drafts need that participant's AI consent (400 otherwise). These requests do not count toward the coach's daily limit.

| Method | Path | Notes |
| --- | --- | --- |
| GET, POST | `/api/coach/participants/{id}/ai-summary?language=en` | GET: this week's saved summary or 204 (no AI call). POST: make it again. `progress`, `mood` (null unless journals are shared), `risks`, `suggestedAction`, `riskSignals[]`, `accurate` |
| POST | `/api/coach/participants/{id}/feedback-draft` | `{ "targetType": "GENERAL" \| "DREAM" \| "GOAL" \| "STEP", "targetId", "language" }` → `message`. Nothing is sent |
| GET, POST | `/api/coach/cohorts/{cohortId}/ai-summary?language=en` | `overview`, `commonBlockers`, `strugglingModules`, `suggestedActions`; consenting participants only, no names |
| PUT | `/api/coach/ai-summaries/{id}/rating` | `{ "accurate": true, "note" }` (AC-16) |

`GET /api/coach/participants` rows add `riskReasons[]` and `aiConsent`.

### V9: admin AI (Phase 9)

Admin only.

| Method | Path | Notes |
| --- | --- | --- |
| GET, POST | `/api/admin/ai/resources` | Approved resources: `{ "kind", "name", "url", "description", "active" }`; `url` must start with http:// or https:// |
| PUT, DELETE | `/api/admin/ai/resources/{id}` | Update or remove one |
| POST | `/api/admin/ai/modules/{number}/draft` | `{ "instruction" }` → `title`, `summary`, `guidance`, `exerciseInstructions`, `examples`, `quiz[]`. Nothing is saved |
| POST | `/api/admin/ai/translate` | `{ "texts": [...], "targetLanguage": "km" }` (up to 40 texts, 20,000 characters) → `translations[]`, same order, null where a draft was dropped |

`PUT /api/admin/cohorts/{id}` also takes `aiEnabled` (left out keeps it); cohorts return `aiEnabled`. `PUT /api/admin/ai-settings` also takes `coachingGuidelines` (blank removes them). Resource ideas now return `url` for approved resources only.

### V9: plan sharing (v0.1 FR-10)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/plan-shares?dreamId=12` | The signed-in person's share links, newest first; `dreamId` is optional. `token` is always null here |
| POST | `/api/plan-shares` | `{ "dreamId", "partnerId", "message", "expiresInDays": 1-365 }` (default 90). The answer holds `token` once; only its SHA-256 is stored. The link is `/shared/{token}` |
| POST | `/api/plan-shares/{id}/revoke` | Stops the link at once |
| GET | `/api/shared-plans/{token}` | **Public.** One dream's title, description, success definition, target date, progress, goals and steps, the owner's first name and the ask. No journals, tasks, step owners or contact details. A stopped, expired or unknown link, or an archived dream, answers 404 |

## Users (V23, needs "View users")

Account details only; no plan data (D-23-3). A caller without the permission gets 403.

```text
GET /api/admin/users?q=&role=&status=&cohortId=&twoFactor=&sort=&page=0&size=25
GET /api/admin/users/{id}
```

- `q`: part of the name or email, case-insensitive, matched literally.
- `role`: `USER`, `COACH`, `ADMIN`; `status`: `ACTIVE`, `DISABLED`; `twoFactor`: `ON`, `DUE`, `OFF`.
- `sort`: `joined` (newest first, default), `name`, `lastSignIn` (most recent first, never-signed-in last).
- `size`: 10, 25, 50 or 100 (anything else gives 25). An unknown role, status, two-step value or sort is 400.

The list answers `{ items, page, size, totalElements, hasNext, totalAccounts, activeAccounts, blockedAccounts,
countsByRole }`; each item has `id, fullName, email, role, roleName, status, cohortId, cohortName, twoFactor,
twoFactorDueAt, joinedAt, lastSignInAt`. The detail answers `{ account, createdBy, roleChangedAt, roleChangedBy,
blockedAt, blockedBy, recordCounts: { visionAreas, dreams, goals, steps, tasks }, recentEvents }` with the last 20
security events by or about the account.

### Changing a role, blocking and unblocking (needs "Manage users")

```text
PUT  /api/admin/users/{id}/role     { role, reason, cohortChanges?: [{ cohortId, newCoachId | null }] }
POST /api/admin/users/{id}/block    { reason }
POST /api/admin/users/{id}/unblock  { reason }
```

Each needs a reason of 10 to 300 characters and a fresh "Verify it's you" code in `X-Step-Up` (`ADMIN_ROLE_CHANGE` or
`ADMIN_USER_BLOCK`), and answers the account detail as it is afterwards. Refusals: your own account 403; an account or
role with permissions you do not hold 403 (only an Admin acts on Admins or gives the Admin role); the last active admin
409; demoting a coach of active cohorts without a choice for each cohort 409 (the message names them); already blocked
or not blocked 409; 30 changes per person per 10 minutes 429. Blocking ends every session of the account; signing in
with the right password then answers 403 "This account is blocked. Contact your program admin.", and the account's
share links stop opening until it is unblocked.

### Add user, edit, invitation, password reset, delete (phase 5)

```text
POST   /api/admin/users                     { fullName, email, role?, cohortId? }     201, the new account's detail
PATCH  /api/admin/users/{id}                { fullName, cohortId | null }             the account's detail
POST   /api/admin/users/{id}/invitation     (no body)                                 204, a new link replaces the old
POST   /api/admin/users/{id}/password-reset (no body)                                 204, the normal 30-minute reset email
DELETE /api/admin/users/{id}                { confirmEmail, reason }                  204
```

Add user, edit, invitation and reset need *Manage users*; delete needs *Delete users*. The account gets no usable
password and a 7-day single-use invitation by email. `role` defaults to Participant and must be one the caller may
give; a privileged role needs a fresh `ADMIN_ROLE_CHANGE` code. Refusals: an email that already has an account 409
"This email already has an account."; email not set up (outside a local run) 409, nothing created; an archived cohort
400; resending after the person chose a password 409; resetting or resending for a blocked account 409. Delete works
only on a blocked account (409 otherwise), needs `confirmEmail` equal to the account email (400 otherwise), a reason of
10 to 300 characters and a fresh `ADMIN_USER_DELETE` code, and erases the account as self-deletion does. The detail
also answers `invitationPending`, `invitationExpiresAt` and `coachedCohorts` (`[{ id, name }]`: the cohorts that need
a new coach on a role change, or are left without one on delete). Cohorts (`/api/admin/cohorts`) answer
`coachBlocked` when the coach's account is blocked. Google sign-in on a blocked account returns
`#result=error&reason=blocked`.

Public, for the person invited (20 attempts per 15 minutes per network):

```text
POST /api/auth/invitation/check    { token }                            { fullName, email, expiresAt }
POST /api/auth/invitation/accept   { token, password, rememberMe? }     the normal sign-in answer
```

Both answer 410 for a used, replaced or expired link; accepting for a blocked account answers 403. Signing in with
Google on the invited address also completes the invitation.

## Roles and permissions (V23)

```text
GET    /api/admin/permissions                 the catalogue: key, group, label, description, adminOnly, always
GET    /api/admin/roles                       key, name, description, builtIn, editable, renameable, holders, privileged, permissions
POST   /api/admin/roles                       { name, description, permissions: [keys], reason }
PUT    /api/admin/roles/{key}                 { name, description, permissions, reason, cohortChanges? }
DELETE /api/admin/roles/{key}                 { moveTo?, reason }
```

Reading needs *Manage roles* or *View users*; changes need *Manage roles* (the Admin role only), a reason of 10 to 300
characters and a fresh code (`ADMIN_ROLE_EDIT`). *Use own plan* is always added; *Manage users* brings *View users*,
*Delete users* brings *Manage users*, *Reset two-step sign-in* brings *View users*; *Manage roles* cannot be given
(400). Admin and Participant cannot be changed (409); Coach keeps its name (400) but its permissions can change.
Removing *Coach cohorts* while holders coach active cohorts needs `cohortChanges` for each (409 otherwise). A role
with holders is deleted only with `moveTo` (409 otherwise); built-in roles are never deleted (409). A custom role's
key is made from its name (for example `PROGRAM_ASSISTANT`) and never changes; `PUT /api/admin/users/{id}/role`
accepts it.

## Security access (V24)

```text
GET /api/auth/sign-in-methods            public: { password, google } — what the sign-in pages offer
GET /api/admin/security-access           { passwordSignIn, googleSignIn, twoFactorScope, googleAvailable, canChange,
                                           updatedAt, updatedBy, password: { accounts, onlyWay, openSessions }, google: {…} }
PUT /api/admin/security-access           { passwordSignIn, googleSignIn, twoFactorScope?, reason }
```

Reading needs *Manage roles* or *View security log* (`canChange` is true only with *Manage roles*); changing needs
*Manage roles* (the Admin role only), a reason of 10 to 300 characters and a fresh code (`ADMIN_SECURITY_ACCESS`).
Counts leave out Admins. `google` in the public answer is true only when Google is on here and set up on the server.
Refusals, all before the code is checked: nothing changed (400), both methods off (400), password off without Google
set up (409), anyone left with no way to sign in (409, with the count), *Everyone* with two-step sign-in turned off
on the server (409). Switching a method off ends non-Admin sessions opened with it. `twoFactorScope` is `PRIVILEGED`
or `EVERYONE`; *Everyone* gives each account without two-step sign-in a set-up date 14 days ahead, and `PRIVILEGED`
clears the dates of non-privileged accounts.

With a method off, sign-in answers 403 with "Password sign-in is turned off. Sign in with Google.", "Sign-up with a
password is turned off. Sign up with Google." or "Google sign-in is turned off. Sign in with your password.", and a
refused Google sign-in returns to the app with `reason=google-off`. Admins are never refused.

## Claude connector (V72)

VMS is an OAuth 2.1 authorization server and an MCP server, so a person can add it to claude.ai as a custom
connector. These paths sit at the backend's root, not under `/api`, because OAuth and MCP clients look for them
there. They are hidden from Swagger and answer errors in the OAuth or JSON-RPC shape.

```text
GET  /.well-known/oauth-protected-resource[/mcp]    RFC 9728: resource, authorization_servers, scopes_supported
GET  /.well-known/oauth-authorization-server[/mcp]  RFC 8414: issuer, endpoints, S256 only, code + refresh_token
POST /oauth/register      RFC 7591 (JSON). Only Claude's redirect addresses; 201 { client_id, client_secret?, … }
GET  /oauth/authorize     response_type=code, client_id, redirect_uri, scope, state, code_challenge (S256),
                          resource → 302 to the app's /connect?request=<key> consent page
POST /oauth/token         form: grant_type=authorization_code (code, redirect_uri, code_verifier)
                          or refresh_token (refresh_token); client auth by Basic header or form fields
                          → { access_token, token_type: "Bearer", expires_in, refresh_token, scope }, no-store
POST /oauth/revoke        RFC 7009 (form: token); always 200
POST /mcp                 JSON-RPC 2.0 (Streamable HTTP, no sessions): initialize, ping, tools/list,
                          tools/call; notifications answer 202. Needs a connector access token
GET|DELETE /mcp           405 (no server stream)
```

Access tokens last 1 hour and refresh tokens 30 days. Both are random 256-bit values stored only as SHA-256 hashes.
Refresh tokens rotate; using a code or refresh token a second time revokes the whole connection. A request to `/mcp`
without a valid token answers 401 with
`WWW-Authenticate: Bearer resource_metadata="<issuer>/.well-known/oauth-protected-resource"`. An `Origin` that is
not claude.ai, claude.com, the frontend or the issuer answers 403. Calls are limited to 60 a minute and 2,000 a day
per person.

**Scopes.** `plan.read` is always granted. `plan.write` is granted only when the person leaves it ticked; it is
unticked by default (Q-72-03). Without it, write tools are left out of `tools/list` and refused in `tools/call`.

**Tools.** Read: `get_today`, `list_dreams`, `get_plan`, `find_items`, `list_blocked`, `list_late`, `get_item`,
`list_helpers_and_partners`. Write: `add_goal`, `add_step` (up to 20), `add_task`, `update_task`, `update_step_status`,
`add_obstacle`, `add_to_today`. Writes go through the same services and rules as the app (a Blocked task needs a
reason, Today holds at most 3). Each write is recorded in `connector_changes`. Lists stop at 50 items.

**V72.1: full edit (BRD V72.1.0).** A third scope, `plan.archive`, is granted only together with `plan.write` and
only when the person ticks it. Tools added:

| Scope | Tools |
|---|---|
| `plan.write` | `add_vision_area`, `update_vision_area`, `add_dream`, `update_dream` (also `current`), `update_goal` (`confirm_override` for Completed), `update_step`, `set_progress` (a number, or `null` to go back to Auto), `reorder`, `move_item` |
| `plan.write` | `preview_plan_changes` (up to 100 changes; saves nothing, answers `preview_id`, the before and after of each change, `would_be_refused` and parent-child `warnings`), `apply_plan_changes` (`preview_id`; all or nothing; refused when the preview is older than 30 minutes, was already applied, or an item changed since), `shift_dates` (±3,650 days, answers a preview) |
| `plan.write` | `update_obstacle`, `add_helper`, `update_helper`, `link_helper` (link, change the help status or note, or unlink; at most 10 per obstacle), `add_partner`, `update_partner`, `draft_message`, `update_message`, `mark_message_sent`, `add_review`, `update_review`, `add_progress_note` |
| `plan.write` | `undo_change` (`change_id`) |
| `plan.read` | `list_date_problems`, `list_my_changes` (the last 7 days, up to 50, each with `can_undo`) |
| `plan.archive` | `archive_item` (shows what else is affected first and needs `confirmed: true`; at most 20 an hour), `restore_item` |

`add_goal`, `add_step`, `add_task`, `update_task` and every dream, goal and step tool take `start_date`
(`YYYY-MM-DD`). A start after the target or due date is refused. An update changes only the fields sent; the answer
lists each changed field with its before and after value. Status `ARCHIVED` is refused in the update tools: use
`archive_item`.

`add_task`, `update_task` and each task row of `preview_plan_changes` (an existing task or `add_task_to`) take
`energy`: `CHARGE`, `NEUTRAL` or `DRAIN`, the task's energy demand that the dashboard's Energy budget counts
(FR-34.1). On a dream, goal or step row it is refused. Every task in an answer (`get_item`, `get_today`, `get_plan`,
`add_task`, …) shows its `energy`; an empty one reads as `NEUTRAL`, as on the dashboard.

**Undo.** Each change stores the fields it changed with their before and after values (`before_values`,
`after_values`) and, for an applied preview, `batch_id`. A change can be undone for 7 days, and only while no later
change touched the same item (otherwise the answer names that change). A batch is undone as a whole. Undoing an
"added" change archives the new item; undoing an archive restores it. Putting an item on Today is not undone here:
take it off Today in the app. Changes older than 90 days and previews that expired more than a day ago are deleted
each night (`app.connector.cleanup-cron`, default `0 5 4 * * *`).

**V73: Claude can use all of VMS (BRD V73.0.0).** The V72.1 tools stay as they are (D-73-02). Every other kind of
record is served by a **record catalogue** and a few kind-based tools (D-73-01), so the tool list stays under 55
(54 with every permission).

| Scope | Tools |
|---|---|
| `plan.read` | `describe_kinds` (no `kind`: one short line per kind, under 8 KB in all; with `kind`: its fields with type, allowed values and "required", its views and its action inputs), `list_records` (`kind`, `parent`, `status`, `include_archived`, `limit` ≤ 50), `get_record` (`kind`, `id` or code, optional `view`) |
| `plan.read` | `get_insight` (`view`: `catch_up`, `dashboard`, `progress`, `insights`, `streamline_results`, `management_report`, `work_style`, `partner_balance`, `weekly_summary`, `monthly_summary`, `growth_dashboard`, `plan_status`, `profile_assessment`, `chain_full_check`, `chain_plans`, `learning_journey`, `next_module`; the two summaries also need `reflections`) |
| `plan.read` | `export_file` (`what`: `workbook`, or `report` with `report` and `format` `pdf`/`excel`): answers a one-time download link |
| `plan.write` | `add_record`, `update_record` (`kind`, `parent`, `fields`; unknown or read-only fields are refused by name; an update answers before and after values), `run_action` (`kind`, `id`, `action`, `inputs`), `set_today` (the full ordered Focus, up to 3; an empty list clears it), `close_day` |
| `reflections` | `add_record`, `update_record` and `list_records`/`get_record` for the reflection kinds, and the private parts of `close_day` (`applied`, `lesson`, `what_happened`, `grateful_for`). Can be granted without `plan.write` |
| `plan.archive` | `archive_item` and `restore_item` also take `record_kind` with `id` (or `item`) for a catalogue kind that can be archived |

**Kinds.** Day: `week_plan`, `due_review`, `review_rhythm`, `follow_up`, `follow_up_due`, `coach_comment` (read and
`mark_read`). Task: `checklist`, `repeat_rule`, `contact_log`, `blocked_without_obstacle` (action `mark_blocked`, V28).
Dream: `milestone`, `habit` (`check`, `uncheck`), `synergy_link`, `plan_status` (`nothing_needed`,
`clear_nothing_needed`), `inner_blocker`, `inner_checkin`, `strengths`, `ideal_partner`. Guided: `streamline_review`
(`start`, `update_item`, `delete_item`, `restore_item`, `set_target`, `complete_stage`, `not_needed`, `abandon`,
`cancel`), `self_assessment`, `chain_assessment`, `saved_report` (`write_commentary`, `finalize`, `copy`),
`learning_module` (`complete`, `complete_action_step`). Reflections: `fear`, `gratitude`, `attitude_checkin`,
`daily_log`, `goal_gap` (`close`, `reopen`), `setback`, `character_entry`, `relationship_entry`. The V72.1 kinds
(dream, goal, step, task, obstacle, helper, partner, message, review, progress note) can be listed and read here but
are changed only with their V72.1 tools. Criticism entries and obstacle conflict notes are never served.

**Rules.** Every call runs through the app's owner-scoped services, so every app rule applies (Today holds 3, the
Streamline stages go in order, a final report stays final). A reflection kind needs the `reflections` scope **and**
AI turned on in Settings → AI; otherwise it answers with what to do and reads nothing. Each write is recorded in
`connector_changes` and can be undone for 7 days, except where the catalogue says it cannot (for example `finalize`,
or a stage completed). A reflection's text is never kept there, so a reflection edit is not undone (Q-73-02).

**Prompts** (`prompts/list`, `prompts/get`): `plan_my_day`, `close_my_day`, `weekly_review`, `monthly_review` and
`plan_12_months` (`dream`). Each says which tools to read first, which questions to ask, and to preview before saving.

**Download links.** `export_file` keeps the file on the server for 10 minutes. The link holds a random 256-bit
token stored only as SHA-256, bound to the person and the file. At most 10 files an hour per person. Expired links
are swept every 15 minutes (`app.connector.download-sweep-ms`).

```text
GET    /api/v1/connector/downloads/{token}       no sign-in: the file, once (XLSX or PDF); 404 when used, expired or unknown
GET    /api/v1/connector/coverage                (JWT) { plan: [..], records: [{ name, label, description, reflection,
                                                   canAdd, canChange, canArchive, actions }], notReachable: ["part: reason", ..] }
DELETE /api/v1/connector/grants/{id}/reflections (JWT) stop sharing reflections with one app; it keeps its other
                                                   scopes → the app; 404 for another person's connection
```

The signed-in person's side (JWT, under `/api/v1`):

```text
GET    /api/v1/connector/status                  { available, mcpUrl, apps: [{ id, appName, scopes, connectedAt,
                                                   lastUsedAt }], recentChanges: [...] }
GET    /api/v1/connector/requests/{key}          the consent page: { appName, scopes, redirectHost, expiresAt,
                                                   allowed, notAllowedReason }
POST   /api/v1/connector/requests/{key}/approve  { scopes } → { redirectUrl } (back to Claude with a code)
POST   /api/v1/connector/requests/{key}/deny     → { redirectUrl } (error=access_denied)
DELETE /api/v1/connector/grants/{id}             disconnect; 404 for another person's connection
POST   /api/v1/connector/changes/{id}/undo        V72.1: → { changes, items, batch }; 404 for another person's
                                                   change, 400 when it can no longer be undone (and why)
```

Since V72.1 each entry in `recentChanges` is `{ id, appName, tool, recordKind, recordId, recordCode, action,
changedAt, canUndo, undoneAt, batchId }`. Dreams, goals and steps carry `startDate` in requests and responses.

Admin (reading needs *Manage roles* or *View security log*; changing needs *Manage roles*):

```text
GET    /api/v1/admin/connector                     { mode: OFF|PILOT|ALL, mcpUrl, pilotUsers }
PUT    /api/v1/admin/connector/mode                { mode }
POST   /api/v1/admin/connector/pilot-users         { email }
DELETE /api/v1/admin/connector/pilot-users/{userId}
GET    /api/v1/admin/connector/clients             fixed clients made by an admin
POST   /api/v1/admin/connector/clients             { name, redirectUris } → 201, the secret shown once
POST   /api/v1/admin/connector/clients/{id}/disable
```

In Pilot mode only listed accounts and admins may connect (Q-72-04). Mode, pilot membership and the client are
checked on every call, so turning the connector off, removing someone from the pilot or disabling a client stops
those connections at once. They work again if the change is undone. Changing or resetting the password, turning
on two-step sign-in, an admin resetting it, being blocked and deleting the account end every connection for good.


**V74: connector gaps (BRD V74.0.0).** Still 54 tools; new reach goes into existing tools and MCP methods.

| Area | What changed |
|---|---|
| Scopes | `sharing` (only with `plan.write`, unticked) lets `run_action` `plan_share` / `create_link` make a share link. `criticism` (only with `reflections`, unticked) adds the `criticism_entry` kind. Without its parent scope each is dropped at approval. |
| Connected apps | `DELETE /api/v1/connector/grants/{id}/sharing` and `DELETE /api/v1/connector/grants/{id}/criticism` remove one scope from a live connection and answer the connection; another person's grant answers 404. |
| Coverage | `GET /api/v1/connector/coverage` adds `resources`, `prompts` and `growth` (one section per growth system; each row has `source`, `feature`, `reach` = change, read or out, `through`, `reason`). |
| `/mcp` methods | `resources/list`, `resources/templates/list`, `resources/read` (unknown URI: error `-32002`), `completion/complete` (up to 20 own codes for an argument named dream, goal, step, task or partner). `initialize` declares `resources` and `completions`. |
| Structured output | `get_today`, `get_plan`, `list_dreams`, `find_items`, `list_records`, `get_record` and `get_insight` list `outputSchema: {"type":"object"}` and answer `structuredContent` beside the text (a list is wrapped as `{"result": …}`). |
| Preview | `preview_plan_changes` takes up to 200 rows: `add_dream_to` (a VA- code), `ref` on a new item and `new:<ref>` as a later row's parent, and `add_record` {kind, parent, fields} for kinds marked bulk. A new item whose title already sits under the same parent is shown as `already_there` and skipped. |
| `get_insight` views | `check_item` (`id`, or `type: dream` and `draft`), `support_match` (`type` or an obstacle or blocked item `id`), `priorities`, `changes_since` (`since`: a date or `last_visit`), `calendar` (`from`, `to`, optional `dream`), `daily_routine`, `growth_settings`, `time_check`. |
| `export_file` | `calendar` (.ics) and `account` (`format` csv zip or pdf; needs `reflections`). |
| Messages and partners | `draft_message` takes `template` (standard, pitch, request) and answers `email_ready` (to, subject, body, mailto). Partners take `brings` and `i_offer`. |
| Steps | `update_step` takes `backup_path`, `switch_trigger` and `active_path` (not undoable). |
| New kinds | `daily_plan_parts`, `top_three`, `verse`, `monthly_check`, `profile_assessment`, `chain_full_check`, `chain_plan`, `passion_check`, `goal_gap` (plan scopes), `criticism_entry` (needs `criticism`), `today_preferences`, `issue_report`, `plan_share`, `vision_area`, `progress_note`. |

## Streamline review (V27)

A guided review that trims a goal or a step in five stages, in order: question,
delete, simplify, speed up, automate (BRD 27). Every endpoint is scoped to the
signed-in user; another user's review answers **404**.

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/streamline-reviews` | `{ goalId }` or `{ stepId }`, plus `origin`, `originRule` (V45), `boilItDown` (V82) | Starts a review; V82 (FR-82-08): `boilItDown: true` starts with the Boil it down stage, otherwise it is skipped as before; **400** if one is already open for it, or it has nothing open. V46 (FR-46-03): the refusal for an open review has `code: "STREAMLINE_REVIEW_OPEN"` and `openReviewId`. V45 (FR-45-01): `origin` is PLAN, RULE, AI_PICK, NUDGE, MONTHLY_REVIEW or OTHER (missing = OTHER); `originRule` (a candidate rule, e.g. MANY_STEPS) is kept only when `origin` is RULE |
| GET | `/api/streamline-reviews/preview?goalId=` or `?stepId=` | | V46 (FR-46-02, FR-46-03): what a review would cover; creates nothing. `{ anchorType, anchorId, anchorCode, anchorTitle, steps, tasks, estimatedHours, minutes, openReviewId, startable, reason }`. `minutes` is about 20 s per item plus 2 min per later stage, rounded to 5 (Q-46-2). `openReviewId` is set when one is already open. **404** for another user's goal or step; **400** without exactly one anchor. V82 (FR-82-10): also `size` (BIG, NEW, STUCK or SMALL; several may apply) and `sizeReasons` in words, e.g. "18 open items" |
| GET | `/api/streamline-reviews` | | Your reviews, newest first, with steps and tasks before and after. V46: cancelled reviews are left out; each item has `stageLeft`, the items still left in an open review's current stage |
| GET | `/api/streamline-reviews/candidates` | | Goals and steps worth streamlining (at most 5). V82 (FR-82-10): each carries `size`; the AI picks (`POST /ai-candidates`) carry it too |
| GET | `/api/streamline-reviews/{id}` | | The review, its items, stages and summary |
| GET | `/api/streamline-reviews/{id}/summary` | | The summary only |
| PUT | `/api/streamline-reviews/{id}/items/{itemId}` | `{ requirementOwner, requirementSource, partnerId, whyNeeded, verdict, ownerUnnamed, keep, keepReason, speedLevers, automation, delegatePartnerId }` | Each group of fields opens with its stage (1, 2, 4, 5); null leaves a field as it is. V45 (FR-45-06): `ownerUnnamed` marks a role or organisation owner; typing an owner clears it unless the same request sets it; SELF and NOT_SURE always clear it |
| PUT | `/api/streamline-reviews/{id}/items/bulk` | `{ itemIds, requirementOwner, requirementSource, whyNeeded, verdict, ownerUnnamed }` | Stage 1 answers for several items at once |
| POST | `/api/streamline-reviews/{id}/items/{itemId}/delete` | `{ confirmEmpty }` | Archives at once (a step takes its tasks with it). **400** if it would leave the goal or step with nothing open, unless `confirmEmpty` |
| POST | `/api/streamline-reviews/{id}/items/{itemId}/restore` | | Undo; counts as "brought back" |
| POST | `/api/streamline-reviews/{id}/items/{itemId}/merge` | `{ targetItemId, confirmEmpty }` | Same kind only; a step's open tasks move to the target |
| PUT | `/api/streamline-reviews/{id}/items/{itemId}/simplify` | `{ title, description, owner, estimatedHours, markSimple, note }` | Stage 3 |
| PUT | `/api/streamline-reviews/{id}/target` | `{ targetCycleDays }` | Stage 4 |
| POST | `/api/streamline-reviews/{id}/items/{itemId}/repeat` | `{ cadence }` | Stage 5; tasks only |
| POST | `/api/streamline-reviews/{id}/stages/{n}/complete` | | Current stage only. Stage 1 needs every item answered; stage 2 needs every unclear item decided. V46 (FR-46-20): a refusal for items left is counted on the review (`refused_completions`) |
| POST | `/api/streamline-reviews/{id}/stages/{n}/not-needed` | `{ reason }` | "Skip this stage" in the interface (V46). Reason of at least 10 characters, kept |
| POST | `/api/streamline-reviews/{id}/abandon` | | "Stop this review" in the interface (V46). Decisions already applied stay |
| POST | `/api/streamline-reviews/{id}/cancel` | | V46 (FR-46-04): only while nothing has been answered, decided or changed and no stage is done (**400** otherwise). Status becomes CANCELLED: kept, but left out of lists, counts and the export; the goal or step can be reviewed again at once. **404** for anyone else, coaches included |
| POST | `/api/streamline-reviews/{id}/stages/{n}/suggestions?language=en` | | AI suggestions for an open stage. Subject to AI consent, the daily limit (**429**) and the monthly cap (**503**); changes nothing |
| PUT | `/api/streamline-reviews/{id}/ground` | `{ realGoal, usualCost, costUnit }` | V82 (FR-82-02, FR-82-05): Boil it down's real goal and the usual cost. **400** for a cost without `costUnit` (MONEY or HOURS), or for a review started before V82 (`ground` is null there) |
| POST | `/api/streamline-reviews/{id}/ground/complete` | | V82 (FR-82-07): finishes Boil it down. **400** with what is missing (the real goal, at least 3 beliefs, at least one new answer); a refusal is counted like the other stages |
| POST | `/api/streamline-reviews/{id}/ground/not-needed` | `{ reason }` | V82 (FR-82-08): skips Boil it down, reason of at least 10 characters. A review started without `boilItDown: true` skips it at once |
| POST, PUT, DELETE | `/api/streamline-reviews/{id}/beliefs`, `/beliefs/{beliefId}` | `{ text, basis, limit, limitSource, ownerName, ownerUnnamed, itemId }` | V82 (FR-82-03, FR-82-04): at most 30. `basis` is CHECKED, INHERITED or NOT_SURE; it may be left out while drafting, but finishing needs a mark on every belief. A PERSON limit needs `ownerName` or `ownerUnnamed`; `limit: false` clears the source and owner. `itemId` must be an item of this review. DELETE archives; `POST /beliefs/{beliefId}/restore` brings it back; `PUT /beliefs/order` with `{ ids }` lists every active belief once |
| POST, PUT, DELETE | `/api/streamline-reviews/{id}/parts`, `/parts/{partId}` | `{ name, cost }` | V82 (FR-82-05): at most 12; the answer's `ground` carries `partsTotal`, `gap` and `sharePercent`. DELETE archives; `/restore` brings back |
| POST, PUT, DELETE | `/api/streamline-reviews/{id}/options`, `/options/{optionId}` | `{ text, nobodyUses }` | V82 (FR-82-06): new answers, at most 5. DELETE archives; `/restore` brings back |
| POST | `/api/streamline-reviews/{id}/options/{optionId}/test` | `{ dueDate, stepId }` | V82 (FR-82-06): "Test it small". A step's review gets a task on that step; a goal's review gets a task on `stepId` (a step of that goal) or, without it, a new step at the end of the goal. Once per answer |
| POST, GET | `/api/streamline-reviews/{id}/stages/0/suggestions` (POST asks, GET reads the saved set), `POST /stages/0/suggestions/dismiss` | | V82 (FR-82-15 to FR-82-18): stage 0 is Boil it down, open only while it is pending (**400** "Boil it down is not open in this review." otherwise). AI suggests beliefs to check (`action: BELIEF`, added as Not sure, linked to an item of the review when it names one) and parts (`action: PART`, without a cost). Names typed as who set a limit are sent to the model as "a person". `draft-all` starts at stage 0 while it is pending. Same consent and AI switch as the other stages |
| | Items | | V82 (FR-82-19): each item carries `fromGround`: true when finishing or skipping Boil it down marked it Not sure from a linked Inherited or Not sure belief. The Excel Streamline sheet gains Real Goal and New Options; a new sheet, Streamline Beliefs, lists each belief with its basis, limit source and linked item. The connector reads Boil it down but cannot change it |
| GET | `/api/coach/participants/{id}/streamline-reviews` and `/{reviewId}` | | A coach's read-only view |
| GET | `/api/v1/streamline-results` | | V45 (FR-45-03): `{ completed, withResult, pending, cut, broughtBack, netRemoved, hoursRemoved, faster, slower, same, noData }` for your completed reviews. A review 90 days past completion uses its fixed result; `pending` reviews use live figures and are never faster or slower. V82 (FR-82-21): also `optionsTried` (new answers tested small) and `testsFinished` |
| GET | `/api/v1/coach/participants/{id}/streamline-results` | | V45 (FR-45-04): the same for a participant; coach of the participant's active cohort only (**404** otherwise) |
| GET | `/api/v1/admin/streamline-report?days=90` | `days` 30, 90 or 365 (anything else = 90) | V45 (FR-45-05): needs **View Streamline report** (**403** otherwise). Counts only: `{ days, users, started, completed, abandoned, origins: [{key, users, count, completed, hidden}], stages: [...], resultsHidden, reviewsWithResult, netRemoved, hoursRemoved, faster, slower, noData, methodHidden, itemsQuestioned, itemsNamed, reviewsWithHint }`. Any group of fewer than 5 users has `hidden: true` and null counts (D-23-3). V82 (FR-82-23): also `groundHidden`, `reviewsWithGround`, `beliefsInherited`, `testsCreated`, `testsFinished`, null and hidden under 5 users |

V46: each stage in a review response gains `handled`, `total`, `required` (stages 1 and 2) and `left` (item ids still
to handle), from the same rule that decides whether the stage can be finished (NFR-46-04). Reviews gain
`cancellable` and `hasCompletedReview`. Choosing source SELF without an owner saves the user's full name as the owner
(FR-46-08); a later source other than SELF clears it. The report gains `cancelled`, `medianDaysToFinish` and
`refusedPerCompleted` (the last two null when fewer than 5 users completed a review); `started` and `abandoned` leave
cancelled reviews out. Status values now include CANCELLED.

Review and list responses gain `origin` (V45). Items gain `ownerUnnamed`. The summary's `nothingBroughtBack` is
replaced by `addBackHint` (V45, BR-45-05): true when items were cut and fewer than 1 in 10 came back.
A daily job (`app.streamline-results.cron`, default 03:17) fixes each completed review's result 90 days after
completion in `streamline_review_results` (V117); running it twice changes nothing.

Values: `requirementSource` SELF, PARTNER, MENTOR, COACH, ORGANISATION, NOT_SURE ·
`verdict` NEEDED, NOT_SURE, NOT_NEEDED · `decision` KEEP, DELETE, MERGE ·
`speedLevers` REMOVE_WAIT, UNBLOCK_FIRST, PARALLEL, BATCH, SHORTEN_LOOP, CLOSER_DATE ·
`automation` REPEAT, REMIND, DELEGATE, MANUAL · `cadence` DAILY, WEEKLY, MONTHLY.

### Repeating tasks and task history (V27)

| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/api/task-repeat-rules` | | Your rules. V45 (FR-45-10): there is no POST; a rule is made only in Streamline stage 5 (`/api/streamline-reviews/{id}/items/{itemId}/repeat`), and `POST /api/task-repeat-rules` answers **405** |
| PUT | `/api/task-repeat-rules/{id}` | `{ cadence, active }` | |
| DELETE | `/api/task-repeat-rules/{id}` | | Stops the rule; tasks it made stay |
| GET | `/api/tasks/{id}/history` | | Status changes, oldest first |
| POST | `/api/v1/follow-ups/{id}/answers` | `{answer: RESOLVED\|NOT_YET\|ADD_NEXT}` | BRD 44 (FR-30, NFR-07): records the answer to "Is it resolved?" in the audit trail. 204 |
| GET | `/api/v1/coach/participants/{id}/next-actions` | | BRD 44 (FR-34): `{followUps, obstaclesWithoutNextAction, partnersWithoutNextAction}`, read-only, coach of the participant's active cohort only |
| DELETE | `/api/v1/follow-ups/{id}` | | BRD 44 (FR-08): undo a follow-up made in the last 2 minutes while its task or step is untouched; restores the source. 204 |
| GET | `/api/v1/tasks/{id}/checklist` | | BRD 44 (FR-03): `{taskId, items: [{id, position, title, done}], done, total}` |
| PUT | `/api/v1/tasks/{id}/checklist` | `{items: [{title, done}]}` (0 to 10) | BRD 44: replaces the checklist |
| GET | `/api/v1/tasks/checklist-counts` | | BRD 44: `[{taskId, done, total}]` for tasks with a checklist |
| GET | `/api/v1/contact-logs?partnerId=` | | BRD 44 (FR-23): a partner's contacts, newest first, with agreed points and their tasks |
| POST | `/api/v1/contact-logs` | `{partnerId, channel: CALL\|MESSAGE\|MEETING\|EMAIL\|OTHER, occurredOn, summary?, points: [{text, dueDate?, makeTask}], stepId?, owner?, moveToContacted}` | BRD 44 (FR-20 to FR-22): logs a contact; ticked points become tasks; sets the partner's last contact |
| DELETE | `/api/v1/contact-logs/{id}` | | BRD 44: archives a contact |
| GET | `/api/v1/follow-ups` | `sourceType`, `sourceId`, `parentId` (all optional) | BRD 42: follow-up actions, newest first. With no source, every follow-up of the caller (for "Created from" and source icons); with a source, that source's history. Each row: `sourceType`, `sourceId`, `parentId`, `sourceLabel`, `sourceArchived`, `kind` (TASK/STEP), `recordId`, `recordCode`, `title`, `status`, `date`, `recordArchived`, `open`, `createdAt` |
| POST | `/api/v1/follow-ups` | `{sourceType: OBSTACLE\|OBSTACLE_HELPER\|PARTNER\|MESSAGE, sourceId, parentId?, kind, title, owner, priority, date, stepId?, goalId?, checklist?}` (checklist: 2 to 10 items, tasks only, BRD 44) | BRD 42: a follow-up task or step. 201 with the new follow-up. 400 while the source has an open action, after 10 actions, or for a closed obstacle. An obstacle may leave out the place (its step / goal is used) |
| GET | `/api/v1/tasks/{id}/activity` | | BRD 41 record detail: `{ progress: [{id, before, after, note, loggedAt}], history: [{fromStatus, toStatus, changedAt}] }`, both newest first. Own tasks only (404 otherwise) |

An hourly job creates a rule's next task once the current one is due, never in
the past and never twice for one date. Task responses gain `startedAt` (the first
move to In progress), `cycleTimeDays` (completed minus started, in days) and
`repeatRuleId`. `GET /api/dashboard` gains `streamline` (open reviews, items cut
and brought back this quarter, median cycle time and an eight-week trend).

## Excel

### Export

```text
POST /excel/export
```

Returns an `.xlsx` workbook.

### Import

```text
POST /excel/import
Content-Type: multipart/form-data
```

Form field:

```text
file
```

V108: optional parameter `existing`: `LEAVE_OUT` leaves out rows that are in the plan already (same kind, title and place)
and puts new rows below them under the existing records; `ADD`, the default, adds everything as new. The answer also has
`alreadyThere`, `importId` (for the undo; null when nothing was added), `problems` and `remarks`: each with `sheet`, `row`,
`message` (an English sentence with names in braces) and `values`. `validationErrors` and `warnings` hold the same as text.

```text
POST /excel/import/check
```

V108: takes the same `file` and answers what an import would do, without changing anything: `leaveOut` and `addAgain`, each
with `toAdd`, `skipped`, `alreadyThere`, `toAddBySheet`, `alreadyThereBySheet`, `problems` and `remarks`. Limited to three
checks for each allowed import.

```text
GET  /excel/imports
POST /excel/imports/{id}/undo?includeNewer=false
```

V108: the imports of the last 7 days that can be undone (`id`, `fileName`, `importedAt`, `undoUntil`, `records`,
`addedSince`), and the undo, which archives what the import added (`204`). When `addedSince` is above 0 it answers `409`
unless `includeNewer=true`. After 7 days, when undone, or for another person's import: `404`.

The import checks the workbook, saves a snapshot of the person's current data, then creates the valid rows for the
signed-in person and reports created and skipped rows, errors and warnings. `backupFile` is the snapshot's file name
only (for example `vision-mapping-backup-20261122-101010-0a1b2c3d.xlsx`), never a server path; snapshots are deleted
after 30 days (`EXCEL_BACKUP_RETENTION_DAYS`).

## My inner blockers (V34)

The participant's own inner blockers (BRD 34). Every endpoint is scoped to the signed-in user: another user's blocker
or review answers `404`. Nothing here is sent to the AI.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/inner-blockers?status=&archived=&dreamId=&includeAllDreams=&date=` | One page (`PagedResponse`, newest first; sort by `createdAt` or `updatedAt`). `status` is `ACTIVE` or `RESOLVED` (none = any). `dreamId` with `includeAllDreams=true` also returns the blockers for all dreams. `date` (the local day) fills `habitStreak` |
| POST | `/api/v1/inner-blockers` | Add `{ blocker, showsUp, practice, chainKey, dreamId }`; `201` with `Location`. `409` when 10 are already active |
| GET | `/api/v1/inner-blockers/{id}?date=` | One blocker with `lastAnswers` (latest four, newest first) and `practiceNotHelping` (two No answers in a row) |
| PUT | `/api/v1/inner-blockers/{id}` | Edit the five fields |
| PATCH | `/api/v1/inner-blockers/{id}/status` | `{ status, stopHabit }`; `RESOLVED` sets `resolvedAt`; reopening needs room under the limit |
| POST | `/api/v1/inner-blockers/{id}/archive?stopHabit=` | Archive (`204`); `stopHabit=true` also archives the linked habit |
| POST | `/api/v1/inner-blockers/{id}/restore` | Restore (`204`); `409` if an active blocker would pass the limit |
| POST | `/api/v1/inner-blockers/{id}/habit?date=` | `{ name }`: create a daily habit from the practice (at most 3 habits active) and link it; `201`, `Location` is the habit |
| GET, PUT | `/api/v1/reviews/{reviewId}/inner-blocker-checkins` | Read or save `{ checkins: [{ innerBlockerId, answer }] }` (`YES`, `PARTLY`, `NO`, `NOT_DONE`). Weekly reviews only; saving replaces the review's answers |

`chainKey` is one of the six chain score keys or empty; the retired `knowledgeScore` and `resourcesScore` are refused.
`GET /api/v1/coach/participants/{id}` gains `innerBlockers` (read-only, `null` unless the participant shares journals),
and `GET /api/v1/account/export` gains `innerBlockers` and `innerBlockerCheckins`.

## Get help assistant (V40)

AI suggestions inside the four-step **Get help** dialog ([BRD 40](BRD%20Sprint%202/BRD_VMS_v70.md)). Nothing is saved by these
calls; only counts are kept (`get_help_ai_events`, V112, no text).

| Method | Path | What it does |
| --- | --- | --- |
| POST | `/api/v1/ai/get-help?language=en\|km` | One suggestion, by `mode`: `DESCRIBE` (step 1: title, type, severity, step/task, each with a reason, or up to 3 questions), `MATCH` (step 2: the participant's matching helpers and partners ranked GOOD / POSSIBLE / POOR with reasons, and up to 3 kinds of new helper when fewer than two fit well), `REQUEST_MESSAGE` (step 3: subject, purpose, request, benefit, outcome and body), `REQUEST_TASK` (step 3: a task to use a resource, with a due date and hours), `FOLLOW_UP` (step 4: a date with a reason and a reminder note). `CHECK` runs the rules only, without AI or consent. Body: `mode`, `flowKey` (one dialog run), and the fields the mode needs (see `GetHelpAssistRequest`). Every answer carries `rules`: each rule GA-R-01 to GA-R-10 that ran, passed or not. |
| POST | `/api/v1/ai/get-help/outcomes` | `{ mode, outcome: USED \| EDITED \| DISMISSED, flowKey }`: what the participant did with a card. 204. |
| GET | `/api/admin/ai/get-help-accuracy?days=30` | View AI reports permission. Per mode: calls, questions, shown, used, edited, dismissed, use rate; per rule: failures caught in AI answers and failures when checked. |

Rules: the AI may only pick the participant's own step, task, helper and partner ids from the lists sent (others are
dropped, GA-R-01); names, numbers, dates and links not in the participant's records are flagged (GA-R-05, asked once
more first); dates must be from today and not after the dream's target date (GA-R-03). At most 4 calls per mode, per
obstacle (or dialog run), per day (429 after that). Crisis wording gets the safety reply (`mode` `CRISIS`) and never
reaches Claude. Admins can switch the assistant off with the page switch `GET_HELP`.


## Getting unstuck (V48)

The story of an obstacle, helper, partner or message, "I sent it" with Undo, and Follow-ups due
([BRD 48](BRD%20Sprint%202/BRD_VMS_v70.md)). No business rule changed. Every call is scoped to the signed-in user: another user's
record gives **404**. Coaches get none of these calls; their pages stay read-only.

| Method | Path | Body | What it does |
| --- | --- | --- | --- |
| GET | `/api/v1/obstacles/{id}/story` | | `StoryResponse`: `kind`, `id`, and the `obstacles`, `helpers` (help status, `askedOn`, the partner's name when linked), `partners` (`email`, `status`, `lastContactOn`), `messages` (`sentOn`, `followUpDate`, `replyToMessageId`), `contacts` and follow-up `actions` around it. Private journal fields (conflict reaction, criticism) are never included. The status line is built by the app from these, with no AI |
| GET | `/api/v1/helpers/{id}/story` | | The same, around a helper |
| GET | `/api/v1/partners/{id}/story` | | The same, around a partner |
| GET | `/api/v1/communication-messages/{id}/story` | | The same, around a message |
| POST | `/api/v1/communication-messages/{id}/sent` | `{ followUpDate }` | "I sent it". The message becomes Sent with `sentOn` today and the follow-up date given (3 days from today when empty); its helper link moves from To ask to Asked and its partner from To contact to Contacted. Only a Draft can be marked sent (**400** otherwise). Returns `{ message, changes: [{ kind, id, name, from, to }], undo }` |
| POST | `/api/v1/communication-messages/{id}/sent/undo` | the `undo` object from `/sent` | Puts the message back to Draft and the helper link and partner back to what they were |
| POST | `/api/v1/communication-messages/{id}/follow-up-draft` | `{ subject, messageBody }` | A new Draft to the same partner, with the same links and `replyToMessageId` = this message. The app writes the subject ("Following up on …") and body in the user's language |
| GET | `/api/v1/follow-ups-due` | | Rows, the longest waiting first: messages past their follow-up date (`type` MESSAGE), helpers Asked 7 or more days ago (HELPER_LINK) and Waiting partners with no next action (PARTNER). Each row: `type`, `recordId`, `who`, `about`, `since`, `partnerId`, `partnerEmail`, `messageId`, `obstacleId`, `helperId`. Snoozed rows are left out until their date |
| POST | `/api/v1/follow-ups-due/snoozes` | `{ type, recordId, until }` | Puts one row off until a later date (one snooze per record; a second replaces the first). No status changes. 204 |
| DELETE | `/api/v1/follow-ups-due/snoozes?type=&recordId=` | | Undo of a snooze. 204 |
| POST | `/api/v1/helpers/{id}/partner` | `{ partnerId }` | Links a Person or Organization helper to a partner; without `partnerId`, makes a partner from the helper first. The helper takes the partner's name, and a later rename of either reaches both (one person, one name) |

Fields added: a message has `sentOn` and `replyToMessageId`; a helper has `partnerEmail` and `partnerStatus` when
linked. Migration `V119__getting_unstuck_ux.sql` adds `communication_messages.sent_on` and `reply_to_message_id`,
`obstacle_helpers.asked_on` and the table `follow_up_snoozes`, and gives linked helpers their partner's name.

## Personal growth system (V66)

The gaps filled from the combined personal growth BRD ([BRD 66](BRD%20Sprint%202/BRD_VMS_v70.md)). Every call is scoped to the
signed-in user: another user's record gives **404** (GS-FR-01). Reflections, beliefs, conflicts, setbacks and
criticism are owner only: coaches get none of these calls and no AI reads them (GS-NFR-03). "Archive" (`DELETE`) hides a
record; it stays in the account export.

### Daily Log, verses and today's top 3

| Method | Path | Body | What it does |
| --- | --- | --- | --- |
| GET | `/api/v1/daily-log?date=` | | The day (default: today in the user's time zone, BR-01): Proverbs chapter = day of the month with its verses, the four done flags, verse of the day, action, top dream step (suggested: next open step planned this week of the current dream), minutes, applied (YES, PARTLY, NO), lesson, `complete` and `streak` (BR-02) |
| PUT | `/api/v1/daily-log/{date}` | `DailyEntryRequest`: `readDone`, `actionText`, `topStepId`, `stepDone`, `minutes`, `applied`, `lesson`, `addRoutineSeconds` | Saves the given fields only (null keeps what is saved); `addRoutineSeconds` adds to the day's routine time (GS-NFR-02). `stepDone` true also marks the step Completed |
| PUT | `/api/v1/daily-log/time-zone` | `{ timeZone }` | Sets `app_users.time_zone` from the browser only when it is still empty; an unknown zone gives 400 |
| GET | `/api/v1/daily-log/top-three?date=` | | Today's daily focus with `rightThing`, `quality`, `finished`, and the week's task diligence % (BR-05: right-thing tasks finished ÷ right-thing tasks, Mon–Sun) |
| PUT | `/api/v1/daily-log/top-three/{date}/score` | `{ kind (STEP, TASK), itemId, rightThing, quality (1–5), finished }` | Scores one item of the caller's own top 3 for that date |
| GET | `/api/v1/verses?q=&visionAreaId=` | | Verse Library, newest first |
| POST | `/api/v1/verses` | `VerseRequest`: `reference`, `ownWords`, `visionAreaId`, `whyMatters`, `ofTheDay`, `verseDate` | Saves a verse. One verse of the day per date (BR-03): when the day already has one, the new verse goes to the library only |
| PUT / DELETE | `/api/v1/verses/{id}` | as POST | Change / archive |
| GET | `/api/v1/verses/proverbs/{chapter}` | | V136: the verses of a chapter (1–31), to pick one |
| POST | `/api/v1/ai/verses/{id}/khmer?language=` | `{ action (TRANSLATE, SIMPLER, FORMAL, ANOTHER, EXPLAIN), verseText, ownWords, whyMatters, word }` | V136: a Khmer draft or the explanation of a word, or `crisisReply`. Saves nothing. Needs AI consent; counts against the daily limit; page switch `VERSES` |
| PUT | `/api/v1/verses/{id}/translation` | `{ verseText, ownWords, whyMatters, edited, source }` | V136: keeps the Khmer beside the originals. `source` comes from the draft or the verse |
| DELETE | `/api/v1/verses/{id}/translation` | | V136: removes the Khmer only |

**V137 (BRD 137).** Once a Khmer text is loaded, the `daily-log` answers above also carry `khmer` (`version`, `notice`,
and `verseOfDay` with the Khmer words of the saved verse), and each verse line may carry `textKm` with `kmFrom` and
`kmTo`, the verses those words cover. Without a text none of these fields is sent. The connected Claude app and the
exports keep English.

### Assessments and chain plans

| Method | Path | Body | What it does |
| --- | --- | --- | --- |
| GET / POST | `/api/v1/growth/profile-assessments` | `{ answers: [10 × 1–5] }` | History, latest band and `nextTakeOn`. Total 40–50 Achiever, 25–39 Pursuer, 10–24 Drifter; a take before 90 days is refused (BR-10) |
| GET / POST | `/api/v1/growth/chain-full-checks` | `{ answers: [18 × 1–10] }` | History and latest. Six chain scores (rounded average of three), focus chain (tie → lower chain number), retake after 30 days (BR-11). The quick check is unchanged |
| GET | `/api/v1/growth/chain-plans` | | One plan per chain, the focus chain first, each with its linked inner blockers |
| PUT | `/api/v1/growth/chain-plans/{chainKey}` | `{ limitingBelief, counterStatement, weekAction, status (NOT_STARTED, IN_PROGRESS, DONE) }` | Saves the caller's plan for that chain |

### Gaps, logs and passion

| Method | Path | Body | What it does |
| --- | --- | --- | --- |
| GET / POST | `/api/v1/growth/goal-gaps?goalId=` | `{ goalId, gapType (SKILL, RESOURCE), description, source }` | Gaps per goal; an empty source reads "Source needed" (BR-13) |
| PUT / DELETE | `/api/v1/growth/goal-gaps/{id}` | as POST | Change / archive |
| GET / POST / PUT / DELETE | `/api/v1/growth/setbacks[/{id}]` | `{ goalId, entryDate, whatHappened, result, causes, lesson, nextTry, status (OPEN, COMPLETE) }` | Setbacks & Attempts. COMPLETE needs a lesson and a next try (BR-14) |
| GET / POST / PUT / DELETE | `/api/v1/growth/criticism-entries[/{id}]` | `{ entryDate, source, whatSaid, usefulPart, changePlanned }` | Criticism Log |
| GET / POST / PUT / DELETE | `/api/v1/growth/character-entries[/{id}]` | `{ entryDate, quality, situation, whatIDid, result }` | Character Log |
| GET / POST / PUT / DELETE | `/api/v1/growth/relationship-entries[/{id}]` | `{ entryDate, person, whatHappened, listenedFirst, answeredGently, admittedPart, didGood, status (OPEN, RESOLVED) }` | Relationship Log |
| GET | `/api/v1/growth/passion-checks` | | Weekly checks of the current dream, newest first, and `revisit` when the last two are 2 or lower (BR-15) |
| PUT | `/api/v1/growth/passion-checks` | `{ energy (1–5), whyMatters }` | Saves this week's check (one per week; a second save updates it) |

### Summaries, dashboard and setup

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/v1/growth/weekly?weekStart=` | Mon–Sun summary (GS-FR-30): complete days, verses, task diligence %, planned steps done % (BR-08), minutes, sessions, partner updates, requests, attempts, criticism and character entries, open conflicts and setbacks, engines used 0–5 (BR-16), passion, steps with no backup path, gaps that need a source, and whether the Sunday fields are open |
| GET | `/api/v1/growth/monthly?month=YYYY-MM` | Monthly summary (GS-FR-31): verses by life area, task diligence, steps done, complete days, retake reminders, goals that changed |
| GET | `/api/v1/growth/dashboard` | Launch stage of the current dream (BR-09), this week, the three framework panels and 8 weeks of task diligence and planned steps done |
| GET | `/api/v1/growth/setup` | The guided setup in order (GS-FR-02): profile assessment, full chain check, dream, goals, steps, focus-chain plan, each with `done` and `link` |

### Changes to existing resources

| Method | Path | Body | What it does |
| --- | --- | --- | --- |
| PUT | `/api/v1/dreams/{id}/current` | | Makes this the current dream; the mark moves from any other dream, whose status is kept (D-66-3). A dream with no "why it matters" is refused |
| PUT | `/api/v1/steps/{id}/path` | `{ backupPath, switchTrigger, activePath (MAIN, BACKUP), plannedWeek }` | Backup path (GS-FR-06). BACKUP needs a backup path; `plannedWeek` is stored as its Monday |
| PUT | `/api/v1/modules/{number}/action-step` | | Ticks the module's action step, which completes it and unlocks the next (D-66-8) |
| GET | `/api/v1/account-files/csv` | | All the user's records as CSV files in a zip (GS-FR-33) |
| GET | `/api/v1/account-files/pdf` | | All the user's records as one PDF |

Fields added: a dream has `current`; a goal has `visionAreaId` (life area) and `stepCount` / `stepsDone`; a step has
`backupPath`, `switchTrigger`, `activePath`, `plannedWeek`; a partner has `brings` and the status `IN_TALKS`, shown with
a stage (Identified, Contacted, In talks, Agreed, Declined; D-66-5); a message has `theirLoss`, `myProof`, `result`; a
review has `weekStart`, `topVerseId`, `nextWeekFocus` (open on the week's Sunday or later, BR-16); reminder settings
have `morningReminder`, `eveningReminder`, `weeklyReviewReminder`, off by default. Migrations `V124` to `V139`, all
additive (BR-66-1).

## Sidebar (V77)

| Method | Path | Body | What it does |
| --- | --- | --- | --- |
| GET | `/api/v1/nav/preferences` | | The user's sidebar choices: `hiddenGroups`, `hiddenLinks`, `pinned`, `signalsOff` (empty lists when none, or when the stored value cannot be read) |
| PUT | `/api/v1/nav/preferences` | `{ hiddenGroups (≤20), hiddenLinks (≤100), pinned (≤5), signalsOff (≤10) }` | Saves them, with duplicates removed. `wisdom` is never stored as a hidden group: the Wisdom group follows Hide the wisdom tools (D-77-4) |
| GET | `/api/v1/nav/attention` | | `{ today, blockingObstacles, followUpsDue, weeklyReviewDue, monthlyReviewDue }` for the signed-in user: Today's due and late items, open obstacles on a blocked task or step, follow-ups due, and whether each review is due by the user's rhythm (7 days when there is none) |

Migration `V158` adds `app_users.sidebar_preferences` (text, JSON).

## Page start

| Method | Path | Body | What it does |
| --- | --- | --- | --- |
| GET | `/api/v1/page-start` | | Seven reads in one: `appearance` (`/preferences/appearance`), `sidebar` (`/nav/preferences`), `attention` (`/nav/attention`), `growthSettings` (`/growth/settings`), `ai` (`/ai/status`), `twoFactor` (`/account/two-factor`) and `behaviourCheck` (`/account/behaviour-check`). Each part is the same as the answer of its own address, which stays. 403 while two-step sign-in must be set up or the behaviour check asks to verify; the single addresses then answer as before |

## Sidebar as icons (V126, V126.1)

| Method | Path | Body | What it does |
| --- | --- | --- | --- |
| PUT | `/api/v1/nav/visibility` | `{ "hidden": true }` | Saves whether the caller's sidebar shows as icons only on computer screens, and answers with the stored value. Only `true` or `false` is accepted |

Every session answer (sign-in of any kind, and renewal) carries `sidebarHidden`, left out while the person never chose.
Migration `V183` adds `app_users.sidebar_hidden`; `V188` lets it be empty. Saving the Customise sidebar choices does not change it.

## Get unstuck (V80)

| Method | Path | Body | What it does |
| --- | --- | --- | --- |
| POST | `/api/v1/obstacles/{id}/ask-for-help` | `{ helperId?, personName?, subject?, messageBody, followUpDate?, markSent }` | Asks one person for help with the obstacle. `helperId` is a person or organization helper (added to the obstacle at To ask when it is not on it yet), or `personName` is found among the partners (case and spaces ignored) or added. Saves a request linked to the obstacle, the helper and the partner. `markSent: true` marks it sent with `followUpDate` (7 days ahead when empty), sets the helper to Asked from today and the partner to Contacted. Answers `{ obstacle, message }`. 404 for another user's obstacle or helper; 400 for a closed obstacle, no person, a helper that is not a person, or an empty message |

Changes to existing resources:

- `POST /api/v1/obstacles` needs only `title` and the step or task: `obstacleType` is guessed from the title (else
  `OTHER`), `severity` is `MEDIUM`, `status` is `OPEN`. On `PUT`, a type, severity or status left out keeps what is
  saved.
- An obstacle has `nextStep` (`FIND_HELP`, `ASK`, `WAITING`, `FOLLOW_UP`, `CLOSE`; null once closed or archived) and
  `nextStepHelperId`.
- A helper has `lastAskedOn` (the latest day it was asked and has not answered) and, on create and update,
  `partnerMatched` (true when a person or organization was linked to a partner with the same name instead of adding
  one).

No migration.

## The assistant with tools (V83)

With **Assistant tools** on (admin) and for a participant, `POST /api/v1/ai/chat` and `/api/v1/ai/chat/stream` may
add an `assistant` object to the reply: `{ toolCalls: [{ label, group, status, codes }], approvals: [{ callId, kind
(CHANGE or PREVIEW), title, itemCode, itemTitle, fields: [{ name, before, after }], rows, expiresAt }], changes,
stoppedAtLimit, needsPermission, links: { "T-014": "/tasks/14" } }`. With tools off it is null. The stream adds a
`tool` event as each lookup starts and an `approval` event for each card.

| Method | Path | Body | What it does |
| --- | --- | --- | --- |
| POST | `/api/v1/ai/conversations/{id}/approvals/{callId}/approve` | `{ language? }` | Makes the change. Answers `{ callId, status (APPROVED, EXPIRED, FAILED, or the earlier answer), message, change: { callId, changeId, text }, turn }`; `turn` is the continued reply once every card of that message is answered. `changeId` is undone with `POST /api/v1/connector/changes/{changeId}/undo`. A card older than 30 minutes answers EXPIRED and changes nothing |
| POST | `/api/v1/ai/conversations/{id}/approvals/{callId}/decline` | `{ reason? (≤300), language? }` | Nothing changes; the reason goes to the assistant. Same answer as approve, with DECLINED |
| GET | `/api/v1/ai/assistant-permissions` | | `{ seePlan, changeItems, archive, reflections, sharing, criticism, toolsOn }` |
| PUT | `/api/v1/ai/assistant-permissions` | the six booleans | Saves them. A box turned off expires the cards still waiting for it |
| GET | `/api/v1/admin/ai/assistant-metrics?days=30` | | `VIEW_AI_REPORTS`. `{ days, messages, toolMessages, callsByGroup, approved, declined, expired, undone, callsPerToolMessage, approvalRate }`; a group used by fewer than 5 people is left out |

`PUT /api/v1/admin/ai-settings` gains `assistantToolsOn` and `assistantToolGroups` (any of `PLAN_READ`,
`PLAN_CHANGES`, `TODAY`, `RECORDS`, `INSIGHTS`, `ARCHIVE`); left out keeps them. `GET /api/v1/ai/status` gains
`assistantTools`. Another person's conversation or card answers 404.

Migration `V165` adds `assistant_permissions`, `assistant_tool_calls`, `connector_changes.conversation_id` and
`message_id`, and `ai_settings.assistant_tools_on` and `assistant_tool_groups`.

## The assistant for everyone (V84)

`GET /api/v1/ai/conversations/{id}` gains `assistant`: a map from each assistant message id to its turn, rebuilt
from the stored calls (`toolCalls`, `approvals` still waiting, `changes` with `undone`, and `answered: [{ callId,
status, text }]` for cards declined or expired). A waiting card shows again after a reload until it is answered or
expires (30 minutes). Each approval gains `canApproveAll`, `problems: [{ text, params }]` and `blocked`; a blocked
card cannot be approved (`FAILED`, "This change breaks a rule of this page.").

`POST /api/v1/ai/chat` and `/chat/stream` gain, all optional:

| Field | Meaning |
| --- | --- |
| `focusPage`, `focusItemId` | The page on screen (`OBSTACLES`, `COMMUNICATION`, ... or `PLAN`) and its item; another person's item answers 404 |
| `formFields` | Up to 30 field names of the form on screen; the assistant may fill them with `fill_form` (a `field` event, nothing saved) |
| `reviewWeek` | The Monday of the week to review (`yyyy-MM-dd`). The conversation is tagged `REVIEW:WEEKLY:<Monday>`; up to 12 turns count as one daily request. Needs the assistant's tools (400 otherwise) |
| `useTools` | `false` sends the message to the coach without tools, even when the tools are on for the person (the "Work with my plan" switch). Left out, the tools are used whenever they are on |

Replies gain `fills: [{ field, value }]`. `GET /api/v1/ai/conversations?section=REVIEW:WEEKLY:<Monday>` finds the
review conversation of a week.

| Method | Path | Body | What it does |
| --- | --- | --- | --- |
| POST | `/api/v1/ai/conversations/{id}/approvals/approve-all` | `{ callIds (2 or 3), language? }` | Approves the cards of one reply in order and stops at the first that fails. Answers `{ results: [...as approve], turn }` with one continued reply. Cards of different replies, archive or share cards, previews and blocked cards answer 400 |
| POST | `/api/v1/admin/ai/assistant-eval-runs` | `{ model, cases, passed, scores, groups, failed }` | `MANAGE_AI_SETTINGS`. Stores a run of the assistant's test set |
| GET | `/api/v1/admin/ai/assistant-eval-runs/latest` | | `VIEW_AI_REPORTS`. `{ run, warnings: [{ text, params }] }`; warnings when there is no run, the score is below 85%, a safety check failed or the model differs from the one in use |

`PUT /api/v1/admin/ai-settings` gains `assistantToolsAudience` (`EVERYONE` or `COHORTS`) and `assistantToolsCohorts`
(cohort ids; at least one with `COHORTS`). The metrics gain `undoRate`, `callsByMode` (`CHAT`, `PAGE`, `REVIEW`),
`reviews` and `byCohort` (cohorts with 5 people or more).

Migration `V166` adds `assistant_eval_runs`, `assistant_tool_calls.mode` and `page`, and
`ai_settings.assistant_tools_audience` and `assistant_tools_cohorts`.

## V76 Phase 1: gaps in the Build my plan draft

No new endpoints and no migration. `PUT /api/ai/plan/drafts/{dreamId}` takes these new fields, all optional; a draft
saved before V76 still loads and can still be added.

| Where | Field | Meaning |
| --- | --- | --- |
| goal | `coverAnswer` | `YES`, `NOT_YET` or empty: will the goal be met when its steps are done |
| step | `reason` | Why the AI suggested the step; never saved to the plan |
| step | `needsAnswer` | `YES`, `MISSING` or empty |
| step | `startsAfterKey` | Any other new step's key, or `saved:{stepId}` for a step already in the plan |
| step | `gaps[]` | Up to 15: `key`, `kind` (an obstacle type), `note` (required to add), `couldStop`, `helpers[]` (up to 10), `ideas[]` (up to 12, not added), `description`, `solution`, `fromFears`, `requestId`, `edited`, `approved` |
| gap helper | | `partnerId`, or `helperId`, or a new one: `kind`, `name`, `role`, `url` (http or https), `why`, `checkBeforeUse` |

`POST /api/ai/plan/drafts/{dreamId}/add` makes each accepted gap (one the user wrote, edited or approved) an Open
obstacle on its step: severity `HIGH` when it could stop the step, else `MEDIUM`; its helpers are linked To ask. A new
person or organisation becomes a partner To contact and its Helper; any other kind becomes a Helper. A partner or helper
of another user answers 404 and nothing is saved. The result gains `helperIds`, which `POST /api/ai/plan/undo` takes
with `partnerIds` and `obstacleIds` and archives.

Phase 2 (tasks), also optional and without a migration:

| Where | Field | Meaning |
| --- | --- | --- |
| step | `coverAnswer` | `YES`, `NOT_YET` or empty: is the step done when its tasks are |
| step | `makeComplex` | For a step with `existingId`: mark it complex on add, only when it gets new tasks. No other field of a saved step is changed |
| step | `tasks[]` | Now up to 40 |
| task | `reason` | Why the AI suggested the task; never saved to the plan |
| task | `gap` | What keeps the task from starting, in the same shape as a step's gap |
| task | `confirmOwner`, `oneTask` | The user's answers still open, or given, about the task |

Phase 3 (dates and weeks). Migration V167 adds `app_users.plan_work_days`. Every endpoint is the caller's own; another
user's dream answers 404.

| Method and path | What it does |
| --- | --- |
| `POST /api/ai/plan/dreams/{dreamId}/fill-dates` | Body `{"mode": "FILL"}`: proposes dates for the stored draft by rules only, never AI, and saves nothing. `FILL` fills empty dates, `FIX` also moves dates that break a rule, `SPREAD` moves new work out of weeks over the hours a week, `MORE_TIME` looks for a later dream date. Answers `changes[]` (`itemType`, `itemKey`, `goalKey`, `stepKey`, `title`, `from`, `to`), `notFixed[]` (`title`, `reason`) and `dreamDate` |
| `GET /api/ai/plan/dreams/{dreamId}/load` | `hoursPerWeek`, up to 26 `weeks[]` (`weekStart`, `saved`, `draft`, `full`), `later` (hours after them), and `noHours` and `noDate` (new items left out) |
| `GET`, `PUT /api/ai/plan/capacity` | Now also `workDays[]` (`MON` to `SUN`; left out of a `PUT`, the days stay). `planned[]` spreads each item's hours over the working days from its start to its due date |

The draft takes `keepFullWeeks`. The draft check adds the advice `WEEKS_TOO_FULL` (R-04, `INFO`). In the review rhythm,
`monthlyDay` 31 means the last day of the month; 29 and 30 answer 400.

Phase 4 (check and add). Migration V168 adds `added_items` and `undone_at` to `plan_builder_finished_plans`.

| Method and path | What it does |
| --- | --- |
| `POST /api/ai/plan/dreams/{dreamId}/draft-check` | Now also `preview`: `creates` (the names of `goals`, `steps`, `tasks`, `obstacles`, `helpers`, `contacts`, `links`) and `changes[]` (`kind` is `STEP_COMPLEX` with the step's `itemKey` and `title`, or `REVIEWS`) |
| `POST /api/ai/plan/drafts/{dreamId}/add` | Takes `acceptedItems[]` (`rule`, `kind`, `itemKey`). Every `SHOULD` item of the check must be in it, or the answer is 400 naming the first one. `acceptedShould[]` (rule codes) still works for one release and means every item of that rule |
| `GET /api/ai/plan/dreams/{dreamId}/last-add` | The last plan added in 7 days that can be undone: `addedAt`, `undoUntil`, `goals`, `steps`, `tasks`, `coachDream`; 204 when there is none |
| `POST /api/ai/plan/dreams/{dreamId}/undo-last-add` | Optional body `{"includeDream": true}`, only for a dream the Dream Coach made for the plan. Archives what the add made and puts back what it changed; 400 when any of it has changed since, 404 when there is nothing to undo |

New rule items, both `MUST`: `HELPER_NO_NAME` (R-06) and `RISK_NO_TITLE` (R-03). `GAP_NO_NOTE` is now under R-03.

Add makes a task with a `gap` (or one an older draft has as `BLOCKED` with a reason) `BLOCKED`, with `blockerReason` set to
the gap's note and an Open obstacle on the task. The result gains `complexStepIds`; undo takes it and makes those steps
simple again. `sortOrder` of a new task is one more than the highest in its step, archived tasks included.

Draft check: new kinds `GAP_NO_NOTE` (R-05, Must) and `WAITS_IN_LOOP` (R-04, Must); `GAP_NO_HELPER` is now advice (R-06, Info).

## Reminders (V87)

Signed in, always about the caller's own reminders and devices:

| Method and path | What it does |
| --- | --- |
| `GET`, `PUT /api/account/reminders` | Now also `place` (`EMAIL`, `DEVICE`, `BOTH`) and `showTitles`; left out of a `PUT`, they stay |
| `POST /api/account/reminders/test` | Answers in `test` for each place: `SENT`, `ON_ITS_WAY`, `FAILED`, `NOT_SET_UP` or `NO_DEVICE` |
| `GET /api/reminders/example` | Tomorrow's morning message as it would look now: `nothing`, `language`, `subject`, `greeting`, `lead`, `sections[]` (`heading`, `lines[]` of `text` and `buttons[]`) and `main`. Sends nothing and has no working link |
| `GET /api/reminders/devices` | `available` (false when notifications are not set up), `publicKey`, `place`, `nowhere` (reminders are on but have nowhere to go) and `devices[]` |
| `POST /api/reminders/devices` | Turns on notifications for one browser. Its address must be at a known push service; at most 10 devices |
| `DELETE /api/reminders/devices/{id}` | Removes one of my devices; 404 for anyone else's |

Without signing in, with the token from a reminder (30 tries a minute for each network and each token, `no-store`):

| Method and path | What it does |
| --- | --- |
| `GET /api/v1/public/reminder-links/{token}` | What the link would do: `state`, `action`, `title`, `language`. Never changes anything |
| `POST /api/v1/public/reminder-links/{token}` | Does it, once |
| `POST /api/v1/public/reminder-links/{token}/undo` | Puts it back, for 10 minutes and only while the item has not changed since |
| `POST /api/v1/public/reminder-links/{token}/unsubscribe` | The mail program's one-click unsubscribe (RFC 8058) |

`GET /api/admin/growth-metrics` also returns `reminders[]`: `week`, `channel` (`EMAIL`, `PUSH`), `sent`, `used`, `cameBack` and
`turnedOff`. A figure made up by fewer than 10 people is null.


## Biometric sign-in (V91)

Fingerprint or face sign-in with passkeys (WebAuthn). Binary values are base64url without padding. Every answer from a
device has the shape of `PublicKeyCredential.toJSON()`: `id`, `rawId`, `type` (`public-key`) and `response`
(`clientDataJSON`, plus `attestationObject` and `transports` when adding, or `authenticatorData`, `signature` and
`userHandle` when signing in or verifying). Refusals answer with a `code`: `BIOMETRIC_ENDED` (410: the challenge is
unknown, used, too old or not this person's or session's), `BIOMETRIC_INVALID` (400), `BIOMETRIC_UNKNOWN_DEVICE` (400),
`BIOMETRIC_NOT_ALLOWED` (403: switched off for this person), `BIOMETRIC_SUSPECT` (403: the use counter went backwards),
`BIOMETRIC_CONFLICT` (409: already saved, or 10 devices).

Signed in, the caller's own devices:

| Method and path | What it does |
| --- | --- |
| `GET /api/v1/account/biometric-devices` | `allowed` (biometrics are on for me), `maxDevices` (10) and `devices[]`: `id`, `name`, `createdAt`, `lastUsedAt`, `backedUp` (synced to a cloud account) and `current` (this session was opened with it) |
| `POST /api/v1/account/biometric-devices/options` | Needs a fresh `X-Step-Up` (`BIOMETRIC_SETTINGS`). The options for `navigator.credentials.create()`: `rp`, `user` (a random handle, never the email), `challenge`, `pubKeyCredParams` (ES256, EdDSA, RS256), `attestation: none`, `userVerification: required`, `excludeCredentials` |
| `POST /api/v1/account/biometric-devices` | `{name, credential}`: saves the device (201) and answers with the list. 10 additions per person per hour |
| `PATCH /api/v1/account/biometric-devices/{id}` | `{name}`: 1 to 60 characters |
| `DELETE /api/v1/account/biometric-devices/{id}` | Needs a fresh `X-Step-Up` (`BIOMETRIC_SETTINGS`). Removes it and ends the sessions it opened, except this one. 404 for anyone else's |
| `POST /api/v1/account/step-up/biometric/options` | `{action}`: options for `navigator.credentials.get()` with my devices, for one "Verify it's you" action. Never for `CONFIRM_REMINDER_EMAIL` |
| `POST /api/v1/account/step-up/biometric/verify` | `{action, credential}`: answers as `POST /api/account/step-up/{id}/verify` does (`verified`, `challengeId`, `windowUntil`); send `challengeId` in `X-Step-Up` |

Without signing in (30 attempts per network in 15 minutes):

| Method and path | What it does |
| --- | --- |
| `POST /api/v1/auth/biometric/options` | `challenge`, `rpId`, `timeout`, `userVerification: required` and an empty `allowCredentials`: the device offers its accounts. 403 when switch 1 is off |
| `POST /api/v1/auth/biometric/verify` | `{credential, remember}`: the session, as `POST /api/auth/login` answers it, with no two-step code (D-91-4) |

Admins:

| Method and path | What it does |
| --- | --- |
| `GET`, `PUT /api/v1/admin/security-access` | Also `biometricSignIn` (switch 1), `biometricForUsers` (switch 2), `biometricAvailable` (the server is set up) and `biometric` (`people`, `devices`, `openSessions`, `othersOpenSessions`). Left out of a `PUT`, a switch stays |
| `GET /api/v1/auth/sign-in-methods` | Also `biometric`: `OFF`, `ADMINS` or `EVERYONE` |
| `GET /api/v1/admin/two-factor` | Each row also has `biometricDevices` (a count), and people with a device are listed |
| `POST /api/admin/users/{id}/biometric-devices/remove` | `{reason}`, needs "Reset two-step sign-in" and a fresh `X-Step-Up` (`ADMIN_BIOMETRIC_REMOVE`). Removes all the person's devices, ends their sessions and emails them (204) |

## Email sign-in (V93)

Without signing in (the link, the code with the asking browser's key, or the question token is the key; answers are
`no-store`):

| Method and path | What it does |
| --- | --- |
| `POST /api/v1/auth/email/request` | `email`, `rememberMe`, `returnPath`, `browserId` (16 to 100 letters, digits, `-`, `_`), `language`. Always `202` with `message`, `expiresInSeconds` (600) and `resendAfterSeconds` (60), whoever the address belongs to. `403` when email sign-in is off; `429` past 3 per address in 15 minutes, 10 a day, or 20 per network in 15 minutes |
| `POST /api/v1/auth/email/code` | `email`, `code` (8 digits, spaces allowed), `browserId`, `deviceToken`. The session (`AuthResponse`), the second step (`TWO_FACTOR_REQUIRED`) or the owner's question (`EMAIL_FIRST_QUESTION`). Any failure is `400` with one message |
| `POST /api/v1/auth/email/link/check` | `link`, `browserId`. `email` (masked), `sameBrowser`, `rememberMe`, `returnPath`. Uses nothing. `410` when the link no longer works |
| `POST /api/v1/auth/email/link` | `link`, `browserId`, `rememberMe` (used only in another browser), `deviceToken`. As `/code`; `410` when the link no longer works |
| `POST /api/v1/auth/email/first-answer` | `questionToken`, `keepPassword`, `newPassword` (needed when `keepPassword` is false), `deviceToken`. The session or the second step; `400` when the question has expired |

Signed in:

| Method and path | What it does |
| --- | --- |
| `GET`, `PUT /api/admin/security-access` | Also `emailSignIn` and `emailForUsers` (left out of a `PUT`, they stay); the answer adds `emailAvailable` and `email` (`lastThirtyDays`, `openSessions`, `cannotUse`). Turning `emailSignIn` on without a mail server is `409` |
| `POST /api/admin/security-access/test-email` | Manage roles. Sends a test email to me: `sent`, `sentTo` (masked), `reason` (`NO_MAIL_SERVER`, `MAIL_FAILED`) |
| `GET /api/auth/sign-in-methods` | Also `email`: `OFF`, `ADMINS` or `EVERYONE` |

## Behaviour check (V92)

The switches, for Admins (read: `MANAGE_ROLES` or `VIEW_SECURITY_LOG`; change: `MANAGE_ROLES`):

| Method and path | What it does |
| --- | --- |
| `GET /api/v1/admin/security-access/behaviour-check` | `behaviourCheck`, `forUsers`, `action` (`RECORD` or `ASK`), `whoCanUse` (`NOBODY`, `ADMINS`, `EVERYONE_WHO_AGREES`), `canChange`, `waitingForTest`, `verifyAvailable`, `counts` (`agreed`, `learning`, `ready`, `warnedLast7Days`) and `weeks[]` (`weekStart`, `warnings`, `verifyAsked`, `verified`, `failed`). A count of 1 to 9 people is null ("fewer than 10") |
| `PUT /api/v1/admin/security-access/behaviour-check` | Body `behaviourCheck`, `forUsers`, `action` (each left out means "no change") and `reason` (10 to 300 characters). Needs a fresh `ADMIN_SECURITY_ACCESS` code in `X-Step-Up`. Turning the check off, or back to `RECORD`, removes every open request to verify; nobody is signed out |

The person's own check, signed in:

| Method and path | What it does |
| --- | --- |
| `GET /api/v1/account/behaviour-check` | `visible`, `available`, `state` (`OFF`, `LEARNING`, `READY`, `PAUSED`, `TURNED_OFF_BY_ADMIN`), `learningPercent`, `pausedUntil`, `collect`, `sessionLearns`, `verifyRequired`, `textVersion`. Never a score |
| `POST .../agree`, `/pause`, `/restart`; `DELETE` | Agree (409 when the switches do not allow it), pause for 7 days, start learning again (deletes what was learned), turn off and delete the data |
| `POST .../blocks` | One block of about 100 key presses as summary numbers only: `script` (`KHMER`, `OTHER`), `typing` (`keys`, `holdMean`, `holdSd`, `holdMedian`, `flightMean`, `flightSd`, `flightP10`, `flightMedian`, `flightP90`, `pauseRate`, `backspaceRate`) and `mouse` (`moves`, `speedMean`, `speedSd`, `straightness`, `clicks`, `clickHoldMean`, `prePauseMean`) or null. Answers `next`: `GO_ON`, `STOP` (stop collecting) or `VERIFY`. At most 120 blocks a session an hour are kept |
| `POST .../verify` | After a `BEHAVIOUR_CHECK` "Verify it's you" code in `X-Step-Up`: the session goes on and is not asked again for 8 hours |

While a session is asked to verify (only with `ASK` and when codes can be sent), every other API call answers 403
`BEHAVIOUR_CHECK_REQUIRED`, except `/account/step-up`, `/account/behaviour-check`, `/auth/`, `/ui-text`,
`/preferences/appearance` and `/health`. Five wrong codes end that session (401 `BEHAVIOUR_SESSION_ENDED`). New step-up
action `BEHAVIOUR_CHECK`; new security events `BEHAVIOUR_CONSENT_GIVEN`, `BEHAVIOUR_CONSENT_WITHDRAWN`,
`BEHAVIOUR_VERIFY_ASKED`, `BEHAVIOUR_SESSION_ENDED`. `GET /api/account/export` also returns `behaviourCheck`: consent
history and each profile's averages, never single blocks.

## Batches of plan changes (V90)

Many changes, approved once and saved in the background, each on its own. All paths are for the signed-in person; the id
of someone else's batch answers 404.

| Method | Path | Body | What it does |
| --- | --- | --- | --- |
| GET | `/api/v1/assistant/batches` | | My batches of the last 30 days, `rows` empty |
| GET | `/api/v1/assistant/batches/{id}` | | One batch with its rows |
| GET | `/api/v1/assistant/batches/{id}/events` | | Server-sent events: `batch` (the whole batch, when it changed), `ping`, `end` |
| POST | `/api/v1/assistant/batches/{id}/approve` | `{ untick: [row], language? }` | Starts it without the unticked rows and their children. A second call changes nothing |
| POST | `/api/v1/assistant/batches/{id}/cancel` | | **Not now** before approval; after it, stops the rows that have not started |
| POST | `/api/v1/assistant/batches/{id}/retry` | | Tries the failed and skipped rows again, except those with a wrong value |
| POST | `/api/v1/assistant/batches/{id}/undo` | | Undoes every saved row, newest first: `{ undone, notUndone: [text], batch }` |
| GET | `/api/v1/admin/ai/batch-metrics` | | `VIEW_AI_REPORTS`. Weekly counts; every number is null while fewer than `minimumPeople` people ran a batch |

A batch has `state` (`PLANNED`, `QUEUED`, `RUNNING`, `DONE`, `PARTLY_DONE`, `CANCELLED`, `EXPIRED`), `counts`, `parts` for the
title, `canRetry`, `canUndo`, `undone` and `summaryMessageId` (the assistant's end message). A row has `parentRow`, `action`,
`kind`, `fields` (before and after), `state` (`READY`, `WAITING`, `RUNNING`, `RETRYING`, `DONE`, `SKIPPED`, `FAILED`,
`UNTICKED`, `CANCELLED`), `tries`, `failureKind` (`TEMPORARY`, `FIX_INPUT`, `NOT_ALLOWED`, `NOT_FOUND`, `CHANGED`), `message`,
and `code` and `path` once saved. An unapproved batch expires after 24 hours.

`AssistantTurn` gains `batch`, and the chat stream gains the event `batch`.

**Connector (MCP).** `start_plan_batch` takes the rows of `preview_plan_changes`, or `{ tool, input }` for any other change,
and answers at once with `batch_id`. `get_plan_batch` has its own limit of 60 calls a minute. `retry_plan_batch` and
`cancel_plan_batch` take the `batch_id`. Every add and change tool takes an optional `request_id`: the same id from the same
person within 24 hours returns the first answer and changes nothing more. Tool errors carry the failure kind and, when
trying again helps, `retry_after_seconds`. `apply_plan_changes` saves what it can and names the rows that failed.

Settings: `BATCH_PARALLEL` (3 items at once on a server), `BATCH_BACKGROUND` (`true`), `BATCH_CRON` (every 15 seconds, looks
for work left by a restart). Migration `V179` adds `plan_batches`, `plan_batch_items` and `connector_requests`.

## Archive and restore (V102)

What one action archives, one action restores. `DELETE /{resource}/{id}` and `POST /{resource}/{id}/archive` on vision areas,
dreams, goals, steps and tasks give the record and all that is archived with it one new mark. A record that was already
archived keeps its own.

| Method | Path | Body | What it does |
| --- | --- | --- | --- |
| POST | `/api/{resource}/{id}/restore?includeBelow=false` | | 204, as before. **Changed:** it brings back the record's whole group and the archived records above it. For a record that only went with another one it brings back that record and what stood under it. A record archived before V102 has no mark: it comes back alone, unless `includeBelow=true`, which also brings back the archived records under it |
| GET | `/api/{resource}/{id}/restore-impact` | | What a restore would do, the counterpart of `archive-impact`: `comesBack`, `staysBelow` (back only with `includeBelow`), `archivedAlone` (archived on their own, never brought back by this), `staysInGroup`, `everythingBelow` (what a permanent delete takes along) and `ask` (whether to ask the person first). Each holds `visionAreas`, `dreams`, `goals`, `steps`, `tasks`, `partners` |
| POST | `/api/v1/archive/restore` | `{ items: [{ kind, id }], groups: [text], includeBelow }` | Restores several records, or whole groups, together: `{ restored, stillArchived, openGroups, records }`. `kind` is `VISION_AREA`, `DREAM`, `GOAL`, `STEP`, `TASK` or `PARTNER`. `openGroups` sent back as `groups` restores the rest |
| POST | `/api/v1/archive/undo-restore` | `{ records }` from the answer above | 204. Archives exactly those records again, with their marks and reasons. 400 when something new stands under one of them |

`{resource}` is `vision-areas`, `dreams`, `goals`, `steps` or `tasks`. Every call saves all of it or nothing. A record of someone
else answers 404 and changes nothing.

A vision area or dream comes back with the status it had; `PAUSED` only when that is not known. Archiving and restoring
change no other status: archiving the last open task of a step no longer completes the step or its goal. A partner
archived with the step that created it (`removePartner=true`) comes back with the step.

**Connector (MCP).** `restore_item` follows the same rules and answers with the numbers. When records from before V102 lie under
the item it restores nothing: it answers `restored: false`, the numbers and a question for the person. Call it again with
`include_below` true or false for their answer. `undo_change` of an archive brings back all of it.

Migration `V180` adds the optional columns `archive_group` (vision areas, dreams, goals, steps, tasks, partners) and
`status_before_archive` (vision areas, dreams). It changes no existing row.

## One truth (V102)

`GET /api/dashboard` has a new part `signals`, decided by the same rules as `GET /api/reports/management`:
`{ blocked, blockedTasks, blockedSteps, goalsOffTrack, goalsAtRisk, criticalObstacles,
hiddenCriticalObstacles }`. `blocked` is the blocked tasks and the
blocked steps together; a step is blocked by an open critical obstacle on it or on one of its tasks. The lists hold
`{ id, title, where, reason }` and leave out what is hidden (V102.1): `blocked` counts it all the same, and
`hiddenCriticalObstacles` says how many critical obstacles are not in the list. All fields of before keep their meaning, `blockedTasks` (a number, tasks only) included.

The Management report's `headline` has a new `blockedSteps`; it is null in a report saved before V102.

## Search (V98)

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/v1/search?q=…` | Finds the signed-in person's records by a part of the title or name, or of the code, in any letter case. At most 5 of each kind, in the order of the kinds below |

Each result is `{ kind, id, code, title, parentTitle }`. `kind` is `VISION_AREA`, `DREAM`, `GOAL`, `STEP`, `TASK`, `OBSTACLE`, `PARTNER`,
`RESOURCE` or `MESSAGE`; `code` and `parentTitle` are left out when there are none. A message is found by its subject.

- Fewer than 2 characters give an empty list; more than 200 answer 400. `%` and `_` are ordinary characters.
- Only the person's own records, never archived ones, and only the kinds their role may open. Journal entries, gratitude, reviews and
  other private reflections are never searched.
- `q` is never written to a log.

`GET /api/v1/nav/preferences` has a new field, `knewOldOrder`: true for an account from before V77, which is told
once about the new order.

## Show and hide (V102.1)

```text
PATCH /api/vision-areas/{id}/visibility
PATCH /api/dreams/{id}/visibility
PATCH /api/goals/{id}/visibility
PATCH /api/steps/{id}/visibility
PATCH /api/tasks/{id}/visibility
```

Body `{"hidden": true}`. The answer gives `hidden`, `hiddenBy` and how many `dreams`, `goals`, `steps` and `tasks` under
the record follow it. An archived record cannot be hidden or shown (400); another person's record is 404.

- Records of the five levels carry `hidden` (their own setting) and `hiddenBy` (the highest hidden record, themselves
  included: `kind`, `id`, `code`, `title`; null when in view).
- `GET /api/tasks?includeHidden=false` leaves out what is out of view, on the server, so page totals match. Default `true`.
- `GET /api/search?q=…` leaves hidden plan records out; add `includeHidden=true` to find them.
- `GET /api/dashboard`: `attention.hiddenNeedingAttention` counts blocked tasks and critical obstacles on hidden records.
- Claude connector: `set_visibility` (write access); plan records say `hidden` and `hidden_with`.

## Changing records and Undo (V103)

`POST /api/v1/record-changes` changes one field of up to 100 records of the signed-in user. Each record is saved on its
own and answered; one refusal does not stop the others.

```json
{
  "changes": [{ "kind": "TASK", "id": 12, "field": "PRIORITY", "from": "MEDIUM", "to": "HIGH" }],
  "blockerReason": null, "changeNote": null, "confirmed": false, "rootCause": null
}
```

| Part | Values |
|---|---|
| `kind` | `TASK`, `STEP`, `GOAL`, `DREAM`, `OBSTACLE`, `PARTNER` |
| `field` | `STATUS`, `PRIORITY`, `SEVERITY` (obstacles), `DATE` |
| `from`, `to` | The name of the value, or a date as `yyyy-MM-dd`; null for no date. `from` is what the person saw |
| `blockerReason` | Saved on a task moving to Blocked that has none |
| `changeNote` | The answer to "What changed?" |
| `confirmed` | Completes a goal whose steps are still open |
| `rootCause` | Saved on an obstacle moving to Resolved without one |

The answer is `{ "results": [...] }`. Each result has `saved`, the `record` (as saved, or as it is now), the `related`
records the server changed with it, and for a refusal a `code` and `reason`: `ARCHIVED`, `CHANGED_ELSEWHERE` (with
`current`), `NEEDS_REASON`, `NEEDS_TASK`, `OPEN_STEPS`, `NEEDS_WHY`, `NEEDS_DECISION_CHECK`, `NEEDS_ROOT_CAUSE`,
`NEEDS_FORM`, `DATE_BEFORE_CHILD` and `DATE_BEFORE_START` (with `suggestion`), `DATE_REQUIRED`, `NOT_FOUND`, `RULE`,
`FAILED`. A saved task dated after its step has `warning.code` `AFTER_STEP_DATE`.

`POST /api/v1/record-changes/undo` takes `{ "entries": [...] }`, the `undo` texts of an earlier answer unchanged. They are
signed and belong to one person. A record changed again since is left as it is and named.

## Coach and admin pages (V104)

- `GET /api/coach/participants`: each participant also has `riskCodes` (`FEWER_FINISHED`, `SLIPPING`, `OVERDUE`,
  `ATTITUDE`), `lastCommentAt` (the newest comment by the signed-in coach, or null), `neverStarted`, `joinedAt` and
  `journalsShared`.
- `GET /api/nav/attention`: `openAlerts` counts the open wellbeing alerts the caller is the one to see; 0 without coaching
  rights. The open alerts of a cohort follow it to a new coach.
- `GET /api/admin/security-events`: `type` may be repeated; `accountId` lists the events of one account. The answer's
  `accountNames` (account number to name) is filled only for a caller with *View users*; a number without a name is an
  account that no longer exists.
- The reason for resetting two-step sign-in or removing biometric devices may have 300 characters.

## Orbit theme (V102.2)

`/api/preferences/appearance`: `themePreset` also accepts `ORBIT`, and `interfaceStyle` also accepts `ORBIT`. No other
change.

## Liquid Glass — Premium theme (V102.3)

`/api/preferences/appearance`: `themePreset` and `interfaceStyle` also accept `LIQUID_GLASS_PREMIUM`. A new optional
boolean `solidSurfaces` (default `false`) is saved and returned: the Glass or Solid choice of that style.

## Management Report as a web page (V125)

- `GET /api/reports/saved/{id}.html?language=en|km&sections=`: a **final** report as one HTML file (`text/html`, always an
  attachment). It has the sections, sentences and figures of the PDF, no script, and loads nothing. `409` while the report
  is in progress, `404` for another person's report. The download limit applies, and the download history lists it with
  `format` `html`.
- `executiveSummary[0]` in every report answer is now a headline: "1 of 3 goals is off track, 1 is at risk." A final report
  gets it too, because the sentences are made from its fixed figures when it is read.

## Learning and growth pages (V107)

- `GET /api/growth/setbacks`, `/criticism-entries`, `/character-entries`, `/relationship-entries` and `GET /api/verses`:
  `includeArchived=true` adds archived entries. Each entry has `archived`.
- `POST /api/growth/{setbacks|criticism-entries|character-entries|relationship-entries}/{id}/restore` and
  `POST /api/verses/{id}/restore`: brings an entry back as it was. `204`, or `404` for another person's entry. A verse is
  the verse of its day again unless that day has another one by now.
- `GET /api/growth/privacy`: who can read the caller's private entries now: `coachName`, `coachReadsJournals`,
  `dreamCoachReadsJournals`, `assistantReadsPlan`, `assistantReadsReflections`, `assistantReadsCriticism`, and the names of
  connected apps in `planApps`, `reflectionApps` and `criticismApps`.
- `GET /api/growth/entry-tasks/{SETBACK|CRITICISM|WEEK_ACTION|FEAR}`: the tasks the caller's own entries of one kind led to:
  `entryId`, `taskId`, `title`, `status`, `dueDate`, `archived`. This link is in no other answer: not in the entry, the
  task, a coach's view, an export or a connected app.
- `PUT /api/growth/entry-tasks/{kind}/{entryId}` with `{"taskId": 40}` remembers a task, and with `{"taskId": null}`
  forgets it. `204`; `404` when the entry or the task is another person's; an archived task is refused.
- `GET /api/growth/where-i-am?language=en`: `nextLesson` (`number`, `title`), `weekAction` of the focus chain (`text`,
  `done`), `setbacksWithoutNextTry`, `changesNotMade`, and `readyAgain` (`check` `FULL` or `PROFILE`, `since`). A part
  without content is `null` or `0`.
- `GET /api/modules`: each lesson has `planShowsIt`: it is open and the plan already proves it, so
  `PUT /api/modules/{number}/completion` with `{"rows": []}` finishes it.

## Looking back, reporting and sharing (V108)

**A review leads to the plan**

- `POST /api/v1/follow-ups` also takes `sourceType: REVIEW` with `sourceId` (the review) and `sourceText` (the line of its
  next actions, 1 to 500 characters). `stepId` or `goalId` is required. A review takes up to 50, and several may be open.
- `DELETE /api/v1/follow-ups/{id}` takes back any task of a review within 2 minutes while it is untouched, not only the
  newest.
- `GET /api/v1/follow-ups`: for a review each row also has `sourceText`, `reviewType`, `reviewStart` and `reviewEnd`. In
  the coach's view `sourceText` is always null.
- `GET /reviews…`: each review has `followUps`: `id`, `line`, `kind`, `recordId`, `code`, `title`, `status`, `date`, `done`,
  `archived`. Each of its `dreamDecisions` also has `dreamStatus` and `dreamArchived`, as they are now.
- `GET /reviews/period?type=WEEKLY`: also `previous`, the finished review of the week before, or null.
- `GET /api/daily-plan`: also `weekFocus`, the focus written in the finished weekly review of the week before, or null.

**Sharing**

- `GET /api/v1/shared-by-me`: everything the caller shares, newest first: `kind` (`PLAN`, `REPORT`, `COACH`), `id`,
  `recordId` (the dream or the report), `title`, `sharedFor`, `createdAt`, `expiresAt`, `revokedAt`, `open`, `paused` (open,
  but its dream or report is archived or hidden), `viewCount`, `lastViewedAt`. Never the address of a link. Each kind is
  stopped where it was before.
- `POST /api/v1/plan-shares/preview` takes the body of `POST /plan-shares` and answers what the reader would get. It makes
  no link and counts no opening.
- `GET /api/shared-plans/{token}`: also `asOf`, when the server read the plan.

## A shared report in the reader's language (V110)

- `GET /api/public/reports/{token}?language=en|km`: optional. The sentences VMS writes come in that language; without it, in the
  language of the report. `language` in the answer stays the language of the report, and what the sender wrote is not
  translated. Any other value answers 400.

## People and resources who can help (V109)

All additions are optional; without them the answers are as before.

| Request | Choice | Meaning |
|---|---|---|
| `GET /api/v1/helpers` | `resourcesOnly=true` | Leaves people and organizations out |
| `GET /api/v1/helpers/summary` | `resourcesOnly=true` | Counts no people or organizations |
| `GET /api/v1/helpers/summary` | `includeArchived=true` | Counts archived helpers too |
| `GET /api/v1/partners` | `helpsWith=MONEY` | Only people whose helper is for this kind of obstacle |

The page of a person (109.1.0):

| Request | Meaning |
|---|---|
| `POST /api/v1/contact-logs/{id}/restore` | Brings an archived contact back, with its points and tasks. `204`; `404` for another user's contact |
| `GET /api/v1/partners/{id}/story` | Each action now has `obstacleId`: the obstacle an action on an obstacle, or on a helper of one, belongs to |

Finding who can help (109.2.0):

| Request | Meaning |
|---|---|
| `GET /api/v1/partners?help=ASKED` | Only people with an open obstacle where the help is in this state: `TO_ASK`, `ASKED`, `HELPING`, `DONE`; `NOT_LINKED` gives those on no open obstacle |
| `GET /api/v1/partners` | Each person has `openObstacles`: `obstacleId`, `title`, `helpStatus`, `askedOn`; what needs your move comes first |
| Obstacle answers | Each entry of `helpers` has `askedOn` |

Stages (109.3.0):

| Request | Meaning |
|---|---|
| `GET /api/v1/partners?stage=IN_TALKS` | People at one of the five stages: `IDENTIFIED`, `CONTACTED`, `IN_TALKS`, `AGREED`, `DECLINED`. `status=` still works |

## Unfinished plans and Not now (V113)

All need a signed-in user and answer for that user's own records only; another user's dream answers 404.

| Method | Path | Notes |
|---|---|---|
| GET | `/api/ai/plan/drafts` | The list of V111 (below) also has `expiresAt`, the day the draft goes |
| POST | `/api/ai/plan/drafts/{dreamId}/keep` | Keeps the draft 90 days from now, without changing it → the draft. 404 when there is none |
| POST | `/api/ai/plan/drafts/{dreamId}/restore` | Body `{ "draft": { "stage", "content" }, "aiRequestsUsed": 4 }`. Undo of a discard: saves the draft again with the AI requests it had used, never fewer than are counted now |
| POST | `/api/streamline-reviews/candidate-dismissals/undo` | Body `{ "dismissals": [{ "anchorType", "anchorId", "rule" }] }`. Takes back Not now → 204. One that is not hidden changes nothing |

- A draft lives 90 days after its last change (`expiresAt`). Migration `V190` moved the drafts of before.
- The links of `GET /api/growth/setup` for goals and steps carry `?stage=GOALS` and `?stage=STEPS`.

## Your day and your week (V111)

**One time zone.** The saved zone of the signed-in person decides "today" in every answer: `overdue`, the counts of the
Dashboard and the menu, repeating tasks, the week plan, reminders and the connector. A coach's request about a participant uses
the participant's day.

- `GET /api/v1/account/time-zone`: `timeZone`, or null while none is saved.
- `PUT /api/v1/account/time-zone`: `timeZone` (an IANA name; another value answers 400) and `onlyIfNone` (true only for the
  browser's zone at the first visit: a saved zone is then kept and answered). It changes no date in the plan.
- `PUT /api/v1/account/reminders`: `timeZone` is optional and only used while no zone is saved. The answers of sign-in and
  renewal have `timeZone`.
- `GET /api/v1/daily-plan`: without `date` and `tz` it is the person's own today.

**The daily plan**

- `groups.comingUp` also has the open tasks and steps planned for the week of the date, before the others. Each item has
  `plannedWeek` and `plannedThisWeek`. The planned week adds no hours and makes nothing late.
- `week[]`: `due`, the open items due on a day after the date; 0 for the date and the days before it.
- `dayHours` and `comingDays[]` (the 7 days after the date): `date`, `due`, `plannedHours`, `unestimated`, `workDay`.

**The week plan**

- `GET /api/v1/tasks/week-plan`: also `hours` (`planned`, `unestimated`, `perWeek` or null) and `lastWeekOpen` (`kind`, `id`,
  `title`, `dreamTitle`: planned for the week before and still open; only for the present week). Each of `steps` also has
  `dueDate`, `progressPercent`, `taskCount`, `goalId`, `dreamId` and `dreamTitle`.
- `PATCH /api/v1/tasks/planned-week`: also `stepIds`. At least one task or step is required. An id of another person answers
  404 like one that does not exist, and nothing is changed.

**Plans in progress**

- `GET /api/v1/ai/plan/drafts`: the caller's unfinished plan builder drafts, the current dream's first: `dreamId`, `dreamTitle`,
  `currentDream`, `stage`, `newItems`, `updatedAt`. Never their content. Drafts of archived or hidden dreams are left out. It
  works with AI off.

A participant's detail for a coach has `today`, the participant's day. The time zone itself is not in it.

## Moving dates (V112)

All dates are `yyyy-MM-dd`. Kinds are `DREAM`, `GOAL`, `STEP` and `TASK`. Only the signed-in person's own active records
can be named; anything else answers 404.

| Call | Does |
|---|---|
| `POST /api/v1/date-moves/preview` | Shows what a move would change; saves nothing |
| `POST /api/v1/date-moves` | Saves the same move in one transaction |
| `POST /api/v1/date-moves/dates` | Sets several dates (`items: [{kind, id, startDate?, endDate}]`), all or none |
| `POST /api/v1/date-moves/undo` | Takes back a save with its `undoToken` |

A move: `{kind, itemId, withChildren, days | toDate, anchorItem, onlyLate, include: [{kind, id}], extend: [{kind, id}]}`.
With `toDate`, the item's own end date lands there when `anchorItem`, else the first open date of what moves does.

The answer has `saved`, `days`, `lastDay`, `items` (old and new dates), `leftOut` (`FINISHED`, `NO_DATE`, `NOT_LATE`),
`conflicts`, `commitmentStartDate` and, once saved, `undoToken`. A `blocking` conflict (the moved parent would end before
its child) means nothing was saved: answer it with `include` or `extend`, or choose other days. A conflict that is not
blocking is a child ending after its parent, which is allowed. A parent with a fixed schedule is never changed.

Undo answers `{restored, kept}`; `kept` lists records whose date was changed after the move and was therefore left.



## Your language at sign-in (V114)

- Every answer that opens or renews a session has `language`: `en`, `km`, or null when the account has none.
- `POST /api/admin/users` takes an optional `emailLanguage` (`en`, `km`, `both`) for the invitation email; `both` when left out.
- `POST /api/admin/users/{id}/invitation` takes an optional body with the same `emailLanguage`.
- `POST /api/auth/reset-password/check` `{ "token" }`: public. `{ "works": true }` or `false`, never why or whose. It changes
  nothing. 20 tries in 15 minutes from one network, then 429.
- `GET /api/auth/sign-in-methods` also has `passwordResetMinutes`: how long a reset link works.

## Paused dreams and reminders (V112)

- `GET /api/v1/daily-plan` leaves out work under a paused dream and adds `pausedDreamCount`. `undatedStepCount` leaves
  out finished steps and paused dreams.
- Dashboard and management report late counts leave out paused dreams.
- `POST /api/v1/public/reminder-links/{token}?nextMonday=true` moves a Move link's item to next Monday instead of
  tomorrow; Undo is unchanged.

## Moving in the plan (V115)

`POST /api/v1/plan-moves` puts a goal under another dream, a step under another goal or a task under another step, at the
end. It is saved completely or not at all, and changes no title, date, status or priority of the moved item.

```json
{ "kind": "TASK", "itemId": 12, "parentId": 7 }
```

| Part of the answer | Meaning |
|---|---|
| `kind`, `id`, `parentId`, `parentTitle` | What was moved, and where to |
| `position`, `count` | Its place among its brothers, from 1, and how many there are |
| `removedLinks` | "Starts after" links that were taken away, as both steps must stand under one goal: `stepId`, `title`, `afterStepId`, `afterTitle` |
| `later` | `date` and `parentDate` when it ends later than its new parent, else null. Its dates stay |
| `parents` | The old and the new parent and what is above them: `kind`, `id`, `title`, `progressBefore`, `progressAfter`, `reopened` (a completed one that is In progress again) |
| `undo` | What to send back to undo the move |

A parent of another person or one that does not exist answers 404. An archived item or parent, and the parent it is under
already, answer 400 with the reason.

`POST /api/v1/plan-moves/undo` takes `{ "undo": "..." }`, unchanged. It is signed and belongs to one person. It brings back the
old parent, the old place and the removed links, and answers in the same form with `undo` null. When the item was moved or
archived since, or its old parent was archived or deleted, nothing is changed and the answer says why.

**Change of behaviour:** `PUT /api/tasks/{id}` with another `stepId` and `PUT /api/goals/{id}` with another `dreamId` now put
the item at the end of the new parent instead of keeping its old `sortOrder`. `PATCH …/reorder` sets any order.

## Getting help from other people (V106)

| Call | What it does |
|---|---|
| `POST /api/v1/communication-messages/{id}/answer` | Saves what the person answered to a sent message. Body: `answer` (`WILL_HELP`, `NOT_NOW`, `CANNOT_HELP`), optional `note`, and `followUpDate` (needed for `NOT_NOW`: after today, within a year). Returns what changed and an `undo` object. |
| `POST /api/v1/communication-messages/{id}/answer/undo` | Takes the `undo` object back. |
| `POST /api/v1/obstacles/{obstacleId}/helpers/{helperId}/answer` and `/undo` | The same for a person asked on an obstacle without a message. |
| `GET /api/v1/follow-ups-due` | One line for each request; rows carry `obstacleTitle`, `askedOn`, `dueOn`. |
| `GET /api/v1/follow-ups-due/waiting` | Every request still waiting, due or not. |

- `help_status` also takes `CANNOT_HELP`. A helper carries `cannotHelp`, the number of obstacles with that status.
- `POST /api/v1/communication-messages/{id}/sent` and `POST /api/v1/obstacles/{id}/ask-for-help` default to a follow-up
  in 7 days; `noFollowUp: true` sends without one.

## Saving once, and what became of a reminder (V118)

**`Idempotency-Key`.** The creates of vision areas, dreams, goals, steps, tasks, obstacles, helpers, partners, messages,
reviews, progress notes, habits, gratitude entries and journal (fear) entries read this optional header. Use a new random
value for each save and the same value when you send that save again. A repeated number creates nothing and answers with the
first record as it is now. A second request that comes while the first is worked on waits for it. A refused request frees the
number. Numbers belong to one person and are forgotten after 24 hours.

| Answer header | Meaning |
|---|---|
| `Idempotency-Saved-At` | The record was made by an earlier request, at this time |
| `Idempotency-Changed` | `true` when the body differs from the first one; the later changes are not saved |

| Call | What is new |
|---|---|
| `GET`, `PUT /api/account/reminders` | `last`: `result` (`SENT`, `FAILED`, `NOTHING_TO_SAY`, `RESTING`), `at`, `places` (`EMAIL`, `PUSH`), `reasons`, `startsAgainOn`. `pausedUntil`: the day they start again, at most 31 days ahead; today or earlier ends the pause |
| `GET /api/reminders/devices` | `notArriving`; each device has `stoppedAt`. Stopped devices are removed after 30 days |
| `POST /api/reminders/devices` | Optional `replaces`: the id of the earlier entry of this browser |
| `POST /api/public/reminder-links/{token}?choice=` | For "Fewer or no reminders": `KIND`, `PAUSE` or `ALL` (default). The answer has `kind`, `choice` and `pausedUntil`. `/undo` takes it back for 10 minutes |
| `GET /api/admin/growth-metrics` | Each reminder week has `less` and `paused` |

## Module content: version and the text from before (V119)

`GET /api/v1/admin/modules?language=` and `PUT /api/v1/admin/modules/{number}/content/{language}` also answer:

| Field | Meaning |
|---|---|
| `version` | The version of the text in this language; `0` while the language has no text of its own |
| `previous` | The text from before the last save: `title`, `summary`, `guidance`, `exerciseInstructions`, `fields`, `replacedAt`, `replacedBy`. `null` when there is none |

- `PUT` takes an optional `version`. When the text was changed by someone else since that version, the answer is `409` and
  nothing is saved. Without it, the save works as before.
- `POST /api/v1/admin/modules/{number}/content/{language}/restore` with `{ "version": 3 }` swaps the text with the one from
  before. It needs **Manage module content**, answers the module, and is written to the security log as a content change.
  `400` when there is no earlier text, `409` when the version is not the newest.

## Dream conversion (BRD 69)

- `GET /api/daily-log/next-dream-step`: today's next step of the current dream (`step`, `goalTitle`, `plannedThisWeek`, `chosen`, `openSteps`). `hasSteps` is false when the dream has no step at all. Choosing and finishing a step use `PUT /api/daily-log/{date}` with `topStepId` and `stepDone`.
- `GET /api/admin/growth-metrics` has a `dreamConversion` section. A figure's `unit` can be `PERCENT`, `MINUTES`, `COUNT` or `POINTS`.

## Page speed (V130)

`POST /api/page-timings` — signed in. Body: `{"page":"today","contentMs":3200,"loadMs":4100}`, where `page` is one of
`today`, `dashboard`, `vision-map`, `tasks`, `goals`, `obstacles`, `partners` and the times are 0 to 600000. Answers
`204`. The times are written to the server log only; nothing is saved.

## Current situation (V134)

What a person has today, one for each person and private to them. Every call answers the whole situation.

| Call | What it does |
|---|---|
| `GET /api/current-situation` | `started` is false when nothing was saved. `checkDue` is true 30 days after `checkedAt` |
| `PUT /api/current-situation/parts/{part}` | `WORK`, `BACKGROUND`, `SKILLS` or `RESOURCES`. Saves that part as sent: a row in `entries` with an `id` is changed, one without is added, one left out is removed. `noAi` and `keepPrivate` belong to the part. `hoursPerWeek` is the plan's own hours |
| `PUT /api/current-situation/fields` | `{ "fields": [...] }`, at most 10, in order. `type` is `TEXT`, `NUMBER`, `MONEY` (needs `currency` `USD` or `KHR`), `DATE` or `YES_NO` (`YES` or `NO`); `effect` is `HELPS`, `LIMITS` or `INFO` |
| `POST /api/current-situation/still-right` | Says that it is still right today |
| `GET /api/current-situation/files` | The kept files: `kind` (`RESUME`, `COVER_LETTER`), `fileName`, `type`, `sizeBytes`, `latest`, `uploadedAt` |
| `POST /api/current-situation/files?kind=` | Multipart `file`, `.docx` or `.pdf`, at most 5 MB, 10 an hour. The file before it becomes the earlier version; an older one is deleted. Answers the list |
| `GET /api/current-situation/files/{id}/content` | The same bytes, as a download |
| `GET /api/current-situation/files/{id}/text` | `{ text, shortened }` of a Word or PDF file without contact details. A scan, or a PDF whose words are broken inside, answers 400: paste its text |
| `POST /api/current-situation/files/pasted-text` | `{ text }` cleaned in the same way. Nothing is stored |
| `DELETE /api/current-situation/files/{id}` | Deletes it for good |
| `POST /api/ai/current-situation/read?language=` | `{ kind, text }` → `{ facts: [{ kind, title, organisation, details, startDate, endDate, evidence }] }`. Counts as an AI request. Nothing is saved |
| `POST /api/ai/dreams/{dreamId}/compare?language=` | `{ jobText }` (optional, at most 6,000 characters, not stored) → `{ lines: [{ asks, level, evidence, reason }] }`. `level` is `HAVE`, `PARTLY` or `NOT_SHOWN`; `evidence` is always in the person's own words. Only for a dream marked as about work or study. Nothing is saved |
| `PUT /api/strengths-profiles/{dreamId}/about-work` | `{ aboutWork }` |
| `PUT /api/self-assessment-items/{id}/top-gap` | `{ topGap }`. At most three gaps of a dream, and only ones that matter a lot |
| `PUT /api/self-assessment-items/{id}/next-action` | `{ stepId }`, `{ taskId }`, or `{ goalId, title, targetDate }` for a new step |
| `GET /api/self-assessment-items/{id}/helper-matches` | The person's own partners and helpers that fit the gap, each with `matchedOn` |

**Sharing My situation with a coach (V134 phase 5).** `GET /api/current-situation/share` answers `{ available, coachName, shared,
sharedOn, preview }`; `preview` is exactly what the coach would read. `PUT` with `{ shared }` turns it on or off; without a coach
it answers 400. The coach reads it at `GET /api/coach/participants/{id}/situation`, which answers 404 unless it is shared with
that coach. It has no files, no `MONEY` fields, no private parts, and does not say that something was left out.

**Money (V134 phase 4), for the owner only.** No other answer has an amount: not a step, a dream, a coach page or a shared plan.

| Endpoint | What |
|---|---|
| `GET`, `PUT /api/dreams/{id}/money` | `{ currency, moneyLeft, moneyMonthly }`; `moneyLeft` is what is left **today**, so saving it starts the count again. Answers also `leftNow`, `total`, `paid`, `withoutDate`, `withoutCost`, and the sums of `goals` and the costs of `steps` |
| `GET`, `PUT /api/steps/{id}/cost` | `{ estimatedCost }`; `null` is not known, `0` is free |
| `PUT`, `DELETE /api/steps/{id}/payment` | `{ paidCost, paidOn }`; `DELETE` takes it back |
| `GET /api/dreams/{id}/early-warnings` | `[{ kind, figures, hidden, on, amount, currency, count, items }]`; `kind` is `MONEY_SHORT`, `HOURS`, `COSTS_MISSING`, `TOP_GAP`, `NO_HELPER` or `SITUATION_OLD`. For `MONEY_SHORT`, `on` is the first day of the short month and each item has `fitsFrom` |
| `PUT /api/dreams/{id}/early-warnings` | `{ kind, figures, hidden }`; hidden while `figures`, a fingerprint, stays the same |

An item answers `level`, `topGap`, `nextAction`, `needs` (`ACTION`, `DATE`, `HELPER`), `linkedHelperId` and `coverExisting`. A
cover (`PUT …/cover`) also takes `partnerId` or `helperId`, for somebody or something that is there already.

**Comments on dreams (V139), goals and steps (V138), for their writer only.** `place` is `DREAM`, `GOAL` or `STEP`. Another person's dream, goal, step or
comment answers 404. A task keeps its notes in `/api/progress-logs`.

| Endpoint | What |
|---|---|
| `GET /api/plan-comments?place=STEP&recordId=4` | `[{ id, place, recordId, body, archived, createdAt }]`, newest first, without removed ones |
| `POST /api/plan-comments` | `{ place, recordId, body }`, 1 to 2,000 characters; takes an `Idempotency-Key` |
| `GET /api/plan-comments/{id}` | One comment |
| `DELETE /api/plan-comments/{id}`, `POST /api/plan-comments/{id}/restore` | Removes it, and brings it back |

## Bible settings (V140)

Administrators ("Manage AI settings"). The key is stored AES-GCM encrypted and is never returned.

| Method | Path | Notes |
|---|---|---|
| GET | `/api/admin/bible-settings` | `keySource` (`DATABASE`, `ENVIRONMENT`, `NONE`), `keyReadable`, `keyLast4`, who and when, `khmerVersionId`, last test |
| PUT | `/api/admin/bible-settings` | `{ "khmerVersionId": 85, "useForKhmer": true }`; turning on needs a passed test; another version turns it off |
| PUT | `/api/admin/bible-settings/app-key` | `{ "appKey": "..." }`; takes priority over `YOUVERSION_APP_KEY`; needs a fresh `ADMIN_BIBLE_KEY` code (`X-Step-Up`) |
| DELETE | `/api/admin/bible-settings/app-key` | Removes the saved key; needs a fresh `ADMIN_BIBLE_KEY` code |
| POST | `/api/admin/bible-settings/test` | Reads `PRO.1.1` of the version from YouVersion and stores the result |

`GET /api/daily-log?khmer=false` leaves out the Khmer Proverbs text (V137), for pages that do not show the chapter.

## Serenity (V146)

`/api/preferences/appearance`: `themePreset` and `interfaceStyle` also accept `SERENITY`. A new optional field,
`serenity`, holds the theme's settings. It is `null` until they have been saved once, and a `PUT` without it keeps them.

| Field | Values | Default |
|---|---|---|
| `scene` | `ALPINE_MEADOW`, `MISTY_FOREST`, `OCEAN_BREEZE`, `CHERRY_BLOSSOM`, `GOLDEN_HORIZON`, `STARRY_NIGHT`, `CLOUD_VALLEY`, `KHMER_SERENITY` | `ALPINE_MEADOW` |
| `lighting` | `AUTO`, `MORNING`, `DAY`, `SUNSET`, `NIGHT` | `AUTO` |
| `accent` | `OCEAN_BLUE`, `PINE`, `IRIS` | `OCEAN_BLUE` |
| `glassTransparency`, `sidebarTransparency` | 0 to 65 | 45, 40 |
| `blur` | 0 to 40 | 28 |
| `brightness` | 70 to 120 | 100 |
| `saturation` | 50 to 130 | 100 |
| `animationsEnabled`, `reducedTransparency` | `true`, `false` | `true`, `false` |
| `animationIntensity` | `LOW`, `MEDIUM`, `HIGH` | `LOW` |

`serenity` is saved as a whole: every field is required, and a value outside its range answers 400.
Migration `V206` adds one empty column to `app_users`; nothing else in the database changes.

## Claude connector: every detail and Streamline (V147)

No new path, tool or permission. Changes inside the tools of `/mcp`:

| Where | Change |
|---|---|
| Every tool | An unknown field is refused with the allowed names, and nothing is saved. In `start_plan_batch` only that row is refused |
| `get_item` | Codes VA-, D-, G-, S-, T-, H- and P-; every readable field with the parent |
| `get_record` | The same full detail for the plan kinds, now with `helper` and `review` |
| Add and update tools | The remaining details of the app's forms; `""` clears an optional field |
| `undo_change` | Also a step's backup path, switch sign, path in use and planned week |
| `get_insight` | View `streamline_preview` with `id` (G- or S-) |
| `archive_item`, `restore_item` | Also `record_kind` `verse` and `criticism_entry` |

| Kind | Actions | Views |
|---|---|---|
| `streamline_review` | `start`, `update_item`, `answer_many`, `delete_item`, `merge_item`, `restore_item`, `simplify_item`, `set_target`, `repeat_item`, `apply_batch`, `undo_batch`, `complete_stage`, `not_needed`, `abandon`, `cancel` | `next`, `summary`, `batches` |
| `streamline_ground` (id = the review's) | `save_goal`, `save_belief`, `save_part`, `save_option`, `remove`, `restore`, `order_beliefs`, `test_option`, `complete`, `not_needed` | |
| `streamline_candidate` | `dismiss`, `undo_dismiss` | |
| `contact_log` | `remove`, and now `restore` | |

`apply_batch` is all or none here, while `POST /api/streamline-reviews/{id}/apply-batch` keeps the actions before a failed one.

## Claude connector: the Plan checklist (V148)

No new path, tool or permission. Changes inside the tools of `/mcp`:

| Where | Change |
|---|---|
| `list_records` of `plan_status`, `get_insight` view `plan_status` | Each dream with its code and `next_row`; dreams that need work first |
| `get_record` of `plan_status` | `next`, and for each open row `how` and up to 50 `missing` items (`and_more` counts the rest); `draft`, `first_task`, `reached_goals` with `is_milestone` |
| `update_record` of `plan_status` | `resources_nothing_needed`, `resources_note`, `people_nothing_needed`, `people_note`; `undo_change` takes them back |
| `update_record` of `milestone` | `title`, `achieved_on`, `note`; an archived milestone must be restored first |
| `list_records`, `restore_item` for `milestone` | `include_archived`, and restore |
| `export_file` | `what` = `plan` with `dream`: the plan PDF |
| `prompts/get` | `finish_plan_checklist` with `dream` |

| Kind | Actions | Views |
|---|---|---|
| `plan_status` (id = the dream's) | `nothing_needed`, `clear_nothing_needed`, `hide_warning`, `show_warning` | `warnings` |
| `self_assessment` | `cover`, `remove_cover`, `set_top_gap`, `set_next_action`, `move_to_inner_blocker` | `helper_matches` |
| `strengths` | `snapshot`, `set_about_work` | |

`cover` takes `method` `PARTNER`, `DELEGATE`, `RESOURCE`, `LEARN` or `ACCEPT`. `remove_cover` with `archive_linked` and
`move_to_inner_blocker` archive a record, so they need `plan.archive`. Actions are not undone by `undo_change`.
The view `warnings` has `HOURS`, `TOP_GAP` and `NO_HELPER` only; money, costs and My situation never leave through the connector.

## Claude connector: Build my plan (V149)

No new path, tool or permission. Changes inside the tools of `/mcp`:

| Kind or tool | Actions | Views |
|---|---|---|
| `plan_draft` (id = the dream's code) | `add_goal`, `add_step`, `add_task`, `add_risk`, `add_helper`, `update_item`, `remove_item`, `set_stage`, `keep`, `discard`, `fill_dates`, `add_to_plan`, `undo_last_add` | `check`, `load`, `last_add`, `dates`, `dates_fix`, `dates_spread`, `dates_more_time` |
| `plan_capacity` | get and update | |
| `task` | also `split` | |
| `step` | also `find_help_step` | |
| `obstacle` | also `find_help_step`, `release_expectation`, `ask_for_help`, `record_answer`, `undo_answer` | |
| `helper` | also `link_partner` | |
| `message` | also `undo_sent` | |
| `inner_blocker` | also `make_habit` | |
| `saved_report`, `verse` | also `set_sections`, `move_series`, `remove_translation` | |
| `setback`, `character`, `relationship` | `restore_item` works; `include_archived` is honoured | |
| `reorder` | also parent `vision_areas` | |

The full `describe_kinds` answer now names a kind's actions only when it has one or two; otherwise it gives their number.

## Claude connector: obstacles from start to finish (V151)

No new path, tool or permission. Changes inside the tools of `/mcp`:

| Where | Change |
|---|---|
| `list_records`, kind `obstacle` | `parent` (D-, G-, S- or T- code), `filter` and `include_archived`; each row has `on`, `next_step` and `needs_step` |
| `filter` values | `open`, `closed`, `needs_step`, `find_help`, `ask`, `waiting`, `follow_up`, `write_answer`, `close` |
| `get_record`, kind `obstacle` | Also `to_resolve`, `to_accept`, the next step's helper, the action of the obstacle and of each helper, and for a PARTNER obstacle the four conflict answers. Views `story` and `related` |
| `add_obstacle` | Also `status`, `helpers` (`helper`, `help_status`, `note`; at most 10), `dream` and the four conflict answers; only `title` is required, with a `step` or `task` |
| `update_obstacle` | Also `step`, `task` or `dream` to move it, and the four conflict answers. `note` says when a task is no longer Blocked, or still is |
| `undo_change` | Solving an obstacle: its task is Blocked again with the old reason, while it is still In Progress. A first place on a step or task is not undone |

Conflict answers: `no_character_attacks`, `stayed_on_incident`, `no_threats_or_sarcasm`, `defined_win_win`.

| `run_action`, kind `obstacle` | Inputs |
|---|---|
| `ask_for_help` | `helper` or `person_name`, `message_body`, `subject`, `mark_sent`, `follow_up_date` |
| `record_answer` | `helper`, `answer` (`WILL_HELP`, `NOT_NOW`, `CANNOT_HELP`), `note`, `follow_up_date`; answers `undo` |
| `undo_answer` | `undo` |
| `find_help_step` | `title`, `target_date`, `goal`, `create_partner` |
| `add_action` | `helper`, `kind` (`TASK`, `STEP`), `title`, `date` |
| `release_expectation` | None; cannot be taken back |

The actions of V149 keep their names and inputs; they now answer the obstacle in full and refuse an archived one. `add_action` is new.

## Claude connector: monthly review (V152)

No REST change. In the connector:

- `get_record` with kind `monthly_review` and any date in the month answers the month's review, `dreams_to_decide`,
  `completed`, `stuck`, `overdue`, `waiting_requests`, `missing`, `vision_check` and `next`. `list_records` gives one
  row per monthly review; `include_archived` adds the archived ones.
- `update_review` also takes `set_dream_decisions`, `remove_dream_decisions`, `add_top_items`, `remove_top_items`,
  `add_lines` and `remove_lines`.

## Claude connector: the weekly review (V153)

No new path, tool or permission. One kind in the tools of `/mcp`:

| Kind | Id | Read | Action |
|---|---|---|---|
| `weekly_review` | any date in the week | `list_records`, `get_record` | `save` |

`save` inputs, all optional: `moved` (codes), `extra_moved`, `in_the_way`, `summary`, `lessons_learned`, `next_actions`,
`top_items` (up to 3 step or task codes), `diligence`, `diligence_note`, `next_week_focus`, `top_verse_id`, `letter_rank`,
`related`, `finish`. It writes through the same service as `/api/reviews`; `undo_change` takes a save back.
Archive and restore use `archive_item` and `restore_item` with kind `review` and the `review_id`.

## Claude connector: My situation and money (V150)

| Method | Path | What |
|---|---|---|
| DELETE | `/api/v1/connector/grants/{id}/situation` | Stops one connected app reading or changing My situation and money |

New OAuth scope `situation` (not ticked by default; changing also needs `plan.write`; AI consent required). No new tool.

| Kind | Id | Actions | Needs |
|---|---|---|---|
| `my_situation` | none | `update_part`, `add_row`, `change_row`, `remove_row`, `add_field`, `change_field`, `remove_field`, `still_right` | `situation` |
| `step_cost` | step code | `set_cost`, `pay`, `undo_payment` | `situation` |
| `dream_money` | dream code | `save` | `situation` |
| `early_warning` | dream code | `hide`, `show` | `situation` |

`early_warning` has `MONEY_SHORT`, `COSTS_MISSING` and `SITUATION_OLD` only; the others stay on `plan_status` (V148).

These actions are not undone by `undo_change`; those on `my_situation`, `step_cost` and `dream_money` answer the value
before. No situation text or amount is kept in the change history.

## Claude connector: journal entry to task

No new path, tool or permission. Changes inside the tools of `/mcp`:

| Kind | `run_action` `link_task` | `get_record` view | Permission |
|---|---|---|---|
| `setback`, `fear` | `id` = entry, `inputs: { task }` | `task` | `reflections` and AI consent |
| `criticism_entry` | `id` = entry, `inputs: { task }` | `task` | `criticism` too |
| `chain_plan` | `inputs: { week_action_id, task }` | `linked_tasks` | `plan.write` to link, `plan.read` to read |

`task` is a code such as `T-004` or an id; `""` removes the link. The answer holds `task` and `previous_task`, so the
change can be put back (`undo_change` does not undo it). The rules are those of `PUT /api/growth/entry-tasks/{kind}/{id}`.

## Claude connector: saved report sharing

No new path or tool. Changes to the `saved_report` kind of `/mcp`:

| `run_action` / view | Inputs | Same rules as | Permission |
|---|---|---|---|
| `create_link` | `sections`, `expires_in_days` (7, 30, 90) | `POST /reports/saved/{id}/shares` | `plan.write` and `sharing` |
| `revoke_link` | `share_id` | `PATCH .../shares/{shareId}/revoke` | `plan.write` |
| `share_with_coach` | `sections` | `PUT .../coach-share` | `plan.write` and `sharing` |
| `unshare_coach` | | `DELETE .../coach-share` | `plan.write` |
| view `share_links`, `coach_share` | | `GET .../shares`, `GET .../coach-share` | `plan.read` |

The link is answered once. `undo_change` does not undo these; use `revoke_link` or `unshare_coach`.
