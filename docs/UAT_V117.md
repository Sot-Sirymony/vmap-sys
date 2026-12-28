# UAT checklist – Finding one's way (V117)

For the acceptance criteria in [BRD 117](BRD%20Sprint%202/BRD_VMS_v117.md). Built with option A of D-117-1 to D-117-6.

## Before you start

1. Deploy the frontend. There is no migration and no change in the backend.
2. One participant with a small plan. A laptop and a phone.
3. Read the Khmer drafts in `docs/km-review-v117.csv`. Its last part holds the words Search knows for each page.

## The Dashboard link and the phone menu

| Do this | Expect | Pass |
|---|---|---|
| Switch **Start on Today** on. Sign in | Today opens first (AC-117-02) | ☐ |
| Load any page again, then press **Dashboard** at once; the same with `g` then `d` | The Dashboard opens (AC-117-01) | ☐ |
| Switch Start on Today off and sign in again | The Dashboard opens first (AC-117-02) | ☐ |
| On a phone press **More**, **Search**, type "obst", choose Obstacles | The page shows with nothing over it (AC-117-03) | ☐ |

## Search

| Do this | Expect | Pass |
|---|---|---|
| Type a few words of your own for a page: "calendar", "to do", "password", "bible" | A fitting page; "calendar" shows "Timeline · calendar" (AC-117-05) | ☐ |
| With VMS in Khmer type "goals", "today", "settings"; with VMS in English type the Khmer names | The pages, under their name in the language that is on (AC-117-06) | ☐ |
| Type "ai", then "task" | The Assistant and not Daily Log; Tasks first (AC-117-07) | ☐ |
| Type "re", then "zzz" | **Show all pages** unfolds the rest; "Nothing found" offers all pages (AC-117-08) | ☐ |
| Open three pages, then Search without typing. Log out, sign in, open Search | The three pages first; after log out they are gone (AC-117-09) | ☐ |
| As a participant type "users" and "roles" | No admin page (AC-117-10) | ☐ |

## The menu

| Do this | Expect | Pass |
|---|---|---|
| Block a task, put an obstacle on it, fold **Get unstuck**, open Tasks | **Obstacles 1** stands under the folded heading (AC-117-11) | ☐ |
| Switch that number off, or hide the link | It is gone there too (AC-117-12) | ☐ |
| Open **Customise** at 1,280 × 800 px; move a pin up; look at the phone menu | No scrolling; the new order on both (AC-117-13) | ☐ |

## The top bar and the shortcuts

| Do this | Expect | Pass |
|---|---|---|
| With VMS in Khmer look at the top bar, in the styles Modern and Classic | No English word (AC-117-04) | ☐ |
| On a phone press **Search** on several pages | One press opens it; the buttons are easy to hit (AC-117-14) | ☐ |
| Make the menu narrow on a computer | Search stands in the top bar (AC-117-15) | ☐ |
| Press `?` and try each `g` shortcut; `n` on Today and on Who can help | Each opens the page it names; a new task; the choice of person or resource (AC-117-16) | ☐ |
| Open a dream and a module | The same name in the top bar and as the heading (AC-117-17) | ☐ |
