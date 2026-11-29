# UAT checklist – Obstacle helpers (V38)

For the BRD 38.0.0 acceptance criteria (OHC-01 to OHC-11). Use a staging server with migration V105 applied, and three
accounts: **Participant**, **Coach** (coaching the Participant's cohort) and **Admin**. Before the migration, give the
Participant two obstacles with a Required Partner: one partner Contacted, one To contact.

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| OHC-01 | Participant: open a Knowledge obstacle; add a mentor, a book and a course; set Asked, To ask, Helping; save; reopen | All three helpers are there with their own statuses | `HelperFlowTests.anObstacleHoldsManyHelpersEachWithItsOwnStatus`, `ObstaclesPage.test.tsx` | ☐ |
| OHC-02 | Same obstacle: open **Add a helper** | Knowledge helpers under "Suggested for Mentor / Expert / Book / Course"; a System helper under "Other helpers" can still be added | `ObstacleHelpers.test.tsx` (picker) | ☐ |
| OHC-03 | **Add a new helper**, type a name, **Save helper** | Added to the obstacle without leaving the form; it appears on the Knowledge Helpers page | `ObstacleHelpers.test.tsx` (picker) | ☐ |
| OHC-04 | Open the two obstacles that had a Required Partner | Each shows that partner as a helper: Asked for the Contacted one, To ask for the other | `HelperFlowTests.theMigrationTurnsEachRequiredPartnerIntoAHelperLink` | ☐ |
| OHC-05 | Look at the sidebar; open **Helpers** (V38.1) | No Helpers group; one **Helpers** link in Do after Obstacles; 21 links in all; the page shows every helper with **All** chosen and a count on each filter | `nav-items.test.ts`, `AppLayout.test.tsx`, `HelpersPage.test.tsx` | ☐ |
| OHC-06 | Choose **Advisor**; press Back; open `/helpers/time`; click **Show obstacles**, then an obstacle (V38.1) | Only Advisor helpers, and Add helper starts in Advisor; Back returns to All; the old address opens with Delegate / Assistant chosen; the obstacle opens for editing | `HelpersPage.test.tsx` | ☐ |
| OHC-07 | A helper linked to a partner: **Write a message** (on the page and in the obstacle form) | The Communication Builder opens with that partner | `HelpersPage.test.tsx`, `ObstacleHelpers.test.tsx` | ☐ |
| OHC-08 | Create obstacles of type Partner, System and Other | Each shows a "Who could help" label | `ObstacleHelpers.test.tsx`, `ObstaclesPage.test.tsx` | ☐ |
| OHC-09 | Coach: open the Participant; Admin and another participant: open a helper's link | The coach sees Helpers with counts and cannot change them; the others get "not found" | `HelperFlowTests.aCoachReads…`, `HelperFlowTests.helpersBelongToTheirOwnerOnly`, `AccessControlSweepTests` | ☐ |
| OHC-10 | Export to Excel; import the file into a fresh account | Helpers and Obstacle Helpers sheets have dropdowns; after the import the obstacles have the same helpers and statuses | `HelperFlowTests.helpersAndTheirLinksSurviveAnExcelExportAndImport` | ☐ |
| OHC-11 | CI | Builds, tests, coverage ≥ 94% and the Sonar gate pass | CI | ☐ |

Also check: an obstacle refuses an 11th helper; an archived helper shows "(archived)" on its obstacles and can't be newly
added; a book or tool can't be linked to a partner; the obstacle list's Helpers column and board cards show "3 · 1 helping".

Khmer: review the 63 drafts in `docs/km-review-v38.csv` and the 2 V38.1 drafts in `docs/km-review-v38.1.csv`, above all the nine category names (Q-38-2: "Partner" next to
the Partners page).
