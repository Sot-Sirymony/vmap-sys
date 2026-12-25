# UAT checklist – Shorter forms and the first minutes (V99)

For the acceptance criteria in [BRD 99.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v99.0.0.md) (Section 8). Built on the answers to D-99-1 to D-99-5 (all option A).

## Before you start

1. Deploy the backend and the frontend. There is no migration.
2. People: one person with an existing plan, and a new account with nothing in it, each on a laptop and on a phone.
3. Have a task with estimated hours, and one without anything in its extra fields.

## Phase 2: forms

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-99-01 | Open the create and the edit form of a dream, goal, step, task, message and obstacle, on a laptop and on a phone | Save is in view without scrolling, and stays there while you scroll | ☐ |
| AC-99-01 | On a phone, tap a field so that the keyboard opens | Save stands above the keyboard when there is room | ☐ |
| AC-99-02 | Count the fields of a new dream, goal, step and task | 6, 5, 5 and 5 | ☐ |
| AC-99-03 | Open **More details**, fill every field, save, and edit the record | Every value was saved | ☐ |
| AC-99-04 | Edit the task with estimated hours, then the one without | Open for the first, closed for the second | ☐ |
| AC-99-05 | Open **More details** of a task, paste a next action of several pages, close **More details** and save | It opens again, with the message at the field | ☐ |
| AC-99-14 | Look at the hints and at the helper box of a message, in light and dark mode and in each interface style | Hints are grey; the box is calm, with a thin line | ☐ |
| AC-99-15 | Use quick add, **Save & add another**, edit something, and save with an error | All as before; the error stands above the buttons | ☐ |

## Phase 3: first minutes

Use the new account, with AI off.

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-99-06 | Sign in and look at Today | One blue button, **Start my first dream**. Nothing is called due, on Today or in the sidebar | ☐ |
| AC-99-07 | Press it, and go on to a saved dream, goal, step and task | You never have to search for the next button; "AI suggestions are off" is said at most once on a page, in small text | ☐ |
| AC-99-08 | After the dream, open Today | **Your first plan** shows what is done and leads to the next open line. "Create your first dream" is gone | ☐ |
| AC-99-09 | After the first task, open Today | The block is gone | ☐ |
| AC-99-10 | In an account with a dream and a goal but no step, press **Create task** | It says that a step comes first and takes you there; after saving the step, the task form opens | ☐ |
| AC-99-11 | Look at Today six and seven days after the first dream | The weekly review is due on the seventh day, not before | ☐ |
| AC-99-12 | Sign in as the person with an existing plan | Today is as before; no welcome | ☐ |
| AC-99-13 | Walk through all stages of Build my plan on a laptop (1280 × 800) | The round assistant button never lies on **Next** | ☐ |
| FR-99-23 | Open Goals, Steps and Tasks in the new account | The explanation and its button, without filters | ☐ |
| FR-99-26 | Open the guide and Build my plan | The menu and the top bar say **Build my plan** | ☐ |

## Test with new people (FR-99-27)

Not done. The script is [UX_TEST_FIRST_MINUTES.md](UX_TEST_FIRST_MINUTES.md); it needs five people new to VMS in each round.
