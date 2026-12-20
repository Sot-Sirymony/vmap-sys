# Business Requirements Document

> **Document note:** BRD **V75.0.0** for the Vision Mapping Management System (VMS). It moves the backend from
> Spring Boot 3.5 to **Spring Boot 4**. It is a platform upgrade: no screen, API, tool or rule changes for the people who
> use VMS. Everything in the consolidated baseline
> [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md) and in BRDs V71.0.0
> to [V74.0.0](BRD_VisionMappingManagementSystem_v74.0.0.md) stays in force.
>
> **Source:** the product owner's request of 20 Dec 2026: "write BRD 75 for the Spring Boot 4 update". Checked against
> the code on `main` (commit `cf5ea5a`, V74 pushed). Statements about Spring Boot 4 that were not checked against its
> release notes for this document are marked **Assumption**; missing facts are marked `[TBC]`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v75.0.0 · **Status:** Built 20 Dec 2026 (see section 11a); awaiting deploy, UAT and sign-off ·
> **Date:** 20 Dec 2026

---

## 1. Executive Summary

The VMS backend runs on Spring Boot **3.5.16**, the last free release of the 3.5 line (June 2026). Since then it has
kept up with security fixes by pinning newer patch releases of Spring Framework, Spring Security, Spring Data, Tomcat,
Netty, Jackson and the PostgreSQL driver by hand (`backend/pom.xml`, V10 SEC-03-01).

That is no longer enough. Two Spring MVC vulnerabilities, **CVE-2026-47884** (XsltView remote code execution) and
**CVE-2026-47890** (SSE stream corruption with view fragments), are fixed only in Spring Framework 7, which comes
with Spring Boot 4. VMS cannot reach either flaw today, so both are accepted in `.trivyignore.yaml`. That acceptance
**expires on 31 Jan 2027**. After that date the CI security scan fails, CI blocks every push, and Render stops
deploying, whatever the change.

V75.0.0 moves the backend to Spring Boot 4 in small, testable phases, removes the hand-pinned versions and both
accepted vulnerabilities, and proves with the existing tests and a short UAT that nothing a person sees has changed.

---

## 2. Project Background

### Current state (checked in the code, 20 Dec 2026)

| Area | Today |
|---|---|
| Spring Boot | 3.5.16 (`spring-boot-starter-parent`) |
| Pinned overrides | Spring Framework 6.2.19, Spring Security 6.5.10, Spring Data 2025.0.12, Tomcat 10.1.60, Netty 4.1.139, Jackson 2.21.7, PostgreSQL driver 42.7.13 |
| Java | 17 (`java.version`, CI `temurin 17`, Docker `maven:3.9.16-eclipse-temurin-17` and `eclipse-temurin:17.0.21_9-jre-alpine`) |
| Starters | web, mail, data-jpa, validation, security, cache, data-redis, aop, devtools, test; `spring-security-oauth2-jose` |
| Other libraries | Flyway (`flyway-core`, `flyway-database-postgresql`) with 157 migrations, springdoc-openapi 2.8.9, Apache POI 5.3.0, OpenPDF 2.0.3, anthropic-java 3.2.0, jjwt 0.12.6 (`jjwt-jackson`), Lombok, GreenMail 2.1.3, H2 for tests, JaCoCo 0.8.13 |
| Code size | 1,043 main and 260 test Java files; 1,505 backend tests |
| Compiler | `-Xlint:all` with `failOnWarning`: any new deprecation warning breaks the build |
| Jackson use | `com.fasterxml.jackson` in 68 main and 144 test files (MCP server, catalogue, Excel, reports, AI) |
| Test mocks | `@MockBean` / `@SpyBean` in 42 test files |
| Null annotations | `org.springframework.lang.Nullable` / `NonNull` in 207 files |
| Test setup | `@SpringBootTest` with `@AutoConfigureMockMvc` in about 135 test classes |
| Hibernate-specific code | `@BatchSize` and `@Immutable` only (4 files) |
| CI gates | `mvn verify` (line coverage ≥ 94%, branch ≥ 75%), Trivy image and dependency scan, Sonar new-code gate, ZAP baseline |
| Accepted findings | CVE-2026-47884 and CVE-2026-47890, both expiring 2027-01-31 |

