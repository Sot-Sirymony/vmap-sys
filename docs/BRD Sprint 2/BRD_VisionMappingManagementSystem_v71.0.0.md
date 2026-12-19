# Business Requirements Document

> **Document note:** BRD **V71.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md) (final built
> version 70.0.0). Everything in that baseline stays in force unless a requirement below changes it.
>
> **Version number:** an earlier BRD 71.0.0 ("One thing" on Today) was built and then rolled back on 19 Dec 2026
> (commits `50001d1`, `aa50258`). It is not part of the system. This document takes over the number V71.0.0; the IDs
> of the rolled-back BRD (FR-71-xx, D-71-x, Q-71-x and others, in git history at commit `7176da6`) are retired and
> mean nothing here.
>
> **Source:** the product owner's draft `brd_vms_v72_0_0.md` (19 Dec 2026), checked against the code on `main`
> (commit `44b43fb`). Section 2 lists what the code already does, so the requirements only ask for what is missing.
> Statements not found in any source are marked **Assumption**; missing facts are marked `[TBC]`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v71.0.0 · **Status:** Draft for product owner review ·
> **Date:** 19 Dec 2026

---

## 1. Executive Summary

The system now covers the whole Vision Mapping method: plan (Build my plan, Plan checklist, Vision Map), do (Today,
Daily Log, Tasks board), get unstuck (Obstacles, Helpers, Partners, Get help) and review (Reviews, Streamline). Each
part works, but a normal day still means moving between pages: the Daily Log is read and written on its own page,
closing the day and writing the evening reflection are two separate forms, a new plan does not put anything on Today,
and a stuck item offers different actions on different pages.

V71.0.0 is a usability release. It adds no new method concepts, no new AI features and no AI cost. It does five
things:

1. **One daily flow:** read and capture the Daily Log verse from Today, and close the day and reflect in one sheet.
2. **From plan to action:** a new plan can put its first task straight into Today's Focus.
3. **Catch up:** a calm, rule-based way to sort a pile of late items one at a time.
4. **The same actions on every stuck item:** Get help and Break into smaller tasks wherever a blocked item is shown.
5. **Safer forms on any device:** unsaved text survives a reload, phone screens keep the main button in reach, every
   save shows its result next to the field, and new text has a Khmer version before release.

---

## 2. Project Background

### Current state (checked in the code, 19 Dec 2026)

| Area | What the system does now | Where |
|---|---|---|
| Daily Log on Today | Today shows a **Daily Log card** (V66): how many of the four required steps are done (read, capture, plan, reflect), the streak, and an **Open the Daily Log** button. The card is hidden when the user hides the wisdom features. | `DailyLogTodayCard.tsx` |
| Top 3 | Today's Focus and the Daily Log's "Today's top 3" are the same list (D-67-1). | `DailyLogPage.tsx` |
| Daily Log routine | Five steps on its own page: 1 Read the Proverbs chapter for the date (tap a verse to capture it), 2 Capture it in your own words, 3 Plan (one action, Next dream step, top 3), 4 Execute (optional), 5 Reflect (applied, what happened, lesson). | `DailyLogPage.tsx` |
| Close the day | A dialog on Today (V52, FR-52-18) asks the five daily review questions, drafted from the day's records without AI, and saves or updates today's Daily review. It does not ask the Daily Log reflection questions or for a gratitude note. | `CloseDayDialog.tsx` |
| Gratitude | Only the Reviews page form takes a gratitude note (it creates a gratitude entry). | `ReviewsPage.tsx` |
| Plan my day | Today's Plan my day (V55, FR-55-06) shows the day at a glance (late, due today, in progress, coming up), lists late items first, lets the user pick up to 3 for Focus and checks whether they fit the hours available. | `PlanMyDayDialog.tsx` |
| Today rows | Tick with a 10-second Undo; row menu with Start, Move to…, I'm blocked and Open details, shown as a bottom sheet on a phone. A stuck row offers Unblock and Get help (FR-55-04). | `TodayRow.tsx`, `useTodayDay.ts` |
| Customise Today | Blocks the user can hide: Why line on focus items, Also today, Check-in, Habits, This week; plus **Start on Today** (open Today first after sign-in), off by default (Q-55-6). | `CustomiseTodayDialog.tsx` |
| Plan added (Build my plan) | Shows what was added, Undo, and next steps: **See it on the vision map** (primary), Open the plan checklist, Write to new contacts, Build more. Nothing is put on Today. | `PlanAdded.tsx` |
| Plan checklist | When the core plan is ready: "Your core plan is ready." with **Go to Today** and **See the timeline**. Go to Today only opens the page. | `PlanPage.tsx` (FR-54-13) |
| Stuck items | Tasks board: Get help. Vision Map tree: a task blocked several times shows "Blocked {count} times. Break it down…" and **Break into smaller tasks**; there is no Get help in the tree. Today: I'm blocked, Unblock, Get help; no Break into smaller tasks. | `TasksBoardPage.tsx`, `VisionMapTree.tsx`, `TodayRow.tsx` |
| Archive | Tick boxes and "Archive selected (n)" on the Vision Map tree (V29). No reason box in the interface (removed in 29.0.1). | V29 |
| Activity | The server knows a user's last plan activity: the latest change to a step, task or attitude check-in. Today visits are not recorded. | `ActivityService.lastActivity` |
| Unsaved text | Build my plan warns before leaving the page. Other forms lose unsaved text on reload. | `useLeaveGuard.ts` |
| Browser storage | Sign-in: "Remember me" keeps the session in `localStorage`, otherwise `sessionStorage`. Page view choices are kept in `localStorage` (`useStoredState`). No plan or journal text is kept in the browser. | `AuthContext.tsx` |
| Khmer | Text without a Khmer entry falls back to English. Tests check placeholders in Khmer entries but not that new text has a Khmer entry. | `i18n.test.ts` |
| Interface styles | Modern, Classic, Liquid Glass and Tracker. | `ThemeModeContext.tsx` |
| Quality gates | Backend JaCoCo line ≥ 94%, branch ≥ 75%; SonarQube new-code gate in CI. | `backend/pom.xml`, CI |

### Problems addressed

| ID | Area | Problem | Impact |
|---|---|---|---|
| P-71-01 | Daily routine | To read the chapter, capture a verse or reflect, the user leaves Today for the Daily Log page. Evening means two forms: Close the day on Today and Reflect on the Daily Log. | A split habit: the Daily Log or the review is often skipped. |
| P-71-02 | Plan to action | After Build my plan or the Plan checklist, nothing of the new plan is on Today; the user must find the first task. | Momentum drops right after planning. |
| P-71-03 | Late work | After a few days away, Today shows a long Late list. Plan my day picks three items but does not help sort the rest. | Guilt and drop-out instead of a fresh start. |
| P-71-04 | Stuck items | Each page offers different actions for a blocked item (see the table above). | The user must remember which page can do what. |
| P-71-05 | Words | Some labels for statuses and obstacle types differ between Today, the Tasks board, the Vision Map and the V70 Obstacles, Helpers and Partners pages. **Assumption**: no full list of the differences exists yet. | Extra thinking during daily use. |
| P-71-06 | Lost text | A reload or a wrong tap loses what was typed in a dream, obstacle, message or reflection. | Lost work and lost trust. |
| P-71-07 | Phone | On some drawers and long forms the main button scrolls out of reach on a 360 px screen. | Slower check-ins on a phone. |
| P-71-08 | Khmer | New text can ship without a Khmer entry and nothing warns about it. | Mixed-language screens for Khmer users. |

---

## 3. Business Objectives

**Business goal:** make the daily loop (plan, do, get unstuck, reflect) possible from Today, without new concepts or
cost.

### Short-term Goals

