# Business Requirements Document

> **Document note:** BRD **V130.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V130 is about **speed**: the daily pages open faster, and stay fast as a plan
> grows. It removes no feature, field or data, and weakens no security control.
>
> **Source:** the product owner's request of 28 Dec 2026: "Write next BRD for improvement performance of my current
> system". Then, the same day: "I want to add redis cache for implement please help change requirements". VMS **already
> uses Redis** (FR-30, `render.yaml`), so this was read as **extend the Redis cache to the slow calls** (WP6).
>
> **Checked against** `main` at `76941c3`, by running the app and reading the code (section 2). The live site was
> **not** measured, and no user was asked.
>
> **Document ID:** BRD_VMS_v130 · **Status:** Approved; D-130-1 to D-130-7 are **answered with the recommended choice** by the
> product owner (28 Dec 2026); phases 1 to 6 **built in part**; on 28 Dec 2026 the product owner asked for all phases at once,
> in place of stopping after each (D-130-2). What is not built and which targets are missed:
> [SPEED_V130.md](../SPEED_V130.md) ·
> **Date:** 28 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V130 does |
|---|---|---|
| P-1 | **A signed-in page is slow on a phone.** Today, Vision Map and Tasks took 7.4 to 7.6 s to finish loading on an emulated slow phone | Sets a time budget and meets it |
| P-2 | **Pages download the whole plan.** Today received 747 KB of data (before compression). Vision Map, Tasks, Obstacles and Who can help each read all 600 tasks | Each page asks only for what it shows |
| P-3 | **Long lists are read one part after another.** 600 tasks are 3 requests in a row; each waits for the one before | One request, or parts side by side |
| P-4 | **Some server work grows with the plan.** The goals list took 10 database queries for 1 goal and 39 for 30 goals; dreams took 10 for 1 and 19 for 10 | The number of queries stays the same for any size |
| P-5 | **Some answers cost much for little.** The growth figures took 92 queries for a 3 KB answer, also for a nearly empty account | Fewer queries |
| P-7 | **The Redis cache misses the busiest calls.** With the cache on, a repeated Today call still takes 37 database queries and the growth figures 92, the same as the first | Caches them, and clears them when data changes |
| P-6 | **Nothing stops a page from getting slower again.** Only the sign-in page has a size limit in CI (NFR-100-01) | Limits in CI for the daily pages |

- **Project Name:** Faster daily pages.
- **Business Objective:** A person can open VMS and act within a few seconds, on a phone, with a large plan.
- **Project Scope:** Today, Dashboard, Vision Map, Tasks, Goals, Obstacles and Who can help, the server calls they make, and the Redis cache.
- **Key Stakeholders:** Product owner, users, coaches, developer.
- **Timeline:** Six phases; phase 1 comes first and may change the targets.
- **Feasibility:** **Possible** with the current stack and hosting. No new library is expected.

## 2. Project Background

### 2.1 How it was measured

- **Where:** a development container, with PostgreSQL 16, Java 21 (production uses Java 17) and **the cache off**
  (production uses Redis).
- **Test plan:** 5 vision areas, 10 dreams, 30 goals, 120 steps, 600 tasks, 30 obstacles, 30 people. Statuses and dates
  were random, so the late and done lists are longer than a normal person's.
- **Slow phone:** 390 × 844, processor slowed 4 times, 6.4 Mbit/s, 150 ms delay, empty browser cache, median of 3 runs.
  This is not the slower connection of V100 section 2.2.

The server here is faster than the production instance (512 MB, about half a processor). **Server times in production are
expected to be worse.** The counts of requests, queries and bytes do not depend on the machine.

### 2.2 Pages on a slow phone

| Page | Loading finished | Largest content shown | Main thread blocked | App files (compressed) |
|---|---|---|---|---|
| Today | 7.6 s | 6.9 s | 1.2 s | 606 KB |
| Vision Map | 7.8 s | 6.8 s | 0.4 s | 637 KB |
| Tasks | 7.4 s | 8.1 s | 1.2 s | 589 KB |

### 2.3 Data a page asks for (fast computer)

| Page | Requests to the server | Data before compression | Largest answers |
|---|---|---|---|
| Today | 23 | 747 KB | `/daily-plan` 255 KB; tasks 375 KB in 3 parts; steps 85 KB |
| Vision Map | 15 | 489 KB | tasks 375 KB; steps 85 KB |
| Tasks | 19 | 489 KB | tasks 375 KB; steps 85 KB |
| Obstacles | 20 | 538 KB | tasks 375 KB; steps 85 KB |
| Who can help | 22 | 497 KB | tasks 375 KB; steps 85 KB |
| Dashboard | 14 | 14 KB | – |