### What Spring Boot 4 changes (Assumption: confirm against the release notes in phase 0)

| Change | Effect on VMS |
|---|---|
| Spring Framework 7, Spring Security 7, Spring Data 2025.1, Jakarta EE 11, Tomcat 11, Hibernate ORM 7 | Fixes both accepted CVEs; drops every hand-pinned override |
| Smaller modules: some starters renamed (for example web → `webmvc`, aop → `aspectj`) and auto-configuration split by technology (Flyway needs its own starter) | `pom.xml` changes; without the Flyway starter, migrations would silently stop running |
| Test auto-configuration moved to new packages and starters (`@AutoConfigureMockMvc`) | about 135 test imports |
| `@MockBean` and `@SpyBean` removed | 42 test files move to `@MockitoBean` and `@MockitoSpyBean` |
| Jackson 3 is the default (package `tools.jackson`, unchecked exceptions, immutable mappers); Jackson 2 stays available through a deprecated bridge module | 212 files if moved; the bridge raises deprecation warnings, which `failOnWarning` turns into errors |
| JSpecify replaces Spring's own null annotations, which are deprecated | 207 files raise deprecation warnings |
| springdoc-openapi needs its 3.x line | One version change; Swagger UI and the OpenAPI document must look the same |
| Java 17 stays the minimum | No forced Java change |

### Problems addressed

1. **A hard deadline.** The CVE acceptance ends 31 Jan 2027. Renewing it again means a third renewal for a flaw the
   framework has already fixed.
2. **Hand-pinned versions.** Seven overrides must be checked by hand after every Spring advisory, and are easy to
   miss.
3. **An unsupported line.** Spring Boot 3.5 has had no free releases since June 2026, so every future fix in Boot
   itself is out of reach.
4. **Growing upgrade cost.** Each new BRD adds code that uses the old APIs (V72 to V74 alone added the whole MCP
   server, which leans on Jackson).

---

## 3. Business Objectives

### Short-term Goals

1. The backend runs on Spring Boot 4 in production before **24 Jan 2027**, one week before the CVE acceptance ends.
2. `.trivyignore.yaml` no longer lists CVE-2026-47884 or CVE-2026-47890, and the CI scan passes without them.
3. No hand-pinned Spring, Tomcat, Netty, Jackson or PostgreSQL versions remain in `pom.xml` unless a new advisory
   needs one, with the same comment rule as today.
4. Every existing test passes, and coverage stays at line ≥ 94% and branch ≥ 75%.

### Long-term Goals

1. VMS stays on a supported Spring Boot line, with patch upgrades that take minutes, not days.
2. The code uses the current APIs (Jackson 3, JSpecify, `@MockitoBean`), so the build stays warning-free under
   `-Xlint:all`.
3. Later BRDs start from the new baseline and do not add code to migrate.

---

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Backend dependencies, build, configuration, source and tests needed for Spring Boot 4.
- Jackson 3 and JSpecify migrations (phases 3 and 4), so the build has no deprecation warnings.
- CI (`.github/workflows/ci.yml`), the backend `Dockerfile`, `.trivyignore.yaml` and the Render deploy.
- Security documents: `SECURITY.md`, `THREAT_MODEL.md` (dependency section) and the ZAP baseline.
- A UAT smoke test of every main area.

**Out of scope**

- Any change a person can see: screens, wording, API paths, request or response shapes, MCP tools, business rules.
- The frontend, apart from re-running its tests against the upgraded backend (API contract snapshot unchanged).
- A Java version change (Q-75-01 proposes staying on 17).
- New database migrations, unless Hibernate 7 needs one for a column type (then it must not change data).
- Replacing libraries that still work (POI, OpenPDF, jjwt, anthropic-java), unless they cannot run on Boot 4.

### Project Deliverables

