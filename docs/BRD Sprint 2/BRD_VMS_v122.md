# Business Requirements Document

> **Document note:** BRD **V122.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V122 changes **how buttons, status chips and priority chips look**, and the
> preview on the Appearance page. It removes no feature, field, address or data.
>
> **Source:** the product owner's request of 26 Dec 2026: "write next BRD version for improvement button in Appearence
> and replace current button in system all sample style and mock provide on attachment", with a mock
> ([assets/v122/VisionMap-Buttons.html](assets/v122/VisionMap-Buttons.html)), its stylesheet
> ([assets/v122/VisionMap-Buttons.css](assets/v122/VisionMap-Buttons.css)) and a specification table of 12 controls.
>
> **How the request was read:** "all sample style" means every sample in the mock (four status chips, four priority
> chips, primary, secondary, delete, Focus mode, progress bar, task table), used across the whole system, in every
> interface style. "Button in Appearance" means the Appearance page's preview, which shows the same example as the mock.
>
> **Number:** [BRD_VMS_v121.md](BRD_VMS_v121.md) (stay on the page) is the version before this one.
>
> **Document ID:** BRD_VMS_v122 · **Status:** Built with the recommended answers of D-122-1 to D-122-6, which the
> product owner has not answered one by one · **Date:** 26 Dec 2026

## 1. Executive Summary

| # | Today | What V122 does |
|---|---|---|
| P-1 | Buttons are pills, 32px high on a computer | 10px corners, 41px high, 44px for a finger, 14px semibold in Inter |
| P-2 | Waiting and Blocked chips are the same amber, and status chips have no icon | Soft blue, rose, emerald and amber chips, each with its own icon |
| P-3 | Priority is told apart by colour and word only | One, two or three bars, and a triangle for Critical |
| P-4 | "Delete permanently" is an outlined button | Red text with a trash icon; a solid red button confirms |
| P-5 | The Appearance preview is a picture made of parts that do nothing | It works: choose status and priority, save, restore, delete and undo, Focus mode |

## 2. Project Background

The buttons and chips were built at different times (BRD 25, 41, 78, 105). The product owner supplied one design for
12 controls and asked for it to replace what the system has. Because nearly every button comes from one theme
(`theme.ts`) and every status and priority word from two badge components, the change is made there once.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-122-1 | One button design everywhere | The same corners, height and weight in all six interface styles |
| BO-122-2 | A state is read at a glance, also without colour | Every status and priority chip has an icon and a word |
| BO-122-3 | Nothing becomes harder to read | Chip text at least 4.5:1 in light and dark |

## 4. Project Scope & Deliverables

**In scope:** text buttons of the shared theme; status and priority chips; the default blue; the progress bar's height;
the Appearance preview; DESIGN.md, User Guide, CHANGELOG, Khmer drafts, UAT.

