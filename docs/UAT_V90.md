# UAT checklist – Many changes at once (V90)

For the acceptance criteria in [BRD 90.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v90.0.0.md) (Section 8).
Built on option A of D-90-1 to D-90-7; the differences are in the BRD's build note.

## Before you start

1. Deploy the backend (migration `V174`: three new tables) and the frontend. No new setting is needed.
2. A Claude API key in **AI settings**, **Assistant tools** on, and a participant with AI consent and the boxes **See my
   plan** and **Add and change items** ticked. Use a test account, not your real plan.
3. For AC-90-12 and AC-90-13, that account connected in claude.ai (**Use VMS in Claude** in the user guide).

The automated tests use a stand-in for Claude. This list is the first time the real Claude plans a batch.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-90-01 | Read **Phase 1 results** and **Phase 6 results** in the BRD | Before and after numbers | ☐ |
| AC-90-02 | "Add 5 vision areas: Career, Health, Family, Finance, Learning." **Approve and run** | One table with 5 rows, one approval, 5 areas | ☐ |
| AC-90-03 | Ask for a dream with 4 goals, 3 steps each and 2 or 3 tasks for each step | One table as a tree; after one approval all of it is in the right place and order | ☐ |
| AC-90-04 | Ask for 6 tasks under one step | 6 rows, 6 tasks | ☐ |
| AC-90-05 | Ask for 40 tasks and give one a date that does not exist | That row is not ticked and says why; 39 are saved; **Fix with the assistant** brings a corrected row | ☐ |
| AC-90-06 | Automated only: a save that times out twice | "Retrying (try 2 of 5)", then saved, once | ☐ |
| AC-90-07 | Approve 50 tasks and close the tab at once. Come back after a minute | All saved; the end message is in the chat | ☐ |
| AC-90-08 | Approve 200 tasks and restart the backend at once | It finishes by itself, 200 tasks, none twice. An item that was being saved may take 90 seconds | ☐ |
| AC-90-09 | Ask to change 5 tasks. Approve, and in another tab change one of them first | That row says "Changed since you approved." if you were faster; the others are saved | ☐ |
| AC-90-10 | **Undo all**, then **Yes, undo them** | The plan is as before | ☐ |
| AC-90-11 | Tick **Archive and restore**, ask to archive many items, approve, and untick the box at once | The rows left say it is turned off; other rows go on | ☐ |
| AC-90-12 | In claude.ai: "Add these 30 tasks to S-001: …" | Claude asks once, starts a batch and reports; 30 tasks, no limit message | ☐ |
| AC-90-13 | Automated only: the same `add_task` twice with one `request_id` | One task | ☐ |
| AC-90-14 | While 50 items are saved, open other pages | Each opens in under a second | ☐ |
| AC-90-15 | As a program admin open **AI settings → Batches of changes** | Numbers by week, no names or titles; "Too few users" below 10 people | ☐ |
| AC-90-16 | Do AC-90-02 in Khmer on a phone, and once with the keyboard only | Everything can be read, tapped and reached | ☐ |

## Also check

- **Time (NFR-90-01).** 50 tasks on the production server end in under 30 seconds.
- **The test set with the real Claude.** Compare how many changes Claude puts in one table with the cases in
  `backend/src/test/resources/assistant-batch-eval/cases.json`.
- **MCP "tasks" (FR-90-33).** Whether claude.ai would follow one is not settled. The batch works without it.
- Review `docs/km-review-v90.csv` with a Khmer reader. All Khmer in it is a draft.
