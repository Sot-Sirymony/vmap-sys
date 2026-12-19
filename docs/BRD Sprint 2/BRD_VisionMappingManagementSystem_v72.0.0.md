# Business Requirements Document

> **Document note:** BRD **V72.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> [BRD V71.0.0](BRD_VisionMappingManagementSystem_v71.0.0.md). Everything in those documents stays in force unless a
> requirement below changes it.
>
> **Source:** the product owner's request of 19 Dec 2026: "on Web Claude I want to connect to my website from
> Connectors, as an MCP connection." Checked against the code on `main` (commit `85e0018`) and against Claude's public
> help article *Getting started with custom connectors using remote MCP* and the MCP authorization specification
> (2025-06-18). Statements not found in any source are marked **Assumption**; missing facts are marked `[TBC]`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v72.0.0 · **Status:** Draft for product owner review ·
> **Date:** 19 Dec 2026

---

## 1. Executive Summary

A VMS user should be able to open Claude on the web (claude.ai), add VMS as a **custom connector**, sign in with
their VMS account, and then talk about their own plan in Claude:

- "What should I do today?"
- "Which of my tasks are blocked, and why?"
- "Add three steps under my goal *Prepare one concept note*."
- "Mark *Search PubMed* as done."

To do this, VMS gets two new parts on the backend:

1. **A sign-in service for apps (OAuth 2.1).** Claude sends the user to a VMS page, the user signs in as they do
   today (password, two-step sign-in, Google), sees what Claude will be allowed to do, and agrees. VMS then gives
   Claude a token that works only for that user's own data. The user can disconnect Claude at any time from
   Account → Connected apps.
2. **An MCP server** at one HTTPS address (for example `https://<backend>/mcp`) with a small set of **tools**. Each
   tool calls an existing VMS service, so all current rules (user scoping, status rules, Focus limit of three,
   soft delete, D-17-1) apply unchanged.

The work comes in three phases: sign-in and connected apps; read-only tools; then tools that change the plan, which
Claude asks the user to approve one call at a time.

The app's own AI features and their $20 a month cap are not affected. Claude's work in this connector runs on the
user's own Claude plan.

---

## 2. Project Background

### Current state (checked in the code, 19 Dec 2026)

| Area | What exists today | Where |
|---|---|---|
| API | REST API under `/api/v1` (V33 controller standard), all user data scoped to the signed-in user (CLAUDE.md rules 13, 14) | `ApiPaths.V1`, `UserScope` |
| Sign-in | Email and password, two-step sign-in (V21), Google sign-in (V14), sign-in method switches (V24) | `AuthController`, `TwoFactorAccountController` |
| Tokens | Short access JWT (30 min by default) naming a server-side session; a rotated 256-bit refresh token, stored only as SHA-256 (V10) | `JwtService`, `AuthSessionService` |
| OAuth | Only as a **client** of Google (`spring-security-oauth2-jose`). VMS is **not** an OAuth authorization server for other apps | `pom.xml` |
| Security log | Security events and alerts (V24) | `security/audit` |
| Rate limits | `RequestRateLimiter` for Excel import and report sharing | `RequestRateLimiter` |
| AI consent | `ai_consent_at` on the user (V9 AI-NFR-03); journals reach AI only with consent | `AppUser` |
| Hosting | Backend on Render over public HTTPS (port 443) | `render.yaml` |
| Database | PostgreSQL with Flyway; latest migration `V154` | `db/migration` |

### Problems addressed

1. Users who already plan with Claude copy their dreams, goals and tasks into the chat by hand, and copy Claude's
   suggestions back into VMS by hand. The two get out of step.
2. The in-app assistant covers single screens (Get help, Build my plan, Streamline). It cannot answer questions
   across the whole plan in a free conversation.
3. There is no safe way to give an outside app access to one user's data: the only credentials are the user's own
   password and session tokens, which must never be shared.

### What Claude requires of a connector (from Claude's help article and the MCP specification)

| Fact | Source |
|---|---|
| Custom connectors are available on Free (one connector), Pro, Max, Ultra, Team and Enterprise plans. On Team and Enterprise, an Owner adds the connector and each member connects it | Claude help article |
| Claude connects from Anthropic's cloud, so the server must be reachable from the public internet on port 443. The same connector then works in claude.ai, Claude Desktop and the Claude mobile apps | Claude help article |
| Sign-in options are OAuth, an API key, or no sign-in. For OAuth, Claude can use automatic client registration (DCR), Claude's own client (CIMD), or a client ID and secret the owner enters | Claude help article |
| Claude's OAuth redirect address is `https://claude.ai/api/mcp/auth_callback` | Claude help article |
| The authorization server must issue refresh tokens; Claude asks for `offline_access` when the server lists it | Claude help article |
| The MCP server must publish protected resource metadata (RFC 9728); the authorization server must publish its metadata (RFC 8414); clients use PKCE | MCP authorization specification |
| Claude asks the user to approve tool calls, and users can turn tools off per chat. Research mode may call tools without asking, so tools that change data must be easy to turn off | Claude help article |

