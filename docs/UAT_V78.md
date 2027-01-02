# UAT checklist – Calmer pages (V78)

For the acceptance criteria in [BRD 78.0.0](BRD%20Sprint%202/BRD_VMS_v78.md) (Section 8).
No migration and no new setting. Use an account with a plan, an overdue step and an open obstacle.

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-78-01 | Open the Dashboard at 1366×768 and on a phone (390 px) | One greeting, no emoji; Next up shows without scrolling | ☐ |
| AC-78-02 | Open **Obstacles** on a laptop, with no notice showing | The first obstacle starts less than 300 px below the title. Get help, Follow-ups due and the counts are in the heading | ☐ |
| AC-78-03 | Open each page in the table below | At most one solid blue button (the round coach button aside) | ☐ |
| AC-78-04 | Look at status chips on Goals, Steps, Tasks and Obstacles, light and dark | Each says its state in words. Colours as changed by V123 (FR-123-05): In progress blue, Blocked rose, Completed emerald, Waiting amber, Declined red, other states grey | ☐ |
| AC-78-05 | Open **Steps** with an overdue step | The Target column says "… overdue"; no row is coloured | ☐ |
| AC-78-06 | Scroll to the end of Obstacles, Steps, Goals and Tasks at 360, 768 and 1366 px | The coach button covers no table or card | ☐ |
| AC-78-07 | Run [UX_TEST_V78.md](UX_TEST_V78.md) with five people | Results recorded there | ☐ |

Also check **Strengths and Gaps**, **Assessment** and **Build my plan**: standing notes share one box above the content.
Repeat in Khmer and in each interface style.

## The one solid button per page (FR-78-09)

Dashboard and Obstacles were decided in D-78-2. V80 later made the quick add's **Add** the Obstacles action. The
rows marked "to confirm" were chosen while building.

| Page | Solid button | Source |
|---|---|---|
| Dashboard | Start next task | D-78-2 |
| Obstacles | Add (quick add) | D-78-2, V80 FR-80-06 |
| Dream page | Build my plan; Sign commitment is outline | To confirm |
| Assessment | Save assessment; Take the full check is outline | To confirm |
| Top bar | None; Export is outline | To confirm |
| Other main pages | The page's own add or start button | To confirm |