| # | Deliverable |
|---|---|
| 1 | Phase 0 baseline: recorded test counts, coverage, OpenAPI document, API contract snapshot, MCP `tools/list`, Excel export and PDF report samples |
| 2 | Phase 1 preparation merged on Boot 3.5 (`@MockitoBean`, small API swaps) |
| 3 | `pom.xml` on Spring Boot 4 with renamed starters, the Flyway starter, springdoc 3 and the overrides removed |
| 4 | Source and tests compiling with no warnings |
| 5 | Jackson 3 throughout main and test code; no Jackson 2 bridge |
| 6 | JSpecify null annotations in place of Spring's |
| 7 | CI, Docker image and Render deploy green; Trivy without the two accepted CVEs |
| 8 | Comparison against the phase 0 baseline: identical OpenAPI, contract snapshot, MCP tool list, Excel and PDF structure |
| 9 | `CHANGELOG.md` 75.0.0, `SECURITY.md`, `THREAT_MODEL.md`, `README.md` stack line |
| 10 | `docs/UAT_V75.md` smoke test, run on the deployed system |

---

## 5. Assumptions & Constraints

### Assumptions

| ID | Assumption |
|---|---|
| A-01 | Spring Boot 4 has a free, current patch release at build time; phase 0 picks the newest one **Assumption** `[TBC]: exact version` |
| A-02 | Spring Framework 7 fixes CVE-2026-47884 and CVE-2026-47890 (as `.trivyignore.yaml` states) |
| A-03 | springdoc-openapi, Flyway, Lombok, GreenMail and JaCoCo have Boot 4 compatible releases **Assumption** |
| A-04 | `jjwt-jackson` and `anthropic-java` bring their own Jackson 2 and work beside Jackson 3, or have Jackson 3 releases **Assumption** `[TBC]` |
| A-05 | Hibernate 7 reads the existing schema without changes; Flyway validation passes on a copy of production |
| A-06 | Render builds the backend from its `Dockerfile` and needs no settings change |

### Constraints

- Finish before **31 Jan 2027** (CVE acceptance expiry); production target 24 Jan 2027.
- `failOnWarning` stays on; no new blanket `@SuppressWarnings`.
- Coverage gates stay at 94% line and 75% branch; the Sonar new-code gate applies.
- No Docker on the developer's machine; local checks use the local PostgreSQL (see the project's local database note).
- Each phase leaves `main` green and deployable.

---

## 6. Functional Requirements

Each requirement is a platform requirement; "behaves the same" is checked against the phase 0 baseline.

### 6.0 Phase 0: Baseline and inventory

| ID | Requirement | Priority |
|---|---|---|
| FR-75-01 | Record the baseline on Boot 3.5: test count and result, coverage, the OpenAPI JSON (`/v3/api-docs`), the frontend API contract snapshot, MCP `initialize` and `tools/list` answers, an exported workbook's sheets and columns, and one PDF report's page count. Store them under `backend/src/test/resources/upgrade-baseline/`. | Must |
| FR-75-02 | Read the Spring Boot 4 migration guide and the release notes for the chosen version, and update section 2 and A-01 to A-06 with what is true. List every removed or renamed API the code uses. | Must |
| FR-75-03 | Check each third-party library (A-03, A-04) for a Boot 4 compatible version and record it. A library with none is raised as a risk before phase 2 starts. | Must |

### 6.1 Phase 1: Prepare on Boot 3.5

| ID | Requirement | Priority |
|---|---|---|
| FR-75-04 | Replace `@MockBean` and `@SpyBean` with `@MockitoBean` and `@MockitoSpyBean` in all 42 test files. Both work on Boot 3.5, so this merges before the upgrade. | Must |
| FR-75-05 | Replace any other API that is deprecated in 3.5 and removed in 4 (from FR-75-02), where the replacement exists in 3.5. | Must |
| FR-75-06 | Add a test that fails if Flyway did not run on start (the schema history table has all 157 versions), so a missing Flyway starter cannot go unnoticed. | Must |
| FR-75-07 | Add a test that compares the live OpenAPI document with the phase 0 baseline, ignoring the version field. | Should |

### 6.2 Phase 2: Move to Spring Boot 4

