# Business Requirements Document

> **Document note:** BRD **V143.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v142.md](BRD_VMS_v142.md). Everything there stays in force unless a requirement below changes it.
>
> **Source:** the product owner's sample "Modern Tag Buttons" of 31 Dec 2026 (`VisionMap-Tags.html` and `.css`): three
> tags of the Vision Areas page drawn as filter buttons, with an icon, a label and a count badge.
>
> **Changes to earlier rules:** the **look** of the summary chips of BRD 27 (FR-27.1) and BRD 95 (FR-95-17). What they
> count, when they show and what a press does stay as they are.
>
> **Document ID:** BRD_VMS_v143 · **Status:** built with the proposed answers; UAT to do · **Date:** 31 Dec 2026

---

## 1. Executive Summary

The tags above the lists ("12 vision areas · 4 without dreams · 12 active") become clearer **filter buttons**: an icon,
a label, a separate count badge, and visible hover, selected and keyboard-focus states.

- **Business Objective:** a person sees at a glance what needs attention and which filter is on.
- **Project Scope:** the shared summary strip (`SummaryStrip`) and therefore the eight pages that use it. Front end only.
- **Guarantee:** no change to business logic, API, database, counts or filter behaviour (section 7).
- **Key Stakeholders:** product owner, all users, developer.

## 2. Project Background

The strip is one component used by Vision Areas, Dreams, Goals, Steps, Tasks, Obstacles, Resources and Partners. Today
each tag is one small pill that reads "4 without dreams". The number and the words run together, there is no icon, the
selected state is only a filled colour, and a tag that only informs looks much like a tag that filters.

## 3. Business Objectives

| ID | Objective | Measure | Now | Target |
|---|---|---|---|---|
| BO-143-1 | Easier scanning | Tags with an icon and a separate count badge | none | all |
| BO-143-2 | The state of a filter is clear | Selected shown by more than fill colour | no | fill, border and badge |
| BO-143-3 | One look everywhere | Pages with the new tags | 0 of 8 | 8 of 8 |
| BO-143-4 | Nothing else changes | Changes to filter results, counts or addresses | | **0** |

## 4. Project Scope & Deliverables

**In scope:** the look and states of the summary strip on the eight pages; icons; layout on narrow screens; light and
dark mode and every interface style; English and Khmer.

**Out of scope:** new filters or counts; the filter panel and its checkboxes; status, priority and level chips inside
tables, cards and record windows; the Today page's indicators (BRD 131); the Vision Map, Timeline and reports; any server
change.

| ID | Deliverable |
|---|---|
| DL-143-1 | The new summary strip buttons |
| DL-143-2 | Tests, `DESIGN.md`, `CHANGELOG.md`, `USER_GUIDE.md`, `docs/UAT_V143.md`, `docs/km-review-v143.csv`, Khmer texts |

## 5. Assumptions, Constraints & Decisions

The sample is a picture of the design, not code to copy. Its script keeps only one button pressed and its counts are
fixed numbers; **neither is used** (FR-143-08, FR-143-09).

**Decided 31 Dec 2026:** the product owner asked to build with the proposed answers. **As built, D-143-2:** the tags use
the button face of BRD 123, so with the default font they are in Inter in every style; a chosen font is kept.

**As built, FR-143-07:** the tags take a line each on a screen narrower than 600px, not by the strip's own width, so that
on a computer they stay on the subtitle's line (FR-78-05).

Where the sample differs from `DESIGN.md` or from how the app works, the choice is below. The requirements follow
**Proposed**. `CLAUDE.md` asks for the product owner's agreement before departing from `DESIGN.md`.

