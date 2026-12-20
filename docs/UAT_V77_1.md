# UAT checklist – Icons, logo and type sizes (V77.1)

For the acceptance criteria in [BRD 77.1.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v77.1.0.md) (Section 8).
Built on the proposed answers to D-77.1-1 to D-77.1-10; the differences are in the BRD's build note.

## Before you start

1. Deploy the backend (migration `V159` changes the default font to Nunito Sans) and the frontend from the V77.1 commit.
2. Have a new account, an account that chose Georgia in Appearance, a participant with a plan, and an iPhone and an
   Android phone.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-77.1-01 | Look at sign-in, the sidebar, the collapsed rail, the phone drawer, a shared plan page, the Connect page and the browser tab | The same VM mark in each; no blue disc | ☐ |
| AC-77.1-02 | On each phone, "Add to Home Screen" | The VM mark and the name "Vision Map" | ☐ |
| AC-77.1-03 | Compare the goal icon in the sidebar, Goals page header, dream wizard and Attention panel; repeat for dream, step, task, obstacle, helper, partner | Each idea has one drawing everywhere | ☐ |
| AC-77.1-04 | Look at icons on Today, Dashboard, Vision Map, Tasks board and Goals | Sizes are 14, 16, 18 or 20 px (40 only in empty states); CI test passes | ☐ |
| AC-77.1-05 | Sign in with the new account, then the Georgia account | New account: Nunito Sans. Georgia account: Georgia | ☐ |
| AC-77.1-06 | In Classic, Modern and Liquid Glass, measure body, page title and a label in dev tools; then Tracker | 16 px, 28 px, 13 px; Tracker body 14 px | ☐ |
| AC-77.1-07 | Switch to Khmer; check chips, badges, table cells and the sidebar | Nothing under 13 px, no clipped vowel marks, no letter-spacing, no uppercase | ☐ |
| AC-77.1-08 | At 1280 px and 360 px open Today, the Vision Map tree and the Tasks board | No sideways scroll | ☐ |
| AC-77.1-09 | Appearance → Text size → Large; sign in on another device | All text grows at once and the choice is kept (icons keep their size; see build note) | ☐ |
| AC-77.1-10 | In a branch add `fontSize: 11` or `<Target size={15} />` from lucide to a component | `no-hardcoded-style.test.ts` fails | ☐ |
| AC-77.1-11 | Check CI on the V77.1 commit | All jobs green | ☐ |

## Sign-off

| Role | Name | Date | Result |
|---|---|---|---|
| Product owner | | | |
| Khmer reviewer | | | |