---

## 3. Business Objectives

### Short-term Goals

- A VMS user can connect VMS to claude.ai in under 2 minutes, with no technical steps beyond pasting one address.
- In Claude, the user can read their Today list, their plan tree and their blocked and late items.
- No user can reach another user's data through the connector (zero findings in the access sweep).

### Long-term Goals

- Users plan and review in Claude and VMS without copying text between them.
- The same sign-in service can later serve other trusted apps (for example a calendar or a phone shortcut) without
  new security work.

---

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- An OAuth 2.1 authorization server inside the VMS backend: metadata, authorization page with consent, token
  endpoint, refresh token rotation, revocation, and client registration for Claude.
- Account → **Connected apps**: see which apps are connected, what they may do, when they were last used, and
  **Disconnect**.
- A remote MCP server (Streamable HTTP) on the backend's HTTPS address, with read tools (phase 2) and write tools
  (phase 3).
- Security log events, rate limits and an admin switch to turn the connector off for everyone.
- A help page in VMS: "Use VMS in Claude", with the address to paste and what Claude can and cannot do.

**Out of scope**

- Publishing VMS in Claude's public connector directory (a later decision; needs Anthropic's review).
- Coach access through the connector. A coach's read-only access to participants (V9, D-6) stays in VMS only.
- Admin and user management tools. Admins keep using VMS.
- Excel import and export, Management Reports, PDF downloads.
- Fear and attitude journals, reflections, gratitude, the Criticism Log and other private logs (see BR-72-04).
- Deleting anything. Tools never delete or archive.
- An API-key sign-in option. OAuth only.

### Project Deliverables

| S. No. | Deliverable Name | Deliverable Description | Owner |
|---|---|---|---|
| 1 | Authorization server | OAuth 2.1 endpoints, metadata, consent page, token storage, revocation | Development (Claude Code) |
| 2 | Connected apps | Account page section and API to list and disconnect apps | Development (Claude Code) |
| 3 | MCP server | `/mcp` endpoint, protected resource metadata, read tools, write tools | Development (Claude Code) |
| 4 | Admin switch and limits | Turn the connector on or off; per-user and per-app rate limits | Development (Claude Code) |
| 5 | Automated tests | Unit, flow and access-sweep tests for every tool and every OAuth step | Development (Claude Code) |
| 6 | UAT script | `docs/UAT_V72.md`, run with a real claude.ai account | Development; run by Product Owner |
| 7 | Khmer review file | `docs/km-review-v72.csv` for the consent page, Connected apps and help page | Development; reviewed by Khmer reviewer |
| 8 | Documentation | `docs/USER_GUIDE.md` (Use VMS in Claude), `docs/API.md`, `docs/SECURITY.md`, `docs/THREAT_MODEL.md`, `docs/CHANGELOG.md` | Development (Claude Code) |

---

## 5. Assumptions & Constraints

### Assumptions

- **Assumption:** Spring Authorization Server and Spring AI's MCP server support both run on Spring Boot 3.5 and
  Java 17. To be confirmed in phase 1 with a build check (Q-72-01).
- **Assumption:** most users are on a Claude plan where they add the connector themselves (Free, Pro, Max). Team and
  Enterprise users need their Owner to add it first.
- **Assumption:** Claude's tool names and descriptions are in English. Claude answers in the user's language, so a
  Khmer-speaking user can still ask in Khmer.
- The backend's public address on Render stays stable. If it changes, users must reconnect.

### Constraints

- CLAUDE.md stack stays: Spring Boot, Spring Security, PostgreSQL, Flyway. No serverless, no other database.
- Claude connects from Anthropic's cloud. A server on `localhost` cannot be used from claude.ai; local tests use
  Claude Code or the MCP Inspector.
- Port 443 only, over HTTPS.
- Flyway migrations add tables only; no existing table changes shape (from `V155`).
- The V33 controller standard applies to the new REST endpoints for Connected apps. The OAuth and MCP endpoints
  follow their own standards (OAuth 2.1, RFC 8414, RFC 9728, MCP) and live outside `/api/v1`.

---

## 6. Functional Requirements

### 6.1 Phase 1: Sign in with VMS (OAuth 2.1)