| ID | Requirement | Priority |
|---|---|---|
| FR-75-08 | Set `spring-boot-starter-parent` to the version chosen in FR-75-02. Remove the overrides for Spring Framework, Spring Security, Spring Data, Tomcat, Netty, Jackson and the PostgreSQL driver, unless Boot's own version is older than a known fix; keep the comment rule for any that stay. | Must |
| FR-75-09 | Use the Boot 4 starter names, add the Flyway starter, and add the test starters the moved test auto-configuration needs. | Must |
| FR-75-10 | Move springdoc-openapi to its Boot 4 line. Swagger UI stays at the same path and stays off in production as today. | Must |
| FR-75-11 | Fix every compile error from removed or moved APIs: test auto-configuration imports, Spring Security 7 configuration (`SecurityConfig`), Hibernate 7 annotations, `RedisCacheManagerBuilderCustomizer`, and the HTTP clients used for Google sign-in. | Must |
| FR-75-12 | Keep Jackson 2 through Boot's bridge **only inside this phase**, so phase 2 can be tested on its own; its deprecation warnings are allowed in one place, named in `pom.xml`, until phase 3 removes them. | Must |
| FR-75-13 | Keep every configuration key in `application.yml` and the profiles working; rename keys Boot 4 renamed and keep the environment variable names Render uses unchanged. | Must |
| FR-75-14 | The security setup behaves the same: the same public paths, the JWT filter, the connector token filter on `/mcp` and `/oauth/**`, CORS, CSRF settings, security headers, rate limits, and the 401, 403 and 404 answers. `AccessControlSweepTests`, `ControllerRulesTest` and the security tests pass unchanged. | Must |
| FR-75-15 | Persistence behaves the same on Hibernate 7: Flyway `validate` passes, soft delete and archive filters, optimistic locking, `@BatchSize` loading and native queries give the same results. | Must |

### 6.3 Phase 3: Jackson 3

| ID | Requirement | Priority |
|---|---|---|
| FR-75-16 | Move main and test code from `com.fasterxml.jackson` to Jackson 3 (`tools.jackson`), using the injected mapper Spring configures. Remove the Jackson 2 bridge. | Must |
| FR-75-17 | JSON on the wire stays the same: field names, date and time formats, null handling, enum names, unknown-field handling, and error bodies. The API contract snapshot, the OpenAPI baseline and the MCP baseline match. | Must |
| FR-75-18 | Code that caught Jackson's checked exceptions handles the new unchecked ones with the same user message (for example the MCP server's "The request is not valid JSON."). | Must |
| FR-75-19 | Libraries that still need Jackson 2 (A-04) keep their own copy without leaking it into VMS code; no VMS class imports `com.fasterxml.jackson.databind`. | Must |

### 6.4 Phase 4: Null annotations and warnings

| ID | Requirement | Priority |
|---|---|---|
| FR-75-20 | Replace `org.springframework.lang.Nullable` and `NonNull` with JSpecify annotations in all 207 files, with the same meaning. | Must |
| FR-75-21 | The build compiles with `-Xlint:all` and `failOnWarning` and no new `@SuppressWarnings`. | Must |

### 6.5 Phase 5: Build, deploy and security

| ID | Requirement | Priority |
|---|---|---|
| FR-75-22 | CI, the `Dockerfile` and Render build and run the Boot 4 backend; the image keeps its pinned digests (updated) and its non-root user. | Must |
| FR-75-23 | Remove CVE-2026-47884 and CVE-2026-47890 from `.trivyignore.yaml`. The Trivy scan passes; any new finding is fixed or accepted with a reason and an expiry, as today. | Must |
| FR-75-24 | The ZAP baseline scan finds nothing new against the deployed backend. | Must |
| FR-75-25 | Update `SECURITY.md` (supported versions, the removed overrides), `THREAT_MODEL.md` (dependency section), `README.md` (stack) and `CHANGELOG.md` 75.0.0. | Must |

### 6.6 Phase 6: Prove nothing changed

