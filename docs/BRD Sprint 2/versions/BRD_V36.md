# BRD detail – V36: Gaps and inner blockers, kept apart

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V36 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Executive summary | The two pages answer different questions:<br>Question · **Strengths and Gaps:** What abilities do I bring and lack for this dream? · **My inner blockers:** What habits of mind might stop me?<br>Example · **Strengths and Gaps:** "No experience with databases (SQL)" · **My inner blockers:** "I give up when progress is slow"<br>Solved by · **Strengths and Gaps:** Covering the gap: Partner, Delegate, Resource, Learn, Accept · **My inner blockers:** Practising: a short practice, a daily habit, a weekly check<br>But both read the same 2-minute six-chain check:<br>- Strengths and Gaps suggests a **weakness** for every chain scored **2 or lower** (FR-80), for example "I give up when progress is slow."<br>- The Inner blockers stage names the same chain, "Giving up too soon", for scores of **3 or lower**, with **Add as my blocker** (BRD 34).<br>So one low score can be written down twice, and as a gap it fits badly: you can't delegate or find a partner for "giving up too soon". V36 sends six-chain results to inner blockers only, lets people move what they already saved, and shows the rule on both pages. |

## 2. Project Background

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 1. Fit analysis | **Need:** Record a low chain score once · **Today:** Suggested in both places · **Gap:** Written twice<br>**Need:** Work on a mindset item · **Today:** Gap cover methods only · **Gap:** No practice, habit or weekly check for it in Strengths and Gaps<br>**Need:** Tidy what was already saved · **Today:** Archive and retype by hand · **Gap:** No move<br>**Need:** Know where to write something · **Today:** No guidance · **Gap:** No rule on either page |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

3 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `GBM-01` | New six-chain weaknesses saved in Strengths and Gaps · **Target:** Zero after release | Measuring the benefits | Target defined; result not recorded |
| `GBM-02` | Six-chain weaknesses moved to inner blockers · **Target:** Counted; no target | Measuring the benefits | Target defined; result not recorded |
| `GBM-03` | Share of high-relevance gaps covered (FR-82) · **Target:** Up, since mindset items no longer sit uncovered | Measuring the benefits | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| Executive summary › Expected benefits | **#:** 1 · **Change:** No six-chain suggestions in Strengths and Gaps · **Benefit to users:** Each low score goes to one place, where it can be worked on · **Benefit to the project:** Strengths and Gaps stays about abilities; fewer gaps stuck "not covered"<br>**#:** 2 · **Change:** Move to inner blockers · **Benefit to users:** Nothing already written is lost or retyped · **Benefit to the project:** Old data is tidied without deletes (BR-12)<br>**#:** 3 · **Change:** The one-line rule on both pages · **Benefit to users:** People know where to write each thing · **Benefit to the project:** Fewer misplaced items |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

7 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `GB-FR-01` | Remove six-chain suggestions from Strengths and Gaps; keep Work Style suggestions; new subtitle (D-36-1) · **Priority:** Must | Functional requirements | Built |
| `GB-FR-02` | Info line with Add as an inner blocker when the check has a score of 2 or lower (D-36-2) · **Priority:** Must | Functional requirements | Built |
| `GB-FR-03` | Move to inner blockers on not archived six-chain weaknesses only (D-36-3) · **Priority:** Must | Functional requirements | Built |
| `GB-FR-04` | The move form filled in from the item, practice left empty (D-36-4) · **Priority:** Must | Functional requirements | Built |
| `GB-FR-05` | Create and archive in one transaction; archive, never delete; cover records kept; ten-active limit (D-36-5) · **Priority:** Must | Functional requirements | Built |
| `GB-FR-06` | Moved notice with View it (D-36-6) · **Priority:** Should | Functional requirements | Built |
| `GB-FR-07` | The rule line on both pages with a link to the other (D-36-7) · **Priority:** Must | Functional requirements | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