| ID | Requirement | Priority |
|---|---|---|
| FR-72-01 | The backend publishes authorization server metadata at `/.well-known/oauth-authorization-server` (RFC 8414): issuer, authorization, token, revocation and registration endpoints, `code` as the only response type, PKCE `S256` as the only challenge method, and the scopes in FR-72-05 plus `offline_access`. | Must |
| FR-72-02 | Claude can register as a client. Supported: dynamic client registration (RFC 7591), limited to redirect address `https://claude.ai/api/mcp/auth_callback` (and others an admin adds), and a fixed client ID and secret that an admin creates for Team and Enterprise owners. Which is the default: Q-72-02. | Must |
| FR-72-03 | The authorization page uses the normal VMS sign-in (password, two-step sign-in, Google, and the V24 switches). A user who is already signed in in that browser goes straight to the consent step. | Must |
| FR-72-04 | The consent page names the app ("Claude"), lists in plain words what it will be able to see and change (from the scopes asked), and offers **Allow** and **Cancel**. It shows in the user's language (English or Khmer). | Must |
| FR-72-05 | Scopes: `plan.read` (see dreams, goals, steps, tasks, obstacles, helpers, partners and Today), `plan.write` (add and change goals, steps, tasks and obstacles, and change Today's top 3). The user can untick `plan.write` on the consent page. | Must |
| FR-72-06 | Tokens: an access token of 15 minutes for the MCP audience only, and a refresh token that rotates on every use and is stored only as a hash (as V10). Reusing an old refresh token revokes the whole grant. | Must |
| FR-72-07 | Account → **Connected apps** lists each grant: app name, scopes, date connected, last used, and **Disconnect**, which revokes all its tokens at once. | Must |
| FR-72-08 | Changing the password, turning on two-step sign-in, or an admin disabling the account revokes all grants, as it ends sessions today. | Must |
| FR-72-09 | An admin can turn the connector off for everyone (Admin → Security access). While off, the metadata says nothing is available, new sign-ins are refused, and existing tokens stop working. | Should |

### 6.2 Phase 2: The MCP server and read tools

| ID | Requirement | Priority |
|---|---|---|
| FR-72-10 | The backend serves MCP over Streamable HTTP at `/mcp` and publishes protected resource metadata at `/.well-known/oauth-protected-resource` (RFC 9728). A call without a valid token gets 401 with a `WWW-Authenticate` header pointing to that metadata. | Must |
| FR-72-11 | Every tool runs as the user in the token, through the same services and `UserScope` checks as the REST API. Another user's record answers "not found", never its content. | Must |
| FR-72-12 | Read tools (scope `plan.read`), each marked read-only: `get_today` (Focus, Stuck, Waiting, Late, Due today, as V55); `list_dreams`; `get_plan` (one dream's tree with progress); `find_items` (search titles across goals, steps and tasks); `list_blocked` (blocked tasks and steps with blocker reason and obstacles); `list_late`; `get_item` (one goal, step or task with its details); `list_helpers_and_partners` for an obstacle. | Must |
| FR-72-13 | Tool answers are short and plain: codes (`T-004`), titles, status, due date, progress and the VMS link to open the record. Lists return at most 50 items, with a note when there are more. | Must |
| FR-72-14 | Each tool description says in one or two sentences what it returns and when to use it, so Claude picks the right one. | Must |

### 6.3 Phase 3: Write tools

| ID | Requirement | Priority |
|---|---|---|
| FR-72-15 | Write tools (scope `plan.write`), each marked as changing data: `add_goal`, `add_step`, `add_task` (title, owner, due date, priority; defaults as in VMS), `update_task` (status, progress, due date, next action; Blocked needs a blocker reason, CLAUDE.md rule 6), `update_step_status`, `add_obstacle` (on a step or task, D-17-1), `add_to_today` (Focus, at most three, BR-71-06). | Must |
| FR-72-16 | Write tools follow every business rule of the REST API. A refused change returns the same plain message the app shows (for example "A blocked task needs a reason."), so Claude can tell the user. | Must |
| FR-72-17 | No tool deletes or archives (CLAUDE.md rule 12). | Must |
| FR-72-18 | Each change made through the connector is marked in the record's history as "via Claude", so the user can see it in VMS. | Should |
| FR-72-19 | A tool call that changes data more than 20 items at once is refused; Claude must ask again in smaller parts. | Should |

### 6.4 Help and visibility

| ID | Requirement | Priority |
|---|---|---|
| FR-72-20 | A help page "Use VMS in Claude" shows the address to paste, the steps on claude.ai (Settings → Connectors → Add custom connector), what Claude can and cannot do, and how to disconnect. It links from Account → Connected apps. | Must |
| FR-72-21 | The security log records: app connected, tokens refreshed (count only), app disconnected, grant revoked for reuse, and connector turned on or off. Tool calls are logged by tool name, user and time, never with their content. | Must |

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-72-01 | Security | OAuth 2.1 with PKCE `S256` only; no implicit flow, no password grant. Tokens are bound to the MCP audience and refused anywhere else, and the app's own access tokens are refused at `/mcp`. Client secrets and refresh tokens are stored only as hashes. |
| NFR-72-02 | Privacy | The connector sends Anthropic only what the tools return. Private logs stay out (BR-72-04). The consent page and help page say so. `docs/THREAT_MODEL.md` gains a section for the connector. |
| NFR-72-03 | Rate limits | At most 60 tool calls a minute and 2,000 a day per user; 20 authorize calls and 20 app registrations an hour per network; 300 token requests per 15 minutes per app, using `RequestRateLimiter` (settings `app.connector.rate-limit.*`). Over the limit: a plain "Try again in a minute" message. |
| NFR-72-04 | Performance | Read tools answer within 800 ms (p95) for a user with 500 open items. |
| NFR-72-05 | Testing | Backend line coverage ≥ 94%, branch ≥ 75%; Sonar new-code gate passes; one access-sweep test per tool (user A cannot reach user B's records); flow tests for the full OAuth path, refresh rotation, reuse detection and revocation. |
| NFR-72-06 | Cost | No call to Claude from VMS for this feature; the app's AI budget is not used. |
| NFR-72-07 | Language | The consent page, Connected apps and the help page have Khmer first drafts in `km.ts` and rows in `docs/km-review-v72.csv`. |
| NFR-72-08 | Availability | If the connector fails, the rest of VMS keeps working. Turning it off (FR-72-09) never needs a deploy. |

### Business rules

| ID | Rule |
|---|---|
| BR-72-01 | A connected app sees and changes only the data of the user who connected it, and only within the scopes the user agreed to. |
| BR-72-02 | A coach, admin or user manager gets no extra reach through the connector. Their connector works like any user's, on their own plan only. |
| BR-72-03 | The connector never deletes, archives or changes account settings. |
| BR-72-04 | Fear and attitude journals, Daily Log reflections, gratitude, the Criticism Log, Character Log, Relationship Log and Setbacks are never returned, whatever the AI consent setting. A later BRD may add them, with their own consent. |
| BR-72-05 | Disconnecting takes effect at once; the next tool call fails. |

### Decisions

| ID | Decision | Reason |
|---|---|---|
| D-72-01 | VMS is its own authorization server (inside the backend), not a separate service. | One deploy, one database, the same sign-in page and two-step sign-in. |
| D-72-02 | OAuth only; no API keys for the connector. | A key pasted into Claude can leak and cannot carry the user's consent or scopes. |
| D-72-03 | Read tools ship before write tools. | Users get value early, and the access rules are proved before anything can change. |
| D-72-04 | Tools reuse the existing services, not the REST controllers over HTTP. | The same rules and tests apply; no second copy of the business logic. |

### Open questions

| ID | Question | Proposed answer |
|---|---|---|
| Q-72-01 | Build the authorization server on Spring Authorization Server, and MCP on Spring AI's MCP server support? | Yes, after a phase 1 build check on Boot 3.5. If either does not fit, write the small parts needed by hand on Spring Security. **Built (2026-12-19): the fallback.** Sign-in lives in the React app with in-memory tokens, so Spring Authorization Server's server-side login page does not fit; the OAuth endpoints and a stateless MCP JSON-RPC endpoint are written by hand on Spring Security (`service/connector`). |
| Q-72-02 | Default client registration: automatic (DCR), or a fixed client ID and secret? | DCR for everyone, limited to Claude's redirect address; a fixed client for Team and Enterprise owners who want one. |
| Q-72-03 | Should `plan.write` be offered from the start, or only after a trial period with read tools? | Offer it in phase 3, unticked by default on the consent page. |
| Q-72-04 | Should the connector be on for all users, or only for accounts an admin chooses at first? | Admin-chosen accounts first (a pilot), then everyone. |
| Q-72-05 | Show the user what Claude changed today on Today (a "Changed in Claude" notice)? | Not now; the record history (FR-72-18) is enough. |

---

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-72-01 | On claude.ai, Settings → Connectors → Add custom connector, the user pastes the VMS address, is sent to VMS, signs in (with two-step sign-in when it is on), sees the consent page, taps Allow and returns to Claude connected. |
| AC-72-02 | In Claude, "What is on my Today?" lists the same items, in the same groups, as VMS Today for that date. |
| AC-72-03 | "Which tasks are blocked?" lists each blocked task and step with its reason and obstacles. |
| AC-72-04 | User A's connector cannot read or change any of user B's records, by code, id or search (automated access sweep, every tool). |
| AC-72-05 | With `plan.write`: "Add a task *Save 15 articles* under *Search literature*, due Friday" creates it in VMS with an owner, due date, priority and status, marked "via Claude". Claude asked the user to approve the call first. |
| AC-72-06 | "Mark *Book the venue* as blocked" without a reason is refused with the app's message; with a reason it is saved. |
| AC-72-07 | Without `plan.write`, write tools are not offered, and a direct write call is refused. |
| AC-72-08 | Account → Connected apps shows Claude with its scopes and last use. **Disconnect** stops the next tool call in Claude, and Claude asks to sign in again. |
| AC-72-09 | Changing the password revokes the connector; Claude must reconnect. |
| AC-72-10 | Admin turns the connector off: Claude's next call fails, and connecting again is refused until it is turned on. |
| AC-72-11 | No private log content (BR-72-04) appears in any tool answer, with AI consent on or off. |
| AC-72-12 | Security log shows connect, disconnect and revocation events, and tool calls by name only. |
| AC-72-13 | All existing automated tests and CI gates pass. |

---

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Content | Requirements | Estimate |
|---|---|---|---|
| 1 | Sign in with VMS: authorization server, consent page, Connected apps, admin switch, security log | FR-72-01 to 09, FR-72-21 | Built 2026-12-19 |
| 2 | MCP server and read tools, help page | FR-72-10 to 14, FR-72-20 | Built 2026-12-19 |
| 3 | Write tools and "via Claude" history | FR-72-15 to 19 | Built 2026-12-19 |
| UAT | Run `docs/UAT_V72.md` with a real claude.ai account (Free or Pro), and with a Team owner if available | AC-72-01 to 13 | `[TBC]` |

Each phase ships on its own and is usable: after phase 1 nothing is visible in Claude yet; after phase 2 users can
read; after phase 3 they can change their plan from Claude.

---

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-72-01 | A flaw in the new sign-in service exposes user data | Medium | High | Use a maintained library (Q-72-01); PKCE only; audience-bound tokens; access sweep per tool; security review and threat model update before release; pilot first (Q-72-04) |
| R-72-02 | A user agrees to `plan.write` without understanding it, and Claude changes many items | Medium | Medium | Unticked by default; Claude asks before each write; 20-item limit (FR-72-19); "via Claude" history; no delete |
| R-72-03 | Text inside a user's own records tries to instruct Claude (prompt injection) | Low | Medium | Only the user's own data is returned; tool answers are plain data; write tools need approval in Claude |
| R-72-04 | Claude's connector requirements change | Medium | Medium | Follow the MCP specification and RFCs, not Claude-only behaviour; check Claude's help article before each phase |
| R-72-05 | Render free-tier sleep makes the first call slow or time out | Medium | Low | Note it in the help page; consider a paid instance before opening to everyone `[TBC]` |
| R-72-06 | New libraries conflict with Spring Boot 3.5 or the planned Boot 4 upgrade | Medium | Medium | Build check in phase 1; pin versions; keep the code behind small interfaces so the library can be swapped |

---

## 11. Project Team

### Project Team Structure

| Role | Name | Responsibility |
|---|---|---|
| Product Owner | `[TBC]` | Answers Q-72-01 to Q-72-05; runs UAT |
| Developer | Claude Code | Builds phases 1 to 3, tests and documents |
| Security reviewer | `[TBC]` | Reviews the threat model update and the OAuth flow before release |
| Khmer reviewer | `[TBC]` | Reviews `docs/km-review-v72.csv` |

### Stakeholders

| Stakeholder | Interest |
|---|---|
| VMS users who use Claude | Plan and review in Claude without copying text |
| Coaches | No change; coach access stays in VMS |
| Admins | Can turn the connector off and see its events in the security log |

---

## 12. Project Sign Off Sheet

### Signatories

| Role | Name | Signature | Date |
|---|---|---|---|
| Product Owner | `[TBC]` | | |
| Security reviewer | `[TBC]` | | |

### Deliverables Accepted

`[TBC]`: deliverables 1 to 8, to be ticked after UAT.

### User Acceptance Criteria Met

`[TBC]`: AC-72-01 to AC-72-13, to be ticked after UAT.

### Project Closure

`[TBC]`.