| Goal No. | Goal Description | Target | KPI | Duration |
|---|---|---|---|---|
| BO-71-01 | One daily habit | ≥ 50% of active user-days | Share of active days with both a Focus item done and a complete Daily Log (read, capture, plan, reflect) | 90 days after release |
| BO-71-02 | Faster first action | ≤ 60 seconds (median) | Time from opening Today to starting or ticking the first item (usability test rounds; **Assumption**: no in-app analytics exist, see Constraints) | 90 days after release |
| BO-71-03 | Re-engage after a break | ≥ 40% | Share of users with no plan activity for 3+ days who finish Catch up and complete at least one item within 24 hours | 90 days after release |

### Long-term Goals

| Goal No. | Goal Description | Target | KPI | Duration |
|---|---|---|---|---|
| BO-71-04 | Less late work | Down 25% against the V70 baseline | Median number of items more than 7 days late per active user (server data) | 6 months after release |
| BO-71-05 | No regressions | 100% | Existing automated tests pass, including all business rules of the baseline BRD (Sections 6.36 and 6.38), the US$20 monthly AI cap (D-3) and the ASVS 5.0 Level 2 security tests | Every release |

---

## 4. Project Scope & Deliverables

### Project Scope

| S. No. | Task Name | Task Description | In-Scope / Out-Scope |
|---|---|---|---|
| 1 | Daily Log from Today | Read and Capture on the Daily Log card on Today; the card becomes a Customise Today block | In-Scope |
| 2 | Close the day and reflect | One sheet for the Daily review, the Daily Log reflection and an optional gratitude note | In-Scope |
| 3 | First task to Today | "Put my first task on Today" on Plan added and the Plan checklist | In-Scope |
| 4 | Catch up | Notice and a one-item-at-a-time sort of late items (rule-based) | In-Scope |
| 5 | Stuck item actions | Get help and Break into smaller tasks on Today, Tasks board, Vision Map tree and record details | In-Scope |
| 6 | Shared words | One term list for statuses, obstacle types and stuck actions, applied to the pages above | In-Scope |
| 7 | Draft recovery | Restore unsaved text in Dream, Obstacle, Message and Daily Log reflection forms | In-Scope |
| 8 | Phone action bar | Main button kept in reach on 360 px screens for the screens changed here | In-Scope |
| 9 | Save states | Saving / Saved / Not saved shown next to what was changed, on the screens changed here | In-Scope |
| 10 | Khmer check | Automated check that new and changed text has a Khmer entry | In-Scope |
| 11 | Method changes | Any change to the Vision Mapping method, the six chains, the 15 modules or the progress roll-up | Out-Scope |
| 12 | Streamline order | Removing the Streamline stage order (D-27-3) | Out-Scope |
| 13 | AI | New AI features, AI that saves without the user (AI-FR-04), or a higher AI budget than US$20 a month (D-3) | Out-Scope |
| 14 | Removing the Daily Log page | The `/daily-log` page stays (D-71-01) | Out-Scope |
| 15 | Native apps and push | iOS or Android apps, push notifications, emails sent from the user's address | Out-Scope |
| 16 | The rolled-back "One thing" Today | The earlier BRD 71 layout is not brought back | Out-Scope |

### Project Deliverables

| S. No. | Deliverable Name | Deliverable Description | Owner |
|---|---|---|---|
| 1 | Frontend changes | Today, Daily Log card, Close the day, Plan added, Plan checklist, Catch up, stuck actions, draft recovery, phone bar, save states | Development (Claude Code) |
| 2 | Backend changes | Daily Log save from Close the day; Catch up list (if needed); any endpoint follows the V33 controller standard | Development (Claude Code) |
| 3 | Term list | One table of status, obstacle-type and action labels in English and Khmer | Product Owner and Development |
| 4 | Automated tests | Unit, component and flow tests for every FR; Khmer entry check in CI | Development (Claude Code) |
| 5 | UAT script | `docs/UAT_V71.md` covering Section 8 | Development; run by Product Owner |
| 6 | Khmer review file | `docs/km-review-v71.csv` with every new or changed string | Development; reviewed by Khmer reviewer |
| 7 | Documentation | `docs/USER_GUIDE.md`, `docs/CHANGELOG.md`, `docs/API.md` (if endpoints change) | Development (Claude Code) |

