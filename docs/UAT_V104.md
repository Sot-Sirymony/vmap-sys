# UAT checklist – Coach and admin pages (V104)

For [BRD 104.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v104.0.0.md). Deploy the backend first (no migration),
then the frontend. Use a coach, a second coach, an admin and a few participants, on a computer and a phone, light and dark.

| Do this | Expect | Pass |
|---|---|---|
| A participant active today has 7 overdue items; open Coaching | They are in **Needs you** with the reason; their page says the same at the top | ☐ |
| Stop the backend and reload Coaching | The page says what is missing and offers **Try again**; it never looks like "no alerts" | ☐ |
| With an open wellbeing alert, open Today | A line without a name; a number beside **Coaching**; both go when checked in | ☐ |
| Filter one cohort, open the first person, press **Next** | The second person of that filter; the title has the focus | ☐ |
| Type a comment, press **Next**, then **Previous** | The next box is empty; your text is offered again | ☐ |
| Read a participant who does not share journals | One line says journals are private | ☐ |
| Go through 5 people, then read the security log | Exactly 5 "Coach viewed participant" entries | ☐ |
| **New join code**, **Archive**, **Remove** | Each asks first and says the result; **Undo** brings back an archive or a member | ☐ |
| Block a coach | The dialog names the cohorts left without a coach | ☐ |
| On a phone, find an account and reset its two-step sign-in | No sideways scrolling; the usual dialog with a reason | ☐ |
| Filter the security log by topic "Connector" and by last week | Only those events | ☐ |
| Sign in with *View security log* but without *View users* | Numbers, not names | ☐ |
| Search for a person on Users | Neither name nor email stands in the address | ☐ |
| Give a new cohort a coach who had no coach role | The form says the role will change | ☐ |
| Khmer interface | No English app text; review `docs/km-review-v104.csv` | ☐ |
| Two coaches and an admin try their pages (FR-104-41) | Notes on what was hard to find | ☐ |

## Developer dry run, 26 Dec 2026 (not the acceptance test)

A script walked these steps in a browser against a local database, with 40 participants. The **Pass** boxes above are
left for the testers.

- **Passed:** Needs you and the reason; a typed comment across Next and Previous; private journals; 5 views give 5 log
  entries; the alert line on Today and the menu number; unloaded alerts with **Try again**; New join code; Remove and
  Archive with Undo; blocking a coach; a search kept out of the address; the log's topic and dates; numbers without
  *View users*; the reset dialog on a 360 px screen.
- **Found and fixed:** some errors on these pages said **Retry** instead of **Try again** (FR-104-40).
- **NFR-104-01:** the Coaching page with 40 participants showed its last name after 0.9 to 1.6 seconds (limit 2), on one
  development machine. The time before V104 was not measured.
- **Not covered:** a second coach, the cohort filter with Next, light and dark by eye, the role-change note, and the
  Khmer wording.
