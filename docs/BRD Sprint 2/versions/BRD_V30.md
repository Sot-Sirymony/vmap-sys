# BRD detail – V30: A stronger AI assistant for Streamline

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V30 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Executive summary | Today the Streamline AI does one thing: inside an open review, the user presses **Suggest for this stage** and gets up to 8 cards to apply one by one. Five gaps remain:<br>- choosing **what** to streamline uses fixed rules only, and the suggestion cards are not ranked;<br>- suggestions must be asked for on every stage and applied **one at a time**;<br>- stage 1 still needs the user to type who asked for each item and why;<br>- a **Simplify** suggestion only saves a note; it does not change the item;<br>- the summary shows numbers but no advice, and there is no way to **ask** the AI about the review.<br>V30 closes them with seven features (§2). All follow the same rules as every AI feature in VMS: they need the user's AI consent and respect the daily limit and monthly cap; they **suggest only**, and nothing changes until the user applies a suggestion; the AI never sees names of people; and everything works without AI, with a message saying why suggestions are missing. |

## 2. Project Background

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 1. Fit analysis | **Need:** Know which goal to streamline · **Today:** Rule cards (more than 7 open steps, more than 30% overdue, more than 10 open tasks, a task done by hand 4+ times) · **Gap:** No AI judgement; cards not ranked<br>**Need:** Get suggestions · **Today:** "Suggest for this stage" per stage · **Gap:** Must be pressed every stage<br>**Need:** Act on many suggestions · **Today:** Apply one card at a time · **Gap:** No batch apply<br>**Need:** Answer stage 1 · **Today:** Type source, owner, why and verdict per item (bulk marking exists) · **Gap:** No drafts<br>**Need:** Simplify · **Today:** SIMPLIFY card saves a note · **Gap:** Title is not changed<br>**Need:** Learn from the result · **Today:** Summary numbers · **Gap:** No advice<br>**Need:** Ask a question · **Today:** Dream Coach on other pages · **Gap:** Not on the review page |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

9 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `SA-FR-01` | AI-ranked candidates on the Streamline page with Start review (D-30-4, §2.1) · **Priority:** Must | Functional requirements | Built |
| `SA-FR-02` | Rule candidates ranked by need (D-30-4) · **Priority:** Should | Functional requirements | Built |
| `SA-FR-03` | Auto-suggest on opening the current stage, once per review and stage per session; Suggest again (D-30-5) · **Priority:** Must | Functional requirements | Built |
| `SA-FR-04` | Tick boxes, Apply selected and Apply all, one at a time, stop on failure (D-30-6) · **Priority:** Must | Functional requirements | Built |
| `SA-FR-05` | Stage 1 ANSWER drafts with editable source, owner (role), why and verdict; Apply saves them (D-30-7) · **Priority:** Must | Functional requirements | Built |
| `SA-FR-06` | SIMPLIFY cards with an editable new title; Apply updates the title (D-30-8) · **Priority:** Must | Functional requirements | Built |
| `SA-FR-07` | Summary advice on completed reviews (D-30-9) · **Priority:** Must | Functional requirements | Built |
| `SA-FR-08` | Page assistant on the review page as page STREAMLINE, chat only, with page switch (D-30-10) · **Priority:** Must | Functional requirements | Built |
| `SA-FR-09` | No V30 AI controls in a coach's read-only view (D-30-11) · **Priority:** Must | Functional requirements | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