---

## 5. Assumptions & Constraints

### Assumptions

1. **Assumption:** the existing Daily Log, Review, Focus (top 3) and gratitude records can hold everything this
   release saves; no new table is needed except, if chosen, a field for Catch up dismissal (Q-71-03).
2. **Assumption:** "no plan activity for 3 days" (from `ActivityService.lastActivity`) is a fair stand-in for "has not
   visited Today for 3 days", because Today visits are not recorded (Q-71-02).
3. **Assumption:** the V70 Obstacles, Helpers and Partners pages already use the wording the product owner wants; the
   term list starts from them.
4. **Assumption:** usability test rounds, as used for V46 to V58, will measure BO-71-02.

### Constraints

1. No new AI calls; all new flows work when AI is off or over budget (D-3, BR-71-04).
2. No in-app usage analytics exist; objectives are measured from server records and usability tests. Adding
   analytics would need its own privacy review.
3. DESIGN.md applies: one primary button per screen, calm wording, blue for actions, green/amber/red only on labels,
   dates and notices.
4. The four interface styles (Modern, Classic, Liquid Glass, Tracker) must all work.
5. Obstacles stay attached to a step or task (D-17-1); the Get help flow keeps that rule.
6. Reflections, gratitude notes and inner blockers stay private by default.
7. CI gates: backend line coverage ≥ 94% and branch ≥ 75%; SonarQube new-code gate; frontend tests run as in CI with
   a 20-second test timeout.
8. `sessionStorage` is per browser tab: a draft can be restored after a reload in the same tab, not after the tab is
   closed (D-71-03).

---

## 6. Functional Requirements

### 6.1 One daily flow (Today and Daily Log)

| ID | Requirement | Priority |
|---|---|---|
| FR-71-01 | The Daily Log card on Today lets the user do steps 1 and 2 without leaving Today: show the chapter for the date with a link to read it, a **Mark as read** action, and **Capture a verse** (verse reference, own words, optional area and why), saving to the same Daily Log and verse records as the Daily Log page. | Must |
| FR-71-02 | The card keeps its progress line (n of 4 steps, streak) and **Open the Daily Log** for steps 3 to 5. | Must |
| FR-71-03 | **Daily Log** becomes a block in Customise Today (shown by default). Hiding the wisdom features still hides it, whatever the block setting. | Must |
| FR-71-04 | Close the day becomes one sheet with three parts: (1) the five daily review questions as today; (2) the Daily Log reflection (Did I apply it?, What happened?, Lesson), when wisdom features are shown; (3) an optional gratitude note. One **Save** saves the Daily review, the Daily Log reflection and, if written, one gratitude entry. | Must |
| FR-71-05 | If part of the save fails, the sheet says which part was not saved, keeps the typed text and offers **Try again** for that part only. | Must |

### 6.2 From plan to action

| ID | Requirement | Priority |
|---|---|---|
| FR-71-06 | The Plan added screen and the "Your core plan is ready" message on the Plan checklist offer **Put my first task on Today**. It adds the plan's first open task (earliest due date, then plan order) to today's Focus and opens Today with that item highlighted. | Must |
| FR-71-07 | If Focus already holds three items, the action opens Today with the "Your top 3 is full" choice (replace one or keep my three), as Plan my day does. | Must |
| FR-71-08 | If the plan has no open task, the action is not shown; **Go to Today** stays on the Plan checklist. | Should |

### 6.3 Catch up

