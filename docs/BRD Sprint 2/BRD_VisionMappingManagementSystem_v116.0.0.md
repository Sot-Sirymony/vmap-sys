# Business Requirements Document

> **Document note:** BRD **V116.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V102.1.0. V116 makes the daily pages work **for every person and device**: with a finger on a tablet, with
> the keyboard alone, with a screen reader, and on an enlarged page.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 116 for implement UX/UI current System save to
> directory docs/ BRD Sprint2/". The request names no topic. The topic was chosen **by the coordinator of the documents,
> not by the product owner**, so that V103 to V119 do not overlap.
>
> **Checked against** `main` at `656531a8` by reading the code. FIRST DRAFT: the browser check follows.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v116.0.0 · **Status:** Draft; decisions D-116-1 to D-116-5 wait for
> the product owner; nothing is built · **Date:** 25 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V116 does |
|---|---|---|
| P-1 | **The order of a list can be changed only by dragging with a mouse.** Move up and Move down exist only on screens under 600 px | Move up, Move down on every screen, with keys and Undo |
| P-2 | **A tablet gets the computer's small buttons.** The sizes for fingers depend on the width of the screen, not on touch | Sizes for fingers on every touch screen |
| P-3 | **An action is hard to hear and hard to undo without a mouse.** The message is added to the page together with its text, and stands at the end of the page | One place that is always read out, one key for Undo, and a focus that is never lost |
| P-4 | **On an enlarged page the fixed bars take the space** | Bars that scroll away when the window is low |

## 2. Project Background

Code: `StatusBoard.tsx` (handle only when `isNarrow`), `DataTable.tsx` (`moveActions` only on phone cards),
`VisionMapTree.tsx:556` (moves only when `isPhone`), `ToastContext.tsx`, `global.css`.

Sections 3 to 12 are completed after the browser check.
