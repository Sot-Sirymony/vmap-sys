# UAT checklist – Tracker interface style and record detail (V41)

For the BRD 41.0.1 acceptance criteria (TRC-01 to TRC-15). Use a staging server with migration V113 applied and two
accounts: **Participant** (a plan with at least one blocked task, one overdue task, one goal with unfinished steps and a
coach comment on a step) and **Coach** (coaching the Participant's cohort). Check in Chrome and Safari, light and dark,
English and Khmer, at 1280px and 360px.

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| TRC-01 | Appearance → Interface style → **Tracker**; sign out; sign in on another browser | Tracker is chosen on both; the picker shows four cards with the Tracker preview (sunken column, raised card, code, lozenge) | `AppearanceSettingsPage.test.tsx`, `AppearancePreferenceServiceTest.trackerIsStoredAsAnInterfaceStyle` | ☐ |
| TRC-02 | Open Tasks (list and board), Goals, Steps, Obstacles, Partners | Every status is a square-ended label in its family colour (Blocked red, Completed green, In progress blue, Waiting yellow, Paused purple, Not started grey), always with the word | `Lozenge.test.tsx`, `tracker-tokens.test.ts` | ☐ |
| TRC-03 | Look at the Code columns and list cards | Codes (`G-003`, `T-014`) are in a fixed-width font and line up | `Lozenge.test.tsx` (RecordCode) | ☐ |
| TRC-04 | Tasks board | Grey columns with white cards; column heads are bold lozenges; a blocked card has a red left edge and a BLOCKED label; an overdue card says "… days overdue"; code, priority and owner initials along the bottom | `TasksBoardPage.test.tsx`, `tracker-tokens.test.ts` | ☐ |
| TRC-05 | In each of the four styles: Tab into a table, select a row with its box, then press **j** / **k** | A focused row has a 2px ring; a selected row has the accent tint; a row that is both shows both | `navShortcuts.test.tsx`, theme overrides | ☐ |
| TRC-06 | Run axe on Dashboard, Tasks board, Goals, a dialog and the record detail in Tracker × light/dark × High contrast on/off × English/Khmer | No contrast or focus violations | `tracker-tokens.test.ts` (every text and lozenge pair ≥ 4.5:1) | ☐ |
| TRC-07 | CI | `no-hardcoded-style`, `style-tokens`, `tracker-tokens` and `tokens` tests pass | CI | ☐ |
| TRC-08 | Create a new account | It starts on Modern; no existing account changed style | V113 is a comment only | ☐ |
| TRC-09 | Tasks board: click a card title; press Esc. Open `/tasks?open=<id>` directly; press **Full screen** | The drawer opens and closes with focus back on the title; the link reopens it after refresh; Full screen opens `/tasks/<id>` | `RecordDetail.test.tsx` | ☐ |
| TRC-10 | Search the product, the built files and the user guide for "Atlassian" or "Jira" | Nothing found | `tracker-tokens.test.ts` (source), build check (dist) | ☐ |
| TRC-11 | CI | Backend `mvn verify` (coverage ≥ 94%) and the frontend build and tests pass | CI | ☐ |
| TRC-12 | Record detail: choose **Blocked** on a task; choose **Completed** on the goal with open steps | Blocked asks "What is blocking this task?" before saving; Completed asks to confirm the override; empty sections are not shown | `RecordDetail.test.tsx` | ☐ |
| TRC-13 | Record detail opened read-only (coach view) | No edit buttons, no quick-add links, no status menu | `RecordDetail.test.tsx` (`readOnly`) | ☐ |
| TRC-14 | Tracker with Font = System default; then pick Lexend; then Khmer | Body is Inter at 14px / 20px; Lexend wins when picked; Khmer text is in Noto Sans Khmer | `tracker-tokens.test.ts` | ☐ |
| TRC-15 | DevTools → Network while switching to Tracker | Only the self-hosted Inter files load (none if Inter was already used); no request to a font CDN | `tracker-tokens.test.ts` (TF-03) | ☐ |

Also check:

- **Flags:** save a task → "Task saved"-style message bottom-left (bottom-centre on a phone), closes after 6 s; a
  message with **Undo** stays until closed; **✕** closes any message.
- **Banner:** turn the network off in DevTools → a yellow strip "You are offline…" across the top; it goes when the
  network is back.
- **Keys:** on the Goals table, **j** / **k** move, **Enter** or **o** opens the record detail, **x** ticks the row; none of
  these fire while typing in a field; **?** lists them.
- **Record detail:** edit the title (Enter), description (Ctrl/⌘ + Enter), Esc cancels; **Me** sets the owner; progress
  typed in Details adds a progress entry that appears under Activity → Progress; the step's coach comment shows on its
  tasks labelled "On step S-…"; Copy link copies `/tasks/<id>`.
- **Other styles:** Modern, Classic and Liquid Glass look as before, except the focus ring and selection tint (D-41-8),
  the new board card layout, and flags at the bottom left.

Khmer: review the 65 drafts in `docs/km-review-v41.csv`, above all the style name "Tracker" (drafted as អ្នកតាមដាន) and
the record detail labels.
