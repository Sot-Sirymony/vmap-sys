# Business Requirements Document

> **Document note:** BRD **V128.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V128 adds a **Roadmap** tab to the Vision Map pages, which draws one dream's
> plan as a path from top to bottom. It extends D-37-3 (the Vision Map tab bar).
>
> **Source:** the product owner's request of 27 Dec 2026 to find a way to develop a road map like the attached image
> (a "Frontend Developer" roadmap), shown as one more tab under the Vision Map page.
>
> **Checked against** `main` at `23d5a87`, by reading the source, before building.
>
> **Document ID:** BRD_VMS_v128 · **Status:** Built; UAT to do · **Date:** 27 Dec 2026

---

## 1. Executive Summary

The Vision Map shows a plan as a tree and as a Timeline. Neither shows it as a **route**: what comes first, what comes
next, and where I am now. V128 adds a Roadmap tab that draws a dream's goals on a centre line, with their steps as
branches on each side.

- **Project Name:** Roadmap tab.
- **Business Objective:** A person sees the whole path to a dream, and their place on it, on one screen.
- **Project Scope:** One new read-only page under the Vision Map.
- **Key Stakeholders:** Product owner, users, coaches, developer.
- **Feasibility:** **Possible.** No new table, API or library is expected.

## 2. Project Background

| Topic | Before V128 (read in the code) |
|---|---|
| Vision Map tabs | Map, Timeline, Management Report, Reports (`visionMapTabs` in `nav-items.ts`) |
| Plan data | Dream → Goal → Step → Task, already read by the list APIs that the Timeline page uses |
| Order | Goals have `sortOrder`; steps have `sequenceNumber`, and may have `startsAfter` |
| State | Goals, steps and tasks have `status` and `progressPercent` |
| Other choice on a step | `backupPath` and `activePath` |

- **Business Problem:** The tree is for editing and the Timeline is for dates. A plan with few dates has no picture of
  its order.
- **Business Opportunity:** The order, state and progress are already stored, so the picture needs no extra typing.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-128-1 | See the route of a dream | All its goals and steps are on one page, in order |
| BO-128-2 | See where to go next | The next step is marked without opening any record |
| BO-128-3 | No extra work | An existing dream has a roadmap with nothing new typed |

## 4. Project Scope & Deliverables

**In scope:** the tab, the diagram for one dream, the record drawer from a box, the phone layout, English and Khmer.

**Out of scope:** editing or dragging on the diagram; ready-made roadmaps (such as "Frontend Developer"); all dreams on
one diagram; export to image or PDF; sharing; AI-made roadmaps; showing roadmaps through the Claude connector.

| ID | Deliverable |
|---|---|
| DL-128-1 | Route `/vision-map/roadmap` and the fifth tab |
| DL-128-2 | The roadmap diagram and its phone list |
| DL-128-3 | Tests, CHANGELOG, User Guide, `docs/UAT_V128.md` |

## 5. Assumptions & Constraints

- The roadmap in the image is an example of the **look**. Its content and artwork are not copied.
- The frontend stack in `AGENTS.md` stays. The diagram is built with HTML, CSS and SVG, with no new library.
- `DESIGN.md` sets the colours, sizes and controls.

### 5.1 Decisions

The product owner agreed D-128-1 on 27 Dec 2026, then asked for all phases to be built. D-128-2 to D-128-4 were taken
as proposed; the product owner can change them.

| ID | Question | Options | Choice |
|---|---|---|---|
| D-128-1 | What does the roadmap show? | **A.** The person's own dream plan. **B.** Ready-made learning roadmaps. **C.** B, copied into a dream. | **A (agreed)**: it uses data the app has. B and C need content to be written and kept up to date |
| D-128-2 | Can the diagram be edited? | **A.** Read only; a box opens the record. **B.** Add and drag on the diagram. | **A**: the tree already edits |
| D-128-3 | Where are tasks? | **A.** Hidden until a step is opened. **B.** Always shown. | **A**: the page stays readable |
| D-128-4 | Name of the tab | **A.** Roadmap. **B.** Path. | **A** |

