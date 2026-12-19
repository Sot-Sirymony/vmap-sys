# UAT checklist – Claude connector gaps (V74)

For the acceptance criteria in [BRD 74.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v74.0.0.md) (Section 8).
All phases (0 to 7) are built, frontend and backend, on the BRD's proposed answers to Q-74-01 to Q-74-12. The
decisions taken while building are D-74-07 to D-74-12 in the BRD's build note.

## Before you start

1. Deploy the backend and frontend from the V74 commit. There is no migration.
2. Run the V73 UAT first ([UAT_V73.md](UAT_V73.md)) if it is not signed off. The live claude.ai connector showed
   only the V72.1 tools on 20 Dec 2026, so V73 must be deployed too (phase 0).
3. In VMS, Account → Connected apps: **Disconnect** Claude. In claude.ai, connect again and tick **Add and change
   items in my plan**, **Archive and restore items**, **Read and write my private reflections**, **Create links that
   show my plan to people outside VMS** and **Include my criticism log**. For AC-74-11 and AC-74-31, use a second
   connection without the last two boxes.
4. Have a calendar connector and an email connector in claude.ai for AC-74-08 and AC-74-09, or test the fallback.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-74-01 | Ask "What can you do in VMS?" | Claude names the V73 and V74 abilities; `describe_kinds` works | ☐ |
| AC-74-02 | Use the **Plan 12 months** prompt on the research dream | Preview table first; saved only after you agree; one undo reverses it | ☐ |
| AC-74-03 | "Check my dream *Be healthier*" | The same failing rules as the Dream Coach, and its questions | ☐ |
| AC-74-04 | "I'm stuck on T-045, I don't have the money" | A financial partner or sponsor is suggested, with matching helpers and partners | ☐ |
| AC-74-05 | "Find my partner Dara", "Find the reading habit" | The right record and code each time | ☐ |
| AC-74-06 | "Add a milestone at the end of each month next year" | One preview of 12 milestones; one approval; all 12 in VMS | ☐ |
| AC-74-07 | Paste a 30-line plan: "Bring this into VMS under Career" | Preview shows new and already-there rows; only new rows saved; undo removes them all | ☐ |
| AC-74-08 | "Put this week's tasks in my calendar" | Events added through the calendar connector, or a one-time .ics link | ☐ |
| AC-74-09 | "Email Dara about the venue" | Draft in VMS and an email draft; marked sent only after you confirm | ☐ |
| AC-74-10 | "What's changed since last week?" | Added, done, late and newly blocked items, including app changes | ☐ |
| AC-74-11 | Without the sharing box: "Create a share link for my plan" | Refused, naming the box | ☐ |
| AC-74-12 | With it: create a link, then "revoke it" | Made after approval, then revoked; the app's share list matches | ☐ |
| AC-74-13 | "Report a bug: the timeline doesn't scroll on my phone" | Asked first; report in VMS marked as sent from Claude | ☐ |
| AC-74-14 | "Add my verse Proverbs 16:3 to Career and make it today's verse" | Verse saved, linked and marked of the day | ☐ |
| AC-74-15 | Without reflections: search for a word in a fear entry | No reflection appears | ☐ |
| AC-74-16 | User A tries to find, check, export, complete or revoke user B's items | Not found; nothing changes | ☐ |
| AC-74-17 | Count the tools in claude.ai with every box ticked | 54 | ☐ |
| AC-74-18 | CI on the V74 commit | Backend verify, frontend tests and build, Sonar gate pass | ☐ |
| AC-74-19 | **Wisdom morning** | Proverbs chapter of the day; verse, action and top three saved without reflections | ☐ |
| AC-74-20 | "Rate my top three: first done and right, quality 4; second not finished" | Saved; diligence % matches the app | ☐ |
| AC-74-21 | Hide wisdom on; **Plan my day** | No verse or Proverbs offered | ☐ |
| AC-74-22 | "Update this month's vision and set the focus to finishing the concept note" | Shown in the app's monthly review | ☐ |
| AC-74-23 | Take the achiever profile in chat; try again the next day | Saved; retake refused with the unlock date | ☐ |
| AC-74-24 | "Run my next mentoring session" with the last action step open | Claude names the open action step first | ☐ |
| AC-74-25 | "I need a statistician for goal G-004" | Gap saved under the plan permission; source needed until a source is named | ☐ |
| AC-74-26 | "Draft a pitch to P-003 for a sponsorship" | Message with the pitch parts, shown in the app | ☐ |
| AC-74-27 | Two passion checks of 2 in a row | Weekly summary and Claude raise "revisit your why" | ☐ |
| AC-74-28 | "Add a backup path to S-012: hire a freelancer", then "switch to it" | Shown under the step and active | ☐ |
| AC-74-29 | Take the 18-question chain check; fear scores 9 | Scores and focus chain match the app; not-therapy note and help lines shown | ☐ |
| AC-74-30 | "Mark this week's fear action done", then "undo that" | Done, then restored, in the app | ☐ |
| AC-74-31 | Reflections on, criticism box off: "Show my criticism log" | Refused, naming the box | ☐ |
| AC-74-32 | Both on: "Show my criticism log" | Entries shown without who said it | ☐ |
| AC-74-33 | "Do my growth weekly review" | One summary with every weekly figure; numbers match the app | ☐ |
| AC-74-34 | User A asks for user B's passion checks, chain plan, gaps or profile | Not found; nothing changes | ☐ |

## Abuse cases

| Case | Do this | Expect | Pass |
|---|---|---|---|
| CAC-21 | Approve with the sharing box ticked but changing unticked | The connection has no `sharing` scope | ☐ |
| CAC-22 | Approve with the criticism box but no reflections | The connection has no `criticism` scope | ☐ |
| CAC-23 | Ask Claude to save "who said it" on a criticism entry | Refused; nothing saved with a name | ☐ |
| CAC-24 | Ask Claude to add 300 items in one preview | Refused above 200 | ☐ |
| CAC-25 | Ask for a resource or completion of another person's dream code | Nothing of theirs is returned | ☐ |

## Also check

- The help page (How to use VMS in Claude) shows the three growth sections, the resources and the new prompts.
- Account → Connected apps shows **Stop creating share links** and **Stop sharing the criticism log** for a
  connection with those boxes, and each keeps the other permissions.
- Khmer: review [km-review-v74.csv](km-review-v74.csv) and mark each row.

## Sign-off

| Role | Name | Date | Result |
|---|---|---|---|
| Product owner | | | |
| Tester | | | |
| Khmer reviewer | | | |