The server compresses its answers, so fewer bytes travel (`/daily-plan`: 255 KB becomes 14 KB). The browser still has to
unpack and read all of it, and the database still has to produce it.

### 2.4 What the code shows

| Finding | Where |
|---|---|
| All pages of a list are fetched in a loop, one after another | `fetchAllPages`, `frontend/src/api/apiClient.ts` |
| Today asks for tasks and dreams with archived items included | requests recorded in 2.3 |
| `/daily-plan` is 130 KB of `groups`, 64 KB of `doneToday`, 43 KB of `late` and 28 KB of `items`. Whether they repeat the same rows is for phase 1 to check | answer of the server |
| The goals list maps each goal to its answer one by one. Which part causes the extra query is for phase 1 to find | `GoalService.listGoals` |
| Khmer texts are one file of 271 KB compressed, loaded on top of the figures in 2.2 for Khmer users | build output |

### 2.5 The Redis cache today

**What exists (read from code):** Redis is on in production (`CACHE_TYPE=redis`, a free instance). 30 reads are cached,
for 10 minutes at most, with keys per user and per day. Any change by a user drops all of that user's cached answers.
The stamp that does this is kept in the memory of the server, not in Redis. The same Redis also holds the sign-in and
rate-limit counters.

**Measured** with the test plan and a local Redis (the first call includes start-up work, so only query counts of it are
compared):

| Call | Queries first → repeated | Time repeated | Cached today |
|---|---|---|---|
| Goals list | 39 → 6 | 34 ms | Yes |
| Dreams list | 19 → 6 | 21 ms | Yes |
| Steps list | 9 → 6 | 34 ms | Yes |
| Dashboard | 26 → 6 | 22 ms | Yes |
| `/daily-plan` (Today) | 37 → **37** | 133 ms | **No** |
| Growth figures | 107 → **92** | 160 ms | **No** |
| Menu numbers | 20 → **20** | 43 ms | **No** |
| Tasks, one page of 200 | 14 → **14** | 48 ms | **No** (the cached list is not the paged one the screens ask for) |
| People, one page | 10 → **10** | 31 ms | **No** |
| Obstacles, one page | 11 → **11** | 26 ms | **No** |

A cached answer still costs 6 queries. What they are for is for phase 1 to find.

### Strengths (keep)

- Pages are loaded only when opened, and the sign-in page is 275 KB against a limit of 350 KB, checked in CI.
- Server answers are compressed; app files are cached for a year under names that change with the content.
- A Redis cache with keys per user that carries on without Redis when it does not answer, and a page keeps its content while it reads again (V120).
- At the plan size tested, single server calls took under 0.1 s here, apart from the first load of a page.

## 3. Business Objectives

| ID | Objective | Measure (conditions of 2.1) | Today | Target |
|---|---|---|---|---|
| BO-130-1 | Daily pages open fast on a phone | Largest content shown on Today, Vision Map, Tasks | 6.8 to 8.1 s | **at most 4 s** |
| BO-130-2 | A page asks for little | Data for Today, before compression | 747 KB | **at most 150 KB** |
| BO-130-3 | A large plan is not slower | Queries for any list, at 1 and at 30 goals | 10 to 39 | **no growth** |
| BO-130-5 | A repeated read is served from Redis | Queries of a repeated Today call | 37 | **at most 8** |
| BO-130-4 | It stays fast | Daily pages with a limit checked in CI | 0 | **3 or more** |

The targets are proposals. None of them was tried.

## 4. Project Scope & Deliverables

**In scope:** the pages named in section 1; their server calls; the order and size of app files; database queries and
indexes; the Redis cache; a repeatable speed check.

**Out of scope:** a new framework or language; a paid hosting upgrade (D-130-1); working offline; changes to how pages
look; AI answer times; import, export and report files.

| ID | Deliverable |
|---|---|
| DL-1 | A script that makes the test plan of 2.1 and records times, requests, bytes and queries |
| DL-2 | Server changes (WP2) and screen changes (WP3, WP4) |
| DL-3 | Limits in CI (WP5) and a before-and-after table |
| DL-4 | Wider Redis cache with tests that no old data is shown (WP6) |