| ID | Question | Proposed | Alternative |
|---|---|---|---|
| D-143-1 | The sample shows **Vision areas** as a selected button. Today the first tag (the total) is not pressable | **A.** It stays a count only: same card and blue icon, no press, no hover, never "selected" | B. A press clears the tag filters. This is new behaviour |
| D-143-2 | Font | **A.** Inter in Modern with its default accent (as BRD 131 and 135); a font the person chose, and other styles, keep theirs | B. Inter everywhere, over the person's choice. C. Nunito Sans as `DESIGN.md` |
| D-143-3 | Corners | **A.** 12px in Modern, as the sample, a named exception; other styles use their button corners | B. 10px, as buttons (BRD 123) |
| D-143-4 | "Active" is green in the sample; "completed" is already green | **A.** Green for both; the icon and word tell them apart | B. Active stays plain |
| D-143-5 | Icon for Vision areas: the sample has a grid; the app draws this idea as a compass (`concept-icons.tsx`) | **A.** The grid, as the sample, on this button | B. The compass, keeping one drawing per idea |
| D-143-6 | Narrow screens: the sample stacks one full-width button per line; phones now have one line that scrolls sideways | **A.** Stack, as the sample. The list starts lower, most on Tasks (up to six buttons) | B. Keep the one scrolling line with the new buttons |
| D-143-7 | Which pages | **A.** All eight, since the component is shared | B. Vision Areas only, first |

## 6. Functional Requirements

### 6.1 Look

| ID | Requirement | Priority |
|---|---|---|
| FR-143-01 | Each tag shows, in this order: an outline icon (17px, stroke about 1.9), the label, and the count in its own badge. The label starts with a capital: "Without dreams 4". | Must |
| FR-143-02 | At rest: card surface, soft 1px border, soft shadow, text in the normal text colour, icon and badge number in the tone colour, badge on a light tint of the tone. Numbers have equal widths. | Must |
| FR-143-03 | Hover (pressable tags): the border takes the tone's edge colour. | Must |
| FR-143-04 | Selected: tinted background, tone text and border, and the badge filled with the tone colour with a contrasting number. | Must |
| FR-143-05 | Keyboard focus: a 3px ring, 3px outside the button, visible on every background, also when selected. | Must |
| FR-143-06 | Height at least 41px on a computer and 44px where the main pointer is a finger (D-116-3). Gap of 10px between tags. | Must |
| FR-143-07 | When the strip is at most 520px wide, each tag takes a full line, icon and label at the start and the badge at the end (D-143-6). | Should |

### 6.2 Behaviour (unchanged, restated so that it is tested)

| ID | Requirement | Priority |
|---|---|---|
| FR-143-08 | A press turns that filter on; a second press turns it off. Filters that can be combined today stay combinable (for example *Without dreams* with *Active*); filters that replace each other today still do. The task presets **My overdue** and **Due this week** act as today. | Must |
| FR-143-09 | Counts, their calculation and their source are unchanged, including which records are left out (archived areas, FR-95-19) and the counts the server gives for Partners. | Must |
| FR-143-10 | A tag with 0 is hidden unless it is the total or it is on. With only one tag left, the strip is not shown. The order of the tags is unchanged. | Must |
| FR-143-11 | The filter stays in the address as today, so a reload, **Back** and a shared link behave the same. The filter panel stays in step with the tags. | Must |
| FR-143-12 | "Without dreams" and "with overdue dreams" behave as today while the area numbers load or cannot load (FR-95-15, FR-95-22). | Must |
| FR-143-13 | The singular and plural of the total stay ("Vision area 1", "Vision areas 12"). The strip stays hidden in print. | Must |

### 6.3 Icons and tones

| Tag (pages) | Tone | Icon |
|---|---|---|
| Total of Vision areas | blue | grid (D-143-5) |
| Total of the other pages | blue | the page's concept icon |
| Without dreams | amber | moon, the dream icon |
| Active (Vision areas, Dreams) | green | circle with a check |
| With overdue dreams, Overdue, My overdue | red | clock with an alert |
| Blocked | rose | blocked sign, as on the status chip |
| Completed, Resolved, Done, Agreed | green | filled-in check square |
| Complex without tasks, Not on a step yet, Open, To ask, Identified | amber | warning outline that fits the word |
| Critical | red | the critical priority sign |
| Asked, Helping, In talks | as today (Helping green, others blue) | send, handshake, message |
| Due this week | blue | calendar |

