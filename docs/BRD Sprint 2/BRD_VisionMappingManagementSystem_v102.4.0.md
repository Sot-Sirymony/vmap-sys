# Business Requirements Document

> **Document note:** BRD **V102.4.0** for the Vision Mapping Management System (VMS). It corrects
> [BRD V102.1.0](BRD_VisionMappingManagementSystem_v102.1.0.md) (Show and Hide) on the dream cards of the Vision Map.
> Everything else in the earlier documents stays in force. It changes no data, no API and no rule of what is hidden.
>
> **Source:** the product owner's request of 26 Dec 2026, with a picture of a card: "write brd v102.4. to fix list card
> under page vision map while click show hide some card hide or some card not hide but show like image".
>
> **Document ID:** BRD_VisionMappingManagementSystem_v102.4.0 · **Status:** Built; UAT to do · **Date:** 26 Dec 2026

---

## 1. Problem

On **Vision Map**, **Cards**, with **Show hidden** on, a dream that is out of view because its **Vision Area** is hidden
showed "Hidden with vision area VA-013" and "Show vision area VA-013" **on top of** the card's title and area name. The
menu (⋮) moved to the left, over the title. Neither text could be read.

**Cause:** the eye and the menu sit in a small box pinned to the card's top right corner. For a dream hidden with its
parent, the eye is replaced by a sentence and a link (FR-102.1-10). The box grew across the card to hold them. The
corner also kept room for one icon only, although it holds two.

## 2. Why some cards hide and others do not

This is the rule of V102.1 and does not change.

| Card | With Show hidden off | With Show hidden on |
|---|---|---|
| The dream itself is hidden | Not listed | Listed, faded, "Hidden", with a crossed eye to show it |
| Its vision area is hidden | Not listed | Listed, faded, "Hidden with vision area VA-…", with **Show vision area VA-…** |
| Neither is hidden | Listed | Listed |

A dream hidden with its area cannot be shown alone: show the area, and each dream follows its own setting again
(FR-102.1-08 to FR-102.1-10).

## 3. Requirements

| ID | Requirement |
|---|---|
| FR-102.4-01 | The top right corner of a dream card holds only icons, in one line: the eye and the menu. |
| FR-102.4-02 | "Hidden", or "Hidden with {kind} {code}" with **Show {kind} {code}**, is at the bottom of the card. |
| FR-102.4-03 | A dream hidden with its area has no eye on its card. The menu stays. |
| FR-102.4-04 | The title and area name never run under the icons, on a computer or a phone. |
| FR-102.4-05 | A card that is out of view has the less strong colour of V102.1 (FR-102.1-16). |

No new text: the Khmer strings of V102.1 are used.

## 4. Acceptance criteria

| ID | Criterion |
|---|---|
| AC-102.4-01 | With the area hidden and Show hidden on, the title, area name and both texts are readable and do not overlap, at 1,280 px and 390 px. |
| AC-102.4-02 | **Show vision area** shows the area, and its cards lose the note. |
| AC-102.4-03 | A dream hidden on its own says "Hidden" at the bottom; its crossed eye shows it. |
| AC-102.4-04 | With Show hidden off, neither kind of card is listed, and the list says how many are hidden. |

## 5. Scope

Changed: `DreamDetailPage.tsx` (the card view) and `global.css`. Not changed: the table view, the tree, the other lists,
the backend and the database.

## 6. Checks

Component test in `DreamDetailPage.test.tsx`. Tried in a browser against a real backend at 1,280 px and 390 px. UAT by
the product owner, and light/dark and the other interface styles, are still to do.
