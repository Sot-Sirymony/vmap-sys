# UAT checklist – The Assistant's chat (V132)

For [BRD 132.0.0](BRD%20Sprint%202/BRD_VMS_v132.md).

## Before you start

1. Run the assistant's test set with a Claude key, before and after (`AssistantEvalRunTests` says how). Do not release below
   the present score, and note the tokens of an average message (NFR-132-07: at most 10% more).
2. Deploy the backend and the frontend. There is no migration.
3. Use an account with AI allowed, the assistant's tools on, and at least one late **step** and one late **task**.

## Checks

| Do this | Expect | Pass |
|---|---|---|
| Open **Today**, then the Assistant, and say "hi" | A greeting of one line with your first name, your day in cards, no `**` | ☐ |
| Compare its **Late** card with Late on Today | The same steps **and** tasks, and the same number | ☐ |
| Do the same with the language on Khmer | The cards, icons and numbers are there too; note texts that need a better translation | ☐ |
| Ask a long question, then scroll up while it answers | You stay where you read; **Jump to latest** takes you to the end | ☐ |
| Go on for 20 messages, on your phone too | The message box stays in view; on a phone it stays above the keyboard | ☐ |
| Press **Expand**, close, open again | The panel is still wide | ☐ |
| Press **All conversations** and open one of last week | It opens in the panel; the page behind is the same | ☐ |
| Reload the page and open the Assistant | The same conversation | ☐ |
| Sign out and in again | The welcome screen | ☐ |
| Ask it to move a task, press **Approve**, then **Undo** | Done, then Undone; the task has its old date | ☐ |
| Turn **Work with my plan** off | It says Off; the Assistant only talks | ☐ |
| Copy a reply into an email | No formatting marks | ☐ |
| Open a form, type, open the Assistant over it, close it | The form is as you left it | ☐ |
| Type Khmer and press Enter to choose a word | The message is not sent | ☐ |
| Use dark mode, then High contrast | Everything can be read | ☐ |
| Open the Assistant page, Build my plan, a page assistant and **Review my week with the assistant** | The same look; each does what it did before | ☐ |