| ID | Requirement | Priority |
|---|---|---|
| FR-143-14 | Each tag has the tone and icon of the table. Icons are decoration (hidden from screen readers); the word always shows. | Must |

Reference colours of the sample for light mode (text and icon / tint / edge): blue `#254FC2` / `#EAF1FF` / `#A8C1FF`,
amber `#925005` / `#FFF3DA` / `#EAB559`, green `#08745C` / `#DEF7EE` / `#77CEAF`. They are added as tokens, with a dark
value for each; no colour or size is written into the component.

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-143-01 | **No business logic change.** No change to `backend/`, the API, the database, list or filter hooks, or the calculations in the pages. In a page, only what is needed to give a tag its icon and label may change. |
| NFR-143-02 | WCAG 2.2 AA: text 4.5:1 and icons and focus ring 3:1, in light, dark, every interface style and accent. Never colour alone. |
| NFR-143-03 | A pressable tag is a button that says whether it is pressed (`aria-pressed`). The total is plain text. The strip is a named group. |
| NFR-143-04 | The accessible name holds the visible words and number ("Without dreams 4"). |
| NFR-143-05 | Colour changes take about 150 ms, and none with reduced motion. |
| NFR-143-06 | Type uses the tokens of `DESIGN.md`: nothing below 12px (13px Khmer). Long Khmer labels wrap; nothing is cut and the page does not scroll sideways, at 320px width and at 200% zoom. |
| NFR-143-07 | No new library. No page grows past its download size limit. New-code coverage at least 80%. |

## 8. User Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-143-01 | On Vision Areas I see icon, label and badge on each tag, in blue, amber and green | FR-143-01, 02, 14 |
| AC-143-02 | I press **Without dreams**: the same areas show as before this release, and the checkbox in the filter panel is ticked; a second press clears it | FR-143-08, 11 |
| AC-143-03 | I press **Without dreams** and then **Active**: both are on, and the list shows areas that match both | FR-143-08 |
| AC-143-04 | Every count on the eight pages equals the count before the release, with the same data | FR-143-09 |
| AC-143-05 | With Tab I reach each pressable tag, see the ring, and press it with Enter or Space; the total is skipped | FR-143-05, NFR-143-03 |
| AC-143-06 | On a 360px phone each tag has its own line, at least 44px high | FR-143-06, 07 |
| AC-143-07 | In dark mode and in Khmer everything is readable | NFR-143-02, 06 |
| AC-143-08 | A saved link such as `/vision-areas?empty=true` opens with the tag selected | FR-143-11 |

## 9. Project Timeline and Deliverables

| Phase | Work |
|---|---|
| 0 Decide | Product owner confirms D-143-1 to D-143-7 |
| 1 Component | The new buttons, tokens, icons, states; component tests |
| 2 Pages | Icons and labels on the eight pages; Khmer; tests |
| 3 Check | Light, dark, styles, phone, keyboard; documents; UAT |

**Tests:** the existing filter tests keep their checks of what a press does. Only how they find a tag may change, since
"1 without dreams" now reads "Without dreams 1" (unit and browser tests, `SummaryStrip.test.tsx`,
`visionAreasV95.e2e.ts`, `taskBoardV88.e2e.ts` among them).

## 10. Risks and Mitigation Strategies

| Risk | Impact | Mitigation |
|---|---|---|
| One component serves eight pages | A fault shows everywhere | Component tests for every state; UAT on all eight pages |
| Stacked tags take height on phones | Less of the list is seen first | D-143-6 B keeps one line |
| The sample's script is copied | Combined filters stop working | It is not used (section 5); AC-143-03 |
| The total looks pressable | A person presses and nothing happens | No pointer, hover or shadow lift on it (D-143-1 A) |
| Sample colours in dark or custom styles | Weak contrast | Tokens per mode and style; contrast checked (NFR-143-02) |

## 11. Project Team

| Role | Responsibility | Name |
|---|---|---|
| Product owner | Decisions, acceptance, sign-off | |
| Developer | Build and test | |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
| | Product owner | | |
