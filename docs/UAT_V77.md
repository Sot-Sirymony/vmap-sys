# UAT checklist – Sidebar UX (V77)

For the acceptance criteria in [BRD 77.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v77.0.0.md) (Section 8).
Built on the proposed answers to D-77-1 to D-77-10; the differences are in the BRD's build note.

## Before you start

1. Deploy the backend (migration `V158` adds one nullable column) and the frontend from the V77 commit.
2. Have a new participant account (never signed in), a participant with a plan, a coach and an admin.
3. For AC-77-09, give the participant 3 tasks due today, 2 late tasks, and one open obstacle on a blocked task.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-77-01 | Sign in as the new participant | Home (Today, Tasks, Dashboard, Ask the coach) and My plan open; the other groups folded; no more than 12 links; a one-time note about the new order | ☐ |
| AC-77-02 | Open each group | My plan: Vision Areas, Dreams, Goals, Steps, Vision Map, Build my plan, Plan checklist. Get unstuck: Obstacles, Helpers, Partners, Requests. Look back: Weekly Review, Monthly Review, Streamline, Insights, Journal | ☐ |
| AC-77-03 | Open five pages that were in More tools before (for example Streamline, Journal, Work Style, Plan checklist, Helpers) | Each opens from the sidebar or from search | ☐ |
| AC-77-04 | Read the headings in English, then in Khmer; hover Wisdom | Sentence case, one line, no letter-spacing; the tooltip reads "Wisdom-based management" | ☐ |
| AC-77-05 | Settings → Appearance: try Classic, Modern, Liquid Glass and Tracker | The current page is tinted in each; Classic also has its left bar; the Search button shows in each | ☐ |
| AC-77-06 | Switch to Khmer | Brand caption, account card and menu (including "Version") show no English | ☐ |
| AC-77-07 | Customise → turn off Super-achiever, pin Vision Map; sign in on a phone | The group is hidden; Vision Map leads Home. Search finds Profile Assessment and marks it "Hidden from sidebar". Reset to default brings everything back; Undo (within 10 s) restores the choices | ☐ |
| AC-77-08 | Appearance → turn on Hide the wisdom tools; then turn the Wisdom switch on in Customise | The Wisdom group hides, then shows again, and the Appearance switch follows | ☐ |
| AC-77-09 | With the data from step 3 | Today shows 5, Obstacles shows 1; a screen reader reads "Obstacles, 1 blocking". Complete one task and move to another page: Today shows 4 | ☐ |
| AC-77-10 | Set a weekly rhythm for today's weekday; then Customise → Show no signals | Weekly Review shows "Due"; with signals off no numbers or "Due" show | ☐ |
| AC-77-11 | At 1280 px collapse the sidebar and reload; click a group icon, then press Escape | It stays collapsed; each group is one icon; its links open in a flyout; Escape closes it and focus returns to the icon | ☐ |
| AC-77-12 | At 360 px | The bottom bar reads Today, Tasks, Map, Dashboard, More; More opens the drawer with search at the top; nothing scrolls sideways | ☐ |
| AC-77-13 | Open GitHub Actions for the V77 commit | Backend verify, frontend tests and build, Sonar, Trivy and ZAP pass | ☐ |

## Also check

- Pin a sixth page: the dialog says "You can pin up to 5. Unpin one first." and nothing is saved.
- Today and the page you are on cannot be hidden; Admin links are never hidden.
- A coach sees **Coaching** as its own link; an admin sees the Admin group.
