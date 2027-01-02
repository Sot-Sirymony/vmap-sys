# Business Requirements Document

> **Document note:** BRD **V159.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V159 is about **the speed of the backend API**. It continues the server work of
> [V130](BRD_VMS_v130.md) and [V154](BRD_VMS_v154.md), and covers only what they left. V158 (front-end speed, proposed at
> the same time) is its companion. It changes **no business rule, figure, stored value or screen**.
>
> **Source:** the product owner's request of 2 Jan 2027: "Write Next BRD version purpose improvement performance backend
> api".
>
> **Checked against** `main` at `833b889`, by running the backend and reading the code (section 2). The live site was
> **not** measured, and no user was asked.
>
> **Document ID:** BRD_VMS_v159 · **Status:** On 2 Jan 2027 the product owner asked for all phases; **built in part**
> (results and missed targets in section 9.1); the live server is **not** measured; UAT to do
> ([UAT_V159.md](../UAT_V159.md)) · **Date:** 2 Jan 2027
>
> **Correction (2 Jan 2027, found while building):** the draft measured the full form of `/daily-plan` (251 KB). The web
> app already asks for the compact form that V130 built (`compact=true`, 177 KB with the test plan), which sends each
> item once. D-159-1 therefore asked for something that exists, and BO-159-3 was set against the wrong form.

---

## 1. Executive Summary

- **Project Name:** A leaner API.
- **Finding first:** with one user and the test plan, the API is **not slow** here: every read measured answers within
  0.2 s, most within 0.03 s. V159 is about the work behind an answer, which costs more as plans and users grow.
- **Problems:** some calls still do more work for each goal in the plan; a save empties the cache, so the next Today is
  the expensive one; some answers send the whole plan; the live server has never been measured.
- **What V159 does:** first measures production, then removes that work.
- **Business Objective:** VMS stays quick as the number of people and the size of plans grow, on the same hosting.
- **Project Scope:** the Spring Boot API, its queries, cache and settings.
- **Key Stakeholders:** product owner, users, developer.
- **Feasibility:** **Possible**, with the current stack. No new library or hosting cost is expected.

## 2. Project Background

### 2.1 How it was measured

- **Where:** a development container. Server held to **1 processor** (as production), Java 21 (production uses 17),
  PostgreSQL 16 (production 18) and Redis on the same machine.
- **Test plan:** that of V130 section 2.1 (10 dreams, 30 goals, 120 steps, 600 tasks, 30 people).
- **Single calls:** 89 read calls that need no parameter, 5 times each, median, with the cache empty and full; some calls
  with parameters and one task status change added by hand.
- **Many users:** 10 common reads in a loop for 20 s, with production's limits (20 request threads, 5 database
  connections). All used **one account**, with the cache full.
- **Statements** below are everything sent to the database, including the end of each transaction.

Times here are **not** production times. Statement counts and answer sizes do not depend on the machine.

### 2.2 What V154 already did

V154 made the action-link lookups of a save use their indexes, reads the security settings once per read call, and reads
the next dream step once. This test agrees: a call answered from the cache sends **4 statements** (the sign-in session
with its user, and the security settings, each in its own transaction). V159 does not repeat that work and leaves the
sign-in check as it is. V154 did not change the calls of 2.3.

### 2.3 Calls that cost most

| Call | Statements, cache empty → full | Time, empty → full | Note |
|---|---|---|---|
| `/daily-plan` (Today) | 39 to 41 → 10 | 175 → 64 ms | 251 KB before compression |
| `/streamline-reviews/candidates` | 57 → 57 | 69 → 72 ms | Not cached; 31 reads of reviews, for 30 goals |
| `/plan-status` | 47 → 47 | 52 → 49 ms | Not cached; 30 reads of steps, for 30 goals |
| `/growth/weekly`, `/growth/where-i-am` | 26 → 26 | 21, 7 ms | Not cached |
| `/growth/monthly` | 24 → 24 | 9 ms | Not cached |
| `/dashboard` | 24 → 4 | 41 → 6 ms | Cache works well |
| `/steps` | 7 → 4 | 20 → 16 ms | 84 KB, the whole list |
| `/plan-names` | 11 → 11 | 20 ms | 63 KB, the whole plan |
| Task status change | 23 to 25 | 25 to 46 ms | Reworked by V154; then empties the person's cache |

### 2.4 Many users at once

| Users calling without pause | 1 | 5 | 10 | 25 | 50 |
|---|---|---|---|---|---|
| Answers per second | 110 | 275 | 300 | 310 | 316 |
| 95 of 100 answered within | 36 ms | 73 ms | 100 ms | 169 ms | 256 ms |
| Errors | 0 | 0 | 0 | 0 | 0 |

A database pool of **15** instead of 5 gave no clear gain (303 to 342 answers per second; slower at 25 and 50 users). So
V159 does **not** propose a larger pool, as V154 also left it.

### 2.5 What the configuration shows

- `render.yaml` now gives production **1 processor and 2 GB**. The limits in `application.yml` (20 threads, 5
  connections) and their comments were written for half a processor and 512 MB.