4 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-36-1` | Only the owner's own, not archived, six-chain weakness can be moved (CLAUDE.md rule 13, D-36-3) | 5. Business rules | Built |
| `BR-36-2` | The move is all or nothing: a blocker is never created without the item being archived, or the other way round (D-36-5) | 5. Business rules | Built |
| `BR-36-3` | The item is archived, never deleted, and records created by its cover are kept (D-36-5, BR-12) | 5. Business rules | Built |
| `BR-36-4` | The inner blocker's own rules apply: required blocker and practice, field limits, the six chains only, ten active (BRD 34) | 5. Business rules | Built |

### 6.39 Decision register, V1 to V70 (current system only)

8 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-36-1` | **No six-chain suggestions in Strengths and Gaps.** FR-80's suggestions from the six-chain check are removed. Work Style suggestions (a strength and a likely blind spot) stay. The Suggestions card's subtitle becomes "From your Work Style. Nothing is saved until you add your own evidence." | Decisions recorded by this BRD | In force |
| `D-36-2` | **One line instead.** When the latest six-chain check has any chain scored 2 or lower (the old FR-80 condition), Strengths and Gaps shows one info line: "Your check suggests something that holds you back inside. Add it as an inner blocker." with **Add as an inner blocker**, which opens the Assessment page at My inner blockers. It is shown even when Work Style has no suggestions | Decisions recorded by this BRD | In force |
| `D-36-3` | **Move to inner blockers.** A saved, not archived **weakness whose source is the six-chain check** (`SIX_CHAIN`) shows **Move to inner blockers**. Strengths, manual weaknesses and Work Style items don't: they are abilities, and the participant can still archive them by hand | Decisions recorded by this BRD | In force |
| `D-36-4` | **The move opens the inner blocker form, filled in.** The form (BRD 34 §2.3) opens on the item with: Possible blocker = the item's description (cut to 120 characters at a word boundary); How it shows up = the item's evidence (cut to 500); Linked chain = the chain whose suggestion text the description matches, else none; Dream = the item's dream. **Short practice is left empty for the participant to write**, because a cover method such as "Learn" is not a practice. Nothing changes until **Move it** | Decisions recorded by this BRD | In force |
| `D-36-5` | **One step on the server.** **Move it** creates the inner blocker and archives the weakness in one transaction. If either fails, neither happens. The weakness is **archived, not deleted** (BR-12): it can be restored. Any record its cover created (a partner, a step, a module row) is **kept**, as when archiving with "keep" today (AC-10). The limit of 10 active inner blockers applies (BR-34-3) | Decisions recorded by this BRD | In force |
| `D-36-6` | **After the move.** Strengths and Gaps says "Moved to My inner blockers. The old item is archived here." with **View it**. The archived item stays in the archived list as today. The Plan checklist's Strengths and gaps and Inner blockers rows update by themselves (BRD 35) | Decisions recorded by this BRD | In force |
| `D-36-7` | **The rule on both pages.** The one-line rule above is shown near the top of Strengths and Gaps and in the My inner blockers section of the Assessment page, each with a link to the other page | Decisions recorded by this BRD | In force |
| `D-36-8` | **Nothing else changes.** Real gaps and their cover methods are untouched. No AI is used (D-34-12). The `SIX_CHAIN` source stays valid for items saved before V36 | Decisions recorded by this BRD | In force |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 2. The changes › 2.1 Strengths and Gaps | - The rule line near the top, with **Open My inner blockers** (D-36-7).<br>- Suggestions: Work Style only (D-36-1); the info line when the check has a low score (D-36-2).<br>- Each six-chain weakness: **Move to inner blockers** opens the filled-in form in place; **Move it** and **Cancel** (D-36-3, D-36-4). Then the moved notice with **View it** (D-36-6). |
| 2. The changes › 2.2 My inner blockers (Assessment page) | - The rule line, with **Open Strengths and Gaps** (D-36-7).<br>- The moved blocker appears like any other. |
| 3. Data model | No migration. |
| 4. API | **Change:** `POST /api/v1/self-assessment-items/{id}/move-to-inner-blocker` · **Detail:** Body: the inner blocker request of BRD 34 (`blocker`, `showsUp`, `practice`, `chainKey`, `dreamId`). Creates the inner blocker and archives the item in one transaction; answers `201 Created` with the new inner blocker and `Location` at it. `404` for another user's item; `400` when the item is archived, is not a weakness, or did not come from the six-chain check; `409` when 10 inner blockers are already active |
| 6. Pages and components | - **`strengthSuggestions`**: Work Style only; a separate check for "the check has a low score".<br>- **`StrengthsPage`**: rule line, info line, Move to inner blockers with the inner blocker form, moved notice.<br>- **`InnerBlockerForm`**: can take its own save action, so the move can use the move endpoint.<br>- **`MyInnerBlockersCard`**: rule line.<br>- **`SelfAssessmentService`** and **`SelfAssessmentItemController`**: the move.<br>- Khmer drafts for all new text (`km-review-v36.csv`). |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `GB-NFR-01` | No migration and no change to existing items other than the one moved | Non-functional requirements | Built |
| `GB-NFR-02` | WCAG 2.2 AA: the move button names its item ("Move {item} to inner blockers"); the form keeps its labels | Non-functional requirements | Built |
| `GB-NFR-03` | Works at 360px | Non-functional requirements | Built |
| `GB-NFR-04` | Khmer drafts for all new text in `km-review-v36.csv` | Non-functional requirements | Built |
| `GB-NFR-05` | Backend tests: move works and archives; cover records kept; another user's item 404; archived, strength, manual or Work Style item 400; ten-active 409 leaves the item unarchived; invalid blocker 400 leaves the item unarchived. Frontend tests: no six-chain suggestions; the info line; Move only on six-chain weaknesses; the form filled in with the chain; the moved notice; the rule line on both pages | Non-functional requirements | Built |
| `GB-NFR-06` | `mvn verify` (line ≥ 94%, branch ≥ 75%), `ControllerRulesTest`, the access sweep, frontend tests with `--testTimeout=20000`, and the SonarQube gate pass | Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