| ID | Requirement | Priority |
|---|---|---|
| FR-75-26 | Compare against the phase 0 baseline: OpenAPI, API contract snapshot, MCP `initialize` and `tools/list`, workbook sheets and columns, PDF page count. Every difference is explained in the changelog or fixed. | Must |
| FR-75-27 | Run the UAT smoke test (`docs/UAT_V75.md`) on the deployed system: sign in (password, Google, two-step), Today, the plan tree, Build my plan, obstacles and helpers, Dream Coach streaming, Streamline, reports and their PDF and Excel files, Excel import and export, email sending, admin user management, the coach view, and the Claude connector. | Must |
| FR-75-28 | Startup time and memory on Render are measured before and after; neither gets worse by more than 20% (NFR-75-03). | Should |

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-75-01 | Compatibility | No change to any HTTP path, request, response, status code, header, MCP message or file format a client sees, except the server's own version strings. |
| NFR-75-02 | Quality | All 1,505 backend tests (or their renamed forms) pass; coverage line ≥ 94% and branch ≥ 75%; Sonar new-code gate passes; frontend tests and build pass unchanged. |
| NFR-75-03 | Performance | Start-up time, memory and the p95 time of the ten most used API calls stay within 20% of the phase 0 measures. |
| NFR-75-04 | Security | No accepted finding is carried over without a new reason and an expiry; the security log, rate limits and token handling behave the same. |
| NFR-75-05 | Data | No data change. Flyway validation passes on a copy of production before the production deploy. |
| NFR-75-06 | Deployability | Each phase merges to `main` green; a rollback to the previous image is possible until phase 5 deploys, and after it by redeploying the last Boot 3.5 commit (no database change blocks it). |
| NFR-75-07 | Maintainability | No hand-pinned framework versions without the reason comment; no Jackson 2 or Spring null annotation imports in VMS code. |

### Business rules

| ID | Rule |
|---|---|
| BR-75-01 | The upgrade changes nothing a person sees. Any visible difference found in UAT is a defect. |
| BR-75-02 | Every phase leaves `main` releasable. |
| BR-75-03 | Production moves only after UAT on the deployed staging (or production with a quick rollback plan) passes. |

### Decisions

| ID | Decision |
|---|---|
| D-75-01 | Upgrade in phases (prepare on 3.5, move, then Jackson 3, then JSpecify) rather than one large change, so each failure has one cause. |
| D-75-02 | Jackson 2 is allowed only inside phase 2 through Boot's bridge; phase 3 removes it in the same release. |
| D-75-03 | Java stays at 17 for V75; a Java change is its own BRD (Q-75-01). |

### Open questions

| ID | Question | Proposed answer |
|---|---|---|
| Q-75-01 | Move to Java 21 (or 25) at the same time? | No. Keep V75 to one moving part. Java 17 is still supported by Boot 4 and Temurin; plan Java 21 for a later, small BRD. |
| Q-75-02 | Ship phases 3 and 4 (Jackson 3, JSpecify) in V75, or keep the bridge and suppress warnings? | Ship them in V75. Keeping the bridge means turning off `failOnWarning` or adding wide suppressions, which weakens a gate the project relies on. If time runs short, phase 2 alone fixes the CVEs: deploy it, and finish 3 and 4 right after. |
| Q-75-03 | Which Boot 4 version: the newest 4.0.x patch or the newest minor? | The newest generally available minor with free support at build time (A-01). |
| Q-75-04 | Is there a staging environment on Render for UAT? | `[TBC]`. If not, deploy outside working hours with the rollback in NFR-75-06 ready. |
| Q-75-05 | Should the renewal of the two CVEs be prepared as a fallback? | Yes, written but not merged: if phase 5 cannot deploy by 28 Jan 2027, renew both for 30 days with the reason "upgrade in progress", signed by the product owner. |

---

## 8. User Acceptance Criteria

| ID | Do this | Expect |
|---|---|---|
| AC-75-01 | Open CI for the V75 commit | Backend verify, frontend tests and build, Trivy, Sonar and ZAP all pass |
| AC-75-02 | Read `.trivyignore.yaml` | Neither CVE-2026-47884 nor CVE-2026-47890 is listed |
| AC-75-03 | Read `backend/pom.xml` | Spring Boot 4 parent; no Spring, Tomcat, Netty, Jackson or PostgreSQL override without a reason comment |
| AC-75-04 | Sign in with a password, with Google, and with two-step sign-in | All work as before |
| AC-75-05 | Open Today, the plan tree, a dream, Build my plan and the Tasks board | Same data, same behaviour |
| AC-75-06 | Ask the Dream Coach a question | The answer streams in as before |
| AC-75-07 | Export the workbook; import it into a test account | Same sheets, columns and formatting; import summary as before |
| AC-75-08 | Download a saved report as PDF and Excel | Same pages and content |
| AC-75-09 | Trigger an email (password reset or invitation) | It arrives as before |
| AC-75-10 | As an admin, open user management; as a coach, open a participant | Same pages and limits |
| AC-75-11 | In claude.ai, use the Vision Mapping connector: list dreams, preview a change, undo it | Works as in V74; 54 tools |
| AC-75-12 | Try another person's record id in the API | 404, as before |
| AC-75-13 | Compare the baseline files with the new answers | No unexplained difference |
| AC-75-14 | Look at Render's start-up time and memory | Within 20% of before |