- The server already compresses answers over 2 KB, caches with keys per user, and logs calls over 1 s as `SLOW API`
  (FR-130-03).

### 2.6 What is still open

| Item | Then | Now (this test) |
|---|---|---|
| BO-130-2: data for the Today page at most 150 KB | Missed, 180 KB for the page | `/daily-plan` alone is 251 KB before compression |
| FR-130-02: measure the live site | Not done | Still not done |
| FR-130-29: cache stamp in Redis before a second server | Not built | Still one server |
| V154 section 4: pool or instance size needs live figures | Left out | Still no live figures |

### Not measured

The live site; real plans; writes by many users at once; many different accounts at once; imports, exports, reports and
AI calls; memory use under load.

## 3. Business Objectives

| ID | Objective | Measure (conditions of 2.1) | Now | Target |
|---|---|---|---|---|
| BO-159-1 | A large plan is not more work | Statements of `/plan-status` and Streamline candidates | 47, 57 | **at most 20, same for 1 or 30 goals** |
| BO-159-2 | Today is quick after a save | Statements of `/daily-plan`, cache empty | about 40 | **at most 20** |
| BO-159-3 | Today sends less | Size of `/daily-plan` before compression | 251 KB | **at most 100 KB** |
| BO-159-4 | More people on the same server | Answers per second, 25 users (2.4) | 310 | **at least 400** |
| BO-159-5 | Production is known | Times of the 10 most used calls on the live server | None | **recorded** |

The targets are proposals. None of them was tried.

## 4. Project Scope & Deliverables

**In scope:** the calls in 2.3; cache rules; server and database settings; a repeatable
API speed check.

**Out of scope:** the sign-in and permission checks (V154); the Tasks and Vision Map reads (V158, phase 4); screen
redesign; a new framework, language or database; a hosting upgrade; AI answer times; import,
export and report files.

| ID | Deliverable |
|---|---|
| DL-1 | A script that repeats sections 2.3 and 2.4, and a production baseline |
| DL-2 | Server changes (WP2 and WP3) with a before-and-after table |
| DL-3 | Tests that fail when a call's statements grow |
| DL-4 | UAT checklist, change log, `docs/API.md` |

## 5. Assumptions & Constraints

- **Assumption, not checked:** the calls in 2.3 are among the most used. Phase 1 checks this in the server log.
- **Assumption, not checked:** database work, not Java work, limits speed in production. Phase 1 records processor use.
- The stack in `CLAUDE.md` stays. The API changes only by adding (V33); the Claude connector keeps working.
- Sign-in and permission checks do not change; FR-92-10 stays.
- Private reflections, passwords, keys and AI answers are never cached (FR-130-26).

### 5.3 Decisions for the product owner

**Taken as recommended** when all phases were asked for: D-159-1 **A** (already exists, see the correction), D-159-2
**A** (limits unchanged), D-159-3 **B** (all phases, as requested).

| ID | Question | Choices | Recommended |
|---|---|---|---|
| D-159-1 | How to make `/daily-plan` smaller? | **A.** A new optional form that sends each item once and done items on request; the old form stays. **B.** Leave it | **A** |
| D-159-2 | Change server limits? | **A.** Only if phase 1 shows waiting for a connection or thread. **B.** Raise them now | **A**, see 2.4 |
| D-159-3 | How much to build? | **A.** Phases 1 and 2, then decide. **B.** All phases | **A** |

## 6. Functional Requirements

### 6.1 WP1 Measure

| ID | Requirement |
|---|---|
| FR-159-01 | One command makes the test plan and writes statements, size and time for each read call, and the figures of 2.4. |
| FR-159-02 | A week of the production log gives, per route pattern: number of calls, typical and slowest-5% time. No ids, names or text. |
| FR-159-03 | Phase 1 records the processor, memory and connection use of the live server in that week. |

### 6.2 WP2 Heavy calls

| ID | Requirement |
|---|---|
| FR-159-04 | `/plan-status` and Streamline candidates read what they need for all goals and dreams together. |
| FR-159-05 | The growth week, month and "where I am" figures use at most 15 statements each. |
| FR-159-06 | `/daily-plan` uses at most 20 statements with an empty cache. |
| FR-159-07 | `/daily-plan` follows D-159-1. The web app uses the new form; the old form gives the same answer as today. |
| FR-159-08 | A new index is added only where a query plan on the test data shows the need. |

### 6.3 WP3 Cache and settings

| ID | Requirement |
|---|---|
| FR-159-09 | `/plan-status`, Streamline candidates, plan names and the growth figures without private text are cached, if still costly after WP2. |
| FR-159-10 | Every change of a person's data clears that person's cached answers (FR-130-25). A test covers each new cached call. |
| FR-159-11 | Server limits change only with a figure from FR-159-03 (D-159-2). The comments in `application.yml` are corrected to the present server size either way. |

### 6.4 WP4 Keep it fast