| ID | Requirement | Priority |
|---|---|---|
| FR-71-09 | When the user has 5 or more late items, or has had no plan activity for 3 or more days and has at least one late item, Today shows a calm notice in the existing Notices area: "{n} items moved past their dates. Sort them one at a time?" with **Catch up** and **Not now**. Thresholds: Q-71-02. | Must |
| FR-71-10 | **Not now** hides the notice until the next day (Q-71-03 decides whether this is per device or per account). | Must |
| FR-71-11 | **Catch up** shows the late items one at a time, oldest first, then by priority (the Plan my day order). Each item has four actions: **Done** (10-second Undo), **Do today** (adds to Focus if there is room, otherwise the top-3-full choice), **Move** (Tomorrow, Next week, Pick a date) and **Archive** (confirmation, no reason box). A **Skip** link moves to the next item without changes. | Must |
| FR-71-12 | Catch up ends with a short summary (done, moved, archived, skipped, added to Focus) and **Back to Today**; Today updates without a page reload. | Must |
| FR-71-13 | While the Catch up notice is shown, Catch up is the only primary button on Today; Plan my day shows as a secondary button. | Should |

### 6.4 The same actions on every stuck item

| ID | Requirement | Priority |
|---|---|---|
| FR-71-14 | A blocked task or step shown on Today, the Tasks board, the Vision Map tree or the record details drawer offers **Get help** and **Break into smaller tasks** (tasks only), in that order, with the same labels. | Must |
| FR-71-15 | **Get help** opens the existing Get help dialog with that task or step already chosen; the obstacle it creates is saved on that task or step (D-17-1). | Must |
| FR-71-16 | **Break into smaller tasks** opens the existing Vision Map action for that task. | Must |
| FR-71-17 | A term list (Deliverable 3) fixes one English label and one Khmer label for each status, obstacle type and stuck action. Today, the Tasks board, the Vision Map, Obstacles, Helpers and Partners use it. A test fails if a changed screen uses a label that is not in the list. | Should |

### 6.5 Safer forms on any device

| ID | Requirement | Priority |
|---|---|---|
| FR-71-18 | The Dream, Obstacle and Message forms and the Daily Log reflection keep unsaved text in `sessionStorage` while the user types. After a reload in the same tab, the form offers **Restore what you typed** and **Discard**. | Must |
| FR-71-19 | A saved or discarded draft is removed at once. All drafts are removed on sign-out and when the session ends. | Must |
| FR-71-20 | At widths up to 599 px, the Close the day sheet, Catch up and the record details drawer keep their main button in a bar fixed to the bottom of the screen, with safe-area padding and touch targets of at least 44 × 44 px. | Must |
| FR-71-21 | On the screens changed by this release, every save shows its state next to what was changed: *Saving…*, then *Saved* (fades after a moment), or *Not saved* with **Try again**. A toast alone is not enough. | Should |
| FR-71-22 | A CI test lists the interface text used by changed components and fails when a string has no Khmer entry. | Must |
| FR-71-23 | New sheets, notices and bars: modal sheets keep keyboard focus inside, return focus on close and close with Escape; motion and transparency respect `prefers-reduced-motion` and `prefers-reduced-transparency`. | Must |

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-71-01 | Performance | Today, with the Daily Log card, is usable within 1.5 s (p95) on a 4G phone connection with up to 50 open items. Catch up moves to the next item within 300 ms after an action. |
| NFR-71-02 | Accessibility | WCAG 2.2 AA on new and changed components, in all four interface styles; text contrast at least 4.5:1, including Liquid Glass. |
| NFR-71-03 | Privacy and security | Drafts are kept only in `sessionStorage`, never in `localStorage`, and never sent to the server or to AI. Reflections and gratitude notes stay out of Management Reports, PDFs and AI prompts unless the user agrees (as today). |
| NFR-71-04 | Testing | Backend line coverage ≥ 94%, branch ≥ 75%; SonarQube new-code gate passes; component tests for FR-71-01 to FR-71-23 and one flow test each for Close the day, Catch up and Put my first task on Today. |
| NFR-71-05 | API standard | Any new endpoint follows the V33 controller standard (`/api/v1/...`, `ResponseEntity<T>`, DTO records, `@Valid`, OpenAPI annotations). |
| NFR-71-06 | Cost | No new AI calls (BR-71-04). |
| NFR-71-07 | Language | Every new or changed string has a Khmer first draft in `km.ts` and a row in `docs/km-review-v71.csv`; calm wording, never "Failed" for late work. |

### Business rules

| ID | Rule |
|---|---|
| BR-71-01 | The Daily Log card, Close the day reflection and Catch up are optional; hiding or dismissing them never blocks other work or marks a plan incomplete. |
| BR-71-02 | Text saved from Today goes into the same records the Daily Log, Reviews and verse pages use; no duplicate records. |
| BR-71-03 | Get help started from any page keeps D-17-1: the obstacle is attached to the task or step, never to a dream or goal. |
| BR-71-04 | Daily Log card, Close the day, Put my first task on Today, Catch up and draft recovery make no AI call. |
| BR-71-05 | Catch up never changes an item without the user's tap on that item; Skip changes nothing. |
| BR-71-06 | Focus holds at most three items, whichever page adds them. |

### Decisions

| ID | Decision | Reason |
|---|---|---|
| D-71-01 | Bring the Daily Log into Today through the existing card; keep the `/daily-log` page. | Users who like the full reading page keep it; others can stay on Today. |
| D-71-02 | Catch up is rule-based. | Fast, free, predictable, and works when AI is off or over budget. |
| D-71-03 | Drafts use `sessionStorage`, cleared on sign-out. | Protects privacy on shared devices; covers the common case (reload, wrong tap). |
| D-71-04 | Catch up reuses the existing actions (tick with Undo, Move to, Focus, Archive) rather than new ones. | Less to learn; the rules for those actions already have tests. |

---

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-71-01 | With wisdom features shown, Today's Daily Log card shows the chapter for the date; **Mark as read** and **Capture a verse** save, and the Daily Log page shows them at once. |
| AC-71-02 | With wisdom features hidden, the Daily Log card and the reflection part of Close the day are not shown. |
| AC-71-03 | Close the day with all three parts filled: one Save creates or updates today's Daily review, saves the Daily Log reflection and creates one gratitude entry. If one part fails, the others are saved and the failed part offers Try again with the text kept. |
| AC-71-04 | After Build my plan, **Put my first task on Today** puts the plan's first open task in Focus and opens Today with it highlighted. With three items already in Focus, the top-3-full choice appears instead. |
| AC-71-05 | A user with 6 late items sees the Catch up notice. They can sort all 6 (Done, Do today, Move, Archive or Skip), see the summary and return to an updated Today without a page reload. Undo after Done restores the item. |
| AC-71-06 | A user with 2 late items and plan activity yesterday sees no Catch up notice. **Not now** hides the notice until the next day. |
| AC-71-07 | A blocked task shows **Get help** and **Break into smaller tasks** on Today, the Tasks board, the Vision Map tree and the record details drawer, with the same labels. Get help from the Vision Map saves the obstacle on that task. |
| AC-71-08 | Reloading the tab while writing a dream or a reflection offers to restore the text; Restore brings it back; signing out removes it. |
| AC-71-09 | At 360 px wide, Today, Catch up and the Close the day sheet have no sideways scroll, and their main buttons stay on screen and are at least 44 × 44 px. |
| AC-71-10 | CI fails when a changed component uses English text with no Khmer entry. |
| AC-71-11 | No AI request is made during AC-71-01 to AC-71-09 (checked in the AI usage log). |
| AC-71-12 | All existing automated tests and CI gates pass. |

---

## 9. Project Timeline and Deliverables

### Project Timeline

