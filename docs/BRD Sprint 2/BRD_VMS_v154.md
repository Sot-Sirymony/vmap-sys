# Business Requirements Document

> **Document note:** BRD **V154.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V154 is about **server speed**: saving stays fast as the number of people
> grows, and each call does less repeated work. It changes **no business rule, screen, API answer or stored value**.
>
> **Source:** the product owner's request of 2 Jan 2027: "write next BRD version for improve performance, please make
> sure don't impact current business logic", then "implement all phases".
>
> **Checked against** `main` at `aa5d0e1`, by running the app and reading the code (section 2). The live site was
> **not** measured, and no user was asked.
>
> **Document ID:** BRD_VMS_v154 · **Status:** Requested and built in one step (results in section 9.1); UAT to do
> ([UAT_V154.md](../UAT_V154.md)) · **Date:** 2 Jan 2027

---

## 1. Executive Summary

| # | Problem found | What V154 does |
|---|---|---|
| P-1 | **Saving a task gets slower as more people use VMS.** Four lookups on each status change read the obstacles, helper links, partners and messages of **everyone**, although indexes for them exist | Writes the lookups so that the indexes are used |
| P-2 | **Every API call reads the same security settings twice** | Reads them once for each call that only reads |
| P-3 | **Today's next dream step reads the dream's steps twice** | Reads them once |
| P-4 | **Nothing would notice if these came back** | Tests that fail if they do |

- **Project Name:** Less work for each save and each call.
- **Business Objective:** VMS stays as quick with many people as with one.
- **Project Scope:** The server. No change to screens, API, data or rules.
- **Key Stakeholders:** Product owner, users, developer.
- **Timeline:** Five phases, built together.
- **Feasibility:** **Possible**, with no new library, no new hosting cost and no database migration.

## 2. Project Background

### 2.1 How it was measured

A development container: 4 processors, PostgreSQL 16, Java 17, Redis on. The test plan of BRD V130 section 2.1
(`npm run measure:speed`). PostgreSQL wrote every statement; a `COMMIT` counts as one statement.

### 2.2 The pages are already fast enough

| Slow phone | Largest content | Target of V130 (BO-130-1) |
|---|---|---|
| Today | 1.7 s | 4 s |
| Vision Map | 2.0 s | 4 s |
| Tasks | 2.7 s | 4 s |

This machine is faster than the one of V130, so these times are **not** compared with V130's. They say that the screens
are not where to work now. V154 therefore changes nothing in the browser.

### 2.3 What the server does

| Call | Statements now |
|---|---|
| Any call answered from the cache | 6, of which 2 read the same `security_settings` row, each in its own transaction |
| Change a task's status | 25 to 28, of which 4 search the action links |
| Today's next dream step | 13 |

### 2.4 The action links

When a task's status changes, VMS brings the follow-up actions of its step up to date (V38.9, V38.10, V42). It looks
for them in four tables with one condition: *"its task is in this step, **or** it is this step"*, across two joined
tables. PostgreSQL cannot use an index for an `OR` of that shape and reads the whole table.

With 200,000 obstacles (a copy of the test database):

| One lookup | Time | How |
|---|---|---|
| Before | 26 ms | Whole table read |
| After | 0.08 ms | `idx_obstacles_action_step`, `idx_obstacles_action_task` |

There are four lookups, on each status change. The real tables are far smaller today; the cost grows with them.

## 3. Business Objectives

| ID | Objective | Measure | Now | Target |
|---|---|---|---|---|
| BO-154-1 | A save does not slow down as VMS grows | Action-link lookups that read a whole table | 4 | **0** |
| BO-154-2 | A call does no repeated work | Reads of `security_settings` for one read call (GET) | 2 | **1** |
| BO-154-3 | A cached call costs little | Statements of a call answered from the cache | 6 | **4** |
| BO-154-4 | It stays so | Objectives above checked by a test | 0 | **BO-154-1 and 2** |

## 4. Project Scope & Deliverables

**In scope:** the four action-link lookups; the two per-call security checks; the next dream step; tests.

**Out of scope, and why:**

| Item | Why not |
|---|---|
| Vision Map loading by open branch, server-side filtering on Tasks (FR-130-12, FR-130-13) | They move business rules (search, counts, filters) to new places; the pages meet their time target |
| Leaving empty fields out of answers (about 46% of the task list before compression) | Changes what the API and the Claude connector answer |
| Letting the browser keep answers (ETag) | Answers are sent `no-store` on purpose; that is a security choice |
| A larger connection pool or instance | Needs figures from the live site |

