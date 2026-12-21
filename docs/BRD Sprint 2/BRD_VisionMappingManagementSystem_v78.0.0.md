# Business Requirements Document

> **Document note:** BRD **V78.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V77.1.0. Everything in those documents stays in force unless a requirement below changes it.
>
> **Source:** a review of the code and docs on `main` (commit `43aedff`, 21 Dec 2026): `docs/CHANGELOG.md`,
> `TODOS.md`, `docs/THREAT_MODEL.md`, `backend_error_deploy.md`, `render.yaml` and `backend/pom.xml`. Priorities and
> targets are proposals for the product owner to confirm.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v78.0.0 · **Status:** Draft for product owner review ·
> **Date:** 21 Dec 2026

---

## 1. Executive Summary

The next BRD should be **V78.0.0, Release readiness and reliability**. It closes the delivery backlog and hardens
production before more features are added. VMS is rich in features. Its weak points now are delivery and operations,
not scope.

What the code on `main` shows:

- **15 releases are built but not signed off.** Every release from V56 to V77.1 in the changelog is still waiting for
  UAT, the Khmer review or sign-off.
- **Production has no monitoring.** The backend has no Actuator, metrics or error tracking. The Spring Boot 4 deploy
  on 20 Dec 2026 took sign-in down (502) and was found only by hand.
- **Hosting runs at its limit.** The backend runs on a 512 MB Render instance. It has run out of memory twice
  (1 Aug and 20 Dec 2026).
- **Open security and product items are parked.** Email is not confirmed at sign-up. The Dream conversion metrics
  are written but not wired in. Design-review findings wait for product owner decisions.

V78 recommends five work packages: clear the UAT and Khmer backlog, add production monitoring, right-size hosting,
confirm email at sign-up, and finish the parked product items. It adds no new AI feature and no AI cost.

---

## 2. Project Background

### Current state (checked in the code, 21 Dec 2026)

VMS turns a dream into a plan people can carry out: Vision Area → Dream → Goal → Step → Task → Partner/Resource →
Progress → Review. It serves three roles: participant, coach (read-only on their cohorts) and admin (no access to
plan data).

| Area | What exists today |
| --- | --- |
| Planning | Vision areas, dreams, goals, steps and tasks; Vision Map tree, timeline and reports; Tasks board; Build my plan (7 steps) |
| Getting unstuck | Obstacles, inner blockers, partners, helper library, Communication Builder |
| Daily use | Today, daily flow, Catch up, habits, gratitude, reviews (daily to quarterly) |
| Growth systems | Wisdom, Super-achiever and Dream conversion frameworks |
| AI (Claude) | Dream Coach, Plan Builder and Assistant, Streamline review, page assistants, a monthly cost cap |
| Claude connector | MCP server with OAuth 2.1 sign-in and 54 tools (V72 to V74) |
| Data | Excel export and import (12 sheets), plan PDF, PowerPoint, share links |
| Language | English and Khmer |

| Layer | Technology |
| --- | --- |
| Backend | Java 17, Spring Boot 4.2.1, PostgreSQL, Flyway (159 migrations), Redis cache |
| Frontend | React 19, Vite, TypeScript, 149 page files |
| Quality | About 1,500 tests; 85.1% coverage (7 Nov 2026); SonarQube, Trivy, ZAP baseline in CI |
| Hosting | Render: 512 MB starter backend, 256 MB basic database, free Redis |

### Problems addressed

The biggest gap is between what is built and what is accepted. Features are shipped faster than they are tested,
translated and signed off.

| # | Gap | Evidence in the repo | Impact |
| --- | --- | --- | --- |
| G1 | 15 releases built but not signed off | `docs/CHANGELOG.md`: V56 to V77.1 all "awaiting UAT", Khmer review or sign-off | Bugs reach users untested; Khmer users may see wrong text |
| G2 | No production monitoring | No Actuator, Micrometer or error tracker in `backend/pom.xml`; only `/api/health` | Outages are found by users, as on 20 Dec 2026 (502 at sign-in) |
| G3 | Hosting at its memory limit | `backend_error_deploy.md` (1 Aug 2026) and the V75 fix (20 Dec 2026): out of memory on 512 MB | Each framework upgrade or new feature risks another outage |
| G4 | Email not confirmed at sign-up | `docs/THREAT_MODEL.md` residual risk ASVS F-01, planned "in a separate small BRD" | Fake or mistyped accounts; reminders and resets go to the wrong inbox |
| G5 | Dream conversion metrics not shown | `TODOS.md` DC-FR-10: `GrowthDreamConversionMetrics` is tested but nothing calls it | Objectives BO-1 to BO-5 of BRD 69 cannot be measured |
| G6 | Design decisions waiting | `TODOS.md`: body size and status colours vs `DESIGN.md` (P1), dashboard order, one primary button | Every design review flags the same items again |
| G7 | BRD status lines out of date | V77.1 header says "Draft" but the changelog says built; V76 is still a draft awaiting D-76-1 to D-76-10 | The team cannot tell what is approved |
| G8 | Residual risks not formally accepted | Risks in `THREAT_MODEL.md` say "Product owner to accept" | Unclear who owns the risk |

