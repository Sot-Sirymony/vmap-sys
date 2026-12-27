# Business Requirements Document

> **Document note:** BRD **V126.1.0**, a correction of [BRD_VMS_v126.md](BRD_VMS_v126.md). Everything there stays in
> force unless changed here.
>
> **Source:** the product owner, 27 Dec 2026, after V126 was built: after hiding the sidebar it should show the
> sidebar's icons, not hide everything.
>
> **Document ID:** BRD_VMS_v126.1 · **Status:** Built; UAT and Khmer review to do · **Date:** 27 Dec 2026

## Changed decisions

| ID | V126 | V126.1 |
|---|---|---|
| D-126-1 What does "hidden" mean? | A: off the screen | **B: the icon rail, saved to the account** |
| D-126-2 What happens to the icon rail? | A: its own button at the foot | It is the hidden state, so the foot button goes |

## Changed requirements

| ID | Requirement |
|---|---|
| FR-126-01, 02 | On a computer the header button switches the sidebar between full width and icons. The sidebar never leaves the screen. |
| FR-126-03 | The button reads **Collapse to icons** or **Expand sidebar**. On a phone it reads **Show sidebar** or **Hide sidebar**. |
| FR-126-04, 06, 07 | Withdrawn. |
| FR-126-11 | A person who never chose has the sidebar as before: the choice kept on the device, else icons under 1280 px. |

## Data

Migration `V185` lets `app_users.sidebar_hidden` be empty, meaning never chosen, and clears the `false` values that
`V183` filled in. `sidebarHidden` is left out of the session answer while empty.

## User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-126.1-01 | I press the header button: only the icons show and the page is wider. I press again: the words are back. |
| AC-126.1-02 | I collapse it, reload, and sign in on another computer: it shows icons. |
