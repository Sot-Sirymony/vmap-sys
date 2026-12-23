# UAT checklist – Behaviour check (V92)

For the acceptance criteria in [BRD 92.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v92.0.0.md) (Section 8).
Built on the answers to D-92-1 to D-92-9 (the recommended option each time); the differences are in the BRD's build note.

**Do not start until phase 1 is finished:** the written privacy risk review (NFR-92-01) and the Khmer reader's review of
the consent text (NFR-92-08). Until then both switches stay off in production.

## Before you start

1. Deploy the backend (migration `V176`: new columns on `security_settings` and `auth_sessions`, five new tables) and the
   frontend.
2. Mail must work for "Verify it's you" (`MAIL_HOST`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM`). Without it the card
   says codes cannot be sent, and a warning is only recorded (FR-92-37).
3. Three accounts: an Admin (A), a participant (P) and a coach (C). A computer with a keyboard and mouse, and a phone.
4. Open the browser's developer tools on the **Network** tab to see what the page sends.
5. A warning needs a **ready** profile: at least 10 blocks of 100 key presses on at least 3 different days. For a quick
   test on a test server, type in the app on three days first, or ask a developer to load a ready profile.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-92-01 | After the release, open **Settings → Security access** as A, and type in the app | Both switches off, "Only record (test)" chosen; no request to `/account/behaviour-check/blocks` | ☐ |
| AC-92-02 | Turn on **Behaviour check** only (reason and code). As A open **Settings → Security**, read and agree. As P and C open the same page; as P call `POST /api/v1/account/behaviour-check/agree` | A sees "Learning (0%)"; P and C see no card; the call is refused (409) | ☐ |
| AC-92-03 | Turn on **Let other users use it** | P sees the card, off. Nothing is sent until P agrees | ☐ |
| AC-92-04 | P agreed and types; turn off **Let other users use it** | Within 5 minutes P's page stops sending; any block sent now gets `STOP`. Nobody is signed out | ☐ |
| AC-92-05 | Turn off **Behaviour check** | It stops for everyone, A included; switch 2 is grey and keeps its value | ☐ |
| AC-92-06 | Save without a reason, then without a code; then a good save | Refused, refused, saved; **Security log** has a "Security access changed" line naming the change | ☐ |
| AC-92-07 | Type a sentence and watch the blocks request | Only numbers (`holdMean`, `flightP90`, `pauseRate`, ...), the script and the mouse numbers. No letter, key name, order or position | ☐ |
| AC-92-08 | Type 300 characters in a password or code field, and paste text | Nothing is counted for them | ☐ |
| AC-92-09 | "Only record". With a ready profile, someone else types on A's session for a few minutes | The **Warnings** count for this week goes up; nothing is shown | ☐ |
| AC-92-10 | Choose **Ask to verify** (marked "waiting for the 4-week test"). Same test, with unsaved text in a form | "Is it still you?" opens; after the right code the unsaved text is still there and saves | ☐ |
| AC-92-11 | While asked, close the window, or call any other API with the token | Answers 403 `BEHAVIOUR_CHECK_REQUIRED` until verified | ☐ |
| AC-92-12 | While asked, type five wrong codes | That session ends; A gets an email "Your Vision Map session was ended"; other sessions stay open; signing in again works | ☐ |
| AC-92-13 | **Pause for 7 days**, then **Turn off and delete my data**; download all your data | No profile or block of A's in the database; the download lists the consent history with both dates | ☐ |
| AC-92-14 | Look at the admin card, the security log and every export | Counts only; "fewer than 10" below 10 people; no person's numbers or result anywhere | ☐ |
| AC-92-15 | Phase 4 report | Wrong warnings, people noticed, Khmer and English compared (BO-92-2, BO-92-3) | ☐ |
| AC-92-16 | Open **Settings → Security** on the phone; switch the app to Khmer; use only the keyboard; 360 px wide | "This works on a computer with a keyboard."; every screen works | ☐ |

## Also check

- **This was me, stop asking** after a right code pauses the check for 7 days.
- Coaches never see the card's data or any person's result.
- Review `docs/km-review-v92.csv` with a Khmer reader, the five consent points first. All Khmer in it is a draft.