| ID | Deliverable |
|---|---|
| DL-1 | Server changes of WP1 to WP3 |
| DL-2 | Tests of WP4 |
| DL-3 | UAT checklist, change log |

## 5. Assumptions & Constraints

- **Assumption, not checked:** action links and people will grow. With a few hundred rows the gain of P-1 cannot be felt.
- The stack in `CLAUDE.md` stays. No migration: the indexes exist since V108, V109 and V114.
- **FR-92-10 stays:** the security switches are read from the database on every request, never from a cache that
  outlives it.

## 6. Functional Requirements

| ID | Requirement |
|---|---|
| FR-154-01 | The lookups of actions from a step (obstacles, helper links, partners, messages) find the same rows as before, each once, using the indexes on the action task and action step. |
| FR-154-02 | The behaviour check and the two-step rule of one GET or HEAD request read `security_settings` once between them. A request that may change data reads it each time, as before, so a change made in that request is seen. |
| FR-154-03 | A change to those settings counts from the next request, as before. |
| FR-154-04 | A request with no signed-in person reads no security settings, as before. |
| FR-154-05 | The next dream step reads the current dream's steps once and answers the same. |
| FR-154-06 | A test fails when an action lookup stops finding an action of a task or of the step, finds one of another step, or finds one twice. |
| FR-154-07 | A test fails when one GET call reads `security_settings` more than once. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-154-01 | No API path, field, status code or message changes. |
| NFR-154-02 | No stored data changes; no migration. |
| NFR-154-03 | Every existing backend test passes unchanged. |
| NFR-154-04 | Sign-in, permissions and the Redis cache behave as before. |

### Business rules

- **BR-154-1:** Speed never changes what a person sees, what may be done or what is saved.

## 8. User Acceptance Criteria

| ID | As a user… | Covers |
|---|---|---|
| AC-154-01 | I finish a task that a helper's action is on; the helper shows what it showed before V154 | FR-154-01 |
| AC-154-02 | An Admin turns on two-step sign-in for everyone; my next click follows it | FR-154-03 |
| AC-154-03 | Today shows the same next dream step as before | FR-154-05 |

## 9. Project Timeline and Deliverables

| Phase | Work | Size |
|---|---|---|
| 1 Measure | Section 2 | Small |
| 2 Saving | FR-154-01, FR-154-06 | Small |
| 3 Every call | FR-154-02 to 04, FR-154-07 | Small |
| 4 Next dream step | FR-154-05 | Small |
| 5 Prove and record | Full test run, figures, change log, UAT | Small |

### 9.1 Results (2 Jan 2027)

Conditions of 2.1.

| Objective | Before | After |
|---|---|---|
| BO-154-1: action lookups that read a whole table | 4 | 0 |
| BO-154-2: settings reads for one GET | 2 | 1 |
| BO-154-3: statements of a cached call | 6 | 4 |
| Today's next dream step | 13 | 10 |

| Statements for a page | Today | Dashboard | Vision Map | Tasks | Obstacles | Who can help |
|---|---|---|---|---|---|---|
| Before | 152 | 86 | 99 | 101 | 124 | 127 |
| After | 142 | 71 | 82 | 76 | 99 | 100 |

One run each, and what the cache still holds differs from run to run, so read the page figures as a direction.

- **A save is not faster at the size tested.** 200 status changes on a warm server, two rounds: 14.6 and 17.2 ms
  before, 19.0 and 15.7 ms after. That is noise. The gain of P-1 appears as the tables grow (section 2.4).
- **Page times on a slow phone did not change** (1.7, 2.0, 2.7 s), as expected with no change in the browser.
- Backend tests: 2,371 run, none failed, 6 skipped. The three new ones are in `ServerSpeedV154FlowTests`.

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| A rewritten lookup misses a linked record | FR-154-06; each of the four tables is tested |
| A security switch is read once and then held too long | Kept on the request only, never longer; FR-154-03 |
| The gain is not felt at today's size | Said plainly in section 5; the change is small and prevents a later slowdown |

## 11. Project Team

| Role | Task |
|---|---|
| Product owner | Runs UAT and accepts |
| Developer (Claude Code) | Measures, builds, tests and documents |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
|  | Product owner |  |  |
