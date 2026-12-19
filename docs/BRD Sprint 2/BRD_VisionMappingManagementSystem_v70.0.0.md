# Business Requirements Document

> **Document note:** This is the consolidated Business Requirements Document (BRD) for the **Vision Mapping Management
> System (VMS)**. It replaces the 75 separate BRD files in `docs/BRD Sprint 1/` (VMS_BRD_V1.0.0 to VMS_BRD_V71.0.0,
> including V8.1.0, V38.1.0, the product owner's V44 draft and the V67–V69 UX review) as the official record of the
> system **as it is on 19 Dec 2026**. Document ID: BRD_VisionMappingManagementSystem_v70.0.0. Final built version:
> **70.0.0** (BRD 71.0.0 was built and then rolled back on 19 Dec 2026; it is recorded as not in the system).
> Sources, in order of authority: (1) the source code in `vmap-sys` (commit `7176da6`, branch `main`); (2)
> `docs/CHANGELOG.md` (what shipped); (3) BRD V1.0.0 → V71.0.0 (what was required); (4) `docs/USER_GUIDE.md`,
> `README.md`, `CLAUDE.md`. Where an older BRD and the running system disagree, the running system is described and
> the difference is noted as **Note (difference)**. Statements not found in any source are marked **Assumption**.
> Items with no source are marked `[TBC – not found in source documents]`.
>
> **Scope of this version: only what the current system does.** This document carries over, from the 75 source files,
> every numbered item and the other text that **matches the system as it is now**: requirements, business rules,
> decisions, non-functional requirements and acceptance criteria that are built, with their objectives, assumptions,
> risks and open questions. Items that were never built, are built only in part, were removed or rolled back, or were
> replaced by a later version are **left out** (Section 6.35 names the groups). Every register row gives the item as
> written and its current status. The source files, including the items left out, stay in git history (last commit
> holding them under `docs/`: `7176da6`).
>
> **How to read it:** Sections 1 to 12 first describe the system as it is now (modules 6.1 to 6.36). The full
> registers and source-text tables follow at the end of the section they belong to: problems (Section 2), objectives
> and measures (3), scope (4), assumptions and dependencies (5), requirements, rules and decisions (6.37 to 6.39 and
> functional detail), non-functional requirements (7.10), acceptance criteria (8.3), version records (9), risks (10),
> stakeholders (11), and open questions and sign-off notes (12).
>
> **Version detail files:** to keep each file small enough to read on GitHub, the register rows and source text of
> each BRD version are kept in their own file in [`versions/`](versions/README.md) (for example
> [`versions/BRD_V38.md`](versions/BRD_V38.md)), grouped by the section of this document they belong to. Each
> register and source-text heading below says so. This file and the version files together make up the BRD.

---

## 1. Executive Summary

The Vision Mapping Management System is a web application that helps a person turn vague dreams into a structured,
tracked plan, and helps coaches and program admins run a coached "dream conversion" program around it. It follows the
Vision Mapping method, used only as a conceptual reference (all wording, questions, screens and templates are original):

```text
Vision Area → Dream → Goal → Step → Task → Partner/Resource → Schedule → Progress → Review
```

Over 71 BRD versions (11 Jul 2026 to 18 Dec 2026), the product grew from a CRUD baseline (V1) into a full personal
planning and coaching system: guided plan building with an AI "Dream Coach" (Anthropic Claude), daily execution
(Today), blocker and helper management, Streamline reviews, management reporting, a personal growth layer (daily log,
assessments, private logs), security hardening to OWASP Top 10:2025 / ASVS 5.0 Level 2, two-step sign-in, Google
sign-in, user/role/permission management, four interface styles, and full English and Khmer support.

- **Project Name:** Vision Mapping Management System (VMS); shown in the product as "Vision Map".
- **Project Description:** A responsive web application (React 19.2.7 + Vite + TypeScript frontend; Java 17 + Spring
  Boot 3.5 + PostgreSQL backend; optional Redis cache; Claude API for AI help; deployed on Render). A participant
  defines vision areas, writes dreams, converts each dream into goals, ordered steps and executable tasks, records what
  blocks the work and who can help, asks partners for support with generated messages, tracks progress daily and
  weekly, reviews and revises the plan, and reports on it. The project was undertaken because people with big goals
  rarely convert them into dated, owned, executable work, and lose momentum when they get stuck; the method and the
  coached program address both.
- **Business Objective:** Turn wishes into written dreams and dreams into executable plans; keep people executing
  (daily and weekly rhythm); remove inner and outer barriers through helpers, partners and practices; let coaches
  support more participants at lower cost; and do all of this safely (privacy by default, security hardened, AI under
  consent and a fixed budget) in English and Khmer. Measured by BO-01 to BO-12 (Section 3).
- **Project Scope:** Plan hierarchy and progress roll-up; guided plan building (Build my plan / Dream Coach); Vision
  Map Tree and Timeline; Tasks board and Today page; obstacles, helpers, partners, communication and follow-up actions;
  reviews, Streamline reviews, assessments, journals, inner blockers, strengths and gaps; personal growth tools (V66 to
  V68); dashboard, management report and saved reports; Excel import/export, PDF, PowerPoint and CSV exports; AI
  assistance; authentication, two-step sign-in, Google sign-in, step-up verification, users/roles/permissions, sign-in
  method switches, security log; coaching and cohorts; appearance (themes, styles, 100 fonts); English and Khmer.
  Out of scope items are listed in Section 4.
- **Key Stakeholders:** Participants (end users, role Participant/USER); Coaches; Program admins (role Admin and custom
  roles); Product owner; Sponsor; Business analyst; Engineering lead; Security lead; QA lead; AI governance lead; Data
  Protection Officer; Lead coach; Design and accessibility reviewers; Khmer reviewer; Content advisor. Names are
  `[TBC – not found in source documents]` (every BRD lists "Business owner: To be confirmed").
- **Timeline:** First commit 5 Jul 2026; baseline BRD V1.0.0 on 11 Jul 2026; latest built BRD V70.0.0 pushed on
  18 Dec 2026 (commit `4c53728`); about 5.5 months, 368 commits. Open close-out work (UAT, Khmer review, usability
  tests, sign-off) has no scheduled end date (Section 9).

**Terminology used in this document**

| Term | Meaning in VMS |
| --- | --- |
| Participant | A person using VMS for their own plan (role Participant, stored as `USER`) |
| Coach | A person who coaches one or more active cohorts and may read, never change, their participants' plans (D-6) |
| Admin / program admin | A person with the Admin role or a custom role holding admin permissions (V23) |
| Vision Area | A major life or work category (code `VA-001`) |
| Dream | A meaningful desired future outcome under one vision area (`D-001`) |
| Goal | A specific major result needed for a dream (`G-001`) |
| Step | A specific action stage of a goal; Java entity `VisionStep` (`S-001`) |
| Task | A small executable action of a step; Java entity `TaskItem` (`T-001`) |
| Obstacle | A blocker recorded on a step or task (V17), with a type (nine types) and severity |
| Helper | A person or resource that can help remove an obstacle (`H-001`, V38) |
| Partner | A person or organization who supports the plan (`P-001`) |
| Inner blocker | A personal pattern the participant changes by practising (V34); private |
| Gap | Something someone or something can cover (V36), recorded on Strengths and Gaps or as a step gap |
| Six chains | The six inner barriers of the 2-minute (quick) chain check and the 18-statement full check |
| Current dream | The one dream marked as the one being worked on now (V66) |
| Build my plan | The guided plan builder (V11, extended by V31 and V53–V58) |
| Dream Coach | The in-app AI assistant (V9), using Anthropic Claude |
| Streamline review | A five-stage review that trims a goal or step: Question, Delete, Simplify, Speed up, Automate (V27) |
| Step-up / "Verify it's you" | A one-time emailed code required before risky actions (V20) |
| Two-step sign-in | Second sign-in factor: authenticator app, email code or recovery code (V21) |
| Khmer review | Review of Khmer first drafts by a Khmer speaker, tracked in `docs/km-review-v*.csv` |
| UAT | User acceptance testing, scripted in `docs/UAT_V*.md` |

**Source text: executive summaries and terms of each BRD version**

The version rows hold the text of the 75 source BRD files that is not part of a numbered item and that matches the current system; text about features left out of this document is not copied (Section 6.35). Text is as written; table rows are shown as **Column:** value and separate paragraphs or rows are split by line breaks. `[code]` marks a code block or text diagram, with ⏎ for its line breaks. Where this text disagrees with the current system, Sections 6.1 to 6.36 and the status columns of the registers describe the system as it is now.

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

## 2. Project Background

- **Project Details:** VMS is built by a small team (product owner, business analyst, engineering with Claude Code) as
  a single-repository product (`backend/`, `frontend/`, `docs/`, `data/`, `render.yaml`). It started as a personal
  planning tool built from an Excel workbook (`Vision_Mapping_System_Advanced.xlsx`) and the Vision Mapping method
  (V1–V7), was scoped to personal use in V8 (1 Nov 2026), and became a coached group program with AI in V9 (2 Nov
  2026, decision D-1: "Bring back coaches and cohorts"). From V10 onward each BRD is an addendum that keeps every
  earlier requirement unless it says otherwise. The system now has 108 REST controller classes (about 548 endpoint
  methods), 154 database migrations (V1 to V154), and 74 frontend pages.
- **Business Problem:**
  1. Dreams stay vague and never become dated, owned, executable work (V1, V31).
  2. Plans stall when a task is blocked and the person does not know who can help or how to ask (V17, V38–V44, V48).
  3. People lose the daily and weekly rhythm that keeps a plan moving (V8, V52, V55, V66).
  4. Plans grow heavy over time and are rarely trimmed (V27).
  5. Inner barriers (fear of failure, criticism, lack of clarity) hold people back but are not recorded or worked on
     (V8, V17, V34).
  6. Reporting progress to a manager, sponsor or mentor takes hours (V18, V19).
  7. Coaches cannot support many participants without tools (V9).
  8. Earlier versions left security gaps against OWASP Top 10:2025 (V10 baseline of 6 Nov 2026).
- **Business Opportunity:** A bilingual (English and Khmer) coached program, with an AI assistant capped at US$20 per
  month in total (D-3), lets one coach support up to 40 participants (BO-10 target "ratio up to 1:40") while keeping
  each participant's data private. Further market analysis is `[TBC – not found in source documents]`.
- **Any relevant industry or market trends that have influenced the need for the project:** The sources cite the use of
  large language models as in-app coaches (V9, Claude API), enterprise issue-tracker design principles for heavy plan
  tracking (V41, from a public design-system brief), and published achievement methods used as conceptual references
  only (*Mentored by a Millionaire*, *Simple Steps to Impossible Dreams*, *The Richest Man Who Ever Lived*, the
  five-step engineering method described publicly by Elon Musk for V27). No market research data is given:
  `[TBC – not found in source documents]`.
- **Any regulations or compliance or environmental requirements / changes that must be addressed by the project:**
  - OWASP Top 10:2025 with OWASP ASVS 5.0 Level 2 as the test checklist (V10, closed out in V21 with
    `docs/ASVS_L2_CHECK.md` and `docs/THREAT_MODEL.md`).
  - OWASP Top 10 for LLM Applications 2025 for the AI features (V10).
  - WCAG 2.2 AA accessibility (V2 FR-26, V25 onward); WCAG 2.1 AA for V11 and V66 pages.
  - Privacy: data minimisation for AI, consent before AI use, no training on user data, account export and deletion,
    retention limits, a Data Protection Officer to be told of incidents within the legal time limit (V9 AI-NFR-03 to
    AI-NFR-06, V10 SEC-06-06, SEC-09-06). The specific privacy law is `[TBC – not found in source documents]`.
  - Copyright: no copyrighted text from the source books may be reproduced; only original wording (CLAUDE.md, NFR-10
    Content IP, BL-NFR-05). Scripture text in the Daily Log uses the public-domain World English Bible (D-66-2).
  - Third-party branding: no Atlassian or Jira names, logos, fonts or icons (V41 D-41-2, TR-NFR-07).
- **Stakeholder interests and motivations for the project:**
  - Participants: a clear next step every day, help when stuck, private journals, a plan they trust.
  - Coaches: read-only insight into their cohorts' plans, AI weekly summaries, at-risk flags, less time per person.
  - Program admins: manage accounts, roles, cohorts, AI settings, interface text and sign-in methods without code.
  - Sponsor and product owner: measurable outcomes (BO-01 to BO-12), a fixed AI cost, safe handling of data.
  - Security lead and DPO: OWASP/ASVS conformance, audit log, incident response.

**Register of problem statements from the source BRDs**

The version tables carry over the numbered items of the 75 source BRD files (V1 to V70, including the V67–V69 UX
review) **that match the current system**, so this document can stand alone. Text is copied as written in the source,
with each table column shown as **Column:** value; ‖ separates two places where the same ID was written in one BRD.
An item that a later file repeats word for word (V8.1 repeats V8) is listed once, under its first version. Items that
were never built, are built only in part, were removed or rolled back, or were replaced by a later version are left
out (Section 6.35). **Current status** comes from the version's build record (Section 9) and the checked
differences; items were not re-tested one by one against the code (**Assumption**: an item of a built version is
built unless its own text or a later version says otherwise).

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

**Source text: background, current state, origin and analysis notes of each BRD version**

The version rows hold the text of the 75 source BRD files that is not part of a numbered item and that matches the current system; text about features left out of this document is not copied (Section 6.35). Text is as written; table rows are shown as **Column:** value and separate paragraphs or rows are split by line breaks. `[code]` marks a code block or text diagram, with ⏎ for its line breaks. Where this text disagrees with the current system, Sections 6.1 to 6.36 and the status columns of the registers describe the system as it is now.

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

## 3. Business Objectives

**Business Goal & Objective:** Help every participant convert at least one dream into a complete, dated, owned plan and
keep executing it every week, with help when stuck, while keeping data private, AI affordable and the system secure.
The program objectives were set in V8 (BO-01 to BO-06, targets revised in V9) and V9 (BO-07 to BO-12). Later BRDs
added feature-level benefit measures (for example DCM-01 to DCM-14 in V31, SFM-01 to SFM-06 in V32, OHM-01 to OHM-03 in
V38); these are recorded with their features in Section 6.

### Short-term Goals

| Goal No. | Goal Description | Target | KPI | Duration |
|---|---|---|---|---|
| 1 (BO-01) | Turn wishes into written dreams | 95% of participants (V8 target was 90%) | % of participants with at least 1 dream written and prioritised | Within week 1 of the program |
| 2 (BO-02) | Produce an executable plan | 85% (V8: 75%) | % with a complete Dream Conversion plan (goals, steps, dates, resources) | Within week 3 (V8: week 4) |
| 3 (BO-03) | Remove barriers | +30% (V8: +25%) | Average improvement in the six-chain self-assessment score | By week 8 |
| 4 (BO-04) | Sustain execution | 70% or more (V8: 60%) | % of planned weekly steps completed | Every week |
| 5 (BO-05) | Build support | 75% (V8: 70%) | % with at least 1 partner or mentor recruited | By week 6 |
| 6 (BO-06) | Deliver results | 60% (V8: 50%) | % reporting a first milestone achieved | By week 12 |
| 7 (BO-07) | AI is used | 70% | % of active participants using the Dream Coach at least weekly | Ongoing, measured weekly `[TBC – review period not found]` |
| 8 (BO-08) | AI suggestions are useful | 50% or more | % of AI suggestions accepted (as-is or edited) | Ongoing |
| 9 (BO-09) | AI is trusted | 4.0 or more | Average helpfulness rating of AI responses (1–5) | Ongoing |
| 10 (BO-11) | AI is safe | 0 critical; under 1% minor | Unsafe or out-of-scope responses found in the monthly review | Monthly |
| 11 (BO-12) | AI is affordable | US$20 or less in total (D-3) | Total AI cost per month for all participants | Monthly |
| 12 (V12 CBO) | Keep automated test coverage high | Backend lines ≥ 94%, branches ≥ 75%; frontend lines 85%, statements 84%, branches 78%, functions 78%; new code ≥ 80% (SonarQube gate) | Coverage measured in CI | Every build |

**Note (difference):** BO-01 to BO-06 are measured on the Dashboard objectives card (V8 status "✅ Done: measured on the
Dashboard"). V67 and V68 add anonymous **Growth metrics** (D-67-4, D-68-8) with a 10-user floor. No measured results
against the targets are recorded in the sources: `[TBC – not found in source documents]`.

### Long-term Goals

| Goal No. | Goal Description | Target | KPI | Duration |
|---|---|---|---|---|
| 1 (BO-10) | Coaches save time | –40% coach minutes per participant per week vs the v0.1 pilot; coach ratio up to 1:40 | Coach minutes per participant per week | `[TBC – not found in source documents]` |
| 2 | Retain participants in the daily routine | `[TBC – not found in source documents]` (V66–V69 Growth metrics report 90-day retention but set no target) | 90-day retention, active users (Growth metrics) | `[TBC – not found in source documents]` |
| 3 | Keep the system conformant to OWASP ASVS 5.0 Level 2 | All applicable requirements "Met" or with an accepted risk; open findings F-01, F-02 due 31 Jan 2027 (V21 TF-FR-45, V22) | `docs/ASVS_L2_CHECK.md` findings | Target date 31 Jan 2027 for F-01/F-02 |
| 4 | Move the backend to Spring Boot 4 | Remove the accepted Spring MVC finding CVE-2026-47884 from `.trivyignore.yaml` | Trivy scan clean without ignores | `[TBC – not found in source documents]` (ignore has an expiry date) |
| 5 | Complete the API standard | All controllers on `/api/v1`, legacy path filter removed 30 days after phase 5–6 (V33) | `ControllerRulesTest` ratchet lists empty | `[TBC – not found in source documents]` |

**Register of objectives, measures and KPIs from the source BRDs**

The version tables carry over the numbered items of the 75 source BRD files (V1 to V70, including the V67–V69 UX
review) **that match the current system**, so this document can stand alone. Text is copied as written in the source,
with each table column shown as **Column:** value; ‖ separates two places where the same ID was written in one BRD.
An item that a later file repeats word for word (V8.1 repeats V8) is listed once, under its first version. Items that
were never built, are built only in part, were removed or rolled back, or were replaced by a later version are left
out (Section 6.35). **Current status** comes from the version's build record (Section 9) and the checked
differences; items were not re-tested one by one against the code (**Assumption**: an item of a built version is
built unless its own text or a later version says otherwise).

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

**Source text: objectives, benefits and success measures written without IDs**

The version rows hold the text of the 75 source BRD files that is not part of a numbered item and that matches the current system; text about features left out of this document is not copied (Section 6.35). Text is as written; table rows are shown as **Column:** value and separate paragraphs or rows are split by line breaks. `[code]` marks a code block or text diagram, with ⏎ for its line breaks. Where this text disagrees with the current system, Sections 6.1 to 6.36 and the status columns of the registers describe the system as it is now.

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

## 4. Project Scope & Deliverables

### Project Scope

| S. No. | Task Name | Task Description | In-Scope / Out-Scope |
|---|---|---|---|
| 1 | Plan hierarchy | Vision areas, dreams, goals, steps and tasks with codes, statuses, priorities, dates, owners, archive/restore and permanent delete of archived items (V1, CLAUDE.md) | In-Scope (built) |
| 2 | Progress and date rules | Progress roll-up task → step → goal → dream, manual/custom progress, overdue detection, bottom-up target-date cascade (V1, V5 FR-51, V38.13) | In-Scope (built) |
| 3 | Build my plan / Dream Coach | Guided plan builder with AI suggestions, draft kept 14 days, R-01 to R-08 save gate, all-or-nothing "Add plan", undo (V11, V31, V53–V58) | In-Scope (built) |
| 4 | Vision Map Tree and Timeline | Tree with find, filters, select, bulk archive; Timeline with zoom, date problems, move dates (V16, V29, V47, V49) | In-Scope (built) |
| 5 | Execution | Tasks board, Today page (focus, stuck, waiting, close the day), habits, check-in, daily log, top 3 (V1, V8, V52, V55, V66) | In-Scope (built) |
| 6 | Getting unstuck | Obstacles (anchored to steps/tasks), helpers, partners, communication builder, Get help dialog with AI, follow-up actions, contact log (V1, V3, V17, V38–V44, V48, V70) | In-Scope (built) |
| 7 | Reviews and Streamline | Daily/weekly/monthly/quarterly reviews, diligence checkup, Streamline review with AI (V1, V2, V27, V30, V32, V45, V46) | In-Scope (built) |
| 8 | Self-knowledge | Assessment (six chains, quick and full), Work Style, Modules / Session Path, Journal, Strengths and Gaps, inner blockers, profile assessment, chain plans (V4–V8.1, V34, V36, V66) | In-Scope (built) |
| 9 | Personal growth system | Daily Log (Proverbs, verse library), private logs, passion check, weekly and monthly summaries, growth metrics, reminders (V66, V67, V68) | In-Scope (built) |
| 10 | Reporting | Dashboard, management report (Excel, PowerPoint, PDF), saved reports, series and trend, share links, share with coach (V1, V18, V19, V25, V50, V51) | In-Scope (built) |
| 11 | Data exchange | Excel import/export using the workbook structure, backup before import, account export (JSON, CSV zip, PDF, Excel), plan PDF (V1, V2 C-1/C-7, V8, V66) | In-Scope (built) |
| 12 | AI assistance | Dream Coach, plan assistant, page assistants, Streamline AI, blocker analysis, Get help assistant, under consent, daily limit and US$20 monthly cap (V9, V11, V15, V28, V30, V32, V40) | In-Scope (built) |
| 13 | Coaching and cohorts | Cohorts, join codes, coach dashboard (read-only), coach comments, at-risk flags, shared reports, crisis alerts (V9, V19) | In-Scope (built) |
| 14 | Identity and security | JWT sessions with refresh, OWASP hardening, step-up codes, two-step sign-in, Google sign-in, security log, users/roles/permissions, sign-in method switches (V10, V14, V20, V21, V23, V24) | In-Scope (built) |
| 15 | Appearance and language | Theme presets, accent, tone, interface styles (Modern, Classic, Liquid Glass, Tracker), 100 fonts, density, text size, high contrast, reduce motion; English and Khmer; interface text editing (V2, V4, V8, V25, V26, V41, V43) | In-Scope (built) |
| 16 | Engineering quality | Test coverage minimums, Effective Java guard rails, REST controller standard (V12, V13, V33 phases 1–4) | In-Scope (built) |
| 17 | Deferred platform track | Scheduler/notifications/calendar platform proposed in the V4 draft | Out-Scope (by design, V4) |
| 18 | Partner read-only plan view | Partner or mentor viewing a plan by share link (V9 FR-10) | In-Scope (built in V9; dropped in V8 then restored) |
| 19 | Native mobile apps, other databases, serverless | Not part of the stack (CLAUDE.md "Do Not Use": Next.js, Prisma, SQLite, MongoDB, Firebase, serverless) | Out-Scope |
| 20 | AI training on user data | Forbidden (AI-NFR-05) | Out-Scope |

### Project Deliverables

| S. No. | Deliverable Name | Deliverable Description | Owner |
|---|---|---|---|
| 1 | Backend service | Spring Boot 3.5 (Java 17) REST API under `/api/v1` (legacy `/api` forwarded), JWT security, Flyway migrations V1–V154, Apache POI Excel/PowerPoint, PDF, scheduled jobs, Claude client | Engineering lead `[name TBC]` |
| 2 | Frontend application | React 19.2.7 + React DOM 19.2.7 + Vite + TypeScript single-page app, 74 pages, English and Khmer | Engineering lead `[name TBC]` |
| 3 | Database | PostgreSQL schema (H2 for tests), user-scoped tables, security event log | Engineering lead `[name TBC]` |
| 4 | Deployment blueprint | `render.yaml`: backend (Docker), static frontend, managed PostgreSQL, Redis (Key Value) cache; environment variables documented in `README.md` | Engineering lead `[name TBC]` |
| 5 | BRD set | V1.0.0 → V71.0.0 in `docs/BRD Sprint 1/`; this consolidated BRD in `docs/BRD Sprint 2/` | Business analyst |
| 6 | Changelog | `docs/CHANGELOG.md`: what shipped per version | Engineering |
| 7 | User guide | `docs/USER_GUIDE.md` | Engineering / BA |
| 8 | API documentation | `docs/API.md`; Swagger UI at `/swagger-ui.html` (local and test profiles only) | Engineering |
| 9 | Security documentation | `docs/SECURITY.md`, `docs/THREAT_MODEL.md`, ASVS Level 2 check, `docs/production_env.md`, `.trivyignore.yaml` with expiries | Security lead `[name TBC]` |
| 10 | UAT scripts | `docs/UAT_V18.md` … `docs/UAT_V66.md`, `docs/UAT_STREAMLINE.md` | QA lead `[name TBC]` |
| 11 | Usability test plans | `docs/UX_TEST_*.md` (Streamline, Tree, Getting unstuck, Timeline, Report, Saved reports, Today, Build my plan) | Design reviewer `[name TBC]` |
| 12 | Khmer review sheets | `docs/km-review-v36.csv` … `docs/km-review-v70.csv` | Khmer reviewer `[name TBC]` |
| 13 | Automated tests | Backend JUnit 5/Mockito (coverage ≥ 94% lines, ≥ 75% branches); frontend Vitest/RTL (thresholds 85/84/78/78); Playwright browser and accessibility checks; plan-builder AI evaluation set | QA lead / Engineering |
| 14 | Design system | `DESIGN.md` (approved 18 Dec 2026, "always know my next step"); `design/tokens.ts` token source (V25, V26) | Design reviewer |

**Source text: scope statements of each BRD version**

The version rows hold the text of the 75 source BRD files that is not part of a numbered item and that matches the current system; text about features left out of this document is not copied (Section 6.35). Text is as written; table rows are shown as **Column:** value and separate paragraphs or rows are split by line breaks. `[code]` marks a code block or text diagram, with ⏎ for its line breaks. Where this text disagrees with the current system, Sections 6.1 to 6.36 and the status columns of the registers describe the system as it is now.

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

## 5. Assumptions & Constraints

### Assumptions

1. **Assumption:** The running code on `main` at commit `7176da6` (19 Dec 2026) is what is deployed to production.
   Basis: the CHANGELOG marks most versions "built; awaiting deploy/UAT"; the production deploy state of each version
   is not recorded in one place.
2. **Assumption:** The BRD header date is the start of work on that version, and the last commit that names the
   version is its build/push date (used in Section 9).
3. **Assumption:** "Implemented" in this document means code, tests and documentation exist on `main`; it does not
   mean UAT, the Khmer review or sign-off has happened. Those are tracked separately (Section 12).
4. **Assumption:** Proposed answers to open questions that the CHANGELOG says were "taken as proposed" (for example
   Q-38-1 to Q-38-6, Q-55-2 to Q-55-6) are accepted decisions.
5. Participants have internet access and a modern browser; layouts must work from 360 px phones to 2560 px screens
   (DA-NFR-05). Basis: NFRs in V25 onward.
6. An SMTP mail server (`MAIL_HOST`) is configured in production. Without it, step-up codes, invitations, reminders and
   Google sign-in are switched off or limited (V14 D-14-5, V20 SV-FR-32/34, V23 UM-FR-25).
7. The Claude API (Anthropic) is reachable; when it is not, every feature still works without AI (AI-NFR-02, PB-FR-05,
   AH-FR-10, GA-FR-11).
8. A Khmer speaker is available to review Khmer drafts and AI answers (D-4).
9. Coaches act under a safeguarding policy; the crisis response shows help lines and alerts the coach (D-5). The
   safeguarding policy text is `[TBC – not found in source documents]`.

### Constraints

| Constraint | Impact |
| --- | --- |
| **Technology stack is fixed** (CLAUDE.md): Java 17+, Spring Boot 3.x, Maven, Spring Data JPA, Spring Security + JWT, PostgreSQL, Flyway, Apache POI, JUnit 5/Mockito; React 19.2.7, Vite, TypeScript, React Router. No Next.js, Prisma, SQLite (main DB), MongoDB, Firebase or serverless | New libraries need the engineering lead's approval (EJ-NFR-06, GA-NFR-07, MR-NFR-08) |
| **Hosting limits**: Render plan of 512 MB memory and 0.5 CPU (SEC-NFR-05) | Rate-limit state uses Redis where available; work must fit the memory budget |
| **AI budget**: US$20 per month in total for all participants (D-3); per-session request limits (15 per plan session, PB-NFR-03; 4 per Get help mode per obstacle per day, GA-NFR-02) | AI features degrade to rule-based help when limits are reached |
| **Privacy**: journals, inner blockers, private logs and private notes never go to AI or to coaches unless the participant shares (D-8, D-34-11, D-34-12, GS-NFR-03) | Some AI help is unavailable for private data |
| **Admins see accounts, not plans** (D-23-3) | User management shows only counts of plan records |
| **Coach access is read-only** and limited to active cohorts they coach (D-6, SEC-01-04) | Every coach view hides action controls |
| **Additive migrations** for V66–V69 (BR-66-1, BR-67-5, BR-68-6, BR-69-5) | No existing data may be deleted or overwritten by those migrations |
| **Copyright**: no reproduction of source-book text; original wording only | Module and session content is original placeholder wording pending content review (Q-66-1, R-66-3) |
| **Original workbook must never be overwritten**; a backup is made before import (CLAUDE.md, C-7) | Export always creates a new workbook |
| **Coverage minimums are never lowered** without the product owner's approval (README) | Every change must carry tests |
| **No behaviour change** in engineering BRDs V12, V13, V33 (COV-NFR-06, EJ-NFR-01, BR-33-1) | Refactors must keep API contracts and screens |
| **Budget and staffing** | `[TBC – not found in source documents]` |

**Register of assumptions and dependencies from the source BRDs**

The version tables carry over the numbered items of the 75 source BRD files (V1 to V70, including the V67–V69 UX
review) **that match the current system**, so this document can stand alone. Text is copied as written in the source,
with each table column shown as **Column:** value; ‖ separates two places where the same ID was written in one BRD.
An item that a later file repeats word for word (V8.1 repeats V8) is listed once, under its first version. Items that
were never built, are built only in part, were removed or rolled back, or were replaced by a later version are left
out (Section 6.35). **Current status** comes from the version's build record (Section 9) and the checked
differences; items were not re-tested one by one against the code (**Assumption**: an item of a built version is
built unless its own text or a later version says otherwise).

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

## 6. Functional Requirements

This section describes every feature of the system as it is now. Requirements are grouped into modules 6.1 to 6.36
(6.35 lists what is not in the system; 6.36 consolidates the business rules). After them, 6.37 to 6.39 carry every
numbered requirement, business rule and decision of V1 to V71 as written, followed by the functional detail that the
source BRDs wrote without IDs.
Each requirement has a consolidated ID (`FR-<module>-<nn>`), the original BRD IDs it traces to (**Source**), and a
**Status**:

- **Implemented**: built and on `main`; UAT, Khmer review or sign-off may still be pending (see Section 12).

This document lists only requirements that match the current system. Requirements that were never built, were
removed or rolled back, or were replaced by a later version are left out (see 6.35).

Common rules that apply to every module (from `CLAUDE.md` and V10, V13, V23, V33):

- Every record belongs to one user. Reading or changing another user's record answers **404** (not 403), so IDs
  cannot be probed (SEC-01-01, SEC-01-02, D-44-8). The only exceptions are coach read access (D-6) and admin account
  management without plan data (D-23-3).
- Records are archived by default; permanent delete is offered only for archived records and after confirmation
  (BR-8, CLAUDE.md rule 12).
- Every request body is validated on the server for type, length and allowed values; an invalid request answers
  **400**, an unprocessable one **422**, with an RFC 9457 `ProblemDetail` body that never contains stack traces, SQL or
  class names (SEC-05-09, SEC-10-02, D-33-13).
- Every list that can grow is paged and sorted by a whitelisted property with `id` as the last tie-breaker (D-33-9,
  D-33-10).
- Every user-visible string exists in English and Khmer (NFR-03, Section 7).
- Codes are generated per user and type: `VA-001`, `D-001`, `G-001`, `S-001`, `T-001`, `P-001`, `H-001` (BR-10, D-38-1).
- Every status is shown with colour, an icon and a word; colour is never the only signal (BR-17, D-25-5).

**6.1 Authentication, sessions and account**

Purpose: let a person create an account, sign in safely and manage their own account. Roles: every user; Google and
two-step parts apply only when configured.

| ID | Requirement (inputs → outputs, rules, exceptions) | Source | Status |
| --- | --- | --- | --- |
| FR-AUTH-01 | **Register** with full name, email and password (at least 8 characters, checked against a breached/common password list, no other composition rules) and an optional cohort join code. Output: account (role Participant, status Active) and a signed-in session. Registration is rate-limited (default 10 per network per 60 minutes). Messages never reveal whether an email is already registered. | FR-1, SEC-07-02, SEC-07-06, SEC-06-02, D-7 | Implemented |
| FR-AUTH-02 | **Sign in** with email and password and an optional **Remember me**. Unticked: the session ends when the browser closes (default 12 hours). Ticked: up to 30 days, ended after 14 days without use. Access token lifetime 30 minutes, renewed in the background with a refresh token; the refresh token is not readable by page scripts. A just-replaced refresh token is tolerated for 30 seconds (two tabs). | FR-1, SEC-07-04, SEC-07-05, ASVS F-05 | Implemented |
| FR-AUTH-03 | **Lockout**: after 5 wrong passwords for one email in 15 minutes (or 50 from one network), sign-in for that email is locked for 15 minutes; password reset still works. All numbers configurable. | SEC-07-01 | Implemented |
| FR-AUTH-04 | **Sign out** ends the session. Logout, password change, password reset, role change, blocking and disabling end all of the user's sessions (token version). A disabled or blocked account is refused at sign-in and on every request, including tokens issued earlier. | SEC-07-03, SEC-01-05, UM-FR-31 | Implemented |
| FR-AUTH-05 | **Forgot / reset password**: `POST /auth/forgot-password` always answers the same way; a reset link (random token, at least 128 bits, stored only as a hash, valid 30 minutes) is emailed, or written to the server log when no `MAIL_HOST` is set locally. `POST /auth/reset-password` sets the new password and ends all sessions. A reset does **not** turn off two-step sign-in. | README, SEC-04-05, TF-FR-31 | Implemented |
| FR-AUTH-06 | **Change password** (Security page) needs the current password and a "Verify it's you" code. An account created with Google and no real password sets its first password with the emailed code only. | SV-FR-01, GA-FR-26 | Implemented |
| FR-AUTH-07 | **Sign in with Google** (OpenID Connect, authorization code flow with PKCE S256, state single use for 10 minutes and stored as a hash, nonce checked, ID token verified against Google's keys, issuer, audience and expiry; only a verified email counts; scopes `openid email profile`). Configured by `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`; on only when both are set **and** mail with step-up is on (D-14-5). Public `status`, `authorize-url`, `callback`, `exchange`, `link` endpoints, rate-limited (60 per network per 15 minutes). The session reaches the browser through a one-time hand-off code in the URL fragment, valid 60 seconds. | V14 GA-FR-01 to GA-FR-34, GA-SEC-01 to GA-SEC-12 | Implemented (live since 22 Nov 2026) |
| FR-AUTH-08 | Google account outcomes: **already linked** → signed in; **email used by a password account** → the person confirms that account's password once (a wrong password counts as a failed sign-in), then the accounts are linked; **new email** → a new account is created (no cohort; join code entered later on Account). A disabled account is never signed in through Google. Cancel at Google shows a short reason with **Try again** and **Sign in with email instead**. | GA-FR-14 to GA-FR-17, GA-FR-10 | Implemented |
| FR-AUTH-09 | **Two-step sign-in** (Security → Two-step sign-in): authenticator app (TOTP, recommended; setup ends only after a correct current code), email code (participants only; needs working mail), 10 single-use recovery codes (download or copy; new set at any time), **Remember this device for 30 days** (at most 10 trusted devices; the 11th removes the least recently used). Turning it on/off, switching method and new codes each need a "Verify it's you" code (or the authenticator code). The second step waits 5 minutes; 5 wrong codes end the attempt. Only a correct second factor opens a session. Applies to password and Google sign-in. | V21 TF-FR-01 to TF-FR-27, D-21-1 to D-21-6 | Implemented (live 22 Nov 2026) |
| FR-AUTH-10 | Two-step sign-in is **required** for coaches, admins and any role with admin permissions (or for everyone when the admin sets scope "Everyone", FR-ADM-09). They get 14 days ("Set up now" / "Skip for now"); after that only the setup flow and sign-out work. An admin reset restarts the grace period at 3 days. Removing the role keeps 2FA on but no longer required. | D-21-2, TF-FR-32 to TF-FR-37, UM-FR-06, SA-FR-14 | Implemented |
| FR-AUTH-11 | **Verify it's you (step-up)**: before a protected action the app emails a 6-digit code (valid 10 minutes, single use, bound to the person, session and action; resend after 60 seconds; at most 5 codes per person per hour; 5 wrong tries end the code). After one code, changing the password or downloading data again within a 10-minute window does not ask again; deleting the account always asks. Protected actions: change password, delete account, download my data, change reminder email (two codes: account email then new address), send test email, admin role change, set/remove the AI key, change a cohort's coach, user block/unblock/delete, security access changes. A notice email follows each change (what, when, which browser); notices are never sent for failed or cancelled actions. Without mail in production, codes cannot be sent and admin pages show a warning. | V20 SV-FR-01 to SV-FR-35, D-20-1 to D-20-5, D-23-4 | Implemented |
| FR-AUTH-12 | **Account page**: name, reminder settings, cohort join code, language (English/Khmer), sign-in methods ("Google: connected as …", password set or not), **Your role** with its permissions in plain words, sessions. | GA-FR-27, UM-FR-45, V8 | Implemented |
| FR-AUTH-13 | **Download my data** (step-up): JSON export of every table owned by the user (records, not maps), also as **CSV files (zip)** or **PDF**; includes 2FA status (not secrets), Google link, inner blockers, growth tables and every V66–V69 column. | V8, EJ-FR-12, TF-FR-41, GS-FR-33, GS-NFR-07, GW-NFR-06, GM-NFR-04 | Implemented |
| FR-AUTH-14 | **Delete my account** (step-up code, type `DELETE`, any case): erases the account and everything it owns in one transaction (a fixed table order); any failure deletes nothing; a final notice goes to the account email. | V8, SV-FR-02, SV-FR-30, SV-FR-35, SEC-06-06, SEC-10-03 | Implemented |
| FR-AUTH-15 | **Accept an invitation** (from an admin's Add user): open the emailed link (single use, 7 days), choose a password (at least 8 characters) and be signed in; or **Sign in with Google instead** when the email is a Google account. | UM-FR-24, UM-FR-26 | Implemented |

**Note (difference):** V1 FR-1 described a simple JWT with no refresh; V10 replaced it with short access tokens,
refresh tokens and session revocation. V14 was paused in BRD 16/17 and later completed; it went live 22 Nov 2026.

**6.2 Users, roles, permissions and security administration**

Purpose: let program admins manage accounts, roles and sign-in policy without seeing anyone's plan. Roles: Admin;
custom roles with the needed permissions; roles with *View security log* (read-only).

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-ADM-01 | **Permissions, not role names, decide access.** A fixed server list of permissions (key, plain name, description in English and Khmer), for example *View users*, *Manage users*, *Delete users*, *Manage roles*, *Coach cohorts*, *Manage cohorts*, *View security log*, *View AI report*, *View Streamline report*. Dependent permissions are ticked together (*Manage users* adds *View users*). Read from the database on each request with a per-role cache cleared on change. `GET /account/me` returns role and permission keys. Built-in roles: Participant, Coach (permissions editable), Admin. | D-23-1, D-23-2, UM-FR-01 to UM-FR-07 | Implemented |
| FR-ADM-02 | **Roles page** (`/settings/roles`, Admin only): list roles (name, description, built-in or custom, holders, permissions); **New role** (name unique 3–40 characters, description up to 200); **Edit**; before saving, show what changes and how many people it affects; changes apply on the holders' next request and they are emailed. Removing *Coach cohorts* while holders coach active cohorts is refused. A privileged role starts the 2FA requirement. **Delete** only when nobody holds it (choose the role its people move to). Built-in roles cannot be deleted or renamed. | UM-FR-08 to UM-FR-16, D-23-9 | Implemented |
| FR-ADM-03 | **Users page** (`/settings/users`, *View users*): every account, 25 per page (10/25/50/100); search name/email; filters role, status, cohort, two-step sign-in; sort newest, name, last sign-in; CSV download (logged). Detail panel: account fields, how it was created (self sign-up, Google, invitation), last sign-in, counts of areas/dreams/goals/steps/tasks (never their text), recent security events. Only allowed actions are shown; the server re-checks. | UM-FR-17 to UM-FR-21, D-23-3 | Implemented |
| FR-ADM-04 | **Add user** (*Manage users*): name, email, role (any role the admin may assign), cohort → invitation email (FR-AUTH-15). Existing email refused. Without mail: local log only; in production Add user is refused. **Resend invitation** stops the old link. | UM-FR-22 to UM-FR-25, D-23-5 | Implemented |
| FR-ADM-05 | **Edit** (name, cohort; login email read-only), **Send password reset email**, **Change role**, **Block**, **Unblock** — role change, block and unblock need a reason (security log only) and a fresh step-up code. Blocking ends sessions, pauses share links and scheduled emails, keeps data. Moving a coach of active cohorts to a role without *Coach cohorts* asks for a new coach (or none) per cohort. | UM-FR-27 to UM-FR-34 | Implemented |
| FR-ADM-06 | **Delete permanently** (*Delete users*): only a blocked account; type the email exactly, a reason and a fresh code; uses the self-deletion erase routine in one transaction; the security log keeps the event. | UM-FR-35 to UM-FR-38, D-23-6 | Implemented |
| FR-ADM-07 | **No escalation, no lock-out**: nobody may change their own role, block or delete themselves (403); the last active Admin cannot be demoted, blocked or deleted (409); nobody may act on or grant a role with permissions they lack. `ADMIN_BOOTSTRAP_EMAIL` makes the first admin once, only while no active admin exists. Rate limit 30 management changes per person per 10 minutes. | UM-FR-39 to UM-FR-44, D-23-7 | Implemented |
| FR-ADM-08 | **Security access** page (Admin changes; *View security log* reads): switch **Password sign-in** and **Google sign-in** on/off, each showing users, users with no other method and users signed in now. At least one method stays on; a change that would leave any active non-Admin with no way to sign in is refused. Switching a method off signs those non-Admin sessions out at their next request. Admins can always sign in with a password ("Admin? Sign in with a password"). Save lists consequences, needs a reason and a step-up code, and is logged (`SECURITY_ACCESS_CHANGED`). Includes a read-only **Security methods reference** catalogue. | V24 SA-FR-01 to SA-FR-13, D-24-1 to D-24-6 | Implemented |
| FR-ADM-09 | **Two-step sign-in required for**: *Privileged roles* (default) or *Everyone* (14-day setup date for people without it; switching back never turns 2FA off for anyone). | SA-FR-14, D-24-4 | Implemented |
| FR-ADM-10 | **Two-step sign-in admin page**: lists admins, coaches and everyone using 2FA with status and set-up-by date; **Reset** for a lost device (reason required, not for oneself); a reset removes secret, recovery codes and trusted devices and ends sessions. | TF-FR-28 to TF-FR-30, TF-FR-36 | Implemented |
| FR-ADM-11 | **Security log** (read-only, filterable): sign-in success/failure, lockout, logout, password change/reset, role/status change, coach access to a participant, share links, step-up, 2FA, Google, user/role management, security access, AI key change. Each event: UTC time, user ID, IP, action, target type and ID, result; never passwords, tokens, keys, journal or dream text. Kept at least 12 months (default 365 days); no user, including admins, can edit or delete it. Alerts (log line `SECURITY ALERT`, and email to `SECURITY_ALERT_EMAIL` when mail is set) for repeated failed sign-ins, admin role granted, Claude key changed, repeated refusals, AI budget at 80%/100% or spikes, 2FA resets. | SEC-09-01 to SEC-09-05, UM-FR-42/43, TF-NFR-05/06 | Implemented |
| FR-ADM-12 | **Interface text editing** (admins): search any text the app shows, change it in English or Khmer, or reset it; changes apply to every account, keep placeholders such as `{count}`; `GET /ui-text` is public so the sign-in page uses it. | V8 FR-20 | Implemented |
| FR-ADM-13 | **Module content editing** (`/settings/module-content`): admins edit module text and order. | V8 FR-78 | Implemented |
| FR-ADM-14 | **Admin audit**: changes to AI settings, approved resources, module text, interface text and cohorts record who changed what and when. | SEC-08-06 | Implemented |

**6.3 Vision Areas**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-VA-01 | Create, edit, archive, restore and (archived only, after confirmation) delete a Vision Area: code, name, description, priority, status (Active, Paused, Completed, Archived), optional **vision statement**. List sorted by priority with the number of dreams in each. | FR-2, FR-33.1, CLAUDE.md | Implemented |
| FR-VA-02 | **Setup wizard**: creating an area offers a short guided flow (name → vision statement); the flat form stays available as "skip the guide". | FR-33.2, FR-33.3 | Implemented |
| FR-VA-03 | **Starter suggestions** (Career, Health, Family, Finance, …) pre-fill the wizard's name; advisory only, never limit names or count. | FR-58, BR-47 | Implemented |
| FR-VA-04 | **Area-starvation signal**: an area with an active goal and no progress in *N* days while another area has progress is flagged on the Dashboard; computed, read-only, never stored. | FR-37, BR-31 | Implemented |
| FR-VA-05 | Vision Areas double as **life areas** for goals and verses (V66); V67 offers to add the five wisdom life areas as an offer, not a change. | D-66-7, GW-FR-04, D-67-3 | Implemented |

**6.4 Dreams**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-DRM-01 | A dream belongs to exactly one Vision Area and has: code, title, description, **why it matters** (required since V66; saving without it is refused with a kind message), success definition, dream type (Short-Term, Long-Term, Lifetime), priority, target date, status (Idea, Active, Paused, Completed, Archived). | FR-3, BR-1, GS-FR-03 | Implemented |
| FR-DRM-02 | **Coaching questions** for a vague dream (what exactly, why, what success looks like, when, which area); dream coaching wizard; outcome hint and limit-word note ("dreams describe outcomes, not limits"). | CLAUDE.md, FR-21.3, BL-FR-11, BL-FR-13 | Implemented |
| FR-DRM-03 | **Moonshot dream** flag: visual distinction and analytics only; never changes progress, completion or archive (BR-24). | FR-31 | Implemented |
| FR-DRM-04 | **Decision prudence gate**: a Moonshot dream with High/Critical priority moves from Idea to Active only after an eight-item decision checklist, or with at least two Advisor/Mentor partners linked; once cleared it does not re-apply. | FR-55, BR-44 | Implemented |
| FR-DRM-05 | **Visual anchor** (`imageUrl`, `http(s)` only) and **letter rank** (A–Z, ties allowed) within an area. | FR-56, FR-57, BR-45, BR-46 | Implemented |
| FR-DRM-06 | **Commitment**: a signed, dated dream commitment and passion statement; an Idea becomes Active when signed. | V8 FR-69 | Implemented |
| FR-DRM-07 | **Current dream**: one dream per user is current; marking another moves the mark; other dreams keep their status; needs "why it matters". Used by the Daily Log, Today, launch stage and summaries. | D-66-3, GS-FR-04 | Implemented |
| FR-DRM-08 | **Suggest dreams** (AI) and **Build my plan for …** after adding suggested dreams. | V9 AI-FR, User guide | Implemented |
| FR-DRM-09 | **Dream clarity check** (`GET /dreams/{id}/clarity`): five parts (What you want ≥ 3 words and not only a general word; Why it matters ≥ 8 words; What success looks like has a number, a date or a test word; When is after today; Priority), each Clear / Could be clearer / Missing. In Khmer about four letters count as a word. One server check shared with the R-02 save rule. | V56 FR-56-03, FR-56-04, BR-56-12 | Implemented |

**6.5 Goals**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-GOL-01 | A goal belongs to one dream: code, title, description, success criteria, priority, target date, status (Not Started, In Progress, Waiting, Blocked, Completed, Paused), progress, manual progress override, rank, optional **life area**, step count ("0 of 0 steps"). | FR-4, BR-1, GS-FR-05 | Implemented |
| FR-GOL-02 | **Goal completion rule**: a goal cannot be Completed unless all required steps/tasks are completed or the user confirms a manual override (record detail asks to confirm). | CLAUDE.md rule 8 | Implemented |
| FR-GOL-03 | **Goals page**: table with filters (vision area, dream, status, priority, target date range), overdue goals marked, bulk status/priority change, Streamline from the row menu. | CLAUDE.md, C-6, FR-29.4 | Implemented |
| FR-GOL-04 | **Moonshot goal** flag (presentation and analytics only). | FR-14, BR-11 | Implemented |
| FR-GOL-05 | **Goal synergy links** (Cross-Pollination): link two of the user's own distinct goals; no duplicates or self-links; informational only. | FR-35, BR-29 | Implemented |
| FR-GOL-06 | **Goal order** (`sequence_number`/sort order) set in Build my plan is kept on the Vision Map and Plan checklist. | V58 FR-58-11, BR-58-14 | Implemented |
| FR-GOL-07 | Goal coaching questions: what steps are required, what must happen first, which steps will need something you don't have yet (blockers belong on steps and tasks), who can help. | CLAUDE.md, D-17-2, BL-FR-14 | Implemented |

**6.6 Steps**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-STP-01 | A step belongs to one goal: code, title, description, sequence number, **starts after** (another step), complex flag, owner, priority, target date, status, progress, manual override, estimated hours, resources, **kind of gap** and what is missing. Owner and target date are required when a step is saved in full (old undated steps and Excel imports are the exceptions; `/steps/undated` lists them). | FR-5, FR-64, BL-FR-17/18 | Implemented |
| FR-STP-02 | A **complex** step must have at least one task before it can be completed; marking a step complex prompts the user to break it into tasks. | BR-4, CLAUDE.md rule 7 | Implemented |
| FR-STP-03 | **Ideal Partner Profile** on a complex step (archived with the step). | FR-15.1, BR-13 | Implemented |
| FR-STP-04 | **Step gaps** (V17): a step records what it is missing (gap category mapped to the nine obstacle types); **Turn this gap into a step**, **Break into smaller tasks** (first-action check), repeated-block hint, AI breakdown with AI on. | BL-FR-17 to BL-FR-29 | Implemented |
| FR-STP-05 | **Backup path and week** (V66): backup path, switch sign, path in use (Main/Backup; Backup only when a backup path exists), planned week. A step with no backup path saves and shows **Add a backup path** on Steps and in the weekly summary. V69 records when the path was switched (`V153`). | GS-FR-06, GS-FR-07, D-69-6 | Implemented (V69 switch time: backend only) |
| FR-STP-06 | **Steps page**: table with filters, complex/simple marking, Streamline from the row menu. | CLAUDE.md | Implemented |

**6.7 Tasks and the Tasks board**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-TSK-01 | A task belongs to one step and must have title, owner, due date, priority (Low, Medium, High, Critical) and status; also description, start date, progress, estimated/actual hours, blocker reason, next action, completed at, **energy demand** (Charge, Neutral, Drain; optional), rank, planned week (V68, always a Monday). Every entry path (quick-add, paste, AI, import) meets the same rule. | FR-6, BR-2, BR-16, FR-34, D-68-1, BR-68-1 | Implemented |
| FR-TSK-02 | A **Blocked** task needs a blocker reason; choosing Blocked asks what is blocking first. Completing a task stamps `completedAt` and sets progress to 100%. The first move to In progress stamps `started_at`; every status change is written to a status history (used by Streamline speed figures). | BR-3, BR-7, SR-FR-06 | Implemented |
| FR-TSK-03 | A task is **overdue** when its due date is before today and its status is not Completed. | BR-5, CLAUDE.md rule 9 | Implemented |
| FR-TSK-04 | **Tasks board**: Kanban columns Not Started, In Progress, Waiting, Blocked, Completed, Paused; status select (and keyboard alternative to drag); filters owner, priority, due date range, dream, goal, **Follow-ups only**; overdue and blocked highlighted; column counts; follow-up source icon; checklist count on cards. On phones a single column with a status switcher. | CLAUDE.md, FR-27.2, FR-28.2, FU-FR-13 | Implemented |
| FR-TSK-05 | **Checklist inside a task** (2–10 items: tick, reorder, add, remove); it does not change task progress. | V44 FR-03, D-44-5, D-44-6 | Implemented |
| FR-TSK-06 | **Weekly Energy Budget**: current week's non-archived tasks, Charge and Drain netted to a balance; adding a Drain task to an over-committed week shows a coaching prompt (never blocks). | FR-34.2, FR-34.4, BR-28 | Implemented |
| FR-TSK-07 | **Record detail** for tasks, steps and goals: side drawer from lists, board and Tree (full page at `/tasks/{id}`, `/steps/{id}`, `/goals/{id}`, **Copy link**); top bar with ancestry and code; click-to-edit title, description, next action / success criteria (Enter, Ctrl/⌘+Enter, Esc); quick links to add obstacle, partner, message, task or step; Activity tabs All / Progress / History / Comments (coach comments on a step also show on its tasks); status button with allowed statuses (running rules 6 and 8); Details panel saves on leaving a field; **Created from** for follow-ups. Coaches see it read-only. | V41 TR-FR-12 to TR-FR-12e, D-41-14, D-41-15 | Implemented |
| FR-TSK-08 | **Keyboard in lists**: `j`/`k` move, `Enter`/`o` open, `x` tick, `Esc` close, `?` shortcut list; inactive while typing. | TR-FR-14 | Implemented |
| FR-TSK-09 | **This week's plan** (V68): tasks planned for the week, `‹ ›` week picker, Done ticks; ticking never changes the step or goal status. | GM-FR-02, GM-FR-03, BR-68-7 | Implemented |

**6.8 Progress, dates and archive lifecycle**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-PRG-01 | **Progress roll-up**: task progress is direct; step = average of its tasks; goal = average of its steps; dream = average of its goals. When all child tasks are Completed, the app suggests marking the parent completed (completion nudge). | BR-6, CLAUDE.md rules 10, 11, FR-25.1 | Implemented |
| FR-PRG-02 | **Manual / custom progress**: goals and steps carry a manual override flag; V38.6 lets the user type a % on tree rows; V38.13 makes **Custom / Auto %** an opt-in per dream, goal and step parent, clearly marked. | BR-6, V38.6, V38.13 | Implemented |
| FR-PRG-03 | **Progress log**: each task progress change writes before %, after % and a note; used by the 12-week trend. | CLAUDE.md ProgressLog, MR-FR-14 | Implemented |
| FR-PRG-04 | **Bottom-up target-date cascade**: unless the parent's `scheduleMode = TOP_DOWN_FIXED`, a parent's target date must be on or after its latest non-archived child's date; violating saves are rejected. Under TOP_DOWN_FIXED an overrun banner shows instead. | FR-51, BR-40 | Implemented |
| FR-PRG-05 | **Archive** a dream, goal, step or task archives everything under it (impact counts shown first; a step may also archive the partner it created); **restore** a child brings back its archived parents; archived records leave active views and calculations; **delete permanently** only archived records. | BR-8, BR-12, V29 parents | Implemented |
| FR-PRG-06 | **Multi-archive on the Vision Map**: tick boxes on dream, goal, step and task rows (Select mode since V47); selected items under another selected item are skipped; ticking the dream archives the whole dream. The optional archive reason endpoint (`POST /{dreams,goals,steps,tasks}/{id}/archive` with `{reason}`) is kept and old reasons still show; the reason **text box** was withdrawn in 29.0.1 (D-29-9). | V29 AR-FR-04 to AR-FR-10, D-29-9, D-29-10 | Implemented (AR-FR-01 to AR-FR-03 Withdrawn) |

**6.9 Vision Map – Tree**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-TRE-01 | The Vision Map shows each dream as a tree (dream → goals → steps → tasks) with progress at every level and is the primary workspace (inline add, rename, quick status). | FR-24, CLAUDE.md page 4 | Implemented |
| FR-TRE-02 | **Toolbar** (sticky): **Find in plan** (title or code; Enter/Shift+Enter next/previous; Esc restores), quick filters **Needs attention** (late or blocked), **Due this week**, **Hide completed** (combine with Priority/Status filters; **Clear filters**), **Fold** (Expand all, Collapse all, Goals only, Down to steps), **Select** mode, **?** help (opens itself the first time). | V47 FR-47-01 to FR-47-04, FR-47-15 | Implemented |
| FR-TRE-03 | **What needs you**: the dream row summarises "4 late · 2 blocked · 6 due this week" (each part filters); Late/Blocked markers on tasks and counts on parents. | FR-47-05, FR-47-06 | Implemented |
| FR-TRE-04 | **Calm row**: title, status and progress first; owner, date and Late/Blocked on a second line on phones. | FR-47-07, FR-47-18 | Implemented |
| FR-TRE-05 | **Add on demand**: + Add goal / step / task or **N**; sticky owner; paste a list (bullets and numbers removed) and **Add n** in order with the same owner and date; a task without a date takes its step's, goal's or dream's date, or asks. | FR-47-09 to FR-47-11 | Implemented |
| FR-TRE-06 | Change status, rename (double-click or Enter) and type progress on the row with **Saved** feedback and **Try again** on failure; **Edit** opens the record detail drawer (the dream keeps its own form). | FR-47-12, FR-47-13 | Implemented |
| FR-TRE-07 | **Dream panel** (commitment, sharing, Build my plan) beside the Tree on wide screens, hideable; keys ↑ ↓ → ← Enter N / Ctrl/⌘+F * - S; the Tree remembers folds, filters and Select per dream in the browser. | FR-47-14, FR-47-16, FR-47-19 | Implemented |
| FR-TRE-08 | **Plan assistant** on the Vision Map (and Plan checklist, Build my plan) with **Analyse blockers** (6.20). | PB-FR-41 to PB-FR-50, BA-FR-01 | Implemented |
| FR-TRE-09 | Vision Map tabs: **Map**, **Timeline**, **Management Report**, **Reports**. | D-37-3, V50 | Implemented |

**6.10 Vision Map – Timeline**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-TML-01 | **Tree / Timeline** switch inside a dream; the **Timeline** tab shows every dream grouped by vision area with **New dream**; one home (the duplicate timeline on the dream list was removed). | TL-FR-01 to TL-FR-05, TL-FR-33, FR-49-01, BR-49-04 | Implemented |
| FR-TML-02 | Rows follow the tree; start and end dates (worked-out dates have a **dashed end**); progress inside the bar; **Today** line in the accent colour with a label; markers for commitment, milestones, reviews and follow-ups (View options); **striped part** when a bar runs past its parent; **red end** and the word **Late** only for late items. | TL-FR-07 to TL-FR-21, FR-49-06 | Implemented |
| FR-TML-03 | **Toolbar**: ‹ Today ›, Zoom (This month, Week, Month, Quarter, Year, Fit plan), Calendar / Table, quick filters, **Date problems (n)**, **Move dates**, Fold, ⋯ View options (marks, busy band, legend, keys, Print). The dream timeline remembers its view in the browser; the tab keeps it in the URL. | FR-49-02 to FR-49-04, FR-49-13, TL-FR-36, TL-FR-38 | Implemented |
| FR-TML-04 | **Bar explanation** on hover/focus ("Step S-004 · Tue, Dec 3 – Fri, Dec 20 · End date worked out from its last task · Runs 4 day(s) past its goal"); selecting a bar opens the record detail drawer. | FR-49-05, FR-49-12 | Implemented |
| FR-TML-05 | **Undated banner**: "n items have no date" → Show → pick a date → Save date. | FR-49-07, TL-FR-14 | Implemented |
| FR-TML-06 | **Date problems**: Late (Move to …), Ends after what it belongs to (Move to … / Extend {goal} to …), Steps out of order; every fix is an ordinary validated date change with **Undo** for 10 seconds. | FR-49-08 | Implemented |
| FR-TML-07 | **Move dates** mode (M key): drag a task or its ends; drag a step's or goal's end; drag a step or goal whole with **Move all / Move only {title} / Cancel**; if any date cannot move, nothing moves and the message names it; Shift+←/→, Enter, Esc; Undo. The server checks every change. | FR-49-09, FR-49-10, TL-FR-39 to TL-FR-43 | Implemented |
| FR-TML-08 | **Phone agenda**: Late, This week, Next week, Later, Undated; dates in words; **Show earlier**. Shared view-only plans show the same notes and date problems without fixes. | FR-49-14, TL-FR-44, TL-FR-48 | Implemented |
| FR-TML-09 | **Timeline** sheet in the Excel export (one row per item, bars drawn with conditional formatting across week columns). | TL-FR-49 | Implemented (`TimelineSheet.java`) |

**6.11 Build my plan (guided plan builder and Dream Coach)**

Purpose: build or extend the plan for one dream in one guided place, with optional AI suggestions, and save it only
when it passes the method's rules. Roles: participant (owner). Coaches see only whether a plan was built with the
guide (yes/no and date) and never the guide controls (PB-FR-37, DC-FR-67, D-31-10).

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-BMP-01 | Opened from a dream or the Vision Map (**Build my plan**), from the Plan checklist (**Do this next** opens the matching stage with `?stage=`, which never changes the draft), from Dream Coach start (**Plan a new dream with the Dream Coach**, a draft may exist without a saved dream or area), or from the V66 guided setup. | PB-FR-01, DC-FR-02, DC-FR-05, PC-FR-05, PC-FR-06, BR-35-4 | Implemented |
| FR-BMP-02 | **Seven steps** (current): **Your dream**, **Inner blockers**, **Goals**, **Steps**, **Tasks**, **When**, **Check and add**. A progress line ("Stage 3 of 7 · Goals · 1 to fix"); each stage shows Done, To do or "{n} to fix"; numbered dots on phones; Back / Next / choose a stage. Problems show only once the user reaches their stage; **{count} to fix** opens **Things to fix** with **Show me**. Old drafts with older stage names are read and mapped. | V53 FR-53-01 to FR-53-06, FR-53-20, D-57-1 (seven steps, Q-57-2) | Implemented |
| FR-BMP-03 | **Your dream** card with five parts and clarity states (FR-DRM-09); tap to edit in place; saves on leaving the field with **Saved** and **Undo** for 10 seconds; failed saves keep the text with **Try again**. With AI: **Help me make it clearer** asks up to three questions, **Use as {part}** fills a part in one tap, **Your notes for the plan** keeps answers (Edit/Remove) and shapes goal suggestions, **That's enough questions**, **Say it in one sentence** (title changes only on **Use as my dream title**). Without AI: **Answer a question**. End line: "Your dream is clear. Next: goals." or **Keep improving** / **Plan anyway** (stage shows "Done (planned anyway)"). Never a gate. | V56 FR-56-01 to FR-56-16, BR-56-04 | Implemented |
| FR-BMP-04 | **Inner blockers** step: "What might hold you back inside?" (about two minutes, private: never in the plan PDF, never sent to AI, coach sees it only if journals are shared). Quick six-chain check in place when none or older than three months (1 = not like me … 5 = very like me, **See my result**, **Not now**); at most two results that may slow this dream (scores ≤ 3, lowest first) with a kind title, "You rated '…' 2 of 5." and one practice naming the dream (template per chain, no AI); **This is me** saves the chain as a blocker for the dream (Edit, Undo), **Not really** sets it aside; **Add my own** (two fields + More); **Make it a daily habit**; **Continue to goals** or **Skip for now** (Check and add reminds once); fast path for a returning user ("You looked at this on {date}. Nothing changed?"). | V57 FR-57-01 to FR-57-17, D-31-7, D-34-4/5 | Implemented |
| FR-BMP-05 | **Goals** step: dream strip ("Done when: …", "By …"); goal count with "2 to 5 usually work best" and a warning past five new goals (R-02 Should); Goal is a result; **How you'll know it's done** checked for a number, date or test; **By when** shows the latest date the dream allows, with **Use {date}** or **Move the dream to {date}**; **Why this goal** (AI reason kept, no extra request); **Stretch** chip; **Keep / Kept** toggle; **Change suggestions** (Fewer, More, Smaller, Bolder, Sooner, Later + note; says how many will change); placeholders and **Cancel** while loading (a cancelled request still counts); coverage question "If all {n} goals are done, will this be true…?" (Yes / Not yet + what is missing → **Suggest a goal for this**); remove with Undo; existing goals with **Add steps**; **Move up/down** order saved with the plan; rating once per request. | V58 FR-58-01 to FR-58-18 | Implemented |
| FR-BMP-06 | **AI suggestions** (with consent): Suggest goals (1–5 SMART goals), Suggest steps (3–10 per approved goal with sequence, complex flag, hours, dates, owner role), Suggest tasks (2–8 per complex step with owner, due date, priority, status Not started). Each has **Approve / Edit / Remove**; **Approve all** after the last; **Refine**, **Another option** (replace one), reorder, merge, split. Owners are "Me", an allowed role or a linked partner, never an invented name (the server removes others; admins can extend the role list). Date limits enforced on the server: after today; task ≤ step ≤ goal ≤ dream. Available hours per week shape suggestions; work style and energy pattern used only when allowed. | PB-FR-08 to PB-FR-22, DC-FR-24 to DC-FR-44, DC-FR-61, DC-FR-66, AI-FR-07, AI-FR-08 | Implemented |
| FR-BMP-07 | **Steps** and **Tasks** show one goal at a time ("Goal 1 of 4", goals with something to fix are marked, **Next goal**). A step asks title, owner, optional date, **Needs several tasks**; **More details** holds priority, hours, Starts after, resources, kind of gap, **Who or what helps** (link a partner, add a helper to contact, or add a "find help" step), and risks attached to a step or task. **Helpers and risks for this dream** lists dream-wide ones. A Blocked task needs a reason in the same row. | V53 FR-53-10 to FR-53-12, DC-FR-30 to DC-FR-40, D-31-8 | Implemented |
| FR-BMP-08 | **When**: lists everything without a date; **Suggest dates** spreads them within each goal's date without moving dates the user set; date conflicts with fixes (**Bring the child forward**, move the parent later and re-check); week load; review rhythm (daily on/off, weekly day, monthly day, quarterly) with defaults by plan length (≤ 3 months daily + weekly; 3–12 months + monthly; longer + quarterly); reviews due appear on Reviews and in the reminder email when reminders are on. | V53 FR-53-14, DC-FR-41 to DC-FR-50, D-31-9 | Implemented |
| FR-BMP-09 | **Draft**: saved on the server per participant as the user works ("Saving…", "Saved 10:42", "Not saved." with **Try again**); kept 14 days; leaving with a pending save asks first; two tabs editing the same draft are handled; **⋯ → Discard draft** states exactly what will be removed and never touches the saved plan. A draft never counts as saved data (not on dashboard, board, exports or coach views); never readable by coaches or admins. | PB-FR-30, PB-FR-33, PB-NFR-09, FR-53-17, FR-53-18, EC-18, EC-19 | Implemented |
| FR-BMP-10 | **Plan check rules R-01 to R-08** (one server service, run on the draft and the saved plan): R-01 strict hierarchy; R-02 clear, measurable outcomes (dream fields, goal success criteria and date, 1–5 new goals, area vision statement); R-03 complete tasks (title, owner, due date, priority, status; complex step ≥ 1 task; goal ≥ 1 step); R-04 valid dates (none before today; task ≤ step ≤ goal ≤ dream; step not before the step it starts after; every step dated); R-05 blockers in the right place (no obstacle on a dream or goal; Blocked tasks have a reason; inner-blocker stage done or skipped); R-06 partner matching (gap kind; Knowledge, Skill or Money gaps have a partner, a helper or a find-help step); R-07 no guessing (no unconfirmed AI field, invalid owner or open coach question); R-08 check ran on the current draft. **Must** fails block saving (the server rejects the save); **Should** fails need "I understand" ticks (counted). | V31 R-01 to R-08, D-31-3 to D-31-6, DC-FR-52 to DC-FR-54 | Implemented |
| FR-BMP-11 | **Check and add**: sums what will be added; **Must fix** (with Show me and one-click fixes), **Worth a look** (Accept / Accept all), **Advice**; INFO line for inner blockers of the dream; **Add plan** stays off until Must fix is clear. **Add plan** saves all kept goals, steps, tasks, partners, helpers and obstacles in **one transaction** (all or nothing); Undo archives what was created and restores edited area and dream fields (for the rest of the session). | PB-FR-28, PB-FR-31, PB-FR-32, DC-FR-56 to DC-FR-58, FR-53-16, IB-FR-07 | Implemented |
| FR-BMP-12 | **Plan added** screen: what was added, Undo, see it on the Vision Map, **See your plan checklist**, outreach drafts for new contacts, **Build more** (empty draft at Goals). | FR-53-19, PB-FR-27, DC-FR-59, PC-FR-09 | Implemented |
| FR-BMP-13 | AI limits: up to 15 AI requests per plan session (admin-adjustable; the number left is in the progress-line tooltip); a separate admin-chosen model for plan building; every AI answer uses a schema envelope (invalid JSON retried once, then the form fallback); every AI-filled field shows "AI suggested" until confirmed or edited; coach questions sit beside their field; resource suggestions come from the admin-approved list first. | PB-NFR-03, PB-FR-39, PB-FR-40, DC-FR-60 to DC-FR-63 | Implemented |
| FR-BMP-14 | **Plan assistant** (round button, **Help with this section** / **Ask the assistant**): says what it helps with, what the section needs, why, questions, and what the plan check found (works without AI); follows the user between stages unless "Keep this topic" is ticked; three ready questions or free text with AI; **Suggest changes** gives change cards (**Apply to draft** / **Save to my plan** / **Dismiss**); sees only that section. | PB-FR-41 to PB-FR-50, PB-NFR-11 to PB-NFR-14 | Implemented |
| FR-BMP-15 | **Guided setup checklist** (V66, "Start here: Build my plan"): profile assessment, full chain check, choose the current dream and write why it matters, add goals, add steps, plan for the focus chain; each line links to its page and is ticked when done; **Open the plan builder**. | GS-FR-02 | Implemented |
| FR-BMP-16 | **Metrics**: one `plan_check_events` row per rule per check (counts only); admin AI page shows DCM-01 to DCM-14 per week and language (first-check pass rate, rule first-pass rate, saved-plan validity, goal quality, task completeness, date-conflict rate, invented-detail rate, ask-instead-of-guess rate, edit rate on AI goals, blocker placement, gap coverage, guide completion, plan durability, cost per finished plan); per-stage acceptance, edit and rating. | DC-FR-64, DC-FR-65, PB-FR-34 to PB-FR-36 | Implemented |

**Note (difference):** V11 defined eight builder stages and V31 ten (area, dream, inner blockers, goals, steps/gaps,
tasks, dates, schedule and review, plan tree, check). V53 reduced them to six; V57 (D-57-1) restored Inner blockers
as its own step, giving the seven steps above. The V31 button "Save my plan" is now **Add plan** (BRD 53).

**6.12 Plan checklist, milestones and plan PDF**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-PLN-01 | **Plan checklist** page (sidebar; renamed from "Plan" in V35): pick a dream; each dream shows "Core 3 of 4" or "Core plan ready"; opens on the most recently changed dream that still needs work; **Build my plan** or **Continue Build my plan** ("Draft saved {date}"). | FR-73, PC-FR-01 to PC-FR-04, FR-54-01, FR-54-02 | Implemented |
| FR-PLN-02 | Rows in two groups. **Core plan**: Dream statement, Goals, Steps, Dates (these decide `planReady`). **Make it stronger**: Strengths and gaps, Inner blockers (count only, never text), Resources needed, People (never hold back a ready plan). Each row: Done / To do / Nothing needed, one line, one action (Write it, Add goals, Add steps, Fix dates, Open strengths, Take the 2-minute check, Record what is missing, Link a partner); the first open core row says **Do this next**. A row is done only by what is true about the plan, never by ticking. | FR-74, V35 PC-FR-07, V54 FR-54-03 to FR-54-08, BR-54-04, V8.1 BR-63 | Implemented |
| FR-PLN-03 | **Show what is missing** on Steps and Dates names up to 10 goals without steps or steps without a date (then "and n more"), opening each in a side panel or **Fix in Build my plan**. | FR-54-07 | Implemented |
| FR-PLN-04 | **Nothing needed for now** on Resources needed and People (optional note; dated; **Change** reverts; a later obstacle or partner makes the row done instead). | FR-54-09 | Implemented |
| FR-PLN-05 | **Milestones** per dream (newest first, user's language); when a goal is completed, suggest "Goal reached: …" with **Add as a milestone** / **Not now**; remove with Undo. | FR-74, FR-54-14, FR-54-15 | Implemented |
| FR-PLN-06 | **Plan PDF** (`{dream title}_plan_{date}.pdf`) with Khmer printing (bundled Noto Sans Khmer); includes the strengths and gaps profile; never inner blockers. | FR-76, FR-26 (V8.1), FR-54-16, BR-35-3 | Implemented |
| FR-PLN-07 | "Your core plan is ready." with **Go to Today** and **See the timeline**; one **Ask the assistant** button. | FR-54-11, FR-54-13 | Implemented |
| FR-PLN-08 | Server texts are built in the user's language (no English sentences in the API response). | FR-54-10, BR-54-07 | Implemented |

**6.13 Today (daily execution)**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-TDY-01 | **Today** page (`GET /daily-plan`): steps and tasks due or overdue, fixed order: day in numbers ("4 to do · 2 late · 3 done · n stuck · n waiting" with a progress bar; sticky on phones; **Tomorrow**; **Close the day** after 17:00), Notices, Your day, Also today, Check-in, Habits, Close the day. | FR-67, V52 FR-52-01, FR-52-02, FR-55-14 | Implemented |
| FR-TDY-02 | **Notices**: one line each, most important first (coach comment → Read, weekly review → Start review, steps that keep slipping → Get ideas, steps with no date → Set dates, report reminder); three show, the rest behind "{n} more"; **Hide for today** (this device). | FR-52-03, FR-52-12, FR-70 | Implemented |
| FR-TDY-03 | **Your day groups**, each item once in the first group that fits: Focus, Stuck (blocked, due within 7 days or late; reason, "2 helpers · 1 asked", **Get help**, **Unblock** with Undo), Waiting on others (next action, "Follow up {date}", **Follow up**, **Still waiting → Move**), Late (oldest first; "3 days late" / "Late since 1 Dec"), Due today (priority), In progress (folded), Coming up (folded, next 7 days, **Start early**), Done today (folded). Stuck and waiting are not counted as to do. More than five late → link to **Move dates** on the Timeline. | FR-52-04, FR-55-01 to FR-55-05, BR-55-05, BR-55-07 | Implemented |
| FR-TDY-04 | **Row actions**: tick (44 × 44 px) → Done today at once with "Done: {title}" and **Undo** for 10 seconds (restores status and progress); if it cannot finish (for example a complex step with no tasks) the item returns with the reason and **Try again**; title opens the record drawer; **⋯** Start, Move to tomorrow, Move to next week (Monday), Move to… a date (each with Undo), **I'm blocked**, Open details. Only the changed row updates. | FR-52-05 to FR-52-10 | Implemented |
| FR-TDY-05 | **I'm blocked**: choose what is missing (knowledge, skill, time, money, decision, partner, motivation) and why → item saved Blocked with the reason, an obstacle recorded, **Get help** opens with that kind chosen. | FR-52-08, CLAUDE.md blocked-task coaching | Implemented |
| FR-TDY-06 | **Help me choose** (AI on): asks the time available and suggests the best next item ("next best step"). Empty day: next item due with **Start it early**, or a link to the first dream. | FR-52-11, FR-52-16, AI-FR-12 | Implemented |
| FR-TDY-07 | **Plan my day** (first visit of the day; **Not today** hides it): day at a glance, **Pick up to 3** (late first, then priority; yesterday's unfinished focus pre-ticked), **Does it fit?** (hours of picks vs hours a day) → **Start my day** saves the **Focus**. Focus shows "{n} of {m} done", **Change**, "For {dream}: {why it matters}" (≤ 120 characters), "Focus done. Anything else is a bonus."; never changes priority, status or dates. | FR-55-06, FR-55-07, FR-55-10, BR-55-04, BR-55-13 | Implemented |
| FR-TDY-08 | **Day load**: estimated hours of Focus, Late and Due today vs hours a week ÷ 5 ("About 7 h planned today · you have about 3 h a day"); items without an estimate are counted, not guessed; **Move some** (Tomorrow / Next week with Undo); **Set hours a week** inline. | FR-55-08, BR-55-12 | Implemented |
| FR-TDY-09 | **Add to today**: title, step (recent first, then search), hours → task due today, owned by the user, priority Medium, added to Focus. | FR-55-09, BR-55-10 | Implemented |
| FR-TDY-10 | **Also today**: follow-ups due in the next three days and Streamline reminders, each with **Done**; V66 Daily Log card. | FR-52-13, SF-FR-12, FU-FR-13, V66 | Implemented |
| FR-TDY-11 | **Check-in**: attitude 1 Low, 2 Flat, 3 Steady, 4 Good, 5 Great (one tap saves), note saves on leaving the box. **Habits**: up to three, tick target, streak, last seven days as dots; **⋯ → Archive** asks, keeps history, offers Undo. | FR-68, FR-52-14, FR-52-15 | Implemented |
| FR-TDY-12 | **Close the day**: five questions (completed, moved forward, delayed, blocked, next action tomorrow) drafted from the day's records (no AI); saving creates today's Daily review on Reviews, shows **Day closed** with **Edit**, and opens **Tomorrow** (read-only list). | FR-52-18, FR-52-19, BR-52-15 | Implemented |
| FR-TDY-13 | **This week** strip (Mon–Sun finished items and closed days; past day tap shows its list; no streaks, no red); **Customise Today** (show/hide why line, Also today, Check-in, Habits, This week; **Start on Today** after sign-in), choices follow the user to every device; a hidden block keeps its data. | FR-55-11 to FR-55-13 | Implemented |
| FR-TDY-14 | **New day**: a page left open overnight says "It is a new day." and loads it. | FR-52-17 | Implemented |

**Note (difference):** The file `VMS_BRD_V52_Not Yet Impl.0.0.md` is named "not yet implemented", but the
CHANGELOG (52.0.0, built) and the code show V52 is built (pushed `4fc025a`, 13 Dec 2026). The running system is
described.

**6.14 Obstacles**

Purpose: record what blocks the work, where it blocks it, and move it to resolution. The Obstacles, Helpers,
Partners and Communication pages work as one journey: *something is in the way → who can help → ask them → follow
up*; a strip at the top of each page shows where the user is and **Follow-ups due (n)** (V48 FR-48-01).

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-OBS-01 | An obstacle has: title, description, **type** (Knowledge, Skill, Time, Money, Motivation, Partner, System, Decision, Other), severity (Low, Medium, High, Critical), solution, root cause, creative alternatives, status (Open, In Progress, Resolved, Accepted), helpers (0–10), and its place. | CLAUDE.md, FR-10, FR-32 | Implemented |
| FR-OBS-02 | **Anchor rule**: an obstacle sits on a **step or task**; its goal and dream are derived from that anchor. Only a **partner conflict** may stay off the steps (with a dream for context) once its conflict or criticism questions are answered. Dreams and goals get no obstacle action; older unplaced obstacles are listed for placing ("no silent change"); moving the anchor and archived anchors are handled. | V17 D-17-1, D-17-2, BL-FR-01 to BL-FR-16 | Implemented |
| FR-OBS-03 | **Resolve rules**: Resolved needs a root cause (BR-25); Accepted needs at least three creative alternatives (BR-26); a Partner-type obstacle also needs all four conflict-engagement checks answered (BR-51). Help status never gates obstacle status (BR-38-5). | FR-32, FR-62, BR-25, BR-26, BR-51 | Implemented |
| FR-OBS-04 | **Conflict and feedback worksheet** (Partner-type): guided fields, a private note never exported to Excel (BR-43), criticism triage fields with **Turn this into a task** (explicit save only), expectation diagnosis with **Release this expectation** (stamped once), constructive-feedback tone in messages. All diagnostic; never change status or severity. | FR-54, FR-60, FR-61, FR-62, BR-43, BR-49, BR-50 | Implemented |
| FR-OBS-05 | **Add obstacle** (V70): one primary button opens the short form using the Get help words ("What is blocking you?", "What kind of blocker is it?", "Which step does it block?", "How serious is it?"); status and **More details** (root cause, worksheets, solution); for a partner conflict the Conflict section opens when Resolved is chosen. After saving, the page offers **Find who can help** (Get help at step 2) or **Not now**; "Save & add another" does not offer it. | V48 FR-48-05, V70 FR-70-03 to FR-70-05, D-70-1 | Implemented |
| FR-OBS-06 | **List**: search and a **Filters** button with a count (type, severity, status, next action = No next action, …); an open obstacle's row shows **Get help** in words; helper count, or "1 helper fits" / "n helpers fit" linking to Get help step 2; "No next action" flag; obstacle chips on the Vision Map with helper counts. | FR-70-06, FR-70-10, FR-70-11, OH-FR-13, V44 FR-33 | Implemented |
| FR-OBS-07 | **Story drawer**: clicking a name opens the record's story ("You asked Dr Lina on 9 Dec. Follow up on Fri 13 Dec."), its helpers, partner, messages, contacts and follow-up actions, each linked; **Edit** opens the full form; the URL keeps the open record. Coaches see it read-only. | V48 FR-48-02 to FR-48-04, V70 FR-70-01, FR-70-02 | Implemented |
| FR-OBS-08 | **Page assistant and helpers** (V15): Who could help / Match my partners, Draft a message to them, and with AI: Suggest type and severity, Find the root cause (up to three "why" questions), What could I try?, Turn this into a task (filled, owned by the user, dated within the step), Help me think this through (private reaction sent only if ticked for that request), **Blocked tasks without an obstacle** → Make this an obstacle, **Which obstacle should I tackle first?**, Solved before (resurfaces the user's past insights). | V15 AH-FR-31 to AH-FR-42, FR-36.2 | Implemented |
| FR-OBS-09 | **Is it resolved?** When an obstacle's last open action is completed, the app asks: **Yes** (asks the root cause in a few words, resolves it, and a task it blocked returns to In progress if nothing else blocks it), **Not yet** (asks again in three days), **Add next action**. It is never resolved automatically. | V44 FR-30, FR-31, D-44-3 | Implemented |
| FR-OBS-10 | "Who could help" labels for all nine types (Knowledge → Mentor / Expert / Book / Course; Skill → Technical expert or trainer; Time → Delegate / Assistant; Money → Financial partner or sponsor; Motivation → Accountability partner; Partner → Partner; System → Tool / Process / Rule / Access; Decision → Advisor; Other → Other), shared by the form, AI helpers and reports; since V70 the kind's own name is the label and the support suggestion is the hint. | D-38-6, D-70-3, CLAUDE.md partner suggestions | Implemented |

**Note (difference):** V48 added "Add without help" and a header Help button; V70 removed both (D-70-1). V1 had a
single **Required Partner** per obstacle; V38 replaced it with helpers (the column is kept unused, D-38-3).

**6.15 Helpers**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-HLP-01 | A helper belongs to one user: code `H-001` (optional reference code U01 since V38.2, suggested once Details names a provider), **category** (one of the nine obstacle types), **kind** (Person, Organization, Book, Course, Tool, Process, Rule, Access, Funding, Other), name, details, link URL, optional partner (Person or Organization only), archived. | D-38-1, D-38-2, OH-FR-01, V38.2 | Implemented |
| FR-HLP-02 | An obstacle links to 0–10 helpers, each link with a **help status** (To ask, Asked, Helping, Done; default To ask) and a note (≤ 500 characters); a helper links to the same obstacle once; only the user's own obstacles; category orders the choices but never blocks a link; an archived helper cannot be newly linked (existing links show "(archived)"); archiving a partner does not archive its helper. | D-38-3, D-38-4, BR-38-1 to BR-38-6 | Implemented |
| FR-HLP-03 | On the obstacle form: **Add a helper** lists the obstacle's category first ("Suggested for {type}"), then others; **Add a new helper** (name + kind, saved at once in the obstacle's category); **Match my helpers** ranks helpers and lists partners who fit but are not helpers yet (**Add as helper**); a helper linked to a partner has **Write a message**. | OH-FR-05, OH-FR-09, OH-FR-10, D-38-10 | Implemented |
| FR-HLP-04 | **Helpers page** (one link in the Do group, `/helpers`, `?category=`; `/helpers/{category}` opens filtered; unknown → All): chips counting helpers by help status (filter), search, **Helps with** (kind name; category counts, (0) = a kind of help you don't have yet), Kind, Help status, Partner, Show archived; **Table / List** views; **Columns** (Helper ID, Code, Details, Open obstacles, kept in the browser); add (Name first; "Add as a new partner" choice in the Partner picker), edit, archive; **Show obstacles**; **Add task / Add step**. Cards on phones. | V38.1 HN-FR-01 to HN-FR-07, V38.4, V48 FR-48-15, V70 FR-70-07 to FR-70-09 | Implemented |
| FR-HLP-05 | **One person, one name**: a helper linked to a partner always shows the partner's name; renaming either changes both; an unlinked Person/Organization helper offers **Link to a partner**. | V48 FR-48-08, BR-48-05 | Implemented |
| FR-HLP-06 | **Migration** of every old required partner to a helper link (help status Asked if the partner was already contacted). | D-38-5, OH-FR-04, BR-38-7 | Implemented |
| FR-HLP-07 | Coaches see a participant's helpers and counts read-only, not which obstacles they help with; admins never see helpers. Helpers appear in management reports (V38.5). | D-38-9, OH-FR-11, V38.5 | Implemented |

**Note (difference):** V38.0 created a **Helpers** sidebar group with nine category pages (D-38-7, D-38-8); V38.1
replaced them with one Helpers link and one page with a category filter.

**6.16 Partners**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-PTN-01 | A partner has: code, name, role, organization, email, phone, strength, support type (Mentor, Expert, Advisor, Colleague, Financial, Technical, Emotional, Other), **offer type**, work style type (the user's estimate), primary motivator, links to a vision area, dream, goal, step or task, status (To Contact, Contacted, Agreed, In talks, Active, Waiting, Declined, Completed), what they bring, what I offer, outreach date, notes. | CLAUDE.md, FR-7, FR-15.2, FR-49.3, FR-50.4, FR-66, GS-FR-21 | Implemented |
| FR-PTN-02 | **Stages** shown everywhere as a view over the stored status: To contact → *Identified*; Contacted → *Contacted*; In talks, Waiting → *In talks*; Agreed, Active, Completed → *Agreed*; Declined → *Declined*. The list has one **Stage** column (code under the name); the partner page has one stage stepper. The stored status does not change and is edited in the form. | D-66-5, D-70-2, FR-70-12, FR-70-13 | Implemented |
| FR-PTN-03 | **Stage history**: a row is written only when the status changes; shown on the partner page; counted in the weekly summary. | V68 D-68-3, GM-FR-07, BR-68-3 | Implemented |
| FR-PTN-04 | **Integrity vetting checklist** (seven yes/no checks, shown the first time it applies); a Financial or Technical partner cannot become Active with flags set unless a risk override note is recorded. | FR-50, BR-39 | Implemented |
| FR-PTN-05 | **Partner detail page**: profile (only fields with a value, plus "Add details"), **Write a message** and **Edit** at the top, contacts card with **Log contact** (date, channel call/message/meeting/email/other, summary, agreed points; each point with **Make a task** becomes a task; a date in a point fills its due date), contacts newest first with the last contact date; after a partner follow-up is completed the app offers to log how it went. | FR-15.3, V44 FR-20 to FR-23, FR-32, D-44-2, FR-70-13 | Implemented |
| FR-PTN-06 | **Partners page**: add (7 fields; offer type, motivator, work style, strength, links and notes under **More about them**), search and **Filters** button, blocked tasks that need partners, partner-type suggestion from the obstacle type, **Add task / Add step**, cards on phones. | V48 FR-48-07, FR-70-06, CLAUDE.md page 8 | Implemented |
| FR-PTN-07 | **Work style complementarity**: suggestions of a complementary archetype when defining an Ideal Partner Profile; advisory only. | FR-49.4, BR-38 | Implemented |
| FR-PTN-08 | **Partner or mentor read-only view** of a plan by share link (opt-in; never journals, tasks or contact details; expires or can be stopped; each opening logged). | V9 FR-10, SEC-01-07 | Implemented |

**6.17 Communication (messages and requests)**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-COM-01 | A message has: partner, related dream/goal/task, audience, purpose, subject, **hook**, **problem**, word picture, request, benefit to partner, expected outcome, four extended persuasion fields, **their loss** if they say no, **my proof**, **result**, the **next step** (V69), message body, status (Draft, Sent, Followed Up, Replied, Closed), follow-up date. | CLAUDE.md, FR-8, FR-17, FR-52.1, GS-FR-22, V69 DC-FR-06 | Implemented (V69 next step: backend only) |
| FR-COM-02 | **Generate message** composes a respectful, concise body in the CLAUDE.md format ("Dear [Name], I am working on [Dream/Goal]…"); minimum Hook or Problem, Request and Benefit to Partner (BR-41); fully editable before saving; messages to other people stay in the language the user writes in. | FR-8, FR-17.3, FR-52.2, BR-41 | Implemented |
| FR-COM-03 | **Write a message** (short form): **To**, **What you are asking for**, **Why it would help them**; subject and body written from the answers until the user types in them; **Make it stronger** adds the other fields with examples (remembers if open). | V48 FR-48-09 | Implemented |
| FR-COM-04 | **Sending**: **Copy message**; **Open in email** (only when the partner has an email and the message fits an email link); **I sent it** → message Sent with a follow-up in 3 days, its helper To ask → Asked, its partner To contact → Contacted; one line says what changed with **Undo**. A status changed by another record shows a change note. | V48 FR-48-10 to FR-48-12, FR-48-14 | Implemented |
| FR-COM-05 | **Follow-ups due** tab (longest waiting first): messages past their follow-up date, helpers asked ≥ 7 days ago, Waiting partners with no next action; each with **Write follow-up** (linked draft "Following up on …"), **Log contact**, **Snooze** (3 days, 7 days, a date; Undo; no status change). Dashboard shows the count. | V48 FR-48-13 | Implemented |
| FR-COM-06 | **Page assistant** (V15): Help with this on any field; Check my message; Rebuild message; Draft a follow-up / Thank and report back (new message to the same partner); with AI: fill empty fields from one sentence, change tone or language, Prepare for objections, Practise this ask, Adapt to this partner (work style and motivator only, never contact details), Read a reply (never saved), Prepare for the meeting; **Messages to follow up**, **Which message should I send first?**. Helpers never change status or follow-up dates themselves. | AH-FR-43 to AH-FR-67, AI-FR-17 | Implemented |

**6.18 Get help (guided support dialog)**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-GHP-01 | One four-step dialog from "I'm stuck" to a request and a follow-up date. Opened from the journey header on Obstacles (new obstacle), an open obstacle's row (starts at step 2), "n helpers fit", the post-add prompt, a **Blocked** task on Tasks or Today (blocker reason and task pre-filled). Frontend only, using existing APIs. | V39 D-39-1, D-39-2, GH-FR-01, GH-FR-03, V70 FR-70-04/10/11 | Implemented |
| FR-GHP-02 | Step 1 **What is blocking you?**: title (required), type (required, one-line hint each), step (required unless type Partner) and optional task, severity (default Medium). | GH-FR-02, D-39-3 | Implemented |
| FR-GHP-03 | Step 2 **Who or what can help?**: helpers of the matching category first, then suitable partners; tick several or **Add a new helper** (a person/organization is also added as a partner); **Save and continue** saves the obstacle with ticked helpers at To ask (max 10). | GH-FR-04 to GH-FR-06 | Implemented |
| FR-GHP-04 | Step 3 **Ask for help**: per helper, one line of what is asked → message written (editable) or **Draft with AI**; for a resource, **Add a task to use it**; **Skip this helper**; one helper at a time. | GH-FR-07, GH-FR-08 | Implemented |
| FR-GHP-05 | Step 4 **When will you follow up?**: date (default today + 3, not in the past), sent or draft; **I have sent it** → helper Asked, partner Contacted; **Add a follow-up task on {date}** (ticked by default). Summary links every record; closing part-way keeps what was saved and says so. | GH-FR-09 to GH-FR-11, FU-FR-10 | Implemented |
| FR-GHP-06 | **Get help assistant** (AI on): **Suggest** (title, type, severity, placement with reasons, or questions if the words are unclear; **Suggest again**); **Rank with AI** (reasons; less likely helpers move down, never hidden; up to 3 **Ideas for a new helper** — a kind, never an invented name); **Suggest a message** (one clear request, what they gain, what their help makes possible); **Suggest a task** with a due date; **Suggest a date** and a no-reply note; **Check my request**. Cards: Use / Edit / Dismiss (outcome recorded). | V40 GA-FR-01 to GA-FR-10, D-40-1 to D-40-12 | Implemented |
| FR-GHP-07 | Assistant rules GA-R-01 to GA-R-10: own data only (no email, phone, journal or private note); pick from lists, never invent records (unknown IDs dropped); ask instead of guess; no invented names or numbers (a name or number not in the records is a must-fix); structured answers only (one shape retry, then fallback); message checks (greeting, one request; "asks for more than one thing" can be kept with **Keep as is**); crisis text shows help lines and alerts the coach; answers in the user's language; at most 4 calls per mode per obstacle per day; no answer text stored (counts only); 60-case evaluation set. | GA-FR-11 to GA-FR-13, GA-NFR-01 to GA-NFR-07, GA-SEC | Implemented (evaluation run pending) |

**6.19 Follow-up actions (next actions)**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-FUA-01 | One follow-up model (`follow_up_actions`): an **obstacle**, a **helper on an obstacle**, a **partner** or a **message** can get a task or step, linked back to it. Existing V38.9/V38.10/V38.12 actions were copied in (V114). | V42 D-42-1, D-42-2, FU-FR-01, FU-FR-02 | Implemented |
| FR-FUA-02 | Each source has **one open action at a time** and up to 10 in all (a new one is refused with 422 while one is open); **Actions (n)** lists them newest first. | D-42-3, FU-FR-04, FU-FR-05 | Implemented |
| FR-FUA-03 | **Status follows the open action**: obstacle Open → In Progress when an action is added (resolve is suggested, never automatic); helper Asked → Helping → Done; partner To contact → Contacted → Active; message Draft → Sent → Followed up. Status sync runs in the same transaction as the progress recalculation. | D-42-4, D-44-1, FU-FR-07, FU-NFR-02 | Implemented |
| FR-FUA-04 | **Suggested next actions**: title and due date pre-filled from the obstacle type (for example "Book one session to learn statistics", Skill, in a week) or the partner stage ("Follow up with Dr Lina", three days); an obstacle's default title is its Solution; a message's due date is its follow-up date; **Single task** or **Task with steps** (2–10 checklist items); **Undo** for a few seconds after adding (8 seconds in the flag). | V44 FR-01 to FR-16, FR-08, D-44-7, FU-FR-08, FU-FR-09 | Implemented |
| FR-FUA-05 | A task or step made this way shows a source icon on the board and list (tooltip and link) and **Created from** in the record detail; **Tasks → Filters → Follow-ups only**; Today shows those due in the next three days; Excel Tasks and Steps sheets gain a read-only **Source** column. | FU-FR-11 to FU-FR-15, D-42-11 | Implemented |
| FR-FUA-06 | **No next action** flag on open obstacles and partners still being approached; Obstacles filter; counted under Blocked Tasks on the Dashboard; Dashboard Insights lists them with **Convert**, **Create follow-up**, **Log contact**. | V44 FR-33, V44.0.1 | Implemented |
| FR-FUA-07 | Archiving and deleting a source or action follow D-42-9; coaches see sources and follow-ups read-only (all convert and prompt controls hidden). | D-42-9, D-42-10, FU-FR-14, FU-FR-16, V44 FR-34 | Implemented |

**6.20 Blocker analysis (plan assistant)**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-BLA-01 | **Analyse blockers** in the Vision Map plan assistant (works without AI): finds Blocked and Waiting tasks and steps and steps with a gap that needs a helper; for each: days stuck, times blocked, later steps held up, goal date at risk, overdue; what is missing and who can help (from obstacles and the gap map); ranked by an impact score; at most 15 listed, summary counts for the whole dream; actions break down, record/open obstacle, find a helper, edit (the analysis itself saves nothing). | V28 BA-FR-01 to BA-FR-06, BA-FR-10, D-28-1 to D-28-7, BR-28-1 to BR-28-6 | Implemented |
| FR-BLA-02 | With AI: root cause, first move and helper per blocker and a shared pattern (top 8 blockers sent; answers matched by key, unknown keys dropped; length limits); an obstacle type marked "AI guess" only when the rules found none; rating. | BA-FR-07 to BA-FR-09, BR-28-4, BR-28-5, BR-28-7 | Implemented |
| FR-BLA-03 | **Mark as blocked** from the assistant for a step or one of its tasks (reason; sets the step gap kind when empty; records at most one open obstacle per item); the map reloads and the analysis re-runs. **Possibly blocked** (rule signals, at most 10, plus up to 5 from AI) with **Mark as blocked** (pre-filled) or **Not blocked**; never marked automatically. | BA-FR-11 to BA-FR-17, D-28-9 to D-28-11, BR-28-8 to BR-28-10 | Implemented |

**6.21 Reviews**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-REV-01 | A review has: type (Daily, Weekly, Monthly, Quarterly), date, optional vision area or dream, summary, completed, delayed and blocked tasks, lessons learned, next actions, gratitude line, rank. **Reviews** page lists, filters, archives and restores reviews. | CLAUDE.md, FR-9 | Implemented |
| FR-REV-02 | **Guided questions** per type: Daily (completed today, moved forward, delayed, blocked, next action tomorrow); Weekly (goals moved forward, overdue tasks, blocked tasks, partner to follow up, what to revise, top 3 priorities next week); Monthly (dreams still important, revise upward, pause or remove, new dreams, missing partners or resources). | CLAUDE.md page 10, FR-16.3 | Implemented |
| FR-REV-03 | **Diligence checkup** on weekly and monthly reviews: ten met/not-met checks with an optional note; once started, all ten must be answered before saving; **diligence score %** computed, never entered; answers archived with the review. | FR-16, FR-53, BR-12, BR-42 | Implemented |
| FR-REV-04 | **Weekly review prompt** on Today when the last review is 7 or more days old; reviews due from the plan's **review rhythm** are listed and emailed (only when reminders are on). | FR-70, DC-FR-50 | Implemented |
| FR-REV-05 | **Inner blocker check-in** on weekly reviews: for each active blocker "Did the practice help this week?" (Yes, Partly, No, Didn't do it), optional, one per blocker per review; after two No answers in a row the blocker says "This practice isn't helping yet. Try changing it." | V34 D-34-10, IB-FR-10, BR-34-4 | Implemented |
| FR-REV-06 | **Gratitude and contribution log** linked from reviews; contribution nudge when a goal or dream completes (advisory only). | FR-59, BR-48 | Implemented |
| FR-REV-07 | **Weekly Review** page (V66, top of the sidebar): generated summary for Monday–Sunday in **five fixed groups** (V67 D-67-10): complete days and streak, verses, task diligence %, **Steps done %**, **Tasks done %** ("{done} of {planned} · {percent}%" or "No tasks planned"), minutes, sessions, partner updates and **stage changes**, requests, attempts, entries, open conflicts and setbacks, passion, engines used (0–5), "Add a backup path" flags; on Sunday only: **top verse of the week** and **next week's focus**. | GS-FR-30, D-66-12, GW-FR-10, GW-FR-17, GM-FR-08, BR-67, D-68-2 | Implemented |
| FR-REV-08 | **Monthly Review** page: verses by life area, task diligence %, steps done, complete days, retake reminders, goals that changed, **Update your vision** (one vision check per user per month; the last choice wins), **Focus next month** (≤ 500 characters). | GS-FR-31, GW-FR-11, GW-FR-16, D-67-9, BR-67-8 | Implemented |
| FR-REV-10 | AI weekly review draft (steps done, blockers from logs, suggested priorities). | AI-FR-14 | Implemented (V9) |

**6.22 Streamline review**

Purpose: trim a goal or step before speeding it up or automating it, in five ordered stages. The interface does not
use Elon Musk's name (D-27-11); in-app help says the order "follows a five-step method popularised for engineering".

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-STR-01 | Start a review on a **goal** (its steps and their tasks) or a **step** (its tasks); one open review per anchor; only the user's own records. Started from a goal/step menu (Goals, Steps, Vision Map), a suggestion card (Streamline page, Dashboard), AI picks, the weekly suggestion, the monthly review, or **Choose a goal or step** on the Streamline page. A **preview** shows counts, estimated hours and roughly how long the review takes; nothing is created until **Start review**; an open review offers **Continue review**. The **origin** is recorded (Excel "Started From"). | V27 D-27-2, SR-FR-01, BR-27-1, BR-27-2, V45 BR-45-01, FR-45-01, V46 FR-46-02, FR-46-03, FR-46-18 | Implemented |
| FR-STR-02 | Five stages **Question, Delete, Simplify, Speed up, Automate**, opened in order (hard lock); **Skip this stage…** needs a reason of at least 10 characters; stage progress ("12 of 30 answered"), **Show what's left**; **Done, next stage** refused with the items left listed next to the button. | D-27-3, SR-FR-02, BR-27-3, FR-46-05, FR-46-06, FR-46-12 | Implemented |
| FR-STR-03 | **Stage 1 Question**: for each step and task, verdict, who asked for it (requirement source: Myself, Partner, Mentor, Coach, Organisation, Not sure) and why; **Myself** fills the user's name; Partner/Mentor/Coach/Organisation ask for a **person's name**, or **This is a role, not a person** → item marked **Unnamed owner** and listed first in stage 2 with Not sure items; bulk **Apply to selected**. Stage done when every item has a verdict and source. | SR-FR-03, BR-27-4, D-27-6, V45 FR-45-06 to FR-45-08, V46 FR-46-07, FR-46-08 | Implemented |
| FR-STR-04 | **Stage 2 Delete**: delete (archive; a step takes its tasks) with Undo, keep (a Not-needed item kept needs a reason), **Combine with** (merge same-kind items; open tasks or notes and hours move); cut items listed with **Restore**; a goal or step may not be left with zero open children unless the user confirms. | SR-FR-04, BR-27-5 to BR-27-8 | Implemented |
| FR-STR-05 | **Stage 3 Simplify**: shrink scope, lower the estimate, one owner, mark a complex step simple, edit the title; live before/after counts. | SR-FR-05, D-30-8 | Implemented |
| FR-STR-06 | **Stage 4 Speed up**: **Usual days from start to done** (only tasks with both `started_at` and `completed_at`), waiting and blocked time, levers (**Get feedback earlier**, **Do similar tasks together**, …), target; with no data the stage says so and offers Skip with an editable reason. | SR-FR-07, BR-27-9, FR-46-13 | Implemented |
| FR-STR-07 | **Stage 5 Automate**: repeating task rules (daily, weekly, monthly; the next task appears once the current one is due; idempotent daily job; archiving the step stops the rule); **Remind me** with cadence and day (Today Reminders line and reminder email, at most once a day, stops when completed or archived); delegate or automate outside VMS; leave manual. Repeat rules are created only by a stage 5 decision and managed (change, stop, restart) on the Streamline page; the separate create endpoint was removed (V45). | SR-FR-08, SR-FR-09, D-27-8, SF-FR-11, SF-FR-12, D-32-9, BR-45-06, FR-45-10 | Implemented |
| FR-STR-08 | **Summary**: cut, brought back (count), how much simpler, how fast tasks finish, automated; updated for 90 days; items cut can be restored for 90 days and still count as brought back; **add-back hint** when brought back × 10 < cut; goal/step chip "Streamlined 12 Nov: −5 steps". **Finish screen**: summary first, **Open the goal**, **Streamline another**, **See all reviews**; stage details folded. **Cancel this review** while nothing has changed; **Stop this review** (was Abandon) keeps applied changes. Every review links back to its anchor. | SR-FR-10, SR-FR-11, D-27-4, D-27-5, BR-27-12, FR-45-09, FR-46-04, FR-46-14, FR-46-16 | Implemented |
| FR-STR-09 | **Streamline page**: **Continue where you left off** card, **Past reviews**, rule candidates ranked by need (including "taking twice as long as before"), AI-ranked candidates, repeating tasks, dismissals saved on the server (hidden 90 days on all devices, or until a different rule), **Your Streamline results** (items removed, estimated hours removed, 90-day faster/slower result needing at least 3 finished tasks, "not enough data", daily snapshot job). Dashboard Streamline card and a weekly suggestion (never the same item twice in 30 days; switch in Account → Daily reminder). | SR-FR-11 to SR-FR-13, SA-FR-01, SA-FR-02, SF-FR-13 to SF-FR-15, FR-45-02, FR-45-03, FR-46-01 | Implemented |
| FR-STR-10 | **AI suggestions** (required part of V27, under consent and limits): per-stage suggestion cards that load by themselves once per stage per session; **Apply selected / Apply all** run on the server one action at a time and stop on failure (max 50 per batch); **Undo** a batch in reverse order within the stage and 24 hours, skipping items changed since (named); **Recent changes**; suggestions saved with a fingerprint and shown again at once ("Suggested on"), applicable without AI, deleted when the review is archived or 90 days after completion; **Draft all stages** (one request, needs ≥ US$0.50 left this month; later drafts applied only at their stage; cards about cut items dropped); stage 1 answer drafts; Simplify cards edit the title; summary advice (≤ 4 points); ask the AI a question (page assistant STREAMLINE); separate admin-chosen model for Streamline suggestions. No names of people are sent to AI or stored in saved suggestions; AI owner drafts stay roles (applied as-is → Unnamed owner). | D-27-9, SR-FR-14, V30 SA-FR-03 to SA-FR-08, D-30-1 to D-30-10, V32 SF-FR-01 to SF-FR-10, D-32-1 to D-32-8, SA-NFR-01, SF-NFR-02 | Implemented |
| FR-STR-11 | **Calmer screens**: AI suggestions folded to one line until opened; two tips per stage under **Tips** (open on the first review only); autosave "Saving…" / "All changes saved" with row-level **Try again**; phone stage bar "Stage 2 of 5: Delete" with Previous, Next, All stages; plain words (Skip this stage, Combine with). | V46 FR-46-09 to FR-46-11, FR-46-15, FR-46-17 | Implemented |
| FR-STR-12 | **Coach read-only view** of reviews and results; no AI or batch controls. Excel **Streamline** sheet with cycle-time columns, Origin and 90-day results. | D-27-10, SR-FR-15, SR-FR-16, D-30-11, D-32-13, FR-45-04, FR-45-13 | Implemented |
| FR-STR-13 | **Streamline report** (permission *View Streamline report*): counts across all users for 30/90/365 days (where started, how far they got, 90-day results, method followed, cancelled reviews apart, usual days to finish, refused stage completions per completed review); no plan text, codes or names; groups under 5 users hidden. | FR-45-05, FR-46-20, BR-46-13 | Implemented |

**6.23 Assessment, inner blockers, strengths and gaps, chain plans**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-ASM-01 | **Quick chain check** (Assessment page): six barriers scored 1–5, compared with the first take (BO-03); retake reminder 4 weeks after the last take once a module is finished; page assistant: What does this mean?, What should I practise this week? (one practice per barrier scored ≤ 3 with **Do it now** and **Add as a habit**), What changed since last time? The assistant never suggests a score before the assessment is saved and never labels people. | V8 FR-71, V15 AH-FR-23 to AH-FR-30 | Implemented |
| FR-ASM-02 | **Six chains** follow the method's list (V17 D-17-3); knowledge and resources moved to step-level gaps; history of retired chains kept; pre-dream card links fears to the plan; persistence and priorities practices. | BL-FR-30 to BL-FR-36 | Implemented |
| FR-ASM-03 | **Full chain check** (Chain Assessment): 18 statements (three per chain) scored 1–10; chain score = rounded average of its three; the highest is the **focus chain** (a tie goes to the earlier chain); retake after 30 days; the quick check is unchanged. | V66 GS-FR-24, D-66-4 | Implemented |
| FR-ASM-04 | **Chain Plans**: one plan per chain (limiting belief, counter-statement, this week's action, status), focus chain first, with linked inner blockers. | GS-FR-25, D-66-14 | Implemented |
| FR-ASM-06 | **Profile Assessment**: 10 statements scored 1–5; total 40–50 Achiever, 25–39 Pursuer, 10–24 Drifter; retake after 90 days; earlier results kept; **retake comparison** (up a band / same band / down a band). | GS-FR-18, GM-FR-10 | Implemented |
| FR-ASM-07 | **My inner blockers**: blocker, how it shows up, short practice; optional linked chain and dream (or all dreams); status Active / **No longer holds me back** (dated); archive and restore; at most 10 active; **Make it a daily habit** (streak on the card; ask whether to stop the habit when resolving or archiving); added on the Assessment page or in Build my plan step 2; linked to the dream at plan save. Private: coach sees them read-only only if the participant shares journals; never sent to AI; never diagnoses. | V34 IB-FR-01 to IB-FR-13, D-34-1 to D-34-13, BR-34-1 to BR-34-8 | Implemented |
| FR-ASM-08 | **Strengths and Gaps** (one dream): strengths first, then gaps, each with evidence (a real example, required); relevance high/medium/low (only high goes to the profile); optional outside view with a mismatch flag ("Outside view differs"); one way to cover each high-relevance gap: **Partner** (adds a partner, To Contact), **Delegate or automate** (row in Multiply Your Effort module), **Resource** (row in Close Your Resource Gaps module), **Learn it myself** (dated step on a goal; at most 2 at a time), **Accept it** (one line why); profile save and retake after about 12 weeks; removing a gap asks whether to keep what it added; never holds back `planReady`. Work Style suggestions saved only with the user's evidence. | V8.1 FR-79 to FR-84 (BRD FR-21 to FR-26), BR-16, BR-61 to BR-64 | Implemented |
| FR-ASM-09 | **Gaps vs inner blockers**: "A gap is something someone or something can cover. An inner blocker is something you change by practising." Strengths and Gaps no longer suggests weaknesses from the chain check; a low score shows **Add as an inner blocker**; older six-chain weaknesses show **Move to inner blockers** (form pre-filled; create and archive in one transaction; cover records kept). | V36 GB-FR-01 to GB-FR-07, D-36-1 to D-36-8 | Implemented |
| FR-ASM-10 | **Gaps & Partners → By goal**: what each goal is missing (Skill or Resource) and its **source** (one of: a partner, a helper or text; **Add as a new partner** from text); **Source needed** when open without a source; **Close gap / Reopen** (closed gaps folded); optional **resource type** (Money, Time, Equipment, Contacts, Other) with a filter. | GS-FR-20, V68 GM-FR-04 to GM-FR-06, D-68-4, D-68-5, BR-68-4, BR-68-8 | Implemented |

**6.24 Work Style, Modules (Session Path), Journal and Insights**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-SLF-01 | **Work Style**: a retakeable 16-item forced-choice self-assessment giving a dominant and second style with original guidance; partners carry the user's estimate of their style; page assistant (What does my result mean?, Put my style to work, Balance my partners, Estimate their style, Working with them, Adapt my message); the switch **Let AI helpers use my work style** (off until turned on; only the main and second style are used). Diagnostic only. | FR-49, BR-38, V8 FR-03, AH-FR-69 to AH-FR-79 | Implemented |
| FR-SLF-02 | **Modules / Session Path**: fifteen original modules in journey order (4, 1, 2, 3, 5, 6, 14, 15, then 7 to 13), each unlocking the next; each has one **action step** — **I did this action step** completes it and unlocks the next, with an optional **note** (≤ 1,000 characters, **Edit note**); a module completed the old way still unlocks the next; first open time recorded once (session time for Growth metrics only, under 24 hours). Page assistant: Which module next?, How far have I come?, Explain this module, Help me start answer boxes, Draft my answer, Refine the draft, Check before I save; drafts never save or unlock a module. | V8 FR-72, GS-FR-19, D-66-8, GM-FR-01, D-68-7, BR-68-9, AH-FR-13 to AH-FR-22 | Implemented |
| FR-SLF-03 | **Journal**: fear log and attitude history (attitude scored 1–5), editable and restorable fear entries, criticism journal (via the criticism module); date stamps; private unless shared with a coach. | V8 FR-65, FR-08 | Implemented |
| FR-SLF-04 | **Insights (PKM Insight Library)**: read-only search over the user's own reviews and obstacles; contextual resurfacing on an obstacle; never creates records. | FR-36, BR-30 | Implemented |

**6.25 Personal growth tools (V66 to V69)**

Purpose: add daily habits, two assessments and short logs around the existing plan, keeping every existing feature
(D-66-1). Private logs are owner only: coaches and AI never read them (GS-NFR-03).

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-GRW-01 | **Daily Log** five-step routine: **1 Read** — the Proverbs chapter equal to today's day of the month in the user's time zone (`app_users.time_zone`), World English Bible text, tick **I have read it**; extra reading offered on the last day of a month with fewer than 31 days. **2 Capture** — one verse of the day (chapter and verse must exist in `proverbs_verses`, otherwise 400), own words, life area, why it matters; verse text shown everywhere. **3 Plan** — one action for today from the verse, the **Next dream step** (suggested: next open step planned this week; not one of the top 3) and **Today's top 3**. **4 Execute (optional)** — score the top 3. **5 Reflect** (evening) — Yes / Partly / No, **What happened?**, one lesson. A day is **complete** when Read, Capture, Plan and Reflect are done; complete days in a row make the **streak** (today does not break it until it is over). Routine seconds stored to measure the median time. Today shows a Daily Log card. | GS-FR-08 to GS-FR-14, V67 D-67-1, D-67-2, GW-FR-01 to GW-FR-05, GW-FR-09, BR-67-1, BR-67-2, D-66-2, GS-NFR-02 | Implemented |
| FR-GRW-02 | **Verse Library**: every saved verse, searchable, filtered by life area. | GS-FR-10 | Implemented |
| FR-GRW-03 | **Today's top 3** (Tasks (diligence)): score each daily focus item — right thing (Y/N), quality (1–5), finished (Y/N); a fourth opens the "Top 3 is full" dialog to replace one; **Task diligence %** = right-thing tasks finished ÷ right-thing tasks, Monday–Sunday (separate from the review diligence checklist, D-66-6). | GS-FR-15 to GS-FR-17, D-66-11, BR-05 | Implemented |
| FR-GRW-04 | **Private logs**: **Setbacks & Attempts** per goal (what happened, result, causes, lesson, next try, status; **Complete** once it has a lesson and a next try); **Criticism Log** (source, what was said, useful part, change I will make; **I made this change** with date in V69); **Character Log** (quality practised, situation, what I did, result; suggested qualities); **Relationship Log** (person, what happened, four-step checklist: listened first, answered gently, admitted my part, did good to them; optional **Outcome** when Resolved); **Passion Check** weekly (energy 1–5, why the dream matters; two checks in a row at 2 or lower suggest revisiting the dream). | GS-FR-23, GS-FR-26 to GS-FR-29, GW-FR-06, GW-FR-08, DC-FR-08 (V69) | Implemented (V69 "I made this change": backend only) |
| FR-GRW-05 | **Dashboard growth panel**: current dream's **launch stage** (launch pad to orbit by % of goals done; a goal with no steps is not done), this week, three framework panels against targets, 8-week chart; V67 adds **Routine** and **Progress** charts over 12 weeks; V68 adds a Tasks done % line. | GS-FR-32, BR-09, GW-FR-07, GW-FR-12, GM-FR-09 | Implemented |
| FR-GRW-06 | **Growth metrics** (admin, *View growth metrics*): month picker (default last full month); sections Wisdom, Mentoring, Dream conversion, Shared; each figure with value, target and "Target met"/"Below target"; anonymous figures only, never per-user rows, never a figure built on fewer than 10 users; may be cached for a day; loads in under 5 s for 10,000 users. | V67 GW-FR-14, D-67-4, BR-67-4, V68 GM-FR-11, D-68-8, V69 DC-FR-10 | Implemented (Dream conversion section: backend only) |
| FR-GRW-07 | **Reminders**: separate **morning**, **evening** and **Sunday weekly review** reminders, off by default; the hour is the user's choice (00:00–23:00 in their time zone); each type sent at most once per user per day; **Plan your week (Mondays)** reminder (V68); evening reminder's last-sent day stored (`V139`). | GS-FR-34, D-67-7, GW-FR-13, BR-67-7, GM-FR-12 | Implemented |
| FR-GRW-08 | **Hide the wisdom tools** (Appearance, off by default): hides the Wisdom group, Daily Log card on Today, Wisdom panel and Routine chart, and the weekly summary's Wisdom group; the morning reminder links to Today; data kept and pages still open by address. | D-67-8, GW-FR-15 | Implemented |

**6.26 Dashboard**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-DSH-01 | The Dashboard is the first page after sign-in (unless **Start on Today** is on) and reads in three zones: **Today**, **Plan health**, **Insights**. | V25 D-25-2, DA-FR-01 | Implemented |
| FR-DSH-02 | **Today zone**: **Next up** (up to five open tasks: overdue first, then due today, then priority and due date; days late; Blocked/Waiting status and reason; tick to finish, a Blocked task may need a note first); **Overall progress** ring (average progress for the chosen area and period, change over 12 weeks, counts of areas, dreams, goals, open tasks); **Due this month**, **Overdue Tasks**, **Blocked Tasks** figures that open the Tasks board filtered, "All clear" at 0. | DA-FR-02 to DA-FR-05, D-25-3 | Implemented |
| FR-DSH-03 | **Plan health**: Vision Area progress lowest first with a target tick and link; goals and tasks by status as stacked bars sharing one legend (Completed on the right; Paused striped); dreams per area. | DA-FR-06, DA-FR-07 | Implemented |
| FR-DSH-04 | **Insights**: attention panel (places the plan is stuck, for example blocked tasks with no partner, inactive moonshots, starved areas); **Progress trend** (12 weeks, target line); tabs **Obstacles** (open by type), **Partners** (4-stage pipeline with the first 3 to follow up), **Reviews** (weekly streak and 12-week heatmap); energy budget, gratitude, objectives card (BO-01 to BO-06), reminder cards, Streamline card, follow-ups due count, no-next-action lists. | DA-FR-08 to DA-FR-10, FR-25.2, FR-37, FR-59.2, FR-75, SR-FR-13, FR-48-13, V44 | Implemented |
| FR-DSH-05 | Every chart has **View as table** and an `aria-label` summary; Vision Area and Period filters kept in the URL; first-run, empty, all-done, loading and error states; each card loads and fails on its own; a completed goal is celebrated once (confetti off under Reduce motion); phone order: progress, Next up, the three figures, then **Show …** buttons. | DA-FR-12 to DA-FR-16 | Implemented |
| FR-DSH-06 | Colours mean the same everywhere: blue = in progress/active/contacted; indigo = waiting; orange = **Blocked only**; berry = open obstacle or issue; red = declined; green = completed/resolved; grey = not started; dark slate = paused/archived; each with an icon and a word. | D-25-4, D-25-5, DA-FR-11 | Implemented |
| FR-DSH-07 | The coach's read-only dashboard of a participant uses the same layout without action controls. | D-25-10, DA-FR-15 | Implemented |

**6.27 Management report and saved reports**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-RPT-01 | **Management Report** (Vision Map tab or button): scope **All dreams**, **One vision area** or **One dream** (opened from a dream: that dream); a scope line ("Reporting on **All dreams** · **This month** · as of 13 Dec") with **Change** (scope, period, compare with, **More filters**: priority, owner, goal health, completed goals) and removable filter chips; **Reset filters**. | V18 MR-FR-01 to MR-FR-06, V19 RM-FR-06 to RM-FR-12, V50 FR-50-01 | Implemented |
| FR-RPT-02 | **Summary** in briefing order: **In short** (2–4 sentences, server field, the same as the PDF and deck opening), **What changed** since the last final report, **Needs attention** (up to 10 items, most urgent first, each opens the side drawer) and **Goal health** (Off track: overdue, or a blocked task or critical blocker; At risk: overdue work, an open blocker, or more than 20 points behind schedule; On track; Done — in words, with **What do these mean?**); key numbers (overall progress of active goals, goal health, overdue, blocked, open blockers with main kinds, tasks due in 14 days); **Charts** (folded, remembered): progress by goal, open tasks by priority, tasks by status, blocked items by kind, progress over 12 weeks; goal table with target dates (user's date format), counts and next actions. Phone: one column, cards. | MR-FR-07 to MR-FR-14, RM-FR-01, RM-FR-02, FR-50-02 to FR-50-06, FR-50-14, FR-50-15 | Implemented |
| FR-RPT-03 | **Prepare a report** (the live report has no Export tab): makes a report **in progress** from the current view (last time's sections, file language and comparison), with four steps — **What it covers**, **Your words** (Highlights, Risks and issues, Decisions and support needed, Focus for next period; **Suggest a draft** fills empty ones from the plan; **Draft with AI** reads only the report's figures, goal health and suggested notes), **Check** (**Preview as reader**, makes no link), **Send** (finalise, then download or share); Done/To do per step, any order; **Hide steps** / "Prepare: n of 4 steps done". | V50 FR-50-07 to FR-50-12, RM-FR-26 to RM-FR-31 | Implemented |
| FR-RPT-04 | **Saved reports**: in progress (live figures, editable, autosave "Saved 12:04", **Not saved.** with Try again) → **Finalise** (figures, rows and commentary frozen as a snapshot, verified on read; a **finalise check**: words written, compared with the last final report, previewed as reader; **Finalise anyway**) → final (read-only except rename and archive). **New report from this** starts the next period with commentary carried over and a comparison. Archive/restore; delete only in progress; up to 200 reports per participant. Comparison: headline changes, goal changes, what-changed list, matching rule. | V19 RM-FR-16 to RM-FR-25, RM-FR-32 to RM-FR-37, D-19-1, D-19-2, V51 FR-51-05 to FR-51-13, FR-51-19 | Implemented |
| FR-RPT-05 | **Reports tab**: **series** (reports on the same scope, or made with New report from this; Move to series) as cards with cadence, count, newest state, who can see it, **Continue/Open**; **Trend** over a series' final reports (line and table of progress, goals on track/at risk/off track, overdue and blocked by period, one-sentence summary); **All reports** table (name, period, state, Shared column "Link · 3 view(s)" / "Coach" / "Link and coach" / "Not shared", last change; Columns; filters; search). | V51 FR-51-01 to FR-51-04 | Implemented |
| FR-RPT-06 | **Exports** (finalise first; choosing a file before asks to finalise): **Excel** (`Management_Report_{scope}_{date}.xlsx`: Summary, Report — one row per task with Goals, Steps, Tasks, Blockers / Management Issues, Progress (%), Priority, Due Date, Next Action — and Blockers sheets; print-ready), **PowerPoint** (7–8 editable slides: summary, progress by goal, priorities, blockers, overdue, next actions, decisions/support; shapes not images; optional name on the title; speaker notes), **PDF**; chosen sections; language; native charts; draft watermark; file names keep the report name in any language (Khmer included, `_` for spaces, date at the end); download history; rate-limited (30 per 10 minutes); built with Apache POI on the server, never written to disk; no AI. | MR-FR-15 to MR-FR-31, RM-FR-38 to RM-FR-45, FR-51-16, FR-51-17, MR-NFR-05, MR-NFR-10 | Implemented |
| FR-RPT-07 | **Who can see this**: one sentence, then share links (7, 30 or 90 days; ticked sections only; copied once at creation; Stop at any time; views counted anonymously), **Share with my coach** (ticked sections; coach reads under **Shared reports**, never drafts; stopped by Stop sharing, archiving or leaving the cohort), downloads and history; a report in progress cannot be shared. Share link creation limited to 20 per day. | RM-FR-46 to RM-FR-52, D-19-3, FR-51-14, FR-51-15, RM-NFR-07 | Implemented |
| FR-RPT-08 | **Report reminder**: weekly on a chosen weekday or monthly on the last working day; a notice offers **Prepare this month's report** (copies the latest final report for the new period, compared with it) or **Not this time**; an email that day when mail is set, even with the daily reminder off. | RM-FR-49, FR-50-13 | Implemented |
| FR-RPT-09 | **Privacy**: reports, exports and shared views never include fear or attitude journals, gratitude entries, private conflict notes, inner blockers or partner contact details (allow-list). | MR-NFR-02, RM-NFR-02, D-19-2 | Implemented |

**6.28 Excel import and export**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-XLS-01 | **Export** (Import / Export page, `Export workbook`) creates a new `vision-mapping-export-YYYY-MM-DD.xlsx` from the database (never overwrites the original workbook). Sheets: Dashboard, Vision Areas, Dreams, Goals, Steps, Tasks, Partners, Communication, Reviews, Obstacles, Progress Logs, Instructions, plus Timeline, Helpers, Obstacle Helpers, Streamline and the V66–V69 growth sheets. Tasks and Steps have a read-only **Source** column. | FR-11, CLAUDE.md, TL-FR-49, OH-FR-12, SR-FR-16, FR-45-13, D-42-11, GS-FR-33 | Implemented |
| FR-XLS-02 | Professional formatting: frozen header rows, auto-fit columns, dropdown validation for Status and Priority, formulas for progress where possible, conditional formatting (Overdue red, Completed green, Blocked orange, High/Critical highlighted); the interface style never changes the export. Formula injection is prevented (a cell starting with `=`, `+`, `-`, `@`, tab or CR is written as text). The conflict worksheet private note is never exported. | CLAUDE.md, TR-FR-15, SEC-05-04, BR-43 | Implemented |
| FR-XLS-03 | **Import** (`.xlsx` only; `.xlsm` refused): refuses macro, oversized or unreadable files before anything is written; limits file size (10 MB default), sheets (30) and rows per sheet (5,000); reports a missing required sheet or header row as an error; zip-bomb protection; formulas read as stored values; in one transaction, adds the Vision Area → Dream → Goal → Step → Task hierarchy, then Obstacles, Helpers and Obstacle Helpers, for the current user as new records (existing records never changed; children linked by the sheet ID or by the parent's Code, so hand-typed rows work); a row with invalid data, or whose parent was skipped, is skipped with its reason while the other rows are imported; Partners, Communication, Reviews and Progress Logs are not imported; obstacles needing a root cause or alternatives the workbook lacks are skipped with a message; summary of created records, skipped records and validation errors; rate-limited (10 per 60 minutes). | FR-11, V2 C-1, SEC-05-05, SEC-08-01, SEC-08-02, BL-FR-41, OH-FR-12 | Implemented |
| FR-XLS-04 | **Backup before import**: a snapshot export is saved to `data/backup` (`EXCEL_BACKUP_DIR`) before each import and deleted after 30 days by a daily job; never committed to the repository. | V2 C-7, SEC-04-06 | Implemented |

**Note (difference):** Until 19 Dec 2026, `README.md` and `docs/USER_GUIDE.md` said import "does not yet create
database records". The code (`HierarchyImport.java`, since 12 Jul 2026, V2 item C-1) does create them. Both documents
were corrected on 19 Dec 2026 to describe the import above.

**6.29 AI assistance (platform rules)**

Purpose: in-app coaching with Anthropic Claude that suggests, drafts and checks, while the participant always decides.

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-AI-01 | **Dream Coach** chat on every screen that knows the page; three quick actions per screen; clarifying questions one at a time; streaming answers (first words within 3 seconds); conversations kept until the participant deletes them or the retention period ends. On pages with a page assistant (Plan, Build my plan, Modules, Assessment, Obstacles, Communication, Work Style, Streamline) the launcher opens that assistant instead. | AI-FR-01 to AI-FR-03, AI-FR-25, PB-FR-50, AH-FR-11, AH-NFR-01 | Implemented |
| FR-AI-02 | Every AI draft is a **suggestion** labelled "AI suggestion" with a short "Based on …" reason; nothing is saved until the participant accepts, edits or applies it; thumbs up/down with an optional comment. | AI-FR-04 to AI-FR-06, AH-FR-08, AH-FR-09 | Implemented |
| FR-AI-03 | AI features: goal builder (1–5 SMART goals), plan builder, plan check with **Fix with AI**, stretch goal, smaller step / new date / helper when a step is overdue twice, next best step, resource and partner-profile recommendations (admin-approved list), weekly review draft, personalised reminders, pitch coach role-play and score, outreach drafts, coach weekly summary per participant and cohort summary, AI-detected at-risk signals, coach feedback drafts (coach must edit/approve), admin module text drafts, Khmer translation drafts for admin review. | AI-FR-07 to AI-FR-24, AI-FR-26 | Implemented |
| FR-AI-04 | **Consent**: one AI consent covers dreams, plans and journals (D-2); journals are used only with consent and, for the fear journal in planning, a tick for that request; partner contact details never sent; private logs, inner blockers and check-ins never sent (D-34-12, GS-NFR-03). | D-2, AI-NFR-03, AI-NFR-04, DC-FR-21, BR-34-7 | Implemented |
| FR-AI-05 | **Budget and limits**: hard monthly cap of US$20 for all participants (D-3), daily limit per participant, per-feature limits (15 per plan session, 4 per Get help mode per obstacle per day, Draft all stages needs ≥ US$0.50 left); alerts at 80% and 100% and on spikes. When AI is off, unavailable, over a limit or not consented, every panel still opens with the program's own help and every feature works as a form. | D-3, AI-NFR-15, PB-NFR-03, GA-NFR-02, D-32-8, SEC-09-04, AI-NFR-02 | Implemented |
| FR-AI-06 | **AI settings** (admins): Claude API key (encrypted with `SETTINGS_ENCRYPTION_KEY`; setting or removing it needs a step-up code; `ANTHROPIC_API_KEY` is the fallback), models per area (general, plan building, Streamline suggestions), features on/off per cohort and per page, coach persona, help lines for crisis replies, owner role list, approved resources, per-feature quality (requests, cost, ratings, applied/edited/dismissed). | AI-FR-24, PB-FR-39, SF-FR-04, AH-FR-55 to AH-FR-57, DC-FR-66, SV-FR-07 | Implemented |
| FR-AI-07 | **Safety**: scope guardrails; crisis signs in any text show local and international help lines and alert the participant's coach (D-5); the assistant never diagnoses, labels or gives therapy; prompt-injection resistance (user, imported and partner text sent as data inside clear boundaries; output never treated as instructions); output checked for leaked instructions or other users' data; no invented facts, contacts, statistics or quotes; fair, encouraging tone. | D-5, AI-NFR-08 to AI-NFR-13, SEC-05-07, SEC-05-08, DC-FR-23, AH-NFR-11 | Implemented |
| FR-AI-08 | **Auditability and quality**: usage logged per feature (no answer text stored for Get help); quality test sets before prompt or model changes (20 plan-builder sample dreams; per-page sets; 60-case Get help evaluation); Khmer AI answers reviewed by a Khmer speaker (D-4). | AI-NFR-14, AI-NFR-18, PB-NFR-08, AH-NFR-12, GA-NFR-07, D-4 | Implemented (evaluation runs pending, see Section 12) |

**6.30 Coaching and cohorts**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-COA-01 | **Cohorts** (admins with *Manage cohorts*): name, coach (naming or changing a coach needs a step-up code), join code (long enough not to be guessed within the rate limit, changeable, stops working when the cohort is archived), AI feature switches, archive. Participants join with the code at registration or later on Account (10 attempts per 15 minutes); admins move people between cohorts. | V9 D-7, FR-01, FR-20, SEC-06-03, SV-FR-08 | Implemented |
| FR-COA-02 | **Coach access** (D-6, D-8): a coach may read, never change, the participants of **active** cohorts they coach — dreams, goals, steps, tasks, progress, activity, helpers (not which obstacles), Streamline reviews and results, plan-built-with-guide flag, follow-ups, stories; fear and attitude journals and inner blockers **only when the participant shares their journals**; final reports the participant shares. The server checks this on every coach request; every coach view hides action controls; coach access is security-logged. | D-6, D-8, SEC-01-04, CLAUDE.md rule 14, D-19-3, IB-FR-11 | Implemented |
| FR-COA-03 | **Coach dashboard** and participant page; **coach comments** on exercises, steps and tasks (shown in the participant's record activity and as a Today notice); **at-risk flag** (no activity for 7 days, plus AI-detected risks); coach rating of a pitch; AI weekly summary per participant and cohort summary; crisis alerts. | V9 FR-11, FR-16, FR-17, AI-FR-18 to AI-FR-21 | Implemented |
| FR-COA-04 | Coaches and admins must use two-step sign-in with an authenticator app (FR-AUTH-10). | D-21-2 | Implemented |

**Note (difference):** V8 (1 Nov 2026) dropped cohorts, coach logins, sharing and the coach dashboard ("personal use");
V9 (2 Nov 2026, D-1) brought them back. The current system has coaches and cohorts.

**6.31 Appearance**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-APP-01 | **Appearance** page and header quick menu (sun/moon); every choice applies at once and is saved to the account (follows the user to every device); offline changes apply locally with a notice; **Preview** panel with real components; **Reset to defaults**. Unknown stored values fall back to the default. | FR-18, FR-39, BR-33 | Implemented |
| FR-APP-02 | **Theme presets** (Fluent System default, Fluent Light, Fluent Dark, Ocean, Forest, Slate, Midnight; changing any control shows **Custom**); **Mode** Light/Dark/System (live); **Accent** (twelve colours, each checked for contrast in both modes). | FR-39, FR-46 | Implemented |
| FR-APP-03 | **Background tone**: Neutral, Warm, Cool, Soft, Tinted, Flat; every tone keeps body text ≥ 7:1 and secondary ≥ 4.5:1; disabled while High contrast is on. | FR-40, BR-35, FR-44 | Implemented |
| FR-APP-04 | **Interface style**: **Modern** (default for new accounts; rounded cards, pill navigation, sidebar search, greeting header), **Classic** (square, compact, breadcrumbs; accounts that chose it keep it; accounts that held it without choosing were moved to Modern once), **Liquid Glass** (frosted floating layers only: sidebar, header, menus, pop-ups, tooltips, messages, the Overall progress card; never nested; solid under high contrast, reduced transparency, more contrast or no blur support, with the reason shown), **Tracker** (dense, status-first: lozenge statuses, monospace record codes, grey board columns with white cards, 4 px corners, breadcrumbs, one filled primary button per screen, Inter under System default, no Atlassian/Jira assets). Live mini preview per style; arrow keys switch. | FR-48, V26 IS-FR-01 to IS-FR-11, D-26-1 to D-26-11, V41 TR-FR-01 to TR-FR-17, D-41-1 to D-41-13 | Implemented |
| FR-APP-05 | **Font**: System default (instant) or one of **100 fonts** in five groups (Sans serif, Serif, Display, Handwriting, Monospace) with search and group filter; previews load only for cards in view; a font downloads once when picked, from the app's own origin (works offline); Display and Handwriting change **headings only**; Khmer text always uses Noto Sans Khmer; the quick menu lists System default and the 7 original fonts plus **More fonts…**; backend enum and frontend catalogue are the same set. | FR-42, BR-36, V43 FC-FR-01 to FC-FR-07, D-43-1 to D-43-8, TF-04 | Implemented |
| FR-APP-06 | **Density** (Comfortable, Compact), **Text size** (Small, Medium, Large; scales text without breaking layout), **High contrast** (works with Light or Dark; may change a status colour's lightness, never its hue or meaning), **Reduce motion** (also honours the device setting). | FR-18.4, FR-18.5, FR-39, BR-34, BR-19 | Implemented |
| FR-APP-07 | Status and priority palettes are never user-themable (Completed green, Blocked orange, Critical red). All colours, sizes, spacing, durations and z-indexes come from the shared tokens (`design/tokens.ts`, one style token layer `--style-*`); no hard-coded radius, shadow, surface, blur or border colour in components (enforced by a test). | BR-14, BR-15, BR-37, FR-43, FR-45, FR-47, D-25-6, D-26-2, IS-NFR-02, TR-NFR-02 | Implemented |

**6.32 Navigation and general interaction**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-NAV-01 | **Sidebar** (current, V66): at the top **Dashboard**, **Weekly Review**, **Monthly Review**; then four collapsible groups **Wisdom-based management**, **Super-achiever management**, **Dream conversion system** and **More tools** (holding the earlier pages: Today, Vision Areas, Dreams, Vision Map, Plan checklist, Goals, Steps, Tasks, Obstacles, Helpers, Partners, Communication, Reviews, Streamline, Insights, Assessment, Strengths and Gaps, Work Style, Modules, Journal, …); **Admin** group only with permissions. The group of the current page always stays open; fold state remembered per device; collapsed icon sidebar shows all icons with dividers. | V66 D-66-9, GS-FR-35, V37 SB-FR-01 to SB-FR-08, BR-37-1 to BR-37-4 | Implemented |
| FR-NAV-02 | **Account menu** (name at the bottom of the sidebar): Account, Security, Appearance, Import / Export, Issue Reports, Sign out. **Ask the coach** at the top opens the Dream Coach. | D-37-4, D-37-5 | Implemented |
| FR-NAV-03 | **Command palette** (Ctrl+K / ⌘K): jump to any page or entity, standard accessible combobox; global shortcuts; header titles cover every page; every page reachable before V37 stays reachable. | FR-29.1, FR-29.2, SB-FR-07 | Implemented |
| FR-NAV-04 | **Messages**: short confirmations bottom left (bottom centre on phones) close after 6 seconds; messages with an action (Undo) stay until closed; app-wide notices (offline) as a strip across the top. **Undo via toast** for reversible actions. | FR-29.3, TR-FR-13 | Implemented |
| FR-NAV-05 | **Responsive**: tables become cards and the board a single column on phones; sidebar becomes a drawer; touch targets meet the minimum; no horizontal page scroll from 320/360 px to 2560 px. | FR-28, DA-NFR-05 | Implemented |
| FR-NAV-06 | **Empty states that lead** (each names the next action); guided empty dashboard; quick-add rows; consistent form layout (first field focused, identity → schedule → details). | FR-21.1, FR-21.2, FR-22, FR-48-17 | Implemented |
| FR-NAV-07 | Remembered views (table/board, filters) per page; breadcrumbs in Classic and Tracker. | FR-23.1, FR-23.3, D-26-9 | Implemented |

**Note (difference):** The sidebar was first grouped as Plan / Execute / Support (V2 FR-23.2), then as Home, Plan, Do,
Review, Know yourself, Admin (V37, 29 → 20 links), with a Helpers group (V38) reduced to one link (V38.1). V66 (D-66-9)
regrouped it as described above; the user guide was updated to this layout on 19 Dec 2026.

**6.33 Language and interface text**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-LNG-01 | English and **Khmer** for every page, dialog, menu, status and priority label, chart legend, empty state, error message, email and server text with numbers (placeholders keep Khmer word order); Khmer dates built in (`formatDate`); changing the language reloads the page once. Kept in English on purpose: the user's own data, brand and font names, the word `DELETE`, and partner messages written by the user. | V8 NFR-03, AI-NFR-16, every later BRD's language NFR | Implemented (Khmer drafts await review, Section 12) |
| FR-LNG-02 | No internal requirement codes in user-facing text. | V48 BR-48-04 | Implemented |
| FR-LNG-03 | Admin interface text editing (FR-ADM-12). | V8 FR-20 | Implemented |

**6.34 Issue and improvement reporting**

| ID | Requirement | Source | Status |
| --- | --- | --- | --- |
| FR-ISS-01 | Any user can **Report an issue** (type and title required; severity required for a Bug) and see their own reports; only an Admin sees and triages the full queue and changes status and resolution note; moving a Bug to Resolved needs a resolution note. | FR-38, BR-32 | Implemented |

**6.35 Requirements left out of this document**

Requirements that do not match the current system are not in this document: those never built (for example the
principle repository, timeline picture export, email confirmation at sign-up, the V59–V65 drafts, V33 phases 5–6),
those built only in part (the V69 screens), those removed or rolled back (V71 "One thing" on Today, the create-only
task repeat rule endpoint) and those replaced by a later version (for example older sidebar layouts, the six-stage
Build my plan, the "Add without help" link, the required partner on obstacles). Their source BRDs remain in git
history (commit `7176da6` and earlier, under `docs/`).

**6.36 Consolidated business rules**

The rules below are in force. Earlier numbering is kept in the Source column (V1–V7 used BR-1 to BR-52; V8 restarted
at BR-01 for the method's principles; later BRDs use `BR-<version>-<n>`). Rules already stated in a module above are
referenced, not repeated.

| Rule | Statement | Source |
| --- | --- | --- |
| R-01 | Strict hierarchy: a dream belongs to one vision area, a goal to one dream, a step to one goal, a task to one step. | BR-1, CLAUDE.md rules 1–4, R-01 |
| R-02 | A task needs title, owner, due date, priority and status, on every entry path. | BR-2, BR-16, R-03 |
| R-03 | A Blocked task needs a blocker reason. | BR-3, CLAUDE.md rule 6 |
| R-04 | A complex step needs at least one task before completion. | BR-4, CLAUDE.md rule 7 |
| R-05 | A goal is completed only when its steps/tasks are done or the user confirms an override. | CLAUDE.md rule 8 |
| R-06 | Overdue = due date before today and status not Completed. | BR-5, CLAUDE.md rule 9 |
| R-07 | Progress roll-up and completion suggestions as in FR-PRG-01; completing a task sets 100% and `completedAt`. | BR-6, BR-7, CLAUDE.md rules 10–11 |
| R-08 | Archive, never hard-delete by default; archived records leave active views and calculations. | BR-8, CLAUDE.md rule 12 |
| R-09 | All data is scoped to its owner; another user's record answers 404; coach and admin exceptions only as in FR-COA-02 and FR-ADM-01. | BR-9, CLAUDE.md rules 13–14, D-6, D-23-3 |
| R-10 | Codes per user and type. | BR-10 |
| R-11 | Moonshot flags (goal or dream) never change progress, completion or archive. | BR-11, BR-24 |
| R-12 | Parent target date ≥ latest child date unless TOP_DOWN_FIXED (then a banner). | BR-40 |
| R-13 | Obstacles sit on a step or task (partner conflicts excepted); dreams and goals describe outcomes only. | D-17-1, D-17-2 |
| R-14 | Resolved needs a root cause; Accepted needs three alternatives; Partner-type Resolved needs the four engagement checks. | BR-25, BR-26, BR-51 |
| R-15 | Diagnostic and advisory fields (energy, work style, expectation, criticism triage, contribution nudge, starvation signal, principle resurfacing) never block a save or change a status. | BR-27, BR-31, BR-38, BR-48 to BR-50, BR-52 |
| R-16 | Financial or Technical partners with integrity flags need a risk override note to become Active. | BR-39 |
| R-17 | Moonshot High/Critical dream needs the decision checklist or two Advisor/Mentor partners to go from Idea to Active. | BR-44 |
| R-18 | Cache keys embed the user ID; cache failures never fail a request or skip an access check; every write evicts the owner's cache; only response DTOs are cached. | BR-20 to BR-23, SEC-10-05 |
| R-19 | Colour never alone; keyboard equivalent for every pointer action; motion optional. | BR-17 to BR-19 |
| R-20 | Status and priority colours keep their meaning in every theme; high contrast may change lightness only. | BR-14, BR-34 |
| R-21 | Fonts only from the app's own origin. | BR-36, FC-NFR-01 |
| R-22 | Gaps are covered by someone or something; inner blockers are changed by practising; strengths and gaps never hold back `planReady`. | D-36-7, V8.1 BR-63 |
| R-23 | At most 10 helpers per obstacle; at most 10 active inner blockers; at most 3 habits; at most 3 top tasks a day; at most 10 follow-up actions per source with one open. | BR-38-1, BR-34-3, FR-68, GS-FR-16, FU-FR-05 |
| R-24 | Help status never gates obstacle status; status of sources follows their open follow-up action; nothing is resolved automatically. | BR-38-5, D-42-4, D-44-1 |
| R-25 | A final report is a frozen, verified snapshot; only rename and archive change it. | D-19-1, RM-FR-20 |
| R-26 | Streamline stages run in order; Not-needed and skip reasons ≥ 10 characters; AI suggestions need approval; undo never overwrites later manual changes. | BR-27-3, BR-27-11, BR-32-6 |
| R-27 | Planned week is always a Monday; Tasks done % is empty (not 0) with nothing planned; ticking a task in This week's plan never changes its step or goal. | BR-68-1, BR-68-2, BR-68-7 |
| R-28 | The Next dream step (on the Daily Log) is never one of Today's top 3 and never counts toward the limit of 3. | BR-67-6 |
| R-29 | Growth metrics never show figures from fewer than 10 users or per-user rows; Streamline report hides groups under 5. | BR-67-4, FR-45-05 |
| R-30 | V66–V69 migrations only add tables, columns, enum values and reference rows. | BR-66-1, BR-67-5, BR-68-6, BR-69-5 |
| R-31 | The method's fifteen principles (V8 BR-01 to BR-15: six "break chains", seven "booster engines", two "blast off") guide module content, module order and features; they are content principles, not validations. BR-16 (strengths and gaps) was added in V8.1. | V8 BR-01 to BR-16 |

**6.37 Full functional requirement register, V1 to V70 (current system only)**

The version tables carry over the numbered items of the 75 source BRD files (V1 to V70, including the V67–V69 UX
review) **that match the current system**, so this document can stand alone. Text is copied as written in the source,
with each table column shown as **Column:** value; ‖ separates two places where the same ID was written in one BRD.
An item that a later file repeats word for word (V8.1 repeats V8) is listed once, under its first version. Items that
were never built, are built only in part, were removed or rolled back, or were replaced by a later version are left
out (Section 6.35). **Current status** comes from the version's build record (Section 9) and the checked
differences; items were not re-tested one by one against the code (**Assumption**: an item of a built version is
built unless its own text or a later version says otherwise).

It includes functional requirements, edge cases, user stories and screen rules.

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

**6.38 Full business rule register, V1 to V70 (current system only)**

The version tables carry over the numbered items of the 75 source BRD files (V1 to V70, including the V67–V69 UX
review) **that match the current system**, so this document can stand alone. Text is copied as written in the source,
with each table column shown as **Column:** value; ‖ separates two places where the same ID was written in one BRD.
An item that a later file repeats word for word (V8.1 repeats V8) is listed once, under its first version. Items that
were never built, are built only in part, were removed or rolled back, or were replaced by a later version are left
out (Section 6.35). **Current status** comes from the version's build record (Section 9) and the checked
differences; items were not re-tested one by one against the code (**Assumption**: an item of a built version is
built unless its own text or a later version says otherwise).

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

**6.39 Decision register, V1 to V70 (current system only)**

The version tables carry over the numbered items of the 75 source BRD files (V1 to V70, including the V67–V69 UX
review) **that match the current system**, so this document can stand alone. Text is copied as written in the source,
with each table column shown as **Column:** value; ‖ separates two places where the same ID was written in one BRD.
An item that a later file repeats word for word (V8.1 repeats V8) is listed once, under its first version. Items that
were never built, are built only in part, were removed or rolled back, or were replaced by a later version are left
out (Section 6.35). **Current status** comes from the version's build record (Section 9) and the checked
differences; items were not re-tested one by one against the code (**Assumption**: an item of a built version is
built unless its own text or a later version says otherwise).

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

**Source text: functional detail written without IDs (design, data, API, screens, rules and notes)**

The version rows hold the text of the 75 source BRD files that is not part of a numbered item and that matches the current system; text about features left out of this document is not copied (Section 6.35). Text is as written; table rows are shown as **Column:** value and separate paragraphs or rows are split by line breaks. `[code]` marks a code block or text diagram, with ⏎ for its line breaks. Where this text disagrees with the current system, Sections 6.1 to 6.36 and the status columns of the registers describe the system as it is now.

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

## 7. Non-Functional Requirements

Non-functional requirements apply to the whole system unless a row names a feature. IDs are consolidated (`NFR-<area>-<nn>`)
with their sources.

**7.1 Security (OWASP Top 10:2025, ASVS 5.0 Level 2)**

| ID | Requirement and expected behaviour | Source |
| --- | --- | --- |
| NFR-SEC-01 | **Access control**: ownership is checked on the server for every read and write; another user's record answers 404; admin and coach rights are enforced by method-level security (`@PreAuthorize` with permission constants) and by service checks (never only the annotation); mass assignment is prevented (request DTOs carry only fields the user may set; nobody can change their own role, status, cohort coach or user ID); an automated sweep (`AccessControlSweepTests`) tries every protected endpoint with no token, another user's ID and a lower role. | SEC-01-01 to SEC-01-08, D-33-15, BR-33-2, CS-NFR-04, CS-NFR-06 |
| NFR-SEC-02 | **No SSRF**: outbound calls only to fixed hosts (Claude API, Google, the configured mail server); user links allow only `https:` (and `http:` where agreed), never `javascript:` or `data:`. | SEC-01-09, SEC-01-10 |
| NFR-SEC-03 | **Configuration**: Content-Security-Policy (scripts only from the app's origin, connects only to the API, no inline scripts, no framing); HSTS, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`; production refuses to start unless `JWT_SECRET`, `SETTINGS_ENCRYPTION_KEY` (≥ 32 characters, different from `JWT_SECRET`) and the database password are set; CORS lists only the production frontend; no stack traces, H2 console, devtools or debug endpoints in production; Swagger off in production unless `SWAGGER_ENABLED=true`; container runs as non-root; explicit upload limit (10 MB file, 11 MB request; larger answers 413). | SEC-02-01 to SEC-02-08, README |
| NFR-SEC-04 | **Supply chain**: every build scans Maven and npm dependencies (Critical/High fails unless accepted with a reason and an expiry in `.trivyignore.yaml`); `npm ci` with the lock file; pinned versions; monthly review (Critical fixes within 7 days, High within 30); SBOM (CycloneDX) per release; pinned base images rebuilt monthly; repository and deploy access with two-factor authentication; deploys only from protected `main` through CI after tests and scans. | SEC-03-01 to SEC-03-07, SEC-08-03 |
| NFR-SEC-05 | **Cryptography**: HTTPS only (TLS 1.2+); BCrypt cost ≥ 12 (`BCRYPT_COST`, production refuses less; older hashes upgraded at next sign-in); every token from `SecureRandom`, ≥ 128 bits, stored only as a hash; separate HMAC secrets for step-up and two-factor codes (`STEP_UP_SECRET`, `TWO_FACTOR_SECRET`); the Claude key and TOTP secrets encrypted at rest; documented secret rotation with `*_PREVIOUS` variables. | SEC-04-01 to SEC-04-05, TF-NFR-01, ASVS F-08 |
| NFR-SEC-06 | **Injection**: parameterised queries only; user, imported and AI text shown as plain text (no raw HTML; Markdown without raw HTML or unsafe links); Excel formula injection blocked; Excel import never evaluates formulas or macros; email content escaped (no header injection); prompt injection handled as data inside clear boundaries; validation of every DTO with server-side maximum lengths. | SEC-05-01 to SEC-05-09 |
| NFR-SEC-07 | **Insecure design**: threat model for sign-in and recovery, coach access, share links, Excel import, Claude, two-step sign-in and user/role management (`docs/THREAT_MODEL.md`); rate limits for sign-in, registration, reset, join codes (10 per 15 min), share links (30 per minute per network), Excel import (10 per 60 min), Google sign-in (60 per 15 min), two-factor checks (30 per 15 min per network; 5 email codes per hour per account), step-up codes (5 per hour), report exports (30 per 10 min), user management (30 per 10 min); every BRD's acceptance criteria include at least one abuse case. | SEC-06-01 to SEC-06-06, TF-FR-46, README |
| NFR-SEC-08 | **Authentication**: as FR-AUTH-01 to FR-AUTH-11; JWT check validates signature, expiry, issuer and algorithm and rejects `alg: none` or no expiry; messages never reveal whether an email is registered; disabled accounts refused even with older tokens. | SEC-07-01 to SEC-07-09 |
| NFR-SEC-09 | **Integrity**: Excel import refuses unsafe files before writing and runs in one transaction (invalid rows are skipped with a reason, not half-written); no polymorphic JSON deserialisation; self-hosted or SRI-protected third-party scripts and fonts; admin changes audited. | SEC-08-01 to SEC-08-06 |
| NFR-SEC-10 | **Logging and alerting**: security event log as FR-ADM-11; application logs strip personal data where not needed; written incident response plan (who is contacted, revoke sessions, rotate secrets, tell users and the DPO within the legal limit). | SEC-09-01 to SEC-09-07 |
| NFR-SEC-11 | **Exceptional conditions**: security checks fail closed (database or cache errors refuse the request); error answers carry a safe message and a reference ID only (`ProblemDetail`, including 401/403 from the security chain and errors from file endpoints); multi-record writes (imports, cascades, deletion, recalculation) run in one transaction; timeouts on every outside call (mail 10 s, database connect 5 s and query 30 s, Claude and Google 5 s); Redis failure only slows the app. | SEC-10-01 to SEC-10-06, BR-33-3, BR-33-5 |
| NFR-SEC-12 | Step-up codes, challenges and windows are never stored or logged in clear, are deleted with the account and are not in the data export; only server-side checks count. | SV-NFR-01 to SV-NFR-03, SV-NFR-07 |
| NFR-SEC-13 | User and role management answers never contain plan data, password hashes, two-step secrets or recovery codes; the frontend only hides, the server decides (deny by default). | UM-NFR-03, UM-NFR-04 |
| NFR-SEC-14 | Security changes add no more than 50 ms to the median API response time and every security setting is configurable by environment variable. | SEC-NFR-01, SEC-NFR-02 |

**7.2 Privacy and data protection**

| ID | Requirement | Source |
| --- | --- | --- |
| NFR-PRV-01 | Journals (fear, criticism, attitude), inner blockers and check-ins are private by default; a coach sees them read-only only when the participant shares journals; admins never see plan data. | D-8, D-34-11, D-23-3 |
| NFR-PRV-02 | V66–V69 private logs (reflections, beliefs, conflicts, setbacks, criticism, character, relationships, passion, chain actions, action-step notes, gap sources, stage history) are owner only: no coach, no AI. | GS-NFR-03, GW-NFR-05, GM-NFR-02, DC-NFR-02 |
| NFR-PRV-03 | Exports and shared views follow an allow-list that excludes journals, gratitude, private conflict notes, inner blockers and partner contact details. | MR-NFR-02, RM-NFR-02 |
| NFR-PRV-04 | AI data minimisation: each request sends only what the feature needs; no partner names (Streamline) or contact details; no training on user data; data residency and retention per AI-NFR-06 (specific provider terms `[TBC – not found in source documents]`). | AI-NFR-04 to AI-NFR-06, SA-NFR-01 |
| NFR-PRV-05 | Account export and deletion cover every user table, including all tables added from V8 to V69. | GA-FR-32, TF-FR-42, IB-FR-12, GS-NFR-07, GM-NFR-04, DC-NFR-05 |
| NFR-PRV-06 | Retention: security events ≥ 12 months (default 365 days); plan-builder drafts 14 days; Excel backups 30 days; expired OAuth attempts and hand-offs deleted daily; saved Streamline suggestions deleted 90 days after review completion; reset links 30 minutes; step-up codes 10 minutes; invitation links 7 days. | SEC-09-03, PB-FR-30, SEC-04-06, GA-FR-31, SF-FR-03 |
| NFR-PRV-07 | Growth metrics and the Streamline report show only anonymous aggregates (floors of 10 and 5 users). | BR-67-4, FR-45-05 |

**7.3 Performance and capacity**

| ID | Requirement | Source |
| --- | --- | --- |
| NFR-PER-01 | AI: plan-builder stage suggestions within 30 seconds with progress shown at once; assistant first words within 3 seconds (streamed); Get help answers within 8 seconds for 95% of calls. | PB-NFR-01, PB-NFR-11, AH-NFR-01, GA-NFR-01 |
| NFR-PER-02 | Two-step second step answers within 300 ms; step-up and email sign-in codes sent within 2 seconds when mail works. | TF-NFR-07, SV-NFR-04 |
| NFR-PER-03 | Users list under 500 ms for 5,000 accounts; permission check under 5 ms per request. | UM-NFR-01, UM-NFR-02 |
| NFR-PER-04 | On the 50-step / 500-task test plan: Streamline review loads under 1.5 s; blocker analysis rule half under 1 s; a 50-action batch and its undo each under 5 s; a paged list of 200 rows under 300 ms p95; record detail drawer opens under 300 ms p95 on a board of 200 tasks. | SR-NFR-03, BA-NFR-02, SF-NFR-03, CS-NFR-03, TR-NFR-08 |
| NFR-PER-05 | Daily Log, Dashboard, Today and This week's plan (200 tasks) load under 2 s on a 4G profile; Growth metrics under 5 s for 10,000 users (may be cached for one day). | GS-NFR-01, GW-NFR-01, GW-NFR-02, GM-NFR-01, DC-NFR-01 |
| NFR-PER-06 | Dashboard first contentful paint no slower than before V25 (charts below the fold load lazily); smooth scrolling (frames under 16 ms p95 on a mid-range phone); at most 4 blurred layers on screen; Tracker adds ≤ 4 KB gzipped CSS and no web font download; a user on System default downloads no font file. | DA-NFR-04, IS-NFR-03, IS-NFR-04, TR-NFR-05, FC-NFR-02 |
| NFR-PER-07 | No N+1 queries for follow-up sources on task, step and obstacle lists. | FU-NFR-01 |
| NFR-PER-08 | Optional Redis cache for the dashboard and read paths (per-user keys); the system runs uncached when `CACHE_TYPE`/`REDIS_URL` are unset. | FR-30, BR-20 to BR-23 |
| NFR-PER-09 | Runs within the Render plan (512 MB, 0.5 CPU); the production image starts in about 30 s and uses about 400 MB (measured 2 Nov 2026). | SEC-NFR-05, V8 CHANGELOG |
| NFR-PER-10 | Report snapshots ≤ 5 MB compressed; workbooks over 10,000 rows are limited. | RM-NFR-06, MR-NFR-05 |

**7.4 Availability, reliability and operations**

| ID | Requirement | Source |
| --- | --- | --- |
| NFR-OPS-01 | Deployed on Render from `render.yaml`: backend (Docker, `prod` profile, `PORT`), static frontend (`VITE_API_BASE_URL` baked in at build), managed PostgreSQL, Redis (Key Value); a service deploys only when its folder changed and CI passed. All environment-specific values come from environment variables (README table). | README, render.yaml |
| NFR-OPS-02 | Every feature works when the Claude API, mail or Redis is unavailable, with clear fallbacks; scheduled jobs (reminders, repeat rules, backups clean-up, 90-day Streamline snapshots, OAuth clean-up) are idempotent and safe to run twice. | AI-NFR-02, SR-NFR-04, FR-45-02 |
| NFR-OPS-03 | Health check `GET /api/health` (unversioned, public). | CLAUDE.md, V33 |
| NFR-OPS-04 | Feature switches: `STEP_UP_ENABLED`, `TWO_FACTOR_ENABLED`, Google on/off by configuration; turning a security feature off is logged at start-up. | SV-NFR-09, TF-NFR-11 |
| NFR-OPS-05 | Availability target and recovery objectives (RTO/RPO) | `[TBC – not found in source documents]` (V8 NFR-06 "Availability" named, value not found) |

**7.5 Accessibility and usability**

| ID | Requirement | Source |
| --- | --- | --- |
| NFR-ACC-01 | WCAG 2.2 AA in every interface style, mode, accent, tone and high-contrast combination: text 4.5:1, large text and non-text 3:1; status colours pass a colour-blind check (work statuses ≥ 8 ΔE apart). | FR-26, DA-NFR-01, DA-NFR-02, IS-NFR-01, TR-NFR-01 |
| NFR-ACC-02 | Every control works by keyboard and screen reader, with a visible label and focus; dialogs trap focus and close with Escape; charts have a table view and an `aria-label` summary; live regions announce toasts, board moves and bulk results; 1–10 and 1–5 scales are labelled button groups; text readable at 200% size without horizontal scroll. | FR-26, UX-07, GS-NFR-04, TR-NFR-09, SF-NFR-04 |
| NFR-ACC-03 | No colour-only state; reduced motion honoured everywhere; no information conveyed only by motion. | BR-17, BR-19, DA-NFR-03 |
| NFR-ACC-04 | Responsive from 320/360 px to 2560 px with no horizontal page scroll; touch targets at least 44 × 44 px on key actions; Khmer never clips (checked by Playwright snapshots at 360 px and 1280 px). | DA-NFR-05, DA-NFR-06, IS-NFR-05, TR-NFR-04 |
| NFR-ACC-05 | Usability: the daily check-in takes three taps on a phone; Plan my day under one minute; a to-do captured from Today under 20 seconds; Close the day under two minutes. UX BRDs V46–V58 require a five-user usability test before and after each change. | V8 NFR-01, BR-55-09, BR-55-10, BR-52-13, BR-46-03 … BR-58-03 |
| NFR-ACC-06 | Screen rules UX-01 to UX-07: optional fields are empty by default; one-tap changes with Undo; errors next to their cause with what to do next; dates and times in the user's format and time zone ("2 h 15 min"); empty states that lead; verb-first labels; access as NFR-ACC-02. | V67 §5.3 UX-01 to UX-07 |

**7.6 Language, content and tone**

| ID | Requirement | Source |
| --- | --- | --- |
| NFR-LNG-01 | All new interface text has English and Khmer; Khmer first drafts are listed per version in `docs/km-review-v*.csv` for a Khmer speaker; Khmer AI answers are reviewed (D-4); interface emails stay in English where stated (V20–V24). | NFR-03, AI-NFR-16, D-4, SA-NFR-04 |
| NFR-LNG-02 | Original wording only: no copyrighted text, named proprietary frameworks or scripture beyond the public-domain World English Bible; content pending the content advisor's review is marked as placeholder wording. | NFR-10, AI-NFR-11, BL-NFR-05, IB-NFR-01, D-66-2, D-69-3 |
| NFR-LNG-03 | Encouraging, respectful tone; no diagnosis or labels; plain words; one-line help for persuasion and problem-solving terms. | NFR-11, AI-NFR-12, D-34-13, NFR-65-03, BR-48-09 |

**7.7 Maintainability, code quality and API standards**

| ID | Requirement | Source |
| --- | --- | --- |
| NFR-MNT-01 | Layering: controllers only handle HTTP; services hold business logic; repositories handle data; DTOs only in the API (no JPA entities); global exception handler; database migrations (Flyway); soft delete by default. | CLAUDE.md Backend Design Rules |
| NFR-MNT-02 | Effective Java guard rails (`EffectiveJavaRulesTest`, `RecordCopiesTest`, run every build): no public status setters on core entities (named lifecycle methods), injected `Clock` (no direct system clock), no public method returns `null` (use `Optional` or empty), `@NonNullApi` packages, defensive copies in records, builders for large response records, enums with `fromLabel`, `-Xlint:all` with warnings failing the build. | V13 EJ-FR-01 to EJ-FR-32, EJ-NFR-01 to EJ-NFR-07 |
| NFR-MNT-03 | REST controller standard (`ControllerRulesTest`): `/api/v1` paths (`ApiPaths.V1`; old `/api` paths forwarded by `LegacyApiPathFilter` with `Deprecation` and `Sunset` headers and the same security), explicit `produces`/`consumes`, `ResponseEntity<T>` everywhere, `201` with location, no bare primitives, `@Validated`/`@Valid`/`@Positive` path ids, `PagedResponse<T>` with whitelisted sort, bounded lists answer 422 above their maximum, thin controllers, `@RequiresStepUp`, `ProblemDetail` errors, constructor injection, `@PreAuthorize`, OpenAPI annotations. Ratchet lists only shrink. | V33 D-33-1 to D-33-18 (not the D-33-5 controller split), CS-FR-01 to CS-FR-17, BR-33-1 to BR-33-8 (phases 1–4) |
| NFR-MNT-04 | Large frontend files are split (for example the timeline, so no file is over 800 lines); design tokens in one source; no hard-coded style values. | FR-49-17, D-25-6, D-26-2 |
| NFR-MNT-05 | Stack limits: no new runtime dependency without review (V18, V19 file exports use existing libraries; V21 adds no backend library; V33 uses plain JUnit). | MR-NFR-08, RM-NFR-10, D-21-6, CS-NFR-02, TL-NFR-07 |

**7.8 Testing and quality gates**

| ID | Requirement | Source |
| --- | --- | --- |
| NFR-TST-01 | Coverage minimums enforced in CI and never lowered without product owner approval: backend lines ≥ 94%, branches ≥ 75% (`mvn verify`, JaCoCo); frontend lines 85%, statements 84%, branches 78%, functions 78% (Vitest); SonarQube Cloud new-code gate ≥ 80%. Frontend tests run with `--testTimeout=20000` and are sharded in CI. | V12 COV-FR-01 to COV-FR-06, README |
| NFR-TST-02 | Tests check behaviour users care about, find elements by role and label, make no outside calls (Claude, Google and mail stubbed; a local Claude stub server), are not flaky (no fixed sleeps), cover both languages, and keep every security test. | COV-NFR-01 to COV-NFR-08 |
| NFR-TST-03 | Every feature has backend tests for ownership (404 for another user), validation (400), no token (401) and its rules, and frontend tests for each entry point and state; browser tests (`npm run test:e2e`, Playwright with axe) check main flows and accessibility in desktop, dark and phone widths. | AC sections of each BRD, V8 e2e |
| NFR-TST-04 | AI quality sets: 20 plan-builder sample dreams (10 English, 5 Khmer, 5 deliberately vague) run against the real API before prompt or model changes; per-page assistant sets; the 60-case Get help evaluation. | PB-NFR-08, AH-NFR-12, GA-NFR-07 |

**7.9 Cost**

| ID | Requirement | Source |
| --- | --- | --- |
| NFR-CST-01 | Total AI cost ≤ US$20 per month (hard cap); a finished guided plan costs ≤ US$0.10 on average; an assistant answer ≤ US$0.01 on average; free rule-based help wherever possible. | D-3, DC-NFR-03, PB-NFR-02, AH-NFR-02, AH-NFR-03 |
| NFR-CST-02 | Hosting and staffing budget | `[TBC – not found in source documents]` |

**7.10 Full non-functional requirement register, V1 to V70 (current system only)**

The version tables carry over the numbered items of the 75 source BRD files (V1 to V70, including the V67–V69 UX
review) **that match the current system**, so this document can stand alone. Text is copied as written in the source,
with each table column shown as **Column:** value; ‖ separates two places where the same ID was written in one BRD.
An item that a later file repeats word for word (V8.1 repeats V8) is listed once, under its first version. Items that
were never built, are built only in part, were removed or rolled back, or were replaced by a later version are left
out (Section 6.35). **Current status** comes from the version's build record (Section 9) and the checked
differences; items were not re-tested one by one against the code (**Assumption**: an item of a built version is
built unless its own text or a later version says otherwise).

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

**Source text: non-functional, security and privacy notes written without IDs**

The version rows hold the text of the 75 source BRD files that is not part of a numbered item and that matches the current system; text about features left out of this document is not copied (Section 6.35). Text is as written; table rows are shown as **Column:** value and separate paragraphs or rows are split by line breaks. `[code]` marks a code block or text diagram, with ⏎ for its line breaks. Where this text disagrees with the current system, Sections 6.1 to 6.36 and the status columns of the registers describe the system as it is now.

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

## 8. User Acceptance Criteria

The product is acceptable for launch when a user can do each action below, as checked by the UAT scripts in `docs/`
(`UAT_V18.md` … `UAT_V66.md`, `UAT_STREAMLINE.md`), the usability test plans (`UX_TEST_*.md`) and the automated tests.
Each criterion includes, where the source BRD requires it, at least one abuse case (SEC-06-04).

**8.1 Core method (CLAUDE.md acceptance criteria)**

| No. | Acceptance criterion | Source | Current state |
| --- | --- | --- | --- |
| UAC-01 | A user can register and sign in; a wrong password, a disabled account and another person's token are refused. | CLAUDE.md AC 1, SEC-01-05 | Built; automated tests pass |
| UAC-02 | A user can create Vision Areas (with the guided wizard or the flat form). | AC 2, FR-33 | Built |
| UAC-03 | A user can create dreams under a vision area; a dream without "why it matters" is refused; a vague dream shows coaching questions. | AC 3, GS-FR-03 | Built |
| UAC-04 | A user can convert a dream into goals, goals into ordered steps, and complex steps into tasks (by pages, the Tree or Build my plan). | AC 4–6 | Built |
| UAC-05 | A user can assign a task's owner, status, priority, due date and progress; a task without one of the required fields cannot be saved by any path; Blocked without a reason is refused. | AC 7, BR-2, BR-3, BR-16 | Built |
| UAC-06 | Progress rolls up from tasks to steps, goals and dreams; a manual/custom value is clearly marked. | AC 8, BR-6 | Built |
| UAC-07 | Overdue and blocked tasks are identified on the board, Today, Dashboard, Tree and Timeline. | AC 9 | Built |
| UAC-08 | A user can add partners and link them to dreams, goals, steps or tasks. | AC 10 | Built |
| UAC-09 | A user can generate a partner communication message in the CLAUDE.md format and send it (copy, email or I sent it). | AC 11, FR-48-10 to FR-48-12 | Built |
| UAC-10 | A user can perform daily, weekly, monthly and quarterly reviews. | AC 12 | Built |
| UAC-11 | A user can view the dashboard summary. | AC 13 | Built |
| UAC-12 | A user can import an Excel workbook (structure validated, records created, summary shown, backup made, original never overwritten) and export the full workbook. | AC 14–15 | Built |
| UAC-13 | Backend compile and tests pass with coverage ≥ 94% lines / 75% branches; frontend build and tests pass with the thresholds. | AC 16–17, NFR-TST-01 | Passing on `main` per CHANGELOG (V66: backend line 95.0%, branch 77.3%; 2,179 frontend tests) |
| UAC-14 | README explains how to run and use the system. | AC 18 | Built; README corrected 19 Dec 2026 (Section 6.28 note) |
| UAC-15 | One user cannot read or change another user's record (404), including through caches, exports, shared links and AI context (abuse case). | Rule 13, SEC-01-08, BR-20 | Built; `AccessControlSweepTests` |

**8.2 Feature acceptance criteria**

| No. | Acceptance criterion | Source | Current state |
| --- | --- | --- | --- |
| UAC-16 | Build my plan: a participant builds a plan for one dream through the seven steps, sees problems only for stages reached, cannot add a plan with a Must fail (the server also refuses), adds everything in one action, and can undo it; a draft survives leaving and returning within 14 days on another device. | V11, V31, V53 | Built; UAT_V53 to UAT_V58 pending |
| UAC-17 | AI: with consent, suggestions arrive labelled with a reason and change nothing until approved; without consent, over budget or with AI off, every stage works as a form; crisis words show help lines and alert the coach (abuse: a prompt-injection text in a dream is treated as data). | V9, V11, V15, V40 | Built; live quality runs pending |
| UAC-18 | Tree: find by title or code, quick filters, fold, select and archive several rows, add by paste, edit in the drawer, keyboard use. | V29, V47 | Built; UAT_V47 pending |
| UAC-19 | Timeline: see when items happen, explain any bar, list and fix date problems with Undo, move dates by drag or keyboard (all or nothing), phone agenda. | V16, V49 | Built; UAT_V49 pending |
| UAC-20 | Today: see the day in the fixed order, finish an item with Undo, move it, mark it blocked (obstacle recorded, Get help opens), plan the day with up to 3 focus items, see the day load, add to today, close the day (creates a Daily review). | V52, V55 | Built; UAT_V52, UAT_V55 pending |
| UAC-21 | Getting unstuck: add an obstacle on a step or task (refused on a dream or goal), get help in four steps, link up to 10 helpers, write and send a message, see follow-ups due, add a follow-up task, be asked whether the obstacle is resolved (never resolved automatically). | V17, V38–V44, V48, V70 | Built; UAT_V38 to UAT_V48 pending; V70 UAT pending |
| UAC-22 | Streamline: run the five stages in order, cut with Undo and Restore, apply and undo AI batches, finish with a summary, see 90-day results; a coach reads but cannot change. | V27, V30, V32, V45, V46 | Built; UAT_STREAMLINE pending |
| UAC-23 | Reports: read the Management Report as a briefing, prepare a report in four steps, finalise (figures frozen), export Excel/PowerPoint/PDF, share by link (copied once, expiring) or with the coach, see series and trend; private data never appears (abuse: a share link after Stop or expiry does not open). | V18, V19, V50, V51 | Built; UAT_V18, UAT_V19, UAT_V50, UAT_V51 pending |
| UAC-24 | Security: step-up code required for each protected action (wrong code 5 times ends it; codes single use); two-step sign-in with authenticator, email or recovery codes; admins and coaches forced after 14 days; Google sign-in links only after the password is confirmed (abuse: a Google account with the same email cannot take over a password account). | V14, V20, V21 | Built; UAT_V20, UAT_V21 pending; F-02 to F-04 and Q-09 sign-off pending |
| UAC-25 | Administration: admins manage users and roles with reasons and codes, cannot lock themselves out or escalate, cannot see plan text; security access switches never leave anyone without a way to sign in. | V23, V24 | Built; UAT_V23, UAT_V24 pending |
| UAC-26 | Appearance: every theme, tone, style (Modern, Classic, Liquid Glass, Tracker) and font keeps text readable and status meaning; choices follow the user to every device. | V25, V26, V41, V43 | Built; snapshot approval and UAT pending |
| UAC-27 | Self-knowledge: take the quick and full chain checks and the profile assessment, record inner blockers with practices and habits, record strengths and gaps with one cover per important gap, move old weaknesses to inner blockers. | V8, V8.1, V34, V36, V66 | Built; UAT_V34, UAT_V36, UAT_V66 pending |
| UAC-28 | Personal growth: complete a Daily Log day in the five-step routine, keep a streak, score top 3 tasks and see task diligence %, use private logs (never seen by coach or AI), read weekly and monthly summaries, set reminders at a chosen hour. | V66, V67, V68 | Built; UAT_V66 pending; content and Khmer review pending |
| UAC-30 | Khmer: every page works in Khmer at phone width with no clipping and no English left except the stated exceptions. | V8 NFR-03, e2e khmer | Built; Khmer review of drafts pending for most versions |
| UAC-31 | Coach: a coach sees only active cohorts' participants, read-only, journals only when shared; a coach of another cohort gets 404 (abuse case). | D-6, SEC-01-04 | Built |

**Note (difference):** V1 acceptance status listed Excel import as partial; the import has created records since
12 Jul 2026 (V2 C-1).

**8.3 Full acceptance criteria register, V1 to V70 (current system only)**

The version tables carry over the numbered items of the 75 source BRD files (V1 to V70, including the V67–V69 UX
review) **that match the current system**, so this document can stand alone. Text is copied as written in the source,
with each table column shown as **Column:** value; ‖ separates two places where the same ID was written in one BRD.
An item that a later file repeats word for word (V8.1 repeats V8) is listed once, under its first version. Items that
were never built, are built only in part, were removed or rolled back, or were replaced by a later version are left
out (Section 6.35). **Current status** comes from the version's build record (Section 9) and the checked
differences; items were not re-tested one by one against the code (**Assumption**: an item of a built version is
built unless its own text or a later version says otherwise).

The UAT scripts (`docs/UAT_V*.md`) hold the step-by-step checks; "UAT result not recorded" means no signed result was found.

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

**Source text: acceptance and test notes written without IDs**

The version rows hold the text of the 75 source BRD files that is not part of a numbered item and that matches the current system; text about features left out of this document is not copied (Section 6.35). Text is as written; table rows are shown as **Column:** value and separate paragraphs or rows are split by line breaks. `[code]` marks a code block or text diagram, with ⏎ for its line breaks. Where this text disagrees with the current system, Sections 6.1 to 6.36 and the status columns of the registers describe the system as it is now.

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

## 9. Project Timeline and Deliverables

### Project Timeline

The project was built in short, versioned phases. Each phase is one BRD version: the BRD was written, then built and
pushed to `main` (Render deploys from `main`). The table is the **version history** of this document: one row per BRD
version built into the current system, from V1 to the final one (versions not in the system are left out, see
6.35), with what each version added (A), modified (M), removed (R) or deferred (D). Start
Date is the BRD's own date, or the first build date when building started earlier (V1: the first commit); End Date is the date the build was pushed (from the BRD status
lines, `docs/CHANGELOG.md` and git history). Duration counts calendar days including both ends. All dates are 2026
unless shown. The author of every BRD is recorded as "BA"; the build was done by the development team with Claude Code.
Individual names are `[TBC – not found in source documents]`.

| S. No. | Phase | Task Name | Task Description | Start Date | End Date | Duration | Owner |
|---|---|---|---|---|---|---|---|
| 1 | V1.0.0 | Baseline: the method's execution structure | A: FR-1 to FR-13 — sign-in and account, Vision Areas, Dreams, Goals, Steps, Tasks and Tasks board, Partners, Communication builder, Reviews, Obstacles, Excel import/export, Dashboard, archive lifecycle; BR-1 to BR-10. D: Excel import that creates records (validation only in V1). | 2026-07-05 | 2026-07-11 | 7 days | BA / Dev team |
| 2 | V2.0.0 | Accelerated achievement engine and experience | A: FR-14 moonshot goals, FR-15 partner recruitment portal, FR-16 diligence check-up, FR-17 persuasive communication, FR-18 theme settings, FR-19 experience baseline, FR-20 design-system foundations, FR-21 onboarding and dream coaching wizard, FR-22 low-friction entry, FR-23 navigation, FR-24 Vision Map as workspace, FR-25 attention and next action, FR-26 accessibility, FR-27 visual refresh, FR-28 mobile, FR-29 command palette and delight, FR-30 Redis cache, FR-31 moonshot dreams. M: Excel import now persists (C-1), archive safety, field completeness. D: C-3 read-model caches. | 2026-07-11 | 2026-07-21 | 11 days | BA / Dev team |
| 3 | V3.0.0 | Creative persistence and area vision | A: FR-32 obstacle root cause and three alternatives before Accepted; FR-33 vision statement and setup wizard per area; BR-25, BR-26. R: three of the four areas of the earlier "3.0.0 roadmap" draft (already built in V2). | 2026-07-21 | 2026-07-21 | 1 day | BA / Dev team |
| 4 | V4.0.0 | The integrated life and appearance | A: FR-34 energy and asset portfolio, FR-35 cross-pollination, FR-36 insight library, FR-37 life-optimisation signals, FR-38 issue reporting, FR-39 appearance, FR-40 background tone, FR-42 font family, FR-43 semantic palette; FR-44 to FR-48 shipped after the BRD (recorded in V5). D: the "Deferred Platform Track". | 2026-07-25 | 2026-08-01 | 8 days | BA / Dev team |
| 5 | V5.0.0 | Partner fit, dates and prudence | A: FR-49 work-style profile and partner complementarity, FR-50 partner integrity vetting, FR-51 bottom-up date cascade, FR-52 extended persuasion, FR-53 diligence matrix, FR-54 conflict and feedback worksheet, FR-55 decision prudence checklist. M: numbering corrected (FR-44 to FR-48 already used). | 2026-09-13 | 2026-09-14 | 2 days | BA / Dev team |
| 6 | V6.0.0 | Dream listing method | A: FR-56 dream picture, FR-57 letter priority within an area, FR-58 starter vision area suggestions. | 2026-09-14 | 2026-09-14 | 1 day | BA / Dev team |
| 7 | V7.0.0 | Character, conflict and criticism | A: FR-59 gratitude and contribution log, FR-60 criticism triage, FR-61 expectation diagnosis, FR-62 conflict engagement checklist. D: FR-63 principle repository (never built; left out, see 6.35). | 2026-09-14 | 2026-09-16 | 3 days | BA / Dev team |
| 8 | V8.0.0 | Simple Steps to Impossible Dreams approach | A: six chains assessment, eight modules, booster engines, fear and attitude journals, Plan checklist (planReady), pitch and outreach, Insights, Khmer. R (later reversed by V9): cohorts, coach logins, sharing and coach dashboard ("personal use"). | 2026-11-01 | 2026-11-02 | 2 days | BA / Dev team |
| 9 | V8.1.0 | Strengths and gaps | A: Strengths and Gaps profile (BR-16 / V8.1 BR-63: gaps never hold back planReady). Start date: **Assumption** (day after V8). | 2026-11-02 | 2026-11-09 | 8 days | BA / Dev team |
| 10 | V9.0.0 | Dream conversion program with Claude AI | A: cohorts and coaches back (D-1), read-only coach access (D-6, D-8), join codes (D-7), AI consent (D-2), US$20 monthly cap (D-3), Khmer AI review (D-4), crisis rule (D-5); Dream Coach, AI goal and plan builders, AI daily help, coach co-pilot, admin AI tools (AI-FR-01 to AI-FR-26). M: V8's personal-use removals reversed. | 2026-11-02 | 2026-11-03 | 2 days | BA / Dev team |
| 11 | V10.0.0 | Security hardening to OWASP Top 10 | A: SEC-01 to SEC-10 (access control, configuration, supply chain, cryptography, injection, insecure design, authentication, integrity, logging, exceptional conditions); security event log; refresh tokens. Close-out finished with V21. | 2026-11-06 | 2026-11-22 | 17 days | BA / Dev team |
| 12 | V11.0.0 | AI plan builder improvements | A: Build my plan guided stages, draft saved on the server for 14 days, draft check (Must/Should/Could), capacity and quality checks, plan assistant, session limit (15 calls). | 2026-11-06 | 2026-11-07 | 2 days | BA / Dev team |
| 13 | V12.0.0 | Test coverage to 80% | A: COV-FR-01 to COV-FR-06 — coverage guard rails, core method tests, page tests; CI thresholds (later raised to backend 94% / 75%). | 2026-11-07 | 2026-11-08 | 2 days | BA / Dev team |
| 14 | V13.0.0 | Java code quality (Effective Java) | A: EJ-FR-01 to EJ-FR-32 — named lifecycle methods, injected Clock, no null returns, defensive copies, builders, `-Xlint:all`; guard-rail tests. | 2026-11-08 | 2026-11-08 | 1 day | BA / Dev team |
| 15 | V14.0.0 | Sign in with Google | A: Google sign-in and account linking after password confirmation (D-14-1 to D-14-4). Paused, resumed 21 Nov, live 22 Nov. | 2026-11-08 | 2026-11-22 | 15 days | BA / Dev team |
| 16 | V15.0.0 | Page assistant and helpers | A: AI assistant and free helpers on Modules, Assessment, Obstacles, Communication and Work Style (phases 1–6 pushed 9 Nov; follow-ups to 21 Nov). | 2026-11-09 | 2026-11-21 | 13 days | BA / Dev team |
| 17 | V16.0.0 | Vision Map Timeline | A: timeline for one dream, then the full timeline, Timeline sheet in Excel. D: TL-FR-50 picture (PNG) export, not built. | 2026-11-09 | 2026-11-11 | 3 days | BA / Dev team |
| 18 | V17.0.0 | Blockers in the right place | M: obstacles anchored to a step or task (D-17-1); dreams and goals describe outcomes only (D-17-2); six chains before the dream. | 2026-11-15 | 2026-11-16 | 2 days | BA / Dev team |
| 19 | V18.0.0 | Management report | A: Management Report with Excel and PowerPoint export and progress trend. | 2026-11-16 | 2026-11-16 | 1 day | BA / Dev team |
| 20 | V19.0.0 | Report management | A: saved and final reports (frozen snapshot, D-19-1), PDF, share links, share with coach (D-19-3). | 2026-11-17 | 2026-11-21 | 5 days | BA / Dev team |
| 21 | V20.0.0 | Verify it's you (step-up by email code) | A: step-up codes before sensitive actions. | 2026-11-21 | 2026-11-21 | 1 day | BA / Dev team |
| 22 | V21.0.0 | Two-factor sign-in | A: authenticator, email code and recovery codes; trusted devices; required for coaches and admins (D-21-2). | 2026-11-22 | 2026-11-22 | 1 day | BA / Dev team |
| 23 | V23.0.0 | User, role and permission management | A: users list, roles and permissions, invitations, admin sees accounts, never plans (D-23-3). | 2026-11-22 | 2026-11-23 | 2 days | BA / Dev team |
| 24 | V24.0.0 | Security access (sign-in methods) | A: admin switches for sign-in methods with lock-out protection (D-24-1 to D-24-6). | 2026-11-23 | 2026-11-23 | 1 day | BA / Dev team |
| 25 | V25.0.0 | Dashboard appearance redesign | M: dashboard layout and tokens (D-25-6). | 2026-11-23 | 2026-11-23 | 1 day | BA / Dev team |
| 26 | V26.0.0 | Interface styles | A: Modern, Classic, Liquid Glass (D-26-1 to D-26-11); Q-26-1 answered: keep Classic. | 2026-11-23 | 2026-11-23 | 1 day | BA / Dev team |
| 27 | V27.0.0 | Streamline review | A: the five-step method (question, delete, simplify, speed up, automate) with repeat rules. | 2026-11-24 | 2026-11-24 | 1 day | BA / Dev team |
| 28 | V28.0.0 | Blocker analysis | A: analyse and define blocking in the plan assistant (28.0.1). | 2026-11-24 | 2026-11-24 | 1 day | BA / Dev team |
| 29 | V29.0.0 | Archive several items on the Vision Map | A: always-visible tick boxes on the Tree. R: reason text boxes (29.0.1, D-29-9). | 2026-11-24 | 2026-11-24 | 1 day | BA / Dev team |
| 30 | V30.0.0 | Stronger Streamline AI | A: seven Streamline AI improvements. | 2026-11-24 | 2026-11-24 | 1 day | BA / Dev team |
| 31 | V31.0.0 | Dream Coach guided plan with accuracy check | A: ten-stage guide, save gate R-01 to R-08. D: v2 step 2. | 2026-11-24 | 2026-11-25 | 2 days | BA / Dev team |
| 32 | V32.0.0 | Faster Streamline AI | A: five improvements (batches, undo, auto-draft, budget checks D-32-8). | 2026-11-25 | 2026-11-25 | 1 day | BA / Dev team |
| 33 | V33.0.0 | One standard for every REST controller | A: phases 1–4 (`/api/v1`, legacy path filter, ControllerRulesTest, ProblemDetail). D: phases 5–6 (not built; left out, see 6.35). | 2026-11-27 | 2026-11-29 | 3 days | BA / Dev team |
| 34 | V34.0.0 | My inner blockers | A: inner blockers with practices and habits, private by default (D-34-11, D-34-12). | 2026-11-28 | 2026-11-28 | 1 day | BA / Dev team |
| 35 | V35.0.0 | Plan checklist and Build my plan, joined up | A: checklist links into Build my plan. | 2026-11-28 | 2026-11-28 | 1 day | BA / Dev team |
| 36 | V36.0.0 | Gaps and inner blockers, kept apart | R: six-chain gap suggestions. A: move a weakness to inner blockers (D-36-7). | 2026-11-28 | 2026-11-28 | 1 day | BA / Dev team |
| 37 | V37.0.0 | A shorter sidebar | M: sidebar 29 → 20 links in five groups (later regrouped by V66). | 2026-11-28 | 2026-11-28 | 1 day | BA / Dev team |
| 38 | V38.0.0 | Obstacle helpers | A: Helper entity, up to 10 helpers per obstacle with help status and note (D-38-2, D-38-3); nine Helpers pages. | 2026-11-29 | 2026-11-29 | 1 day | BA / Dev team |
| 39 | V38.1.0 – V38.13 | One Helpers page and follow-ups | M: nine Helpers pages → one page with a filter (V38.1). A: helper Code (38.2), helper-count link (38.3), Table/List view (38.4), report helpers (38.5), typed % (38.6), plan actions (38.9, 38.10), helper → message → follow-up (38.12), Custom/Auto % on parents (38.13). | 2026-11-29 | 2026-12-05 | 7 days | BA / Dev team |
| 40 | V39.0.0 | Get help | A: one guided flow from obstacle to follow-up. | 2026-12-03 | 2026-12-04 | 2 days | BA / Dev team |
| 41 | V40.0.0 | Get help assistant | A: AI in each Get help step, GA-R-01 to GA-R-10, 60-case evaluation. | 2026-12-05 | 2026-12-05 | 1 day | BA / Dev team |
| 42 | V41.0.0 | Tracker interface style | A: Tracker style and record detail drawer (D-41-1 to D-41-13). | 2026-12-08 | 2026-12-09 | 2 days | BA / Dev team |
| 43 | V42.0.0 | Follow-up actions | A: turn an obstacle, helper, partner or message into a task or step, many over time (D-42-4, D-42-11). A product-owner draft of the same request (dated 10 Dec, titled "V42 – Convert to Next Action") was later filed as the V44 draft. | 2026-12-10 | 2026-12-10 | 1 day | BA / Dev team |
| 44 | V43.0.0 | 100 fonts | A: 100-font catalogue, display and handwriting fonts for headings only (D-43-1 to D-43-8). | 2026-12-10 | 2026-12-11 | 2 days | BA / Dev team |
| 45 | V44.0.0 / 44.0.1 | Convert to next action | A: checklist, undo, contact log, resolve prompt, no-next-action (D-44-1); 44.0.1 gaps. | 2026-12-12 | 2026-12-12 | 1 day | BA / Dev team |
| 46 | V45.0.0 | Streamline impact | A: 90-day results, closer method fit. R: `POST /task-repeat-rules` (BR-45-06). | 2026-12-12 | 2026-12-12 | 1 day | BA / Dev team |
| 47 | V46.0.0 | Streamline user experience | M: easier, faster, clearer review. | 2026-12-12 | 2026-12-12 | 1 day | BA / Dev team |
| 48 | V47.0.0 | Tree user experience | M: find, quick filters, fold, paste, drawer, keyboard. | 2026-12-12 | 2026-12-12 | 1 day | BA / Dev team |
| 49 | V48.0.0 | Getting unstuck user experience | A: story drawer, short forms, I sent it, follow-ups due. ("Add without help" later removed by V70.) | 2026-12-12 | 2026-12-12 | 1 day | BA / Dev team |
| 50 | V49.0.0 | Timeline user experience | M: calm toolbar, bar tooltips, Date problems, undated banner, Move dates. | 2026-12-12 | 2026-12-13 | 2 days | BA / Dev team |
| 51 | V50.0.0 | Management report user experience | A: executive summary, Prepare a report panel, preview, Reports tab. | 2026-12-12 | 2026-12-13 | 2 days | BA / Dev team |
| 52 | V51.0.0 | Saved reports user experience | A: series, trend, Who can see this, finalise check. | 2026-12-12 | 2026-12-13 | 2 days | BA / Dev team |
| 53 | V52.0.0 | Today user experience | A: calm daily page (fixed order, finish with Undo, move, blocked → Get help). File is named "Not Yet Impl" but the feature is built. | 2026-12-13 | 2026-12-13 | 1 day | BA / Dev team |
| 54 | V53.0.0 | Build my plan user experience | M: seven steps without the wall of forms. | 2026-12-13 | 2026-12-13 | 1 day | BA / Dev team |
| 55 | V54.0.0 | Plan checklist user experience | M: has / still needs / fix in one tap (Q-54-3 = yes). | 2026-12-13 | 2026-12-13 | 1 day | BA / Dev team |
| 56 | V55.0.0 | Today, part two | A: plan the day, day load, close the day. | 2026-12-13 | 2026-12-13 | 1 day | BA / Dev team |
| 57 | V56.0.0 | Build my plan step 1 | M: a dream clear enough to plan. | 2026-12-13 | 2026-12-14 | 2 days | BA / Dev team |
| 58 | V57.0.0 | Build my plan step 2 | M: inner blockers step (seven steps, D-57-1). | 2026-12-13 | 2026-12-14 | 2 days | BA / Dev team |
| 59 | V58.0.0 | Build my plan step 3 | M: goals that add up to the dream (order via existing sort order). | 2026-12-13 | 2026-12-16 | 4 days | BA / Dev team |
| 60 | V66.0.0 | Personal growth system | A: keep everything (D-66-1), new sidebar (D-66-9), partner stages (D-66-5), growth tools; content placeholders pending review (D-66-2). | 2026-12-16 | 2026-12-16 | 1 day | BA / Dev team |
| 61 | V67–V69 UX review | UX review of BRDs V67, V68, V69 | M: clarity, flow, terms and acceptance fixes published as 67.0.1, 68.0.1, 69.0.1; A: GW-FR-16, GW-FR-17. | 2026-12-17 | 2026-12-17 | 1 day | BA |
| 62 | V67.0.0 (67.0.2) | Wisdom-based personal management gaps | A: Daily Log, monthly checks, private logs, reminders. | 2026-12-17 | 2026-12-17 | 1 day | BA / Dev team |
| 63 | V68.0.0 (68.0.2) | Super-achiever mentoring gaps | A: top 3 tasks, task diligence %, this week's plan, weekly and monthly summaries. | 2026-12-17 | 2026-12-17 | 1 day | BA / Dev team |
| 64 | V70.0.0 | Obstacles, helpers and partners made easy | M: one Add obstacle form, then offer help (D-70-1); stages everywhere (D-70-2); kind names; drawer fix. R: "Add without help". **Final built version.** | 2026-12-18 | 2026-12-18 | 1 day | BA / Dev team |
| 65 | Close-out | User acceptance testing | Run the `UAT_V*.md` scripts and `UAT_STREAMLINE.md` for V18 to V70. | `[TBC – not found in source documents]` | `[TBC]` | `[TBC]` | Product owner `[TBC]` |
| 66 | Close-out | Khmer review | A Khmer speaker reviews the `km-review-v*.csv` drafts and Khmer AI answers. | `[TBC]` | `[TBC]` | `[TBC]` | Khmer reviewer `[TBC]` |
| 67 | Close-out | Usability tests and content review | Five-user tests for V46–V58 UX changes; content advisor review of V66–V69 placeholder wording (R-66-3). | `[TBC]` | `[TBC]` | `[TBC]` | Product owner / content advisor `[TBC]` |
| 68 | Close-out | Security follow-ups | ASVS F-01/F-02 (email confirmation) target 2027-01-31; renew or remove the accepted Spring MVC CVE in `.trivyignore.yaml` (expires 2027-01-31) by moving to Spring Boot 4. | 2026-12-19 | 2027-01-31 | 44 days | Dev team |
| 69 | Close-out | Project sign-off | Sponsor and project manager sign Section 12. | `[TBC]` | `[TBC]` | `[TBC]` | Sponsor / Project manager `[TBC]` |

**Source text: document control, implementation phases and build records of each BRD version**

The version rows hold the text of the 75 source BRD files that is not part of a numbered item and that matches the current system; text about features left out of this document is not copied (Section 6.35). Text is as written; table rows are shown as **Column:** value and separate paragraphs or rows are split by line breaks. `[code]` marks a code block or text diagram, with ⏎ for its line breaks. Where this text disagrees with the current system, Sections 6.1 to 6.36 and the status columns of the registers describe the system as it is now.

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

## 10. Risks and Mitigation Strategies

The risks below come from the BRDs' own risk sections, the CHANGELOG and the current state of the code. Risks of
features that were never built are listed only where they affect the current system.

### Risk Mitigation Plan

| S. No. | Key Risk | Risk Identified in Detail | Impact on Project | Mitigation Plan |
|---|---|---|---|---|
| 1 | Acceptance not yet done | Almost every version from V18 to V70 is built and passes automated tests, but its `UAT_V*.md` script has not been run by the product owner. | Defects users would find stay hidden; the project cannot be formally closed (Section 12). | Run the UAT scripts in version order, starting with the most used pages (Today, Build my plan, Obstacles); record results in each UAT file; fix and retest before sign-off. |
| 2 | Khmer text not reviewed | Khmer interface text for most versions is a first draft listed in `km-review-v*.csv`; Khmer AI answers need review (D-4). | Khmer users may see wrong or unnatural wording; trust in the product drops. | Assign a Khmer reviewer; review the CSVs in batches; keep the Playwright Khmer snapshots to catch clipping. |
| 3 | Content not reviewed | V66–V69 module text, prompts and examples are placeholder wording pending the content advisor (R-66-3, D-66-2, D-69-3). | Wording may be unclear or too close to the source books. | Content advisor reviews before launch; keep the originality rule (no copied text, no named proprietary frameworks). |
| 4 | Usability not measured | V46–V58 UX changes require five-user tests before and after; none are recorded. | UX targets (for example Plan my day under one minute) are unproven. | Run the `UX_TEST_*.md` plans with five users each; compare timings against the targets in Section 7.5. |
| 5 | Unfinished API standard | V33 phases 5–6 are not built; the frontend still calls `/api` paths forwarded by `LegacyApiPathFilter`; no `openapi-v1.json`. | Two path styles to maintain; the deprecation sunset cannot start. | Switch the frontend and Render to `/api/v1`, publish the OpenAPI file, then remove the filter 30 days later (D-33-5). |
| 6 | Email not confirmed at sign-up | V22 is paused; ASVS findings F-01/F-02 stay open (target 31 Jan 2027). Mail sending depends on SMTP settings that may not be configured in production. | Fake or mistyped emails; email codes, invitations and resets fail when mail is not set up. | Decide whether to resume V22 before 31 Jan 2027; configure and test mail in production; authenticator and recovery codes remain as alternatives. |
| 7 | Accepted library vulnerability | Spring MVC CVE-2026-47884 (XsltView) is accepted in `.trivyignore.yaml` until 31 Jan 2027; the fix needs Spring Boot 4. | After expiry the build fails the security scan; the risk stays while the ignore is renewed. | The app does not use XsltView; plan the Spring Boot 4 upgrade before the expiry; review the ignore monthly (SEC-03). |
| 8 | AI cost and outage | Claude usage is capped at US$20 per month; heavy use or price changes reach the cap; the Claude API may be down. | AI help stops for everyone until the next month or the outage ends. | Budget alerts at 80% and 100%; per-user and per-feature limits; every feature works without AI (rule-based help and forms). |
| 9 | AI quality and safety | AI may give wrong, unsafe or biased suggestions, or be steered by text in user data (prompt injection). | Poor plans; harm to vulnerable users; loss of trust. | Suggestions never apply without approval; crisis rule (D-5); data sent inside boundaries; quality test sets before prompt or model changes; ratings per feature. |
| 10 | Hosting limits | Render plan of 512 MB and 0.5 CPU; image uses about 400 MB; a service deploys only when its folder changed and CI passed. | Slow responses or out-of-memory restarts under load; a fix may not deploy if CI fails. | Monitor memory; keep Redis optional; check GitHub deployments after each push; upgrade the plan if usage grows (cost `[TBC]`). |
| 11 | Privacy of personal reflections | Journals, inner blockers and private logs hold sensitive personal content. | Harm and legal exposure if shown to a coach, admin, AI or export without consent. | Owner-only by default; coach sees journals only when shared; admins never see plan data; export allow-list; account export and deletion cover every table. |
| 12 | Out-of-date user documents | README and USER_GUIDE said Excel import only validates and README named Spring Boot 3.5.3 (corrected 19 Dec 2026); the app version is 8.0.0 while the BRD is 70.0.0; `docs/DATA_MODEL.md` is missing. | Users and auditors read wrong facts. | Keep README and USER_GUIDE in step with each release; decide the version numbering rule (see the [TBC] list); create `docs/DATA_MODEL.md`. |
| 13 | Copyright | The method is inspired by books by Steven K. Scott. | Legal risk if text is reproduced. | Conceptual use only; original wording; content review (risk 3). |
| 14 | Small team and fast change | Many versions were built in a few weeks by a small team; decisions and close-out tasks pile up (open Q-items in V45–V65). | Knowledge held by few people; regressions; open decisions block later BRDs. | Keep the coverage gates and guard-rail tests; record decisions in the BRDs; product owner to answer open questions (Section 12 list). |
| 15 | Rolled-back change | V71 was built and reverted within a day. | Confusion about what Today does; the V71 BRD may be mistaken for current behaviour. | The V71 BRD is marked as reference only; Today is described by V52 and V55 in this document. |

**Risk register carried over from the source BRDs**

The version tables carry over the numbered items of the 75 source BRD files (V1 to V70, including the V67–V69 UX
review) **that match the current system**, so this document can stand alone. Text is copied as written in the source,
with each table column shown as **Column:** value; ‖ separates two places where the same ID was written in one BRD.
An item that a later file repeats word for word (V8.1 repeats V8) is listed once, under its first version. Items that
were never built, are built only in part, were removed or rolled back, or were replaced by a later version are left
out (Section 6.35). **Current status** comes from the version's build record (Section 9) and the checked
differences; items were not re-tested one by one against the code (**Assumption**: an item of a built version is
built unless its own text or a later version says otherwise).

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

**Source text: risk notes written without IDs**

The version rows hold the text of the 75 source BRD files that is not part of a numbered item and that matches the current system; text about features left out of this document is not copied (Section 6.35). Text is as written; table rows are shown as **Column:** value and separate paragraphs or rows are split by line breaks. `[code]` marks a code block or text diagram, with ⏎ for its line breaks. Where this text disagrees with the current system, Sections 6.1 to 6.36 and the status columns of the registers describe the system as it is now.

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

## 11. Project Team

The source documents name roles, not people: BRDs are written by "BA", reviews are addressed to the "Product owner,
Sponsor, Content advisor", and the build was done by the development team with Claude Code. Names are
`[TBC – not found in source documents]`.

### Project Team Structure

- **Project Manager** — `[TBC – not found in source documents]`; in practice the product owner sets priorities, answers decisions (D-items and Q-items) and approves coverage changes.
  - Technical Team — builds and tests each BRD version in full (frontend and backend; no prototype phase).
    - Front End — React 19.2.7, Vite and TypeScript web app; design tokens, interface styles, English and Khmer text, Vitest and Playwright tests.
    - Back End — Java 17, Spring Boot, PostgreSQL, Flyway migrations, Spring Security with JWT, Apache POI exports, Claude API integration, JUnit and Mockito tests.
  - Functional — Business analyst ("BA"): writes the BRDs, UAT scripts, usability test plans and this document; content advisor reviews programme wording (V66–V69).
  - Training — `[TBC – not found in source documents]`; user help is the in-app help, the Dream Coach and `docs/USER_GUIDE.md`; coaches guide participants in cohorts.
  - System Administrator — application admins (role ADMIN and roles with user-management permissions) manage users, roles, cohorts, AI settings, interface text and issue reports; hosting on Render and the CI pipeline are run by the development team.

### Stakeholders

- **Key Stakeholders**
  - Marketing — `[TBC – not found in source documents]`.
  - Project Sponsors — Sponsor `[TBC – name not found in source documents]`; approves scope, the AI budget (D-3) and risk sign-off (for example V21 two-factor risk).
  - Customers — participants (people turning dreams into plans), coaches (read-only access to their active cohorts), partners and mentors (read a plan by share link), and Khmer-speaking users.
  - IT — development team, administrators, and outside services: Render (hosting), Anthropic Claude API, Google sign-in, the mail server, GitHub (code and CI) and SonarQube Cloud.

**Source text: stakeholders and personas of each BRD version**

The version rows hold the text of the 75 source BRD files that is not part of a numbered item and that matches the current system; text about features left out of this document is not copied (Section 6.35). Text is as written; table rows are shown as **Column:** value and separate paragraphs or rows are split by line breaks. `[code]` marks a code block or text diagram, with ⏎ for its line breaks. Where this text disagrees with the current system, Sections 6.1 to 6.36 and the status columns of the registers describe the system as it is now.

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

## 12. Project Sign Off Sheet

**Project Name:** Vision Mapping Management System (vmap-sys), BRD version 70.0.0

**Project Manager:** `[TBC – not found in source documents]`

**Date:** `[TBC – to be filled when this sheet is submitted]` (document prepared 19 Dec 2026)

### Signatories

1. **Project Sponsor/Executive Management Representative:** `[TBC – not found in source documents]`
   - **Signature:** `[Pending]`
   - **Date:** `[Pending]`
2. **Project Manager:** `[TBC – not found in source documents]`
   - **Signature:** `[Pending]`
   - **Date:** `[Pending]`

### Deliverables Accepted

**Project Deliverables Status**

"Accepted" requires the UAT script to be run and signed. No deliverable has a recorded acceptance yet; the status shows
the build state and what is still needed.

| S. No. | Deliverable Name | Deliverable Status | Comments |
|---|---|---|---|
| 1 | Core method (Vision Areas to Tasks, progress, archive, Tree, Tasks board, Dashboard) — V1 to V7, V47 | Built; awaiting acceptance | Automated tests pass; UAT_V47 not yet run. |
| 2 | Excel import and export | Built; awaiting acceptance | Import creates records; README and USER_GUIDE corrected 19 Dec 2026. |
| 3 | Programme modules, assessment, journals, inner blockers, strengths and gaps — V8, V8.1, V34, V36 | Built; awaiting acceptance | UAT_V34, UAT_V36 not yet run; Khmer review pending. |
| 4 | Coaching, cohorts and AI platform — V9, V11, V15, V31, V40 | Built; awaiting acceptance | Live AI quality runs and Khmer AI review pending. |
| 5 | Security — V10, V14, V20, V21, V23, V24 | Built; awaiting acceptance | UAT_V20, V21, V23, V24 not yet run; ASVS F-01/F-02 open (V22 paused); risk sign-off pending. |
| 6 | Code quality and test coverage — V12, V13, V33 phases 1–4 | Built | Coverage gates pass in CI; V33 phases 5–6 not built. |
| 7 | Vision Map Timeline — V16, V49 | Built; awaiting acceptance | PNG export not built; UAT_V49 not yet run. |
| 8 | Obstacles, helpers, partners, communication, Get help, follow-ups — V17, V38 to V44, V48, V70 | Built; awaiting acceptance | UAT_V38 to UAT_V48 not yet run; V70 UAT script `[TBC – not found]`. |
| 9 | Reports — V18, V19, V50, V51 | Built; awaiting acceptance | UAT_V18, V19, V50, V51 not yet run. |
| 10 | Appearance — V25, V26, V41, V43 | Built; awaiting acceptance | UAT_V25, V26, V41, V43 not yet run. |
| 11 | Streamline — V27, V30, V32, V45, V46 | Built; awaiting acceptance | UAT_STREAMLINE not yet run; Q-45 and Q-46 items open. |
| 12 | Today and Build my plan — V35, V52 to V58 | Built; awaiting acceptance | UAT_V52 to UAT_V58 and five-user usability tests not yet run. |
| 13 | Personal growth — V66 to V68 | Built; awaiting acceptance | UAT_V66 not yet run; content and Khmer review pending. |

### User Acceptance Criteria Met

Not yet. The user acceptance criteria in Section 8 are built and covered by automated tests. Formal user acceptance testing, the Khmer review and the usability tests listed in Section 9 (rows 65–67)
are still to be done. This section is to be confirmed by the sponsor when they are complete.

### Project Closure

With the successful implementation and acceptance of the Vision Mapping Management System up to BRD version 70.0.0 —
the dream-to-task method, coaching, AI assistance, security, reports and personal growth tools described in this
document — the Vision Mapping Management System project would be considered closed. **As of 19 Dec 2026 the project is
not closed:** the system is built and deployed from `main`, but acceptance and the close-out tasks are pending. Whether
it was delivered within the defined timeline and budget is `[TBC – no baseline timeline or budget found in source
documents]`.

### Acknowledgment of Stakeholder Satisfaction

To be signed after acceptance. By signing below, the undersigned would acknowledge and confirm that the Vision Mapping
Management System has been completed to their satisfaction and that the delivered solution achieves its business
objective: helping each user turn vague dreams into a structured plan of goals, steps and tasks that they carry out,
track and review over time, with the help of partners, coaches and AI (Section 3).

### Closure Activities

1. Run every `UAT_V*.md` script and `UAT_STREAMLINE.md`; record results and fix failures.
2. Complete the Khmer review of all `km-review-v*.csv` files and of Khmer AI answers (D-4).
3. Run the five-user usability tests (`UX_TEST_*.md`) and record the results in `UX_TEST_REPORT.md`.
4. Complete the content advisor's review of V66–V68 wording (R-66-3).
5. Decide on V22 (email confirmation) before the ASVS target of 31 Jan 2027.
6. Finish V33 phases 5–6 or record them as deferred.
7. Plan the Spring Boot 4 upgrade before the CVE ignore expires on 31 Jan 2027.
8. Answer the open product-owner questions (Q-items in V45 to V65 and the [TBC] list for this document).
9. Decide the app version number rule. (`README.md` and `docs/USER_GUIDE.md` were corrected on 19 Dec 2026 for the Excel import, the Spring Boot version and the sidebar layout.)
10. Hand over: this BRD, `docs/CHANGELOG.md`, `docs/API.md`, `docs/THREAT_MODEL.md` (the `docs/DATA_MODEL.md` that CLAUDE.md requires does not exist yet: create it or record the data model elsewhere), the README environment variable table and the Render set-up.
11. Hold a closure review meeting with the sponsor, product owner and team, then sign this sheet.

**Register of open questions and open items from the source BRDs**
Answering the questions still marked Open or Proposed is a closure activity.

The version tables carry over the numbered items of the 75 source BRD files (V1 to V70, including the V67–V69 UX
review) **that match the current system**, so this document can stand alone. Text is copied as written in the source,
with each table column shown as **Column:** value; ‖ separates two places where the same ID was written in one BRD.
An item that a later file repeats word for word (V8.1 repeats V8) is listed once, under its first version. Items that
were never built, are built only in part, were removed or rolled back, or were replaced by a later version are left
out (Section 6.35). **Current status** comes from the version's build record (Section 9) and the checked
differences; items were not re-tested one by one against the code (**Assumption**: an item of a built version is
built unless its own text or a later version says otherwise).

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

**Source text: sign-off sections and open-question notes of each BRD version**

The version rows hold the text of the 75 source BRD files that is not part of a numbered item and that matches the current system; text about features left out of this document is not copied (Section 6.35). Text is as written; table rows are shown as **Column:** value and separate paragraphs or rows are split by line breaks. `[code]` marks a code block or text diagram, with ⏎ for its line breaks. Where this text disagrees with the current system, Sections 6.1 to 6.36 and the status columns of the registers describe the system as it is now.

_The rows for each version are in that version's detail file: see the [version detail files](versions/README.md)._

### Closure Statement

The Vision Mapping Management System will be considered complete when the closure activities above are done and this
sheet is signed. At that point the project will have met its objectives and stakeholder requirements as recorded in
this document. We thank all project team members, stakeholders and contributors for their work throughout the
project.

---

**Authorized Signatory:** `[TBC – name of Project Sponsor/Executive Management Representative]`

**Signature:** _______________________

**Date:** _______________________

**Authorized Signatory:** `[TBC – name of Project Manager]`

**Signature:** _______________________

**Date:** _______________________
