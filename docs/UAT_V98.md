# UAT checklist – Lists, search, unsaved text and phone pages (V98)

For the acceptance criteria in [BRD 98.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v98.0.0.md) (Section 8). Built on the answers to D-98-1 to D-98-6 (all option A).

## Before you start

1. Deploy the backend and the frontend together. There is no migration.
2. People: one with a full plan on a laptop and on a phone; a second person with their own plan; a new account.
3. The first person has at least one record of each kind, a journal entry and an archived task.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-98-01 | At 1,280 x 800 with the menu open, open Tasks, Goals, Steps, Dreams, Vision Areas, Obstacles, People, Resources and Requests, no filter in use | The first record starts at most 500 px from the top | ☐ |
| AC-98-02 | Open **Filters** on each of these pages | Every filter from before is there and works | ☐ |
| AC-98-03 | Use two filters on Tasks. Remove one with its **x**, then press **Clear all** | A chip for each filter; the list follows | ☐ |
| AC-98-04 | Search on Goals, open Today, press Back. Repeat on another list | The search and its results are there, at the same place on the page | ☐ |
| AC-98-05 | Bookmark a filtered list and open it the next day | The same filters are in use | ☐ |
| AC-98-06 | Open Goals from the menu | All goals | ☐ |
| AC-98-07 | Type a title in a new task, press Esc, open the form again. Try **Restore what you typed**, and **Discard** another time. Repeat for a goal, a person and a saved step | The text comes back, or goes | ☐ |
| AC-98-08 | Restore, save, and open the form again | No old text is offered | ☐ |
| AC-98-09 | Type in a form, close it, sign out. Sign in as someone else in the same tab and open the form | No old text is offered | ☐ |
| AC-98-10 | Press Ctrl K and type a word from a goal, step, task, obstacle, person, resource and message, and a code | Each is found, says where it belongs, and opens. **Show all in …** opens the list with the same search | ☐ |
| AC-98-11 | Press Ctrl K and type a word from a journal entry, from an archived record, and from the other person's plan | Nothing is found | ☐ |
| AC-98-12 | On a phone open People, Resources, Requests and the Timeline | The first card starts at most 500 px down; **Filters** on the Timeline shows each filter in full | ☐ |
| AC-98-13 | Go through every link of the menu | The menu, the top bar and the title use the same name. The Dashboard greets you instead of a title; **Ask the coach** opens Dream Coach | ☐ |
| AC-98-14 | Make a new account | No note about a new order of the sidebar | ☐ |
| AC-98-15 | Create, edit, sort, drag, select several, archive and restore on each list | All as before | ☐ |

The Khmer texts are drafts: have them read with `docs/km-review-v98.csv`. The test with five people is in [UX_TEST_V98.md](UX_TEST_V98.md).