7 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-30-1` | Every V30 endpoint is user-scoped: another user's review answers 404 before AI is checked | 4. Business rules | Built |
| `BR-30-2` | AI candidates are kept only for the user's own open goals and steps without an open review; anything else is dropped; at most 5 | 4. Business rules | Built |
| `BR-30-3` | ANSWER drafts keep only valid sources and verdicts; the owner is at most 120 characters, why at most 300; a draft with source other than NOT_SURE and no owner is given the owner "Me" only when the source is SELF, otherwise dropped | 4. Business rules | Built |
| `BR-30-4` | SIMPLIFY drafts keep a new title only when it is not blank and at most 220 characters, and differs from the current title | 4. Business rules | Built |
| `BR-30-5` | Summary advice is available only for a completed review; at most 4 points, each at most 300 characters; an item code not in the review is removed from the point | 4. Business rules | Built |
| `BR-30-6` | Applying in bulk runs one action at a time; a failure stops the run (D-30-6) | 4. Business rules | Built |
| `BR-30-7` | Suggestions, picks and advice are never stored; only their usage-log rows and ratings | 4. Business rules | Built |

### 6.39 Decision register, V1 to V70 (current system only)

11 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-30-1` | Every V30 AI answer is a **suggestion**. Applying one goes through the existing review actions and their rules (BR-27-1 to BR-27-12); the AI never changes the plan itself (D-27-9) | Decisions recorded by this BRD | In force |
| `D-30-2` | V30 AI runs only under the V9 rules: AI consent, daily limit, monthly cap. When AI cannot run, the review works fully and each panel says why (the D-27-9 messages) | Decisions recorded by this BRD | In force |
| `D-30-3` | The AI sees plan item codes, titles, statuses, estimates, cycle times and the requirement **source type**, never names of people (requirement owner names, partner names or contacts; AI-NFR-04) | Decisions recorded by this BRD | In force |
| `D-30-4` | **AI picks what to streamline** ranks the user's open goals and steps by how much a review would help, at most 5, each with a one-line reason; only goals and steps of the user's own plan, not completed, not archived and without an open review, are accepted. The rule cards of BRD 27 §6.2 stay and still work without AI; they are now **ranked** too (more open steps or tasks, then more overdue) | Decisions recorded by this BRD | In force |
| `D-30-5` | **Auto-suggest**: when the user opens the current stage of an open review and AI is available, suggestions load by themselves, once per review and stage in the browser session. "Suggest again" asks again. Each automatic request counts toward the daily limit like any other | Decisions recorded by this BRD | In force |
| `D-30-6` | **Apply all / apply selected**: suggestion cards get tick boxes; "Apply selected (n)" and "Apply all" apply them **one after another**, in the order shown. If one fails, the rest stop, the applied ones stay applied, and the panel says how many were applied. QUESTION cards (questions to ask yourself) have nothing to apply and are never ticked | Decisions recorded by this BRD | In force |
| `D-30-7` | **AI drafts stage 1**: a new stage 1 action, ANSWER, proposes for one item its requirement source, an owner as a **role** (for example "Me", "Mentor", "Funding body"; never a person's name), why it is needed, and a verdict. Applying it saves those four answers; the user can edit them first. Requirement owner stays required unless the source is NOT_SURE (BR-27-4) | Decisions recorded by this BRD | In force |
| `D-30-8` | **Simplify really edits**: a SIMPLIFY suggestion carries a proposed new title (and, when useful, a shorter description). The card shows the title in an editable box; applying it updates the step or task title and saves the reason as the simplify note. Leaving the box unchanged applies the AI's wording | Decisions recorded by this BRD | In force |
| `D-30-9` | **AI advice on the summary**: on a completed review (and during its 90-day follow-up), "Get AI advice" returns 2 to 4 short points on what to do next, each optionally tied to an item code, read from the summary and the items. Advice only; nothing to apply | Decisions recorded by this BRD | In force |
| `D-30-10` | **Ask the AI**: the Streamline review page joins the page assistant (BRD 15) as page `STREAMLINE`. The chat sees the review (anchor, stage, items as in D-30-3, summary) and answers questions; it proposes no change cards. Admins and cohorts can switch it off like any other page (AH-FR-57) | Decisions recorded by this BRD | In force |
| `D-30-11` | A coach viewing a participant's review read-only (D-27-10) sees no V30 AI controls | Decisions recorded by this BRD | In force |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 2. The seven features › 2.1 AI picks what to streamline (Streamline page) | - A card **"AI picks"** above the rule suggestions, with **Ask AI which to streamline**.<br>- The answer lists up to 5 goals or steps, best first: code, title, a one-line reason, and **Start review**.<br>- The rule cards stay below, now ranked. Without AI, only the rule cards show, with the usual message. |
| 2. The seven features › 2.2 Auto-suggest on each stage | - Opening the current stage of an open review loads suggestions automatically (D-30-5); the button reads **Suggest again**. |
| 2. The seven features › 2.3 Apply all / apply selected | - Each applicable card has a tick box. Above the cards: **Apply selected (n)** and **Apply all**.<br>- Progress shows "Applying 2 of 5…". When done, applied cards disappear and the panel says "Applied 5 suggestions." On a failure: "Applied 2 of 5. The rest were not applied." |
| 2. The seven features › 2.4 AI drafts stage 1 | - In stage 1, suggestions include **Draft answer** cards: source, owner (role), why needed, verdict, each editable on the card. **Apply** saves them for that item. These cards can be applied in bulk (§2.3). |
| 2. The seven features › 2.5 Simplify really edits | - In stage 3, a **Simplify** card shows "New title" in an editable box, prefilled with the AI's wording, and the reason. **Apply** changes the item's title. |
| 2. The seven features › 2.6 AI advice on the summary | - On the summary card: **Get AI advice**, then 2 to 4 points, each with an item code when it is about one item. |
| 2. The seven features › 2.7 Ask the AI | - The review page shows the page assistant's **Ask** button. The chat knows the review; quick questions include "What should I cut first?", "Why is this goal slow?", "What could repeat by itself?". |
| 3. Data and API | No migration.<br>**Change:** `POST /api/streamline-reviews/ai-candidates?language=` · **Detail:** AI-ranked goals and steps to streamline (D-30-4): `{ requestId, candidates: [{ anchorType, anchorId, code, title, reason }] }`<br>**Change:** `GET /api/streamline-reviews/candidates` · **Detail:** Unchanged shape; now ranked<br>**Change:** `POST /api/streamline-reviews/{id}/stages/{stage}/suggestions` · **Detail:** Suggestions gain `requirementSource`, `requirementOwner`, `whyNeeded` (ANSWER) and `newTitle`, `newDescription` (SIMPLIFY)<br>**Change:** `POST /api/streamline-reviews/{id}/summary-advice?language=` · **Detail:** `{ requestId, points: [{ text, itemCode }] }` (D-30-9)<br>**Change:** Page assistant · **Detail:** `STREAMLINE` added to the pages (request pattern, page switches, labels, help); `itemId` is the review id, checked as the user's own<br>**Change:** AI features · **Detail:** `STREAMLINE_PICK` and `STREAMLINE_ADVICE`, logged, rated and counted with the page assistant features |
| 5. Pages and components | - **Streamline list page**: the "AI picks" card (`StreamlineAiPicks`); ranked rule cards.<br>- **`StreamlineSuggestionsPanel`**: auto-suggest, tick boxes, Apply selected and Apply all, editable Draft answer and Simplify cards.<br>- **Summary card**: Get AI advice.<br>- **Review page**: wrapped in the page assistant for page `STREAMLINE`.<br>- **Admin and cohort page switches**: "Streamline" added.<br>- All new text has Khmer drafts (`km-review-v30.csv`). |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

5 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `SA-NFR-01` | No names of people sent to the AI (D-30-3), checked by tests | Non-functional requirements | Built |
| `SA-NFR-02` | WCAG 2.2 AA: tick boxes named after their card; bulk progress announced; editable fields labelled | Non-functional requirements | Built |
| `SA-NFR-03` | Khmer drafts for all new text in `km-review-v30.csv`; no clipping at 360px | Non-functional requirements | Built |
| `SA-NFR-04` | Backend tests for each new endpoint (ownership, AI off, invalid drafts dropped, limits) and for ANSWER and SIMPLIFY checks; frontend tests for auto-suggest, bulk apply, editable cards, picks and advice | Non-functional requirements | Built |
| `SA-NFR-05` | `mvn verify` (line ≥ 94%, branch ≥ 75%) and the SonarQube gate pass | Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

9 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `SAC-01` | With AI on, "Ask AI which to streamline" lists up to 5 of the user's own goals or steps with reasons; a goal with an open review or another user's goal never appears | Acceptance criteria | Built; UAT result not recorded |
| `SAC-02` | Opening stage 2 of an open review shows suggestions without pressing a button; reopening the same stage in the same session does not ask again; Suggest again does | Acceptance criteria | Built; UAT result not recorded |
| `SAC-03` | Ticking three cards and choosing Apply selected applies them in order; Apply all applies every applicable card; a failure stops the run and says how many were applied | Acceptance criteria | Built; UAT result not recorded |
| `SAC-04` | A stage 1 Draft answer, edited to source MENTOR and owner "Research mentor", saves those values on Apply | Acceptance criteria | Built; UAT result not recorded |
| `SAC-05` | A stage 3 Simplify card, with the new title edited, changes the step's title on Apply | Acceptance criteria | Built; UAT result not recorded |
| `SAC-06` | A completed review shows 2 to 4 advice points; an open review offers no advice | Acceptance criteria | Built; UAT result not recorded |
| `SAC-07` | The review page's Ask button answers questions about the review; with the page switched off by an admin, it says AI help is off on this page | Acceptance criteria | Built; UAT result not recorded |
| `SAC-08` | With AI consent off, every V30 panel shows why AI is missing and the review works fully | Acceptance criteria | Built; UAT result not recorded |
| `SAC-09` | Builds, tests, the coverage check and the SonarQube gate pass | Acceptance criteria | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Nov 24, 2026 |
| Document control | This is draft 30.0.0. It keeps every requirement in BRD 29.0.1 and the earlier BRDs. It improves the AI help in the **Streamline review** (BRD 27) in seven ways the product owner chose on 24 Nov 2026: AI picks what to streamline, suggestions load by themselves, several suggestions can be applied at once, AI drafts the stage 1 answers, Simplify suggestions really edit the item, AI gives advice on the summary, and the user can ask the AI a question about the review.<br>**Item:** Document · **Value:** Business Requirements Document (BRD) – Streamline AI addendum<br>**Item:** Version · **Value:** 30.0.0 – Draft<br>**Item:** Parent documents · **Value:** BRD 27 (Streamline review; D-27-3 stage order, D-27-6 requirement owner, D-27-9 AI suggestions under consent and limits, D-27-10 coach read-only, §6.2 candidates), BRD 15 (page assistant, AH-FR-01 to AH-FR-12, page switches AH-FR-57), BRD 9 (AI consent, daily limit, monthly cap; AI-NFR-04 no partner names to AI), BRD 11 (PB-FR-34 rating)<br>**Item:** Business owner · **Value:** To be confirmed<br>**Item:** Product owner · **Value:** To be confirmed<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 30.0.0 · **Change:** First draft, from the product owner's request of 24 Nov 2026 ("improve AI assistant on Streamline can do suggestions"), with the seven improvements chosen the same day · **Author:** BA |
| Implementation phases | **Phase:** 1 · **Content:** Backend: ANSWER and SIMPLIFY fields, AI candidates, ranked rule candidates, summary advice, page assistant STREAMLINE; tests<br>**Phase:** 2 · **Content:** Frontend: suggestions panel (auto-suggest, bulk apply, editable cards), AI picks, summary advice, page assistant on the review page, page switch; tests<br>**Phase:** 3 · **Content:** `km-review-v30.csv`, CHANGELOG, `UAT_V30.md`, user guide section |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

3 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-30-1` | Should auto-suggest also run on a stage the user reopens later in another session? · **Proposed answer:** Yes, once per session (D-30-5); a stored "seen" flag is not needed | Open questions | Proposed answer; product owner to confirm |
| `Q-30-2` | Should the missing BRD 27 §6.2 rule (a step whose median cycle time doubled in 90 days) be built now? · **Proposed answer:** In a follow-up, once enough tasks have start times | Open questions | Proposed answer; product owner to confirm |
| `Q-30-3` | Should Apply all ask for confirmation first? · **Proposed answer:** No: each change can be undone (delete restores, merge restores, titles can be edited back); the panel shows what was applied | Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
