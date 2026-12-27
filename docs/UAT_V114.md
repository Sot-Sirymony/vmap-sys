# UAT checklist – The front door: language, sign-in and Claude (V114)

For [BRD 114.0.0](BRD%20Sprint%202/BRD_VMS_v114.md). Built with option A of D-114-1 to D-114-6.

## Before you start

1. Deploy the backend and the frontend together. There is no migration.
2. Have a phone set to Khmer that never opened VMS, a computer set to English, and an email inbox you can read.
3. Turn on Google sign-in, email sign-in and the Claude connector for the test accounts. Have a Claude account.
4. Read the Khmer drafts in `docs/km-review-v114.csv`.

## Language

| Do this | Expect | Pass |
|---|---|---|
| Open VMS on the Khmer phone | Sign in is in Khmer; one press on **English** changes it | ☐ |
| On Create account type a name and address, change the language | Both are still there; the password fields are empty | ☐ |
| Use Khmer on the computer, then sign in on another device set to English | VMS is in Khmer, without English pages first | ☐ |
| Press **English** on Sign in, sign in, wait for a reminder | VMS and the reminder are in English | ☐ |
| Let two people with different languages use one computer | Each gets their own language after sign-in | ☐ |
| In Khmer, type a wrong password; turn the network off and press Sign in | Both messages are in Khmer | ☐ |
| In Khmer, open the guided forms, Report an issue, a partner, a step | No English sentence of the app; dates in Khmer | ☐ |
| Ask for a reset link with a Khmer account | The email is in Khmer | ☐ |
| As an admin invite a person in English, in Khmer and in both | The email comes in what you chose | ☐ |

## Signing in and signing up

| Do this | Expect | Pass |
|---|---|---|
| Open Create account | The rules for a password and what the join code is for, before typing | ☐ |
| Type two different passwords and leave the field | The difference is shown at the second field; both have the eye | ☐ |
| Open a reset link you already used | One message and **Send a new link**, no form | ☐ |
| Open a new reset link, reload it, then choose a password | It still works after the check | ☐ |
| Type your address on Sign in, press **Forgot password?** | The address is there; the page names the time the link works | ☐ |
| Open an old invitation | It says whom to ask, with the way to Sign in | ☐ |
| Open the link of a goal signed out, cancel at Google, try again | You are on the goal, with **Remember me** as you left it | ☐ |
| Stop the server, open VMS signed in, start the server | "You are still signed in on this device", then your page without a password | ☐ |
| Turn password sign-in off | Sign in names the ways that are left | ☐ |

## Claude

| Do this | Expect | Pass |
|---|---|---|
| Without an account, choose Connect in Claude, create one and sign in | "Sign in to connect Claude." on both pages, then **Allow Claude?** | ☐ |
| The same with Google, an email link, an email code, two-step and an invitation | **Allow Claude?** each time | ☐ |
| Answer, sign out and sign in again in that tab | Your start page | ☐ |
| Press **Use another account** and sign in as someone else | The same question, with the other address | ☐ |
| Wait 11 minutes, then press **Allow** | The question is too old, and what to do | ☐ |
| Turn the connector off for the account and choose Connect | The reason and **Back to Claude** | ☐ |
| Open **Use VMS in Claude** on a phone | The four steps on the first two screens; every text of before is under a topic | ☐ |
| Press **Copy** at an example and paste it into Claude | The example | ☐ |
| Open the page when Claude is connected | Since when, with the way to Connected apps | ☐ |

## On every page

| Do this | Expect | Pass |
|---|---|---|
| 360 px wide, in Khmer, text at 200% | Nothing cut off, no sideways scroll | ☐ |
| Dark mode and the three interface styles | Everything reads well, one solid button on a page | ☐ |
| Only the keyboard, and a screen reader | Messages are read out; the focus goes to the field that needs attention | ☐ |
