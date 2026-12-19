# BRD detail – V44: Convert to Next Action (Obstacles, Helpers, Communications)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V44 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

1 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-16` | dates in agreed points · **Built as:** Typing a point fills its due date from a date stated in it ("by Friday", "20 Dec", "tomorrow", "in 5 days", "next week", "2026-12-20", "20/12/2026"); a date set by hand wins. English words only. | 5. Remaining gaps closed in 44.0.1 | Built |

### 6.39 Decision register, V1 to V70 (current system only)

8 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-44-1` | **Status still follows the action** (V38/V42). Adding a helper action sets To ask → Asked; adding an obstacle action sets Open → In progress; statuses follow the task as it moves. FR-07 is superseded. | 2. Decisions recorded by this BRD | In force |
| `D-44-2` | **A new contact log**, separate from the message builder: `contact_logs` and `contact_points`, shown as a timeline on the partner page with **Log contact**. The message builder is unchanged. | 2. Decisions recorded by this BRD | In force |
| `D-44-3` | **Yes asks for the root cause.** "Is it resolved?" → Yes opens a short root-cause field (V19 needs one), then resolves. FR-31 is met through that path. | 2. Decisions recorded by this BRD | In force |
| `D-44-4` | **No feature flags.** V44 ships to everyone after UAT, like BRDs 26 to 43. The rollout section and its 10% steps are not built. | 2. Decisions recorded by this BRD | In force |
| `D-44-5` | **"Steps" inside a task are called Checklist** in the app, so they are not confused with plan steps. The convert dialog says "Task with steps". | 2. Decisions recorded by this BRD | In force |
| `D-44-6` | **A checklist does not change task progress** (the draft's open question). The app shows "2 of 3 done". | 2. Decisions recorded by this BRD | In force |
| `D-44-7` | **Undo stays 8 seconds in the flag** (the draft's open question about 5 s on mobile; WCAG 2.2.1). The server allows it for 2 minutes, only for the source's newest action while its task is untouched, and puts the source's earlier action and status back. | 2. Decisions recorded by this BRD | In force |
| `D-44-8` | **Access stays 404, not 403**, for another user's records (AC-09, NFR-05): V33 and the access sweep answer 404 everywhere, so a record's existence is not revealed. Coaches see no convert, log or prompt controls. | 2. Decisions recorded by this BRD | In force |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 1. Gap check (code at `59a8cd8`) | **Draft requirement:** UX: Next up source line; dashboard links · **Before V44:** "Created from" in the record detail only · **Rating:** Partial<br>**Draft requirement:** Rollout: feature flags at 10% · **Before V44:** No flag system · **Rating:** Decided → D-44-4 |
| 3. What V44 built | **Requirement:** UX Next up · **Built as:** "From obstacle: …" under each follow-up task on the dashboard. |
| 5. Remaining gaps closed in 44.0.1 | **Gap:** UX Insights: actions on dashboard rows · **Built as:** The dashboard summary lists up to five obstacles (most severe first) and five partners (longest without contact first) with no next action. The Insights tabs show them with **Convert** (`/obstacles?act=`), **Create follow-up** (`/partners?act=`) and **Log contact** (`/partners/{id}?log=1`); a read-only view hides the actions.<br>**Gap:** UX Task form: "From" · **Built as:** The task edit form shows **From** (read-only, with a link) for a follow-up task. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

2 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-06` | , NFR-07 · **Built as:** Conversion with its checklist, undo and contact logging each run in one transaction; each is logged (user, source, task) in the server log. | 3. What V44 built | Built |
| `NFR-07` | audit of answers · **Built as:** `follow_up_events` (V116): one row per conversion (CREATED), undo (UNDONE) and answer to "Is it resolved?" (RESOLVED, NOT_YET, ADD_NEXT), with user, time, source and task or step; written in the same transaction, and to the server log. `POST /api/v1/follow-ups/{id}/answers`. | 5. Remaining gaps closed in 44.0.1 | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

10 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-01` | **Status:** Met; the Skill template is "Book one session to learn {obstacle}", 7 days. | 4. Acceptance criteria status | Met (per source BRD) |
| `AC-02` | **Status:** Met (checklist of steps inside the task). | 4. Acceptance criteria status | Met (per source BRD) |
| `AC-03` | **Status:** Met; "Follow up with {name}" in 3 days (partners have no follow-up date of their own; messages do). | 4. Acceptance criteria status | Met (per source BRD) |
| `AC-04` | **Status:** Met. | 4. Acceptance criteria status | Met (per source BRD) |
| `AC-05` | **Status:** Met (BRD 42 "Created from"). | 4. Acceptance criteria status | Met (per source BRD) |
| `AC-06` | **Status:** Met, with the root cause asked on Yes (D-44-3). | 4. Acceptance criteria status | Met (per source BRD) |
| `AC-07` | **Status:** Met (server rule). | 4. Acceptance criteria status | Met (per source BRD) |
| `AC-08` | **Status:** Met. | 4. Acceptance criteria status | Met (per source BRD) |
| `AC-09` | **Status:** Met with 404 instead of 403 (D-44-8). | 4. Acceptance criteria status | Met (per source BRD) |
| `AC-10` | **Status:** Met; Undo in the flag for 8 seconds (D-44-7). | 4. Acceptance criteria status | Met (per source BRD) |

### Source text: acceptance and test notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 4. Acceptance criteria status | Success metrics need analytics the app does not collect yet; they are not built. |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 12, 2026 |
| Document control | This is version 44.0.0. The product owner's draft is kept as written in [`VMS_BRD_V44 – Convert to Next Action (Obstacles, Helpers, Communications).md`](VMS_BRD_V44%20%E2%80%93%20Convert%20to%20Next%20Action%20(Obstacles%2C%20Helpers%2C%20Communications).md). It was titled "V42" and written against the V25 dashboard, without BRDs V26 to V41. Its FR, US, AC and NFR numbers are kept here. This document records what the system already had, the decisions taken, and what V44 built.<br>**Item:** Document · **Value:** Business Requirements Document (BRD) – Convert to Next Action<br>**Item:** Version · **Value:** 44.0.1 – Approved and built<br>**Item:** Parent documents · **Value:** The product owner's V44 draft; BRD 42.0.2 (follow-up actions); BRD 41 (record detail); BRD 39 and 40 (Get help); BRD 38.9 to 38.12 (helper, partner and message actions); BRD 19 (root cause to resolve, V19)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 44.0.1 · **Change:** The six remaining gaps closed (section 5), at the product owner's request of 12 Dec 2026 · **Author:** Dev<br>**Version:** 44.0.0 · **Change:** Gap check against the code at `59a8cd8`, decisions D-44-1 to D-44-4 taken by the product owner on 12 Dec 2026, and the build of every Partial or Missing item · **Author:** BA / Dev |