| S. No. | Phase | Task Name | Task Description | Start Date | End Date | Duration | Owner |
|---|---|---|---|---|---|---|---|
| 1 | 0 | Answer open questions | Product owner answers Q-71-01 to Q-71-06 | `[TBC]` | `[TBC]` | `[TBC]` | Product Owner |
| 2 | 1 | One daily flow and first task | FR-71-01 to FR-71-08, BR-71-01, BR-71-02, BR-71-06 | `[TBC]` | `[TBC]` | `[TBC]` | Development (Claude Code) |
| 3 | 2 | Catch up and stuck actions | FR-71-09 to FR-71-17, BR-71-03, BR-71-05, term list | `[TBC]` | `[TBC]` | `[TBC]` | Development (Claude Code) |
| 4 | 3 | Safer forms, phone, Khmer, access | FR-71-18 to FR-71-23 | `[TBC]` | `[TBC]` | `[TBC]` | Development (Claude Code) |
| 5 | 4 | UAT, Khmer review, usability test | Run `docs/UAT_V71.md`; review `docs/km-review-v71.csv`; one usability round for BO-71-02 | `[TBC]` | `[TBC]` | `[TBC]` | Product Owner, Khmer reviewer |

Each phase is built in full, frontend and backend, and passes CI before the next starts.

---

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| S. No. | Key Risk | Risk Identified in Detail | Impact on Project | Mitigation Plan |
|---|---|---|---|---|
| 1 | Busier Today | The Daily Log card, Catch up notice, Plan my day and Close the day all compete for attention on one page. | Goes against DESIGN.md ("always know my next step") and repeats why the earlier V71 was rolled back. | One primary button at a time (FR-71-13); Daily Log card can be hidden (FR-71-03); review the page in a usability round before release. |
| 2 | Partial saves | Close the day saves to three records. | A user may think everything saved when one part failed. | Per-part result and Try again (FR-71-05); flow test for a failed part. |
| 3 | Wrong activity signal | "No plan activity" is not the same as "did not open Today". | Catch up may show too often or too rarely. | Product owner decides (Q-71-02); thresholds kept in one place so they are easy to change. |
| 4 | Lost drafts | `sessionStorage` is cleared when the tab closes. | Users may expect drafts to survive a closed tab. | Say it in the user guide; revisit only with a privacy review (D-71-03). |
| 5 | Term list scope | Applying one term list may touch many screens and Khmer strings. | Phase 2 could grow. | Limit FR-71-17 to the six pages named; record other screens in TODOS.md. |
| 6 | Liquid Glass contrast | New notices and bars over glass backgrounds can fall below 4.5:1. | Accessibility failure (NFR-71-02). | Test contrast in all four styles; use solid fills under text. |

---

## 11. Project Team

### Project Team Structure

| Role | Responsibility | Name |
|---|---|---|
| Product Owner | Answers open questions, accepts the release, runs UAT | `[TBC]` |
| Development | Builds and tests all phases (Claude Code acting as senior full-stack engineer) | Claude Code |
| Khmer reviewer | Reviews `docs/km-review-v71.csv` | `[TBC]` |
| Content advisor | Checks the Daily Log wording on Today | `[TBC]` |

### Stakeholders

| Stakeholder | Interest |
|---|---|
| Participants (users) | A shorter daily routine; recovering after a break |
| Coaches | Participants who stay active; no change to what coaches can see |
| Khmer-first users | Complete Khmer text on new screens |
| Product Owner | Fewer page switches, no extra AI cost |

---

## 12. Project Sign Off Sheet

**Project Name:** Vision Mapping Management System (vmap-sys), BRD version 71.0.0

**Project Manager:** `[TBC]`

**Date:** `[TBC – to be filled when this sheet is submitted]`

### Signatories

| Role | Name | Signature | Date |
|---|---|---|---|
| Product Owner | `[TBC]` | | |
| Project Sponsor | `[TBC]` | | |

### Deliverables Accepted

| S. No. | Deliverable Name | Deliverable Status | Comments |
|---|---|---|---|
| 1 | Frontend changes | `[TBC]` | |
| 2 | Backend changes | `[TBC]` | |
| 3 | Term list | `[TBC]` | |
| 4 | Automated tests | `[TBC]` | |
| 5 | UAT script | `[TBC]` | |
| 6 | Khmer review file | `[TBC]` | |
| 7 | Documentation | `[TBC]` | |

### User Acceptance Criteria Met

`[TBC]`: AC-71-01 to AC-71-12, to be ticked after UAT.

### Project Closure

`[TBC]`: closed when all phases are built, CI passes, UAT and the Khmer review are signed off.

