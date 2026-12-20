# V75 upgrade baseline (FR-75-01)

Recorded on 20 Dec 2026 on Spring Boot 3.5.16 (`main` at `cf5ea5a`, V74), before the Spring Boot 4 move.
`UpgradeBaselineFlowTests` compares the live answers with these files on every build (FR-75-07, FR-75-26).

| File | What it holds |
|---|---|
| `openapi.json` | `/v3/api-docs`, without `info.version` |
| `mcp.json` | MCP `initialize` (without `serverInfo.version`), `tools/list` (54 tools, every scope), `prompts/list`, `resources/list`, `resources/templates/list` |
| `workbook.json` | Excel export: sheet names, first row, dropdown count, highlight rule count, frozen header |
| `pdf.json` | Page count of a one-task plan PDF |

`openapi.json` was recorded again on Spring Boot 4.2.1 (springdoc 3.3.0). Against the Boot 3.5 document it has the
same 567 operations, schemas, parameters and security; 47 details differ, all springdoc describing the same API more
exactly (FR-75-26, explained in `docs/CHANGELOG.md` 75.0.0):

- 26 validation hints now shown: `format: email` from `@Email`, `exclusiveMinimum: 0` from `@Positive`, `minimum`
  from `@PositiveOrZero`;
- 4 optional query parameters of the Google sign-in paths marked nullable (from JSpecify `@Nullable`);
- 12 file downloads (PDF, Excel, PowerPoint, CSV, the Dream Coach stream) no longer also list `application/json`,
  which they never sent.

`mcp.json`, `workbook.json` and `pdf.json` match the Boot 3.5 recording unchanged.

To record again after an intended change:
`mvn test -Dtest=UpgradeBaselineFlowTests -Dupgrade.baseline.write=true`, then explain the difference in `CHANGELOG.md`.

## Measures on Spring Boot 3.5.16

| Measure | Value |
|---|---|
| Backend tests | 1,505 run, 0 failed, 3 skipped |
| Coverage | line 94.25%, branch 76.16% |
| Local start-up (Render's JVM flags, local PostgreSQL, 157 migrations already applied) | 16.5 s and 17.0 s |
| Local resident memory after start | 417 MB and 418 MB |

Render's own start-up time and memory are read from the Render dashboard before and after the deploy (FR-75-28).

## Measures on Spring Boot 4.2.1 (20 Dec 2026, same machine and flags)

| Measure | Value | Change |
|---|---|---|
| Backend tests | 1,510 run, 0 failed, 3 skipped | +5 (`UpgradeBaselineFlowTests`) |
| Coverage | line 94.19%, branch 76.09% | −0.06, −0.07 points; gates 94% and 75% met |
| Local start-up | 12.6 s and 12.4 s | about 25% faster |
| Local resident memory after start | 445 MB and 444 MB | +6%, within NFR-75-03's 20% |

Flyway validated the local PostgreSQL schema and Hibernate 7 started on it with `ddl-auto: validate`.