---

## 3. Business Objectives

V78 succeeds when every shipped release is accepted and an outage is noticed by the team before users report it.

| ID | Objective | Metric | Target |
| --- | --- | --- | --- |
| BO-78-1 | Clear the acceptance backlog | Releases built but not signed off | 15 → 0 |
| BO-78-2 | Keep the backlog clear | Days from "built" to sign-off for a new release | 10 working days or less |
| BO-78-3 | Detect outages first | Time from outage start to team alert | 5 minutes or less |
| BO-78-4 | Stable production | Monthly uptime of sign-in and the main API | 99.5% or more |
| BO-78-5 | Headroom on memory | Peak backend memory against the instance limit | 75% or less |
| BO-78-6 | Real accounts | New accounts with a confirmed email after 7 days | 90% or more |
| BO-78-7 | Measure Dream conversion | BRD 69 figures shown on Growth metrics | All five shown |

---

## 4. Project Scope & Deliverables

V78 covers acceptance, operations, one security fix and parked product items. It changes no plan rule and adds no
AI cost.

### In scope

- UAT, Khmer review and sign-off for V56 to V77.1, with defects fixed
- Production monitoring: metrics, error tracking, uptime checks and alerts
- A hosting capacity review and memory budget for the backend
- Email confirmation at sign-up (closes ASVS F-01)
- Dream conversion figures on Growth metrics (DC-FR-10)
- Product owner decisions on the open design items, then the agreed changes
- Updated BRD status lines and formal acceptance of the residual risks

### Out of scope

- New planning or AI features
- V76 (Build my plan steps 4 to 7): it waits for its own decisions D-76-1 to D-76-10
- Chain Plans prompts (DC-FR-03): they wait for the content advisor's 36 texts
- A move away from Render

---

## 5. Assumptions & Constraints

### Assumptions

- The existing `UAT_V*.md` scripts are still accurate for the current code.
- Mail (`MAIL_HOST`) is set in production, as Add user and password reset already need it.
- The team stays as it is; no new roles are needed.

### Constraints

- The backend runs on a 512 MB Render instance unless FR-78-09 decides otherwise.
- Coverage minimums are never lowered without the product owner's approval.

### 5.3 Decisions for the product owner

- [ ] Who runs UAT, and who is the Khmer reviewer?
- [ ] Which error tracker and uptime service, and what monthly budget?
- [ ] Keep the 512 MB instance with a memory budget, or move to a bigger plan?
- [ ] Do the targets in BO-78-1 to BO-78-7 fit the business?
- [ ] Should V76 start after V78, or run alongside WP5?

---

## 6. Functional Requirements

Thirteen requirements in five work packages; seven are Must.

### 6.1 WP1 Acceptance backlog

| ID | Requirement | Priority | Closes |
| --- | --- | --- | --- |
| FR-78-01 | Run UAT for each release V56 to V77.1 using its existing `UAT_V*.md` script, newest first, and log each result | Must | G1 |
| FR-78-02 | Complete the Khmer review of every pending `km-review-v*.csv` file and fix the text found wrong | Must | G1 |
| FR-78-03 | Record sign-off for each accepted release in its BRD and move its changelog line to "signed off" | Must | G1, G7 |
| FR-78-04 | Add a release rule: a new BRD starts only when no more than 3 releases wait for sign-off | Should | G1 |

### 6.2 WP2 Monitoring

| ID | Requirement | Priority | Closes |
| --- | --- | --- | --- |
| FR-78-05 | Expose health, memory, request-rate and error-rate metrics from the backend | Must | G2 |
| FR-78-06 | Send backend and frontend errors to an error tracker, with no plan data or journal text in the reports | Should | G2 |
| FR-78-07 | Check sign-in and the main API every minute from outside Render; alert the team by email within 5 minutes of a failure | Must | G2 |

### 6.3 WP3 Hosting capacity