---

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Requirements | Effort | Target |
|---|---|---|---|---|
| 0 | Baseline, release notes, library check | FR-75-01 to 03 | 0.5 day | 2 Jan 2027 |
| 1 | Prepare on Boot 3.5 | FR-75-04 to 07 | 1 day | 5 Jan 2027 |
| 2 | Move to Spring Boot 4 | FR-75-08 to 15 | 2 to 3 days | 9 Jan 2027 |
| 3 | Jackson 3 | FR-75-16 to 19 | 2 days | 13 Jan 2027 |
| 4 | JSpecify and warnings | FR-75-20, 21 | 0.5 day | 14 Jan 2027 |
| 5 | Build, deploy, security | FR-75-22 to 25 | 1 day | 16 Jan 2027 |
| 6 | Compare, UAT, production | FR-75-26 to 28 | 1 to 2 days | 24 Jan 2027 |

Fallback: if phase 3 or 4 slips, deploy after phase 2 plus FR-75-22 and 23 (the CVEs are fixed by then) and finish
the rest before the end of January (Q-75-02).

---

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-75-01 | Flyway stops running after the module split, and the app starts against an old schema | Medium | High | Flyway starter added in FR-75-09; FR-75-06 test fails if migrations did not run |
| R-75-02 | Jackson 3 changes JSON shapes (dates, nulls, enums) and breaks the frontend or Claude | Medium | High | Contract snapshot, OpenAPI and MCP baselines (FR-75-17, 26) |
| R-75-03 | Spring Security 7 changes a default and opens or closes a path | Medium | High | Access sweep, controller rules and security tests unchanged; ZAP scan (FR-75-14, 24) |
| R-75-04 | Hibernate 7 changes query or fetch behaviour | Medium | Medium | Full test suite; Flyway validate on a production copy (FR-75-15, NFR-75-05) |
| R-75-05 | A library (jjwt, anthropic-java, springdoc, GreenMail) has no Boot 4 release | Low | Medium | Checked in phase 0 (FR-75-03); a replacement is raised before phase 2 |
| R-75-06 | The work runs past 31 Jan 2027 | Low | High | Phase 2 alone fixes the CVEs; fallback renewal prepared (Q-75-05) |
| R-75-07 | Coverage drops because moved code paths lose tests | Low | Medium | Coverage gate in every phase; new tests where a path changed |
| R-75-08 | Start-up or memory grows past Render's plan | Low | Medium | Measured in FR-75-28; tune before production |

---

## 11. Project Team

### Project Team Structure

| Role | Name | Responsibility |
|---|---|---|
| Product Owner | `[TBC]` | Answers Q-75-01 to 05; runs the UAT smoke test; signs a fallback renewal if needed |
| Developer | Claude Code | Builds phases 0 to 6, tests and documents |
| Security reviewer | `[TBC]` | Reviews the Security 7 configuration, the Trivy and ZAP results and the threat model update |

### Stakeholders

| Stakeholder | Interest |
|---|---|
| VMS users, coaches and admins | Nothing changes for them; the service keeps running |
| Claude connector users | Same 54 tools and answers |
| Operations (Render) | Deploys keep working past 31 Jan 2027 |

---

## 11a. Build note (20 Dec 2026)

Built in full on the proposed answers to Q-75-01 to Q-75-05 (Java 17 kept; Jackson 3 and JSpecify shipped in V75;
newest GA minor; UAT on production outside working hours with the rollback ready; fallback renewal written in
[V75_FALLBACK_CVE_RENEWAL.md](../V75_FALLBACK_CVE_RENEWAL.md), not applied).

