# UAT checklist – Spring Boot 4 upgrade (V75)

For the acceptance criteria in [BRD 75.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v75.0.0.md) (Section 8).
V75 is a platform upgrade: **nothing a person sees should change** (BR-75-01). Any visible difference is a defect,
except the one listed under "Known differences" below.

## Before you start

1. Note Render's backend start-up time and memory for the last Boot 3.5 deploy (Render → vision-mapping-backend →
   Metrics and Logs: "Started VisionMappingApplication in … seconds").
2. Deploy the backend from the V75 commit, outside working hours if there is no staging service (Q-75-04). There is
   no migration. Keep the previous deploy's commit at hand for a rollback (NFR-75-06): Render → Manual deploy → that
   commit.
3. The frontend does not change; it does not need a new deploy.
4. Have two test accounts (A and B), an admin account, a coach with one participant, and a Google account linked to
   one test account.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-75-01 | Open GitHub Actions for the V75 commit | Backend verify, frontend tests and build, Trivy, Sonar and ZAP all pass | ☐ |
| AC-75-02 | Read `.trivyignore.yaml` | Neither CVE-2026-47884 nor CVE-2026-47890 is listed | ☐ |
| AC-75-03 | Read `backend/pom.xml` | Spring Boot 4.2.1 parent; no Spring, Tomcat, Netty, Jackson or PostgreSQL override | ☐ |
| AC-75-04 | Sign in with a password; sign out; sign in with Google; sign in to an account with two-step sign-in | All work as before; the second-step code is asked for and accepted | ☐ |
| AC-75-05 | Open Today, the plan tree, a dream, Build my plan and the Tasks board; drag a task to another column | Same data, same behaviour; the move is saved | ☐ |
| AC-75-06 | Ask the Dream Coach a question | The answer streams in word by word, as before | ☐ |
| AC-75-07 | Import / Export → export the workbook; import it into account B | Same sheets, columns, dropdowns and colours; the import summary lists created and skipped rows as before | ☐ |
| AC-75-08 | Reports → download a saved report as PDF and Excel; download a dream's plan PDF | Same pages and content; Khmer text shows correctly | ☐ |
| AC-75-09 | Ask for a password reset; as admin, invite a new person | Both emails arrive, with working links | ☐ |
| AC-75-10 | As admin, open User management and change a test user's role; as a coach, open a participant | Same pages and limits; the coach cannot change anything | ☐ |
| AC-75-11 | In claude.ai, use the Vision Mapping connector: list dreams, preview a change, apply it, undo it | Works as in V74; 54 tools; the server reports version 75.0.0 | ☐ |
| AC-75-12 | Signed in as A, open `/api/v1/tasks/{id}` for one of B's tasks (browser dev tools or the API) | 404, as before | ☐ |
| AC-75-13 | Read the CI log of `UpgradeBaselineFlowTests` | Passes: OpenAPI, MCP answers, workbook layout and PDF pages match the Boot 3.5 files | ☐ |
| AC-75-14 | Render → Metrics and Logs after the deploy | Start-up time and memory within 20% of step 1 | ☐ |
| Extra | Streamline: open a review and save a change; Obstacles: add a helper; Get help: run one step | All work as before | ☐ |

## Known differences

| Where | Before | After | Why |
|---|---|---|---|
| 413 error body (upload over 10 MB, MCP message over the size limit) | `"title": "Payload Too Large"` | `"title": "Content Too Large"` | Spring Framework 7 uses the RFC 9110 name for status 413. The status code and the message shown to people are the same; no page reads the title. |
| MCP `serverInfo.version` | 74.0.0 | 75.0.0 | The server reports its release (NFR-75-01 allows version strings). |

## If something fails

Redeploy the last Boot 3.5 commit (no database change blocks it) and record the failure here. If the upgrade cannot
reach production by 28 Jan 2027, prepare the 30-day CVE renewal in Q-75-05 for the product owner to sign.

## Sign-off

| Role | Name | Date | Signature |
|---|---|---|---|
| Product owner | | | |
| Security reviewer | | | |
