# UAT checklist – Getting unstuck (V48)

For the acceptance criteria in BRD 48.0.0 (AC-48-01 to AC-48-18). Migration `V119__getting_unstuck_ux.sql`. Account
**Participant** with one Blocked task, two obstacles, three helpers (one Person linked to partner "Lina Chan" with an
email, one unlinked Person, one Book), two partners (one without email) and one message Sent on 9 Dec with follow-up
13 Dec. A **Coach** account coaching Participant's cohort. Check in English and Khmer, light and dark, on a laptop
(1280 px) and a phone (360 px). Run the usability test in `docs/UX_TEST_GETTING_UNSTUCK.md` before and after.

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-48-01 | Obstacles → **Get help** on the Blocked task; choose Lina Chan; write one line; open the message | The message is written; **Open in email** opens the email app with To, Subject and Body filled | `SupportDrawer.test.tsx` (mailto), `GetHelpDialog` tests | ☐ |
| AC-48-02 | In that message's story, **I sent it** | Sent, follow-up in 3 days; the helper Asked; the partner Contacted; one line says so, with **Undo** (inline in the drawer and in the toast) | `SupportDrawer.test.tsx`, `GettingUnstuckFlowTests` | ☐ |
| AC-48-03 | Open a message to the partner with no email | No Open in email; **Copy message** says "Copied" | `SupportDrawer.test.tsx` | ☐ |
| AC-48-04 | Open the obstacle with two helpers and the 9 Dec message | "You asked {name} on 9 Dec. Follow up on Fri 13 Dec.", then helpers, the message and contacts, each a link | `SupportDrawer.test.tsx`, `storyLine.test.ts`, `GettingUnstuckFlowTests` | ☐ |
| AC-48-05 | Open Lina Chan on Partners | Its story shows the same obstacle and message | `PartnersPage.test.tsx` (V48), `GettingUnstuckFlowTests` | ☐ |
| AC-48-06 | Set the message's follow-up to yesterday; Communication → **Follow-ups due** | Listed with Write follow-up, Log contact and Snooze; "Follow-ups due (1)" in the strip on all four pages and on the Dashboard | `CommunicationBuilderPage.test.tsx` (Follow-ups due), `SupportDrawer.test.tsx` (JourneyHeader) | ☐ |
| AC-48-07 | **Write follow-up** on that row | A new draft to the same partner, linked to the first, subject "Following up on {subject}" | `CommunicationBuilderPage.test.tsx`, `GettingUnstuckFlowTests` | ☐ |
| AC-48-08 | **Snooze → 3 days** | The row leaves the list (Undo brings it back); it returns in 3 days | `CommunicationBuilderPage.test.tsx`, `GettingUnstuckFlowTests` | ☐ |
| AC-48-09 | Obstacles → **Add without help** | Title, kind, where, severity and status; **More details** closed | `ObstaclesPage.test.tsx` | ☐ |
| AC-48-10 | Edit a partner-conflict obstacle; choose Resolved | **Conflict** opens; its checklist rule applies as before | `ObstaclesPage.test.tsx` | ☐ |
| AC-48-11 | Partners → **New partner** | 7 fields; **More about them** closed | `PartnersPage.test.tsx` | ☐ |
| AC-48-12 | Communication → **Write a message**; fill To, What you are asking for, Why it would help them | Subject and message written; **Make it stronger** closed, and adds to the message when used | `CommunicationBuilderPage.test.tsx` | ☐ |
| AC-48-13 | Rename partner "Lina Chan" to "Dr Lina Chan" | The helper shows "Dr Lina Chan" on Helpers, in stories and in Get help | `GettingUnstuckFlowTests`, `HelpersPage.test.tsx` | ☐ |
| AC-48-14 | Open the unlinked Person helper | **Link to a partner** offered; after linking, **Write a message** appears | `SupportDrawer.test.tsx`, `GettingUnstuckFlowTests` | ☐ |
| AC-48-15 | Read every label, hint and dialog on the four pages in English and Khmer | No requirement code (FR-, BR-, D-) | `plain-words.test.ts` | ☐ |
| AC-48-16 | Complete a "Send" follow-up task for the message | A note names the message and partner that changed | `NextActionPromptContext.test.tsx`, `ContactLogCard.test.tsx` | ☐ |
| AC-48-17 | 360 px: open Obstacles, then a message | Cards, no sideways scroll; the message has Copy and Open in email | `ObstaclesPage.test.tsx`, `PartnersPage.test.tsx`, `HelpersPage.test.tsx` (phone cards) | ☐ |
| AC-48-18 | As Coach, open Participant's obstacle | Read-only: no Copy, Open in email, I sent it or Snooze; no private journal fields | `GettingUnstuckFlowTests` (story is owner-only, 404 for others) – manual on coach pages | ☐ |

Also check:

- Another user's obstacle, helper, partner or message story, sent, undo, follow-up draft, link partner or snooze gives
  **404** (`GettingUnstuckFlowTests`).
- Helpers → **Columns** adds Helper ID, Code, Details, Open obstacles; at most 6 columns by default; the choice is kept.
- Empty pages say what to do next, with a button (Obstacles, Helpers, Partners, Communication, Follow-ups due).
- `ObstaclesPage.tsx` is under 800 lines.
- Axe on the four pages and the story drawer in light and dark: no violations; closing the drawer returns focus.

Khmer: review the drafts in `docs/km-review-v48.csv`.