| ID | Requirement |
|---|---|
| FR-159-12 | A test fails when a call in BO-159-1 or 2 passes its statement limit, or grows with the number of goals. |
| FR-159-13 | A limit is raised only with the product owner's approval, written in the BRD. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-159-01 | On the live server, 95 of 100 calls of the 10 most used routes answer within 0.5 s. |
| NFR-159-02 | Memory use at rest rises by no more than 10 MB, and no new hosting service is added. |
| NFR-159-03 | Without Redis every page still works, only slower. |
| NFR-159-04 | A person never sees another person's data, and a saved change shows on the next read. |

- **BR-159-1:** Speed never changes a figure, who may see it, or what is saved.

### Data and API

No change to stored data. Indexes may be added by migration. API changes add optional parameters or calls only.

## 8. User Acceptance Criteria

| ID | As a user… | Covers |
|---|---|---|
| AC-159-01 | Today shows the same items, counts and order as before | FR-159-06, 07 |
| AC-159-02 | I complete a task and open Today: it shows as done | FR-159-10 |
| AC-159-03 | Plan status and Streamline suggestions are the same as before | FR-159-04 |
| AC-159-04 | My growth figures are the same as before | FR-159-05 |
| AC-159-05 | The Claude connector reads and changes my plan as before | BR-159-1 |

## 9. Project Timeline and Deliverables

| Phase | Work | Size |
|---|---|---|
| 1 Measure | WP1; confirm or change the targets | Small |
| 2 Heavy calls | WP2 | Medium |
| 3 Cache and settings | WP3 | Small |
| 4 Keep it fast | WP4 and UAT | Small |

Each phase is one pull request with a before-and-after table, and ends with a stop for the product owner.

### 9.1 Results (2 Jan 2027)

Conditions of 2.1. Old and new build on the same data. The answers of plan status, Streamline candidates, the growth
week, month, "where I am" and chain plans, and both forms of `/daily-plan` are **identical byte for byte**.

| Statements, cache empty | Before | After |
|---|---|---|
| `/plan-status` | 47 | 9 |
| `/streamline-reviews/candidates` | 57 | 10 |
| `/growth/monthly` | 24 | 20 |
| `/growth/where-i-am` | 26 | 21 |
| `/growth/weekly` | 26 | 26 |
| `/daily-plan?compact=true` | 41 | 37 |

| Many users (two rounds each, as 2.4) | 1 | 5 | 10 | 25 | 50 |
|---|---|---|---|---|---|
| Answers per second, before | 108 to 113 | 273 to 297 | 300 to 308 | 306 to 321 | 309 to 328 |
| Answers per second, after | 184 to 188 | 425 to 434 | 503 to 512 | 487 to 496 | 477 to 503 |
| 95 of 100 within, before (ms) | 36 to 41 | 69 to 76 | 100 to 103 | 167 to 178 | 243 to 258 |
| 95 of 100 within, after (ms) | 13 to 14 | 26 to 27 | 41 | 96 | 151 to 161 |

The load mix includes `/plan-status`, which gained most; another mix would gain a different amount.

| Objective | Target | Result |
|---|---|---|
| BO-159-1: plan status and candidates | at most 20, no growth | **Met**: 9 and 10 |
| BO-159-2: `/daily-plan` statements | at most 20 | **Missed**: 37. Most are different things Today shows; reaching 20 means rebuilding how it is put together |
| BO-159-3: `/daily-plan` size | at most 100 KB | **Missed, not changed**: 177 KB in the form the app uses (see the correction) |
| BO-159-4: answers per second, 25 users | at least 400 | **Met**: 487 to 496 |
| BO-159-5: production is known | recorded | **Not done**: needs the live server's log and figures |

| Requirement | State |
|---|---|
| FR-159-01 | Built: `npm run measure:api` |
| FR-159-02 | Tool built: `node scripts/summarise-api-log.mjs <log files>`. **No week of the live log was read** |
| FR-159-03 | **Not done** |
| FR-159-04 | Built |
| FR-159-05 | **Missed**: week 26, month 20, "where I am" 21 (target 15) |
| FR-159-06 | **Missed**: 37 (target 20) |
| FR-159-07 | Already existed (V130) |
| FR-159-08 | No new index was needed |
| FR-159-09, 10 | No new cache: after WP2 these calls answer in about 10 to 30 ms here |
| FR-159-11 | Comments corrected; no limit changed |
| FR-159-12 | Built in `QueryCountFlowTests` |

To finish phase 1: download a week of the `vision-mapping-backend-sg` log from Render, run the tool of FR-159-02 on it,
and note processor, memory and database connections from Render's metrics.

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| Reading in one go changes a result | BR-159-1; compare answers before and after on the test plan |
| A cache shows old data | Keys per user; FR-159-10 |
| Fewer statements bring little time in production | Phase 1 first; stop after phase 2 if the log shows nothing slow |
| The 400 answers per second target is missed on 1 processor | Report the figure; a larger server is a separate decision |

## 11. Project Team

| Role | Task |
|---|---|
| Product owner | Answers D-159-1 to 3; accepts each phase |
| Developer (Claude Code) | Measures, builds, tests and documents |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
|  | Product owner |  |  |