**Out of scope:** icon-only buttons, tabs, menu rows and toggle groups; chart colours; the server, database and
connector; a Focus mode for real pages (the mock's button works on the preview only); undo after a permanent delete
(the server cannot take it back; archiving keeps its Undo as today).

| ID | Deliverable |
|---|---|
| DL-122-1 | Buttons restyled in the shared theme |
| DL-122-2 | New status and priority chips |
| DL-122-3 | A working Appearance preview |
| DL-122-4 | Tests and documents |

## 5. Assumptions & Constraints

- The stack does not change. No new library: Inter is already self-hosted.
- The sign-in page stays within 350 KB (V100), so it does not download Inter.
- High contrast, Reduce motion, Khmer and the accent choice keep working.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended and built |
|---|---|---|---|
| D-122-1 | Which interface styles? | **A.** All six. **B.** Only Modern, Classic and Liquid Glass, as the mock's note names. | **A**: "replace in system". Tracker's status lozenges become the same chips in lists and records; its board column headings keep theirs |
| D-122-2 | Which blue? | **A.** The mock's royal blue `#2855D9` becomes the default accent; a chosen accent, and the own blues of Orbit and Premium, stay. **B.** Royal blue on buttons only. | **A**: one blue means "act" (DESIGN.md) |
| D-122-3 | Which font on buttons? | **A.** Inter, unless the person picked a font in Appearance. **B.** Always Inter. | **A**: a chosen font keeps winning. The default fonts (System default, Nunito Sans) count as not chosen |
| D-122-4 | Chart colours | **A.** Unchanged. **B.** Recolour charts to match the chips. | **A**: chart fills are set apart for colour-blind readers. Waiting stays indigo in charts and is amber on chips |
| D-122-5 | Status and priority in a record's drawer | **A.** Keep the menu and the field, with the new chips. **B.** Rows of choice chips as in the mock. | **A**: six statuses do not fit the side column well |
| D-122-6 | Delete | **A.** Red text with trash for the buttons that lead to a permanent delete; Archive buttons stay solid or as they are. **B.** Also for Archive. | **A**: archiving is not deleting |

## 6. Functional Requirements

| ID | Requirement |
|---|---|
| FR-122-01 | Primary buttons are solid royal blue (or the chosen accent) with white text; secondary are white with a thin border. |
| FR-122-02 | Buttons have 10px corners and chips 8px, in every interface style. |
| FR-122-03 | Buttons are at least 41px high, 44px on a phone or touch screen, 14px semibold; Inter as D-122-3 says. |
| FR-122-04 | A button shows hover, pressed (moves 1px), disabled (grey, readable) and a 3px keyboard focus ring; changes take 150ms. |
| FR-122-05 | Status chips: In progress soft blue, Blocked soft rose, Completed soft emerald, Waiting soft amber; other states stay neutral or red as today. |
| FR-122-06 | Status icons: progress circle, prohibited sign, check circle, clock. |
| FR-122-07 | Priority chips: Low slate with one bar, Medium violet with two, High orange with three, Critical crimson with a triangle. |
| FR-122-08 | Chips are 13px semibold with a 16px icon; inside tables 12px with a 14px icon, so titles keep their room. |
| FR-122-09 | A chip that is a choice is a button with `aria-pressed` and a ring when selected; only one per group. |
| FR-122-10 | Focus mode is a soft blue toggle with an expand icon that turns dark while on and reads "Exit focus". |
| FR-122-11 | A button that leads to a permanent delete is red text with a trash icon; a dialog asks before anything is deleted. |
| FR-122-12 | The Appearance preview shows the mock's example built from the app's own parts. |
| FR-122-13 | In the preview, choosing Completed shows 100% on the progress bar, any other status 62%. |
| FR-122-14 | **Primary action** keeps the preview's choices; **Secondary** brings the kept ones back. |
| FR-122-15 | **Delete** in the preview asks first; after it, **Undo** brings the example back. |
| FR-122-16 | **Focus mode** hides the preview's choices and actions until **Exit focus**. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-122-01 | Chip text is at least 4.5:1 on its background in light and dark (tested). |
| NFR-122-02 | The sign-in page stays within 350 KB. |
| NFR-122-03 | New texts exist in English and as Khmer drafts (`docs/km-review-v122.csv`). |
| NFR-122-04 | No page scrolls sideways from 360px. |

## 8. User Acceptance Criteria

See [UAT_V122.md](../UAT_V122.md).

## 9. Project Timeline and Deliverables

One phase, one pull request. No time estimate is given.

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| Taller buttons push rows and bars out of place | The browser tests check layout on computer and phone sizes |
| People miss the pill shape or the old blue | The accent can be changed in Appearance; the change is one commit to take back |
| The sign-in page is close to its size limit | New styles load with the parts that use them |

## 11. Project Team

| Role | Responsibility |
|---|---|
| Product owner | Answers D-122-1 to D-122-6; runs the UAT |
| Khmer editor | Checks the new texts |
| Developer (Claude Code) | Builds, tests and documents |

## 12. Project Sign Off Sheet

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | | |
