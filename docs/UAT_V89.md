# UAT checklist – A Dashboard made for phones and tablets (V89)

For the acceptance criteria in [BRD 89.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v89.0.0.md) (Section 8).
Built on option A for D-89-1 to D-89-6; the differences are in the BRD's build note.

## Before you start

1. Deploy the frontend. There is no migration and no new setting.
2. An account with two vision areas (one with a long name, such as "Health and family wellbeing"), and at least five open
   tasks: one late, one due today, one in progress.
3. Your own phone, a tablet, and a laptop with a mouse.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-89-01 | Phone: open the Dashboard | Greeting, then Next up with **Start next task** and at least three tasks, without scrolling | ☐ |
| AC-89-02 | Tap a circle with your thumb | The circles are round; the task is done | ☐ |
| AC-89-03 | **Filters** → an area and **This quarter** → close; copy the address into another tab | The button shows 2, a line says what is shown, the numbers change; the other tab shows the same | ☐ |
| AC-89-04 | Look at **Due**, **Late** and **Blocked**; tap **Late** | One row, no wrapped label; the overdue tasks open | ☐ |
| AC-89-05 | With no blocked task | **Blocked** shows a check and "None" | ☐ |
| AC-89-06 | Find the reminders line at the bottom; tap **Change** | It says what is on; Account opens at your reminders | ☐ |
| AC-89-07 | Tap **Energy: …** | The full card opens; the other cards stay as they were | ☐ |
| AC-89-08 | Open **Growth** | It is in a card; each label is above its value | ☐ |
| AC-89-09 | Look at Vision Area progress | The long area name shows in full | ☐ |
| AC-89-10 | Scroll to the end | About four screens, not ten | ☐ |
| AC-89-11 | Tablet, upright | Two columns; everything is easy to tap | ☐ |
| AC-89-12 | Tablet on its side; then a laptop with a mouse | Large controls on the tablet; the laptop as before | ☐ |
| AC-89-13 | Laptop, wide window | As before, except the reminders line | ☐ |
| AC-89-14 | Phone in Khmer: repeat AC-89-01 to AC-89-04 | The same | ☐ |
| AC-89-15 | Phone with VoiceOver or TalkBack | "Start next task: Call the bank", "Overdue Tasks, 1", and whether each folded card is open | ☐ |

## Also check

- With three people: do they see that the folded cards can be opened, and does anyone miss the Reminders card?
- Review `docs/km-review-v89.csv` with a Khmer reader. All Khmer in it is a draft.
- The saved pictures of `interface-styles.e2e.ts` for the Dashboard are from before V89. On the Mac that made them, run it
  with `--update-snapshots`, look at the new pictures and commit them.