**What phase 0 found (FR-75-02, FR-75-03; replaces the Assumptions in section 2 and A-01 to A-04):**

| Item | Fact |
|---|---|
| A-01 | Spring Boot **4.2.1** is the newest GA release: Spring Framework 7.1.1, Spring Security 7.2.1, Spring Data 2026.1.1, Hibernate ORM 7.4.18, Tomcat 11.0.30, Netty 4.2.22, Jackson 3.1.9 (and 2.21.9 for Jackson 2 users), PostgreSQL driver 42.7.15, Flyway 12.11, JUnit 6.1 |
| A-03 | springdoc-openapi **3.3.0** is built on Boot 4.2; GreenMail 2.1.18, JaCoCo 0.8.16, Lombok 1.18.48 (managed) work on it |
| A-04 | `jjwt-jackson` 0.12.6 and `anthropic-java` 3.2.0 keep their own Jackson 2 (2.21.9, managed by Boot) and run beside Jackson 3; neither leaks into VMS code |
| FR-75-04 | Already done before V75: every test used `@MockitoBean` / `@MockitoSpyBean` |
| Removed or deprecated APIs the code used | `org.springframework.lang` null annotations; `Jackson2JsonRedisSerializer`; `RestTemplate` (Google key fetch); `HttpStatus.PAYLOAD_TOO_LARGE`; `SecurityProperties.DEFAULT_FILTER_ORDER` (now `SecurityFilterProperties`); moved packages of `AutoConfigureMockMvc`, `MultipartProperties`, `SecurityProperties`, `RedisCacheManagerBuilderCustomizer`; Jackson 2 `copy()`, `fieldNames()`, `findValuesAsText()`, `asText()`, `isTextual()`, checked `JsonProcessingException` |
| Not needed | No Security 7 configuration change (`SecurityConfig` already used the lambda DSL and path patterns); no Hibernate 7 change; no `application.yml` key renamed (all 1,026 Boot 4 property names checked) |

**Decisions taken while building:**

| ID | Decision |
|---|---|
| D-75-04 | Phase 2 and phase 3 shipped together. Boot 4 creates no Jackson 2 `ObjectMapper` bean, so the bridge in FR-75-12 would have needed a new dependency and warning suppressions for no gain; the baseline tests still check each part. |
| D-75-05 | `spring.jackson.use-jackson2-defaults: true` keeps the JSON on the wire as it was (FR-75-17). |
| D-75-06 | Google's signing keys are fetched by Nimbus' own HTTP retriever with the same timeout, because Spring Security 7's JWK builder only takes the removed `RestTemplate`. The same checks run. |
| D-75-07 | The 413 problem `title` becomes "Content Too Large" (Spring 7's RFC 9110 name). The code and the message people see are unchanged; listed in the changelog and the UAT. |
| D-75-08 | The baseline is recorded and compared by `UpgradeBaselineFlowTests`, which stays in the suite as a guard for later framework upgrades. |
| D-75-09 | Jackson 3's `asString()`, `asInt()`, `asLong()` and `asBoolean()` throw where Jackson 2 answered "" or 0 (an object where text was expected, text where a number was expected). Main code uses the forms with a default, which give Jackson 2's answers, so input from Claude or the browser is handled as before. Two edge cases change and are accepted: a JSON `null` read as text is "" (was "null"), and an over-large whole number read as an `int` is 0 (was a wrapped-around number). Test code keeps the strict forms. |
| D-75-10 | The OpenAPI baseline is re-recorded on Boot 4: same 567 operations and schemas; 47 details more exact (see the changelog). |

---

## 12. Project Sign Off Sheet

### Signatories

| Role | Name | Signature | Date |
|---|---|---|---|
| Product Owner | `[TBC]` | | |
| Security reviewer | `[TBC]` | | |

### Deliverables Accepted

`[TBC]`: deliverables 1 to 10, to be ticked after UAT.

### User Acceptance Criteria Met

`[TBC]`: AC-75-01 to 14, to be ticked after UAT.
