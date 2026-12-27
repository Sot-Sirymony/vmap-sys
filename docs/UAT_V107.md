# UAT checklist – Learning and growth pages, one path (V107)

For [BRD 107.0.0](BRD%20Sprint%202/BRD_VMS_v107.md). Built with option A of D-107-1 to D-107-6.

## Before you start

1. Deploy the backend first, then the frontend. Migration `V184` runs with the backend.
2. Use a participant with some old entries and scores, a coach of that participant, and a phone.
3. Ask the Khmer editor to check the texts in [km-review-v107.csv](km-review-v107.csv).
4. Ask the content advisor to check the words "barrier", weak, medium and strong, the weak, medium and strong ranges, and
   the "When do I use this?" texts.

## Checks

| Criterion | Do this | Expect | Automated test | Pass |
|---|---|---|---|---|
| AC-107-01 | Archive an entry in each log and press **Undo** | It is back, with every field as before | `learningV107.e2e.ts` | ☐ |
| AC-107-02 | Turn on **Show archived**, find an entry archived before V107, press **Restore** | It is back in the list | `learningV107.e2e.ts` | ☐ |
| AC-107-03 | Type a fear, open another page, come back; then sign out and in | The text is offered; after signing out it is gone | `learningV107.e2e.ts` | ☐ |
| AC-107-04 | Answer 7 of 18 statements, reload, press **Go on** | You are at the eighth | `learningV107.e2e.ts` | ☐ |
| AC-107-05 | Read the privacy line of the Criticism Log; then let Claude read it | First only you; then the line names Claude | `learningV107.e2e.ts`, `SafeEntries` tests; the connected app is manual | ☐ |
| AC-107-06 | Turn a next try into a task and change the words; open it as the coach | The coach sees the new words and nothing about the setback | `EntryTasksV107FlowTests`, `learningV107.e2e.ts` | ☐ |
| AC-107-07 | Tick this week's action; look again next week | It is last week's action, with **Use again** | `LearningToPlan.v107.test.tsx`; next week is manual | ☐ |
| AC-107-08 | Tick **I made this change** on a criticism | The date stands beside it | `LearningToPlan.v107.test.tsx` | ☐ |
| AC-107-09 | Ask someone who does not know the scales to read the results of both checks | They name the barrier that holds them back most | `Checks.v107.test.tsx`; the person is manual | ☐ |
| AC-107-10 | Finish a lesson, press **Next lesson** | You are in the next lesson | `learningV107.e2e.ts` | ☐ |
| AC-107-11 | Open Session Path on a computer and on a phone | The next step is in view without scrolling | `learningV107.e2e.ts` | ☐ |
| AC-107-12 | Do the checks above in Khmer, on a phone, and with the keyboard alone | All of it works | `khmer.e2e.ts`, `pages.e2e.ts`; the keyboard is manual | ☐ |
| AC-107-13 | Compare old entries, scores and finished lessons with a note made before the deploy | All there, unchanged | manual | ☐ |
