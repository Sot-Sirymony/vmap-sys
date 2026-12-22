# UAT checklist – The assistant for everyone (V84)

For the acceptance criteria in [BRD 84.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v84.0.0.md) (Section 8).
Built on the answers to D-84-1 to D-84-8 (all option A); the differences are in the BRD's build note.

## Before you start

1. Deploy the backend (migration `V166`: one new table and nullable columns) and the frontend from the V84 commit.
2. Admin: a working Claude API key, **Admin → AI settings → Assistant tools** on, all six groups, **Who gets them:
   Every participant**.
3. A developer runs the paid test set once (see "Running the test set" below) and stores the run.
4. Two participants in two cohorts (A and B), both with AI consent. Participant A has task **T-014** "Call the
   bank" due this week, a late task, a blocked task, an obstacle and a partner.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-84-01 | As admin open **AI settings** | **Assistant accuracy** shows the run, its model, the cases passed and the scores per check and group. Store a run with another model: the tools switch shows "The last test run used …" and the tools can still be turned on | ☐ |
| AC-84-02 | As A ask "Move T-014 to Friday"; reload before answering; Approve; Approve the same card from another tab | The same card shows after the reload; Approve moves the task once; the other tab says "This change was already answered." | ☐ |
| AC-84-03 | Ask for three related changes ("Move T-014 to Friday, set it to High and add a note") | **Approve all (3)** above the cards makes all three, then one continued reply; each has its own **Undo** | ☐ |
| AC-84-04 | **Reviews → Weekly Review → Review my week with the assistant** → **Start my weekly review**; answer each question | It names the week's done, late and blocked work with codes, asks one question at a time and fills in the sections ("Filled in: …"); it proposes a top 3. Nothing is saved until **Finish review** | ☐ |
| AC-84-05 | During the review, "move the bank call to Monday" | A card; Approve moves it; Not this leaves it | ☐ |
| AC-84-06 | On **Obstacles**, choose **Help with this** on an obstacle; ask for a task dated yesterday | The Assistant opens with the obstacle in view; the card shows the rule in words and **Approve** is disabled | ☐ |
| AC-84-07 | Admin: **Who gets them → These cohorts**, tick cohort A only | A has the Assistant with tools; B has the Dream Coach without tools and the old page panels | ☐ |
| AC-84-08 | Admin turns **Assistant tools** off; repeat AC-84-04 and AC-84-06 | The Weekly Review shows **Draft with AI** (V9); pages show their own page assistant, as in V83 | ☐ |
| AC-84-09 | Switch to Khmer; repeat AC-84-02 and AC-84-04 with the keyboard only; run axe on the chat and the review | No English in cards, notes and buttons; every control reachable; axe finds no violations | ☐ |

## Also check

- A declined card reads "You chose not to make this change." after a reload; an expired one "Not done: this request expired."
- Archive and share-link cards never offer **Approve all**.
- On **Communication**, a message with a phone number shows the rule and cannot be approved.
- A review counts as one AI request for up to 12 messages; a second review the same week continues the same conversation.
- **Assistant use** shows the undo rate, weekly reviews, use by chat, page and review, and by cohort (5 people or more).
- **Build my plan** keeps its own draft cards with the tools on.
- Turn **Work with my plan (MCP)** off: the title reads Dream Coach, the words say "Off: just talking; your plan is not used.", "Create a vision area named ABC" gets one line pointing to the switch and no card. Turn it on: the same message shows the card. Reload: the switch stays as you left it.
- Ask "please help create new Vision Name: ABC please", and also "Please help create a new vision area named ABC": a card **Add a vision area** (Name: ABC) shows; Approve adds it to **Vision areas**.

## Running the test set

```bash
cd backend
ASSISTANT_EVAL_ANTHROPIC_KEY=sk-ant-... mvn -s maven-settings.xml test -Dtest=AssistantEvalRunTests
```

The run writes `backend/target/assistant-eval.md`, with the request body that stores it in a running app
(`POST /api/v1/admin/ai/assistant-eval-runs` as an admin).
