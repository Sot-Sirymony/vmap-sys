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
