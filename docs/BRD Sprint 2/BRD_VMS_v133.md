# Business Requirements Document

> **Document note:** BRD **V133.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions, above all V38 (helpers), V39 (Get help), V40
> (the Get help assistant) and V70 (FR-70-10). Everything in those documents stays in force unless a requirement below
> changes it. V133 **changes which helpers are suggested for an obstacle**. It removes no helper, link or permission.
>
> **Source:** the product owner's request of 29 Dec 2026: the number in the Obstacles table's Helpers column opens Get
> help at its second step, and "the listed helpers do not seem accurate and do not match the selected obstacle".
>
> **Changes to earlier rules:** D-38-10 ranked all helpers by category; V133 lists only those that fit. FR-70-10 counted
> helpers of the same category; V133 counts those that fit. AC-70-04 still holds.
>
> **Document ID:** BRD_VMS_v133 · **Status:** built; UAT to do · **Date:** 29 Dec 2026

---

## 1. Executive Summary

A person with many helpers, most of them courses, was offered courses that had nothing to do with the obstacle. V133
matches a helper to what the obstacle says, shows why, and makes the number in the table agree with the list.

## 2. Project Background

### Problems (read in the code; the data checked in the product owner's plan)

| # | Problem | Cause |
|---|---|---|
| P-1 | The number and the list disagree | The table counted every unarchived helper of the obstacle's category; Get help listed up to eight helpers of **all** categories |
| P-2 | Suggestions are off the subject | Only the category was compared. Title, description, solution and step were not read |
| P-3 | The best match is not first | Get help re-sorted the list by name |
| P-4 | The AI ranking could miss the right helper | **Rank with AI** was given only the eight chosen as in P-2 |

## 3. Business Objectives

A person sees, for each obstacle, helpers that are about that obstacle, and can tell why each is there.

## 4. Project Scope & Deliverables

**In scope:** "n helpers fit", Get help step 2, **Match my helpers**, the people offered by **Ask for help**, the helpers
given to **Rank with AI** and to the Assistant connector.

**Out of scope:** partner matching (unchanged); matching by meaning across languages or synonyms; new AI requests;
linking helpers automatically.

## 5. Assumptions, Constraints & Decisions

- Matching runs on the server, needs no AI key and sends nothing to anyone.
- It compares words. It does not know that "database" and "Oracle" are related unless both sides use one of them.
- Khmer text has no spaces between words, so for Khmer records only codes, full names and category match reliably.

| ID | Decision taken in the build | Other choice |
|---|---|---|
| D-133-1 | For a knowledge or skill gap, category alone offers only people and organizations, and only when nothing else matches | Also offer every course of the category (the old behaviour) |
| D-133-2 | The obstacle's solution is read to find named helpers, but is still not sent to Claude; Claude is told only that a helper is named there | Send the solution text with **Rank with AI** |

## 6. Functional Requirements

| ID | Requirement |
|---|---|
| FR-133-01 | A helper fits when the obstacle's title, description, solution, step title, task title or blocker reason names its reference code, its H- code, its partner's P- code or its full name (8 characters or more). Hyphenated plan codes (VA-, D-, G-, S-, T-, O-) are not helper codes |
| FR-133-02 | For a **Knowledge** or **Skill** obstacle, a Knowledge or Skill helper also fits with one shared subject word in its name, or two in its details |
| FR-133-03 | For the same obstacles, a helper of another category needs two shared words |
| FR-133-04 | With nothing from FR-133-01 to 03, people and organizations of the obstacle's category are offered |
| FR-133-05 | For every other type, helpers of the category fit, and named helpers of any category |
| FR-133-06 | Order: named; then shared words, rarer words counting more; then same category; then open obstacles helped; then name |
| FR-133-07 | At most 10, the number an obstacle can hold. Archived helpers and helpers already on the obstacle are left out |
| FR-133-08 | "n helpers fit" is the length of that list, for an open obstacle with no helpers |
| FR-133-09 | Get help step 2 shows the list in that order, each with **Matches: …** when codes or words made it fit |
| FR-133-10 | When none fits it says so, and **Add a new helper** stays |
| FR-133-11 | **Show other helpers (n)** lists the rest, so any helper can still be chosen |

## 7. Non-Functional Requirements

The counts are one request for the whole page, with the helpers read once. Only the signed-in person's records are read.
New words are in English and Khmer (draft).

## 8. Business Rules

A category still never limits which obstacle a helper may be linked to (D-38-4).

## 9. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-133-01 | For an open obstacle with no helpers, the number in the table equals the helpers listed at step 2 of Get help |
| AC-133-02 | "No Linux or shell experience" lists the Linux course and not the Java course |
| AC-133-03 | A helper whose code is written in Solution is first |
| AC-133-04 | With a Money helper on file, the open Money obstacle says "1 helper fits" (AC-70-04) |
| AC-133-05 | Any other helper can be chosen under **Show other helpers** |

## 10. Project Timeline and Deliverables

One phase. Deliverables: the matching rule and its tests, the two reads, the screen changes, `API.md`, `USER_GUIDE.md`,
`CHANGELOG.md`, `UAT_V133.md`.

## 11. Risks and Mitigation

| Risk | Mitigation |
|---|---|
| A useful helper is missed because it uses other words | **Show other helpers**; write the subject or the helper's code on the obstacle |
| A common word links unrelated records | General words are ignored, rarer words count more, and the reason is shown |
| Fewer obstacles show a number than before | Intended: a number now means something matched |

## 12. Project Sign Off Sheet

| Role | Name | Date |
|---|---|---|
| Product owner | | |
| Developer | | |
