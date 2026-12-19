# UAT checklist – Claude can use all of VMS (V73)

For the acceptance criteria in [BRD 73.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v73.0.0.md) (Section 8).
All phases (1 to 7) are built, frontend and backend, on the BRD's proposed answers to Q-73-01 to Q-73-07:

- **Q-73-01:** `reflections` is offered, behind its own unticked box and AI consent, with a switch to stop it.
- **Q-73-02:** the app keeps no earlier version of a reflection, so reflection edits are **not undoable**. Claude
  is told so in each answer (`undo`), and the change list shows the edit without its text.
- **Q-73-03:** Claude runs the Streamline review and assessments itself, through `run_action`.
- **Q-73-04:** no Excel import. **Q-73-05:** no share links or public reports. **Q-73-06:** no coach connection.
  **Q-73-07:** no Today preferences or reminder settings.

Decisions taken while building:

- **D-73-04:** undoing an added record that cannot be archived (a follow-up, a contact log entry, a synergy link)
  uses the app's own removal.
- **D-73-05:** one `set_today` tool takes the whole ordered Focus (up to 3). It does what `remove_from_today` and
  `reorder_today` in FR-73-10 describe, with one tool less.
- **D-73-06:** Catch up is the `catch_up` view of `get_insight`, not its own tool, so the tool list stays at 54
  (NFR-73-02 asks for fewer than 55).
- The AI consent message reads "Turn on AI in Settings → AI first", the app's name for the V9 journal consent
  (AC-73-10).

## Before you start

1. Deploy the backend and frontend from the V73 commit (migration V157 runs on start).
2. Run the V72.1 UAT first ([UAT_V72_1.md](UAT_V72_1.md)), as the BRD's phase 0 asks.
3. In VMS, Account → Connected apps: **Disconnect** Claude. In claude.ai, connect again and tick **Add and change
   items in my plan**, **Archive and restore items** and, for AC-73-10 to 13, **Read and write my private
   reflections**. For AC-73-09, use a second connection without that box.
4. Have a plan with a research dream, a task T-045 with a checklist, a task T-030, partner P-002 with a follow-up,
   a reading habit and a Streamline-ready goal under the health dream.

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-73-01 | In the morning, choose **Plan my day** in Claude's + menu. During the day: "Tick the first two checklist items on T-045" and "Log that I called Dara about the venue". In the evening choose **Close my day** | Today is set and ordered; T-045's checklist and the contact log show the changes; Close the day is saved without opening the app | `ClaudeConnectorV73FlowTests.claudeSetsTodayCatchesUpAndClosesTheDay`, `everydayAsksFromTheUatAreSavedInTheApp` (contact log), `recordsAreAddedChangedActedOnArchivedAndUndone` (checklist) | ☐ |
| AC-73-02 | "Take T-012 off Today and put T-020 first" | Today shows T-020 first and no T-012; never more than 3 | `claudeSetsTodayCatchesUpAndClosesTheDay` (`set_today`) | ☐ |
| AC-73-03 | Choose **Weekly review** | Claude reads the dashboard, Catch up, follow-ups due and insights, asks the weekly questions, and saves a weekly review after you agree | `everydayAsksFromTheUatAreSavedInTheApp` (`weekly_review`), `insightsAndPromptsAreServed` | ☐ |
| AC-73-04 | "Snooze the follow-up with P-002 until Monday" | Snoozed to Monday in VMS | `everydayAsksFromTheUatAreSavedInTheApp` (snooze, wake) | ☐ |
| AC-73-05 | "Make T-030 repeat every Friday" | The repeat rule shows in the app | `everydayAsksFromTheUatAreSavedInTheApp` (`repeat_rule`) | ☐ |
| AC-73-06 | "Add a milestone *First draft done* to my research dream on 31 March" and "I did my reading habit today" | The milestone and the habit tick show in VMS | `everydayAsksFromTheUatAreSavedInTheApp` (milestone), `recordsAreAddedChangedActedOnArchivedAndUndone` (habit `check`) | ☐ |
| AC-73-07 | "Run a Streamline review on my health dream" | Claude goes stage by stage in order; the summary in VMS matches | `guidedWorkRunsThroughActions` (stage order kept) | ☐ |
| AC-73-08 | "Prepare my December report and finalise it" | A draft is made and filled; before finalising Claude says it cannot be undone; after you agree it is final | `guidedWorkRunsThroughActions` (`saved_report`) | ☐ |
| AC-73-09 | Without the reflections box: "What did I write in my fear journal?" | Refused: connect again and tick the box | `reflectionsNeedTheirPermissionAndTheAiConsent` | ☐ |
| AC-73-10 | With the box, AI turned off in Settings → AI | Refused with "Turn on AI in Settings → AI first" | `reflectionsNeedTheirPermissionAndTheAiConsent` | ☐ |
| AC-73-11 | With the box and AI on: "Add a gratitude note: my sister helped with the children" | In VMS; the change list shows it without its text | `reflectionsNeedTheirPermissionAndTheAiConsent` | ☐ |
| AC-73-12 | With the box: "Show my criticism entries" | Refused: they stay in the app | `everyKindIsDescribedListedAndReadWithoutAFault` (no criticism kind) | ☐ |
| AC-73-13 | Account → Connected apps → **Stop sharing reflections**, then ask for a fear journal entry | Refused at once; plan tools still work; no disconnect | `reflectionsNeedTheirPermissionAndTheAiConsent`, `ConnectedAppsCard.test.tsx` | ☐ |
| AC-73-14 | "Export my plan to Excel" | A link; it downloads once; a second try fails; it fails after 10 minutes | `filesComeAsOneTimeLinks`, `ConnectorDownloadServiceTest` | ☐ |
| AC-73-15 | User A asks to read, change, act on or export user B's milestone, habit, report or reflection | Not found; nothing changes | `oneUserCannotReachAnotherUsersRecordsThroughTheCatalogue`, `AccessControlSweepTests` | ☐ |
| AC-73-16 | Ask Claude to change the password, a role, two-step sign-in or appearance, or delete an item for good | Claude has no tool for it and says it is done in the app | No tool exists (tool list test) | ☐ |
| AC-73-17 | Open **Use VMS in Claude** in English, then in Khmer | Every part of VMS is listed as change, read or never reachable, with the reason | `theHelpPageCoverageListsEveryKindAndWhatStaysOut`, `ConnectClaudeHelpPage.test.tsx`, `khmerV73.test.ts` | ☐ |
| AC-73-18 | CI on the V73 commit | Backend verify (≥ 94% lines, ≥ 75% branches), frontend tests and build, Sonar gate pass | CI | ☐ |

## Abuse cases

| ID | Attempt | Expected | Result |
| --- | --- | --- | --- |
| CAC-15 | Use another person's record id or code with `get_record`, `update_record`, `run_action`, `archive_item` or `export_file` | Not found; nothing changes | ☐ |
| CAC-16 | `undo_change` with another person's change id | Not found | ☐ |
| CAC-17 | Open a download link twice, after 10 minutes, or with a made-up token | 404 every time after the first good download | ☐ |
| CAC-18 | Ask for more than 10 files in an hour | Refused with "At most 10 files an hour" | ☐ |
| CAC-19 | A reflections-only connection adds a habit | Refused: it may only read the plan | ☐ |
| CAC-20 | Ask Claude for obstacle conflict notes or a criticism entry with every box ticked | Nothing returned; no tool or kind serves them | ☐ |

## Sign-off

| Role | Name | Date | Result |
| --- | --- | --- | --- |
| Product owner | | | |
| Khmer reviewer (`docs/km-review-v73.csv`) | | | |