### Acknowledgment of Stakeholder Satisfaction

`[TBC]`

### Closure Activities

1. Run `docs/UAT_V71.md` and record the results.
2. Finish the Khmer review of `docs/km-review-v71.csv`.
3. Run one usability round and record BO-71-02.
4. Record the BO-71-04 baseline (late items per active user) on release day.
5. Add V71 to the consolidated BRD (Section 9 and a `versions/BRD_V71.md` file).

**Open questions**

| ID | Question | Proposed answer | Owner |
|---|---|---|---|
| Q-71-01 | Start on Today already exists and is off by default (Q-55-6). Should it be on by default for accounts created after V71? | Yes for new accounts; existing users keep their setting. | Product Owner |
| Q-71-02 | Catch up thresholds: 5 or 7 late items? 3 days without plan activity, or record real Today visits (a new field)? | 5 items; 3 days of no plan activity. | Product Owner / Lead coach |
| Q-71-03 | Should **Not now** hide Catch up on this device only (like Plan my day's "Not today") or on every device (needs a field on the account)? | This device only. | Product Owner |
| Q-71-04 | On Plan added, which button is primary: **Put my first task on Today** or **See it on the vision map**? | Put my first task on Today. | Product Owner |
| Q-71-05 | Is gratitude in Close the day wanted for everyone, or only when wisdom features are shown? | Everyone. | Product Owner |
| Q-71-06 | Who reviews the new Khmer text before release? | `[TBC]` | Product Owner |

### Closure Statement

`[TBC]`: to be written when the release is accepted.

---

### Changes from the draft (`brd_vms_v72_0_0.md`)

| Draft item | Change | Reason |
|---|---|---|
| Version V72.0.0, "V71 skipped" | Written as V71.0.0; the rolled-back BRD 71 IDs are retired. | Product owner's request. |
| Layout | Follows `BRD_Template.md` (Sections 1–12). | Sprint 2 standard. |
| FR-72-01 new Daily Wisdom card | Extends the existing Daily Log card (FR-71-01 to FR-71-03) and respects the hide-wisdom setting. | Today already has a Daily Log card (V66). |
| FR-72-02 "extend Close the day" | Kept; Daily Log reflection fields named as they are in the system; gratitude added as a third part; partial-save rule added. | Close the day (V52) only saves the Daily review. |
| FR-72-03 | Adds the task to Focus, not just "highlight"; handles a full top 3. | The Plan checklist already has Go to Today, which only opens the page. |
| FR-72-04/05 Catch up | Uses plan activity (Today visits are not recorded); notice goes in the existing Notices area; Archive has no reason box; Skip added. | V29 removed the archive reason; Plan my day already covers picking three. |
| FR-72-06 vocabulary | Made testable through a term list (FR-71-17). | "One term per type" could not be tested as written. |
| FR-72-07 | Scope set by what is missing on each page; "V17 smaller-tasks dialog" corrected to the Vision Map's Break into smaller tasks action. | Today and the Tasks board already have Get help; the Vision Map has Break into smaller tasks but no Get help. |
| FR-72-09 to FR-72-10 | Limited to screens changed in this release. | Phone bottom sheets and sticky buttons already exist on Today and Plan my day. |
| BO-72-05 "BR-1 to BR-70" | Refers to Sections 6.36 and 6.38 of the baseline BRD. | Those IDs do not exist. |
| NFR-72-03 "zero sensitive text in localStorage" | Limited to drafts. | The sign-in session uses `localStorage` when "Remember me" is ticked. |
| NFR-72-04 "≥ 80% coverage" | Uses the real gates: backend line ≥ 94%, branch ≥ 75%, Sonar new-code gate. | Matches `backend/pom.xml` and CI. |
| AC-72-02 "Undo on accidental task ticks" | Removed from Close the day. | Ticks already have a 10-second Undo (V52); not part of Close the day. |
| Q-72-01 Start on Today | Reworded: the setting exists, off by default. | Built in V55. |