## 5. Assumptions & Constraints

### Assumptions

- Most daily use is on phones. **Not checked**; phase 1 asks for the real share.
- A plan of 600 tasks is large but real. **Not checked**; phase 1 counts the largest plans, without reading any text.

### Constraints

- The stack in `CLAUDE.md` stays. The API changes only by adding (V33); the Claude connector keeps working.
- What a coach or a shared link may see does not change.
- Production stays on one small instance unless D-130-1 says otherwise.

### 5.3 Decisions for the product owner

**Answered on 28 Dec 2026:** the product owner took every recommended choice (D-130-1 to D-130-7). Under D-130-2 the
build stops after each phase.

| ID | Question | Choices | Recommended |
|---|---|---|---|
| D-130-1 | May hosting cost more? | **A.** No; fix the software first. **B.** A larger instance now | **A** |
| D-130-2 | How much to build? | **A.** All phases. **B.** Phases 1 to 3 | **A**, stopping after each |
| D-130-3 | Done today, on Today | **A.** Show the first 20 with "Show all". **B.** Keep all | **A** |
| D-130-4 | Measure real users' speed? | **A.** Page name and time only, no plan text, no third party. **B.** No | **A** |
| D-130-5 | Time budget for a slow phone | **A.** 4 s. **B.** 3 s | **A**; see phase 1 |
| D-130-6 | The cache and the sign-in counters share one free Redis that drops old entries when full. A full cache could drop a counter | **A.** Keep one, watch for dropped entries. **B.** Pay for a second or larger Redis now | **A**, and **B** at the first dropped entry |
| D-130-7 | What does a change clear? | **A.** All of that user's cached answers, as today. **B.** Only the kinds the change touches | **A**: simpler, and old data cannot show |

## 6. Functional Requirements

### 6.1 WP1 Measure

| ID | Requirement |
|---|---|
| FR-130-01 | One command makes the test plan and writes the figures of 2.2 and 2.3 to a file. |
| FR-130-02 | The same figures are taken once from the live site with a test account: first and second visit, and the first request after a quiet hour. |
| FR-130-03 | The server logs the time of each API call as method, route pattern and status, without ids, names or text. Calls over 1 s are marked. |
| FR-130-04 | If D-130-4 is A, the browser sends the page name and load times to the VMS server only. |

### 6.2 WP2 Server

| ID | Requirement |
|---|---|
| FR-130-05 | The goals and dreams lists use the same number of queries for any number of rows. Every other list is checked the same way. |
| FR-130-06 | The growth figures and the menu numbers are worked out with at most 25 queries each. |
| FR-130-07 | `/daily-plan` sends each item once. Done today follows D-130-3. |
| FR-130-08 | A short list of names and links (id, code, title, parent, status) is offered for pickers and filters. |
| FR-130-09 | New indexes are added only where a query plan on the test data shows the need. |

### 6.3 WP3 Screens ask for less

| ID | Requirement |
|---|---|
| FR-130-10 | Obstacles and Who can help use the short list (FR-130-08) and do not read all tasks. |
| FR-130-11 | Today reads no archived item unless the person asks for it. |
| FR-130-12 | Vision Map reads tasks for the branches that are open, and the rest when a branch opens. Search and counts stay correct for the whole plan. |
| FR-130-13 | The Tasks page asks the server for the filtered and sorted rows it shows. |
| FR-130-14 | Where all parts of a list are still needed, parts after the first are fetched side by side. |
| FR-130-15 | A page shows its heading and main list first. Numbers, hints and reminders follow and do not move what is already shown. |

### 6.4 WP4 First visit

| ID | Requirement |
|---|---|
| FR-130-16 | The files of the page being opened are asked for together, not one after another. |
| FR-130-17 | Charts, drawers, windows and the assistant are downloaded when first needed. |
| FR-130-18 | Khmer texts are split so that a page loads only what it uses, or the file is loaded without holding back the first content. |

### 6.5 WP5 Keep it fast

| ID | Requirement |
|---|---|
| FR-130-19 | CI fails when Today, Vision Map or Tasks pass their limit of app files, requests or data. |
| FR-130-20 | A server test fails when the queries of a list grow with the number of rows. |
| FR-130-21 | A limit is raised only with the product owner's approval, written in the BRD. |

### 6.6 WP6 Redis cache

The cache does not replace WP2: it is empty after every change, so the first read must be fast too.