## 6. Functional Requirements

| ID | Requirement |
|---|---|
| FR-128-01 | The Vision Map tab bar has **Roadmap** after Timeline, at `/vision-map/roadmap`. |
| FR-128-02 | The page shows one dream. A dream picker changes it, and the address holds it (`?dreamId=`). |
| FR-128-03 | On a dream's page (`/dreams/{id}`), the tab opens that dream's roadmap. |
| FR-128-04 | The dream is at the top. Its goals follow downward on a centre line, ordered by `sortOrder`. |
| FR-128-05 | Each goal's steps branch from it, ordered by `sequenceNumber`. The first goal's steps are on the right, the next goal's on the left, and so on. |
| FR-128-06 | A step with `startsAfter` shows the name of the step it waits for. |
| FR-128-07 | Opening a step shows its tasks. |
| FR-128-08 | Each box shows title, status and progress. Status is shown by an icon or word as well as colour. |
| FR-128-09 | One step is marked **Next**: the first unfinished step in order whose `startsAfter` is finished and which is not Blocked or Paused, in a goal that is not finished or Paused. |
| FR-128-10 | A step that uses its backup path says so. |
| FR-128-11 | Pressing a goal, step or task opens the record drawer; the dream's box leads to the dream's page. The diagram reads again when a record is saved. |
| FR-128-12 | Archived records are not shown. Hidden records follow the rule of the Vision Map. |
| FR-128-13 | A dream with no goal shows an empty state that leads to the Vision Map to add one. |
| FR-128-14 | On a phone, the page is one column: goals, each with its steps under it. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-128-01 | A dream with 20 goals and 100 steps draws within 1 second after its data arrives. |
| NFR-128-02 | All boxes can be reached and opened by keyboard, and a screen reader reads them in path order. |
| NFR-128-03 | All new text is in English and Khmer. |
| NFR-128-04 | Light and Dark both pass the accessibility checks. |
| NFR-128-05 | A person sees only records they can see today; no new access is granted. |
| NFR-128-06 | The page is loaded only when opened, as the other pages are. |

## 8. User Acceptance Criteria

| ID | Criterion | Requirement |
|---|---|---|
| AC-128-01 | I open Vision Map and see a Roadmap tab. | FR-128-01 |
| AC-128-02 | I choose a dream: its goals run down the middle in my order, with their steps beside them. | FR-128-02, 04, 05 |
| AC-128-03 | I can tell at a glance which steps are done and which is next. | FR-128-08, 09 |
| AC-128-04 | I press a step, change its status, save, and the roadmap shows it. | FR-128-11 |
| AC-128-05 | On my phone I read the roadmap without scrolling sideways. | FR-128-14 |
| AC-128-06 | In Khmer, the page's own words are Khmer. | NFR-128-03 |

## 9. Project Timeline and Deliverables

| Phase | Work | Requirements |
|---|---|---|
| 1 Path | Route, tab, page name, dream picker, goals and steps, empty state | FR-128-01 to 05, 12, 13 |
| 2 State | Status, Next, waiting and backup notes, tasks, drawer | FR-128-06 to 11 |
| 3 Finish | Phone layout, keyboard, Khmer, speed check, tests and documents | FR-128-14, NFR-128-01 to 06 |

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| A large plan makes a very long page | Finished goals can be closed; tasks start closed |
| Lines overlap when titles are long, often in Khmer | Lines are drawn from the boxes' real positions, and titles wrap |
| The tab bar has five tabs and is wider on a phone | It already scrolls sideways; check it at phone width |
| Next is wrong for a plan whose steps run side by side | It is a hint only; UAT can change the rule |

## 11. Project Team

| Role | Responsibility |
|---|---|
| Product owner | Agreed D-128-1; decides D-128-2 to D-128-4; accepts the feature |
| Developer (Claude Code) | Builds, tests and documents |

## 12. Project Sign Off Sheet

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | | |
