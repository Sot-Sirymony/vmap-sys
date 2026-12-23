# UAT checklist – Reminders you can use (V87)

For the acceptance criteria in [BRD 87.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v87.0.0.md) (Section 8).
Built on the answers to D-87-1 to D-87-7 (all option A); the differences are in the BRD's build note.

## Before you start

1. **Mail.** On the backend service in Render set `MAIL_HOST`, `MAIL_USERNAME`, `MAIL_PASSWORD` and a `MAIL_FROM` address
   on a domain you own. Without them no email goes out, and the card says so.
2. **Notifications.** On your own computer, in the project folder, run `node scripts/make-notification-keys.mjs` once.
   Put the two values in Render as `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`. Do not commit them or paste them in a
   chat. A new pair later ends every device already turned on.
3. Deploy the backend (migrations `V169` to `V173`: two new tables and new columns) and the frontend.
4. Two participants, A (English) and B (Khmer, chosen in the app). A has a task due today, two late tasks and an active
   dream. An Android phone, and an iPhone if you have one.
5. The reminder run starts every 15 minutes. **Send a test** answers at once.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-87-01 | As A and B turn on the morning reminder; wait for the morning | A's email is in English, B's in Khmer | ☐ |
| AC-87-02 | Click the main button in each email | Today opens on the real site | ☐ |
| AC-87-03 | On a Monday with **Morning**, **Plan your week** and the Streamline suggestion on | One morning message with a part for each | ☐ |
| AC-87-04 | Have 7 items, 2 late | 5 are listed, late ones first with "2 days late", then "and 2 more" | ☐ |
| AC-87-05 | Press **Done** in the email on a phone that is not signed in; press the button on the page; then **Undo** | The task is Done in the app, then as it was | ☐ |
| AC-87-06 | Open a **Done** link and close the page | Nothing changed | ☐ |
| AC-87-07 | Open a used link again; one older than 48 hours; one for an archived task | Each says why it no longer works; nothing changes | ☐ |
| AC-87-08 | **Move to tomorrow** on a task due on its step's last day | It moves; the page says it is now after its step's date | ☐ |
| AC-87-09 | Android: **Account → Reminders → Turn on notifications**, then **Send a test**. iPhone: open the card in Safari | Android shows the test. The iPhone shows the three Home Screen steps first; after them it works too | ☐ |
| AC-87-10 | **Show task names** off, phone locked, wait for a reminder | Only numbers on the locked screen | ☐ |
| AC-87-11 | Leave A unused for 15 days, then open Today | One message on days 3, 7 and 14, nothing else; the normal reminder is back the next morning | ☐ |
| AC-87-12 | Make the mail server fail once (a wrong password for one run), then put it back | The reminder comes on a later run, once | ☐ |
| AC-87-13 | **Turn off these reminders** in an email, one press | All are off; **Undo** turns them back on | ☐ |
| AC-87-14 | Compare a person's choices before and after the update | The same; nobody who had reminders off gets one | ☐ |
| AC-87-15 | As a program admin open **Growth metrics** | A **Reminders** table by week and channel; "Too few users" below 10 people; no name or title | ☐ |
| AC-87-16 | Start without the mail and notification settings | The app works; the card says what is missing | ☐ |

## Also check

- **See an example** on the card shows tomorrow's morning message in your language and sends nothing.
- Khmer in the emails looks right in Gmail, Outlook and Apple Mail (NFR-87-09). Automated tests cannot check this.
- Review `docs/km-review-v87.csv` with a Khmer reader, the reminder messages first. All Khmer in it is a draft.