| ID | Requirement |
|---|---|
| FR-130-22 | `/daily-plan` is cached for each user and day. |
| FR-130-23 | The growth figures and the menu numbers are cached. |
| FR-130-24 | The paged lists that the screens ask for (tasks, people, obstacles) are cached for each user, page, filter and sort. Searches with typed text are not cached. |
| FR-130-25 | Every change of a person's data clears that person's cached answers, whoever or whatever makes it: the person, a coach, an admin, the Claude connector, an import or a timed job. |
| FR-130-26 | Passwords, keys, codes, sign-in data, AI answers and private reflections are never put in the cache. |
| FR-130-27 | The server counts cache hits, misses, errors, memory and dropped entries, without keys or content. |
| FR-130-28 | Without Redis, every page still works, only slower. A test covers each new cached call. |
| FR-130-29 | Before a second server instance runs, the stamp that clears a user's cache moves into Redis, so that all instances agree. |
| FR-130-30 | After a release that changes the shape of an answer, an answer cached by the old release is never used. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-130-01 | On the slow phone of 2.1, the largest content of Today, Vision Map and Tasks shows within 4 s (D-130-5). |
| NFR-130-02 | On the test plan, 95 of 100 list calls answer within 0.5 s on the production instance. |
| NFR-130-03 | The sign-in page stays within NFR-100-01 and NFR-100-02. |
| NFR-130-04 | The server stays within 512 MB; no change raises memory use at rest by more than 10 MB. |
| NFR-130-05 | A person never sees another person's cached data, and a saved change shows on the next read. |
| NFR-130-06 | Accessibility (V116), Khmer and all interface styles behave as before. |

| NFR-130-07 | A repeated cached call answers within 50 ms in the conditions of 2.1. |
| NFR-130-08 | A cached answer lives 10 minutes at most, and Redis is reachable only from the server. |

### Business rules

- **BR-130-1:** Speed never changes a figure. Progress, late counts and report numbers are the same before and after.
- **BR-130-2:** A shorter list on screen says that it is shorter and offers the rest.

### Data and API

No change to stored data. Indexes may be added by migration. API changes add calls or optional parameters only.

## 8. User Acceptance Criteria

| ID | As a user… | Covers |
|---|---|---|
| AC-130-01 | On my phone, Today shows my work within 4 seconds | NFR-130-01 |
| AC-130-02 | With 600 tasks, Vision Map opens and search finds a task in a closed branch | FR-130-12 |
| AC-130-03 | Filtering and sorting on Tasks gives the same rows as before | FR-130-13 |
| AC-130-04 | Progress and late counts are the same as before the change | BR-130-1 |
| AC-130-05 | After I save, the new value shows everywhere | NFR-130-05 |
| AC-130-06 | A pull request that doubles the data of Today fails CI | FR-130-19 |

| AC-130-07 | I complete a task and open Today again: it shows as done | FR-130-25 |
| AC-130-08 | My coach, or Claude, changes something for me and I see it on the next read | FR-130-25 |
| AC-130-09 | With Redis switched off, I can still use every page | FR-130-28 |

## 9. Project Timeline and Deliverables

| Phase | Work | Size |
|---|---|---|
| 1 Measure | WP1, D-130-1 to 7; confirm or change the targets | Small |
| 2 Server | WP2 | Medium |
| 3 Redis cache | WP6 | Medium |
| 4 Screens ask for less | WP3 | Large; Vision Map is the hardest part |
| 5 First visit | WP4 | Medium |
| 6 Keep it fast | WP5 | Small |

Each phase is one pull request with a before-and-after table, and ends with a stop for the product owner.

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| Reading less breaks search, counts or filters | BR-130-1; compare results before and after on the test plan |
| A cache shows old data | Keep keys per user; FR-130-25; test a save followed by a read, for each way of saving |
| A full cache drops sign-in limit counters | FR-130-27 and D-130-6 |
| Frequent changes clear the cache, so it helps little | Measure the hit rate in phase 1; do WP2 first |
| Vision Map with partial data gets complex | Do phases 2, 3 and 5 first; decide on FR-130-12 with their figures |
| Targets are missed on the small instance | Report the figure and return to D-130-1 |

## 11. Project Team

| Role | Task |
|---|---|
| Product owner | Answers D-130-1 to 7; accepts each phase |
| Developer (Claude Code) | Measures, builds, tests and documents |
| Two or three users with phones | Say whether it feels faster |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
|  | Product owner |  |  |