| ID | Requirement | Priority | Closes |
| --- | --- | --- | --- |
| FR-78-08 | Measure peak memory under a realistic load and set a memory budget per release; CI fails a build that exceeds it | Must | G3 |
| FR-78-09 | Decide on the instance size: keep 512 MB with the budget, or move to the next Render plan | Should | G3 |

### 6.4 WP4 Account security

| ID | Requirement | Priority | Closes |
| --- | --- | --- | --- |
| FR-78-10 | Send a confirmation link at sign-up; unconfirmed accounts can sign in but get no reminders or invitations until confirmed | Must | G4 |

### 6.5 WP5 Parked product items

| ID | Requirement | Priority | Closes |
| --- | --- | --- | --- |
| FR-78-11 | Show the Dream conversion section on Growth metrics by wiring `GrowthDreamConversionMetrics` into `GrowthMetricsService` | Should | G5 |
| FR-78-12 | Product owner decides the open design items (body size and colours, dashboard order, one primary button); the team builds the decision | Should | G6 |
| FR-78-13 | Product owner formally accepts or rejects each residual risk in `THREAT_MODEL.md` | Could | G8 |

---

## 7. Non-Functional Requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-78-01 | Privacy | Metrics and error reports carry no plan text, journal text or email address; user IDs only |
| NFR-78-02 | Security | Confirmation links expire after 24 hours, are single use and are rate limited like password resets |
| NFR-78-03 | Performance | Monitoring adds no more than 20 MB of memory and 5% response time to the backend |
| NFR-78-04 | Reliability | Alerts still work when the backend is down: the uptime check runs outside Render |
| NFR-78-05 | Quality | Coverage minimums stay as set: backend lines 94%, branches 75%; frontend lines 85% |
| NFR-78-06 | Language | Every new message, including the confirmation email, has Khmer text and a row in the Khmer review file |
| NFR-78-07 | Cost | Monitoring and error tracking use free tiers or stay within a monthly budget the product owner sets |

---

## 8. User Acceptance Criteria

- AC-78-01: The changelog shows no release "awaiting UAT", Khmer review or sign-off (FR-78-01 to FR-78-03).
- AC-78-02: Stopping the backend in production sends an alert email within 5 minutes (FR-78-07).
- AC-78-03: A build whose peak memory exceeds the budget fails in CI (FR-78-08).
- AC-78-04: A new account gets a confirmation email; no reminder or invitation is sent until it is confirmed (FR-78-10).
- AC-78-05: Growth metrics shows the Dream conversion section, reading "Too few users" below 10 users (FR-78-11).

---

## 9. Project Timeline and Deliverables

### Project Timeline

Monitoring and hosting come first, so UAT and fixes happen on a system the team can watch. Each gate must pass
before the next phase starts. Durations depend on who runs UAT and the Khmer review (see 5.3).

| Phase | Work packages | Deliverables | Gate to the next phase |
| --- | --- | --- | --- |
| 1. Stabilise | WP2 + WP3 | Metrics and errors, uptime alerts, memory budget, instance decision | Alerts live |
| 2. Accept | WP1 | UAT V77.1 to V56, Khmer review, blocking defects fixed | No Must defect open |
| 3. Secure, finish | WP4 + WP5 | Email confirmation, Dream conversion figures, design decisions | All tests green |
| 4. Sign off | WP1 + governance | Sign-off in BRDs, release rule live, risks accepted | — |

---

## 10. Risks and Mitigation Strategies

The main risk is that UAT of 15 releases finds more defects than one release can fix.

### Risk Mitigation Plan

| Risk | Mitigation |
| --- | --- |
| UAT finds many defects across old releases | Test newest first; fix blockers in V78, log the rest as V78.x patches |
| Khmer reviewer time is limited | Batch the review files by page; agree reviewer hours up front |
| Monitoring tools add memory on a 512 MB instance | Measure before and after (NFR-78-03); keep the agent off if the budget is exceeded |
| Email confirmation blocks existing users | Apply it only to new sign-ups; existing accounts count as confirmed |

---

## 11. Project Team

### Stakeholders

| Role | Responsibility in V78 |
| --- | --- |
| Product owner | Answers 5.3, confirms targets, signs off releases, accepts residual risks |
| Development team | Builds WP2 to WP5 and fixes UAT defects |
| UAT tester | `[TBC]` — runs FR-78-01 |
| Khmer reviewer | `[TBC]` — runs FR-78-02 |

---

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Signature | Date |
| --- | --- | --- | --- |
| `[TBC]` | Product owner | | |