8 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `GBC-01` | With "Giving up too soon" scored 2, Strengths and Gaps suggests nothing from the check and shows the info line; Work Style suggestions still show | Acceptance criteria | Built; UAT result not recorded |
| `GBC-02` | **Add as an inner blocker** opens My inner blockers on the Assessment page | Acceptance criteria | Built; UAT result not recorded |
| `GBC-03` | Only a saved six-chain weakness shows **Move to inner blockers** | Acceptance criteria | Built; UAT result not recorded |
| `GBC-04` | The move form shows the description, the evidence as How it shows up, the chain and the dream; Short practice is empty and required | Acceptance criteria | Built; UAT result not recorded |
| `GBC-05` | **Move it** adds the blocker to My inner blockers and archives the weakness; the weakness can be restored; its cover's partner or step is still there | Acceptance criteria | Built; UAT result not recorded |
| `GBC-06` | With 10 active inner blockers, **Move it** is refused with the limit message and the weakness stays as it was | Acceptance criteria | Built; UAT result not recorded |
| `GBC-07` | The rule line shows on both pages, each linking to the other | Acceptance criteria | Built; UAT result not recorded |
| `GBC-08` | Builds, tests, the coverage check, `ControllerRulesTest`, the access sweep and the SonarQube gate pass | Acceptance criteria | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Nov 28, 2026 |
| Document control | This is draft 36.0.0. It keeps every requirement in BRD 35.0.0 and the earlier BRDs. It stops the **Strengths and Gaps** page (V8.1, FR-79 to FR-84) and **My inner blockers** (BRD 34) from recording the same thing twice, and gives both pages one rule that tells them apart:<br>> A gap is something someone or something can cover. An inner blocker is something you change by practising.<br>The product owner reviewed a clickable mock of this change before this BRD was written (28 Nov 2026).<br>**Item:** Document · **Value:** Business Requirements Document (BRD) – Gaps and inner blockers addendum<br>**Item:** Version · **Value:** 36.0.0 – Draft<br>**Item:** Parent documents · **Value:** V8.1 FR-79 (strength or weakness), FR-80 (suggestions from Work Style and the six-chain check), FR-82 (cover methods: Partner, Delegate, Resource, Learn, Accept), BR-63; BRD 34 (D-34-1 inner blockers are not obstacles, D-34-2 fields, D-34-3 chain link, BR-34-3 ten active, D-34-11 private, D-34-12 no AI); BRD 35 (Plan checklist rows); BRD 33 (controller standard); BR-12 archive, not delete<br>**Item:** Business owner · **Value:** To be confirmed<br>**Item:** Product owner · **Value:** To be confirmed<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 36.0.0 · **Change:** First draft, from the product owner's question of 28 Nov 2026 (do Inner blockers and Strengths and Gaps duplicate each other?) and their review of the mock · **Author:** BA<br>**Version:** 36.0.0 (all phases built) · **Change:** All three phases implemented, 28 Nov 2026 (no migration). GB-FR-01 to GB-FR-07. Clarified during build: (1) **D-36-4:** the mock asked for confirmation first and then showed a placeholder practice. Because the practice is required (D-34-2), the built move opens the filled-in inner blocker form in place of that confirmation: the participant writes the practice and chooses **Move it**. Nothing changes until then. (2) The chain is found by matching the item's text with the old suggestion text in English or in the language it was saved in; an item edited since gets no chain, which the participant can pick. (3) The info line (D-36-2) sits inside the Suggestions card, so that card shows when there is a low score even without Work Style suggestions. (4) **Add as an inner blocker** and **View it** open the Assessment page, where My inner blockers is. UAT, the Khmer review (`km-review-v36.csv`, 15 strings) and Q-36-1, Q-36-2 remain · **Author:** Dev<br>**Version:** 36.0.0 (follow-up) · **Change:** 28 Nov 2026, after the implementation check: **Add as an inner blocker**, **View it** and **Open My inner blockers** now open `/assessment#my-inner-blockers`, and the Assessment page scrolls to the My inner blockers section once it has loaded, as D-36-2 asks. Before, they opened the top of the page · **Author:** Dev |
| Implementation phases | Each phase builds the backend and the frontend together, in full.<br>**Phase:** 1 · **Content:** GB-FR-01, 02, 07: suggestions, info line, rule line on both pages; tests<br>**Phase:** 2 · **Content:** GB-FR-03 to 06: the move endpoint and the move on Strengths and Gaps; tests<br>**Phase:** 3 · **Content:** `km-review-v36.csv`, CHANGELOG, `UAT_V36.md`, `docs/API.md`, user guide section |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

2 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-36-1` | Should a manual weakness that reads like a mindset item also be movable? · **Proposed answer:** Not in V36. Only six-chain items are clearly mindset items; review after GBM-02 | Open questions | Proposed answer; product owner to confirm |
| `Q-36-2` | Should moved items be moved automatically for everyone at release? · **Proposed answer:** No. Each person moves their own, because the practice must be written by them | Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
