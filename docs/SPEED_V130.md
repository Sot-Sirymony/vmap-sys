# Speed of the daily pages (BRD V130)

## How to measure

Local, with a new test plan (the backend must run on `localhost:8080`), in `frontend/`:

```bash
VITE_API_BASE_URL=http://localhost:8080/api npm run build
```

```bash
npm run measure:speed
```

The result is in `frontend/speed-report.md` and `.json`. To count database queries, let PostgreSQL write every statement
(`log_statement = 'all'`) and add `-- --pg-log <file>`.

The live site, with a test account that already holds a plan. It only signs in and reads:

```bash
VMS_EMAIL=you@example.com VMS_PASSWORD=... node scripts/measure-speed.mjs --site https://vision-mapping-frontend.onrender.com --api https://vision-mapping-backend-sg.onrender.com/api
```

Run it after an hour without use: "First request" then shows what a quiet server costs. The test account must not use
two-step sign-in.

## In the server log

- `API GET /api/v1/tasks 200 18ms`: one line for each API call, by route pattern. Over one second: `SLOW API …` (FR-130-03).
- `PAGE page=today content=3200ms load=4100ms`: the first page of a visit, sent by the browser 10 seconds after it
  opened (FR-130-04). No person, address or plan text. Nothing is saved in the database.

## Baseline, 28 Dec 2026 (phase 1, before any change)

Local, Java 21, PostgreSQL 16, Redis on, the test plan of BRD V130 section 2.1.

| Slow phone | Loading finished | Largest content | Main thread blocked | App files |
|---|---|---|---|---|
| Today | 7.7 s | 6.8 s | 1.3 s | 607 KB |
| Vision Map | 7.8 s | 6.8 s | 0.4 s | 637 KB |
| Tasks | 7.3 s | 8.0 s | 1.3 s | 590 KB |

| Page | Requests | Data | Database queries for the page |
|---|---|---|---|
| Today | 23 | 742 KB | 318 |
| Dashboard | 14 | 14 KB | 216 |
| Vision Map | 15 | 488 KB | 160 |
| Tasks | 19 | 488 KB | 199 |
| Obstacles | 20 | 537 KB | 203 |
| Who can help | 22 | 496 KB | 215 |

The targets of BRD V130 section 3 stay as they are. **Not yet measured: the live site** (FR-130-02).

## After phases 2 to 6, 28 Dec 2026

Same conditions as the baseline.

| Page | Data before | Data after | Requests before | Requests after |
|---|---|---|---|---|
| Today | 742 KB | 180 KB | 23 | 17 |
| Dashboard | 14 KB | 14 KB | 14 | 14 |
| Vision Map | 488 KB | 488 KB | 15 | 15 |
| Tasks | 488 KB | 488 KB | 19 | 19 |
| Obstacles | 537 KB | 228 KB | 20 | 18 |
| Who can help | 496 KB | 187 KB | 22 | 20 |

| Server | Before | After |
|---|---|---|
| Goal and dream lists, 1 to 7 rows | 6 to 12 queries | 6, constant |
| Growth figures | 87 queries | 25 (up to 3 more to add the private texts) |
| Repeated Today call with Redis | 37 queries | 7 |

| Slow phone, largest content | Before | After |
|---|---|---|
| Today | 6.8 s | 7.2 s |
| Vision Map | 6.8 s | 6.9 s |
| Tasks | 8.0 s | 7.3 s |

| Slow phone, app files | Before | After |
|---|---|---|
| Today | 607 KB | 593 KB |
| Vision Map | 637 KB | 625 KB |
| Tasks | 590 KB | 625 KB |

One run each: differences of a few tenths of a second and a few tens of KB are not a change.

## Targets (BRD V130 section 3)

| Objective | Target | Result |
|---|---|---|
| BO-130-1: largest content on a slow phone | 4 s | **Missed**: 6.9 to 7.3 s |
| BO-130-2: data for Today | 150 KB | **Missed**: 180 KB (742 before) |
| BO-130-3: list queries do not grow | no growth | Met for the lists the test covers |
| BO-130-4: daily pages with a limit in CI | 3 | Met |
| BO-130-5: queries of a repeated Today call | 8 | Met: 7 |

## Not built

- FR-130-12: Vision Map still reads every task.
- FR-130-13: the Tasks page still filters and sorts in the browser.
- FR-130-15: no change was made to the order in which parts of a page appear.
- FR-130-17: the record drawer still loads with its pages.
- FR-130-18: the Khmer texts are one file.
- FR-130-29: the cache stamp stays in the server, which is right while there is one instance.
- FR-130-02: the live site is not measured.
