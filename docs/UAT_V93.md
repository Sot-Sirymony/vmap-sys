# UAT checklist – Passwordless email sign-in (V93)

For the acceptance criteria in [BRD 93.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v93.0.0.md) (Section 8).
Built on the answers to D-93-1 to D-93-9 (all option A); the differences are in the BRD's build note.

## Before you start

1. **Mail (phase 1 of the BRD, not done by the build).** On the backend service set `MAIL_HOST`, `MAIL_USERNAME`,
   `MAIL_PASSWORD` and a `MAIL_FROM` address on a domain with SPF, DKIM and DMARC. Turn off link rewriting and open or
   click tracking for this mail (NFR-93-05). Without a mail server, email sign-in cannot be turned on.
2. Deploy the backend (migration `V177`: two switches on `security_settings`, `app_users.email_proven_at`, two new
   tables) and the frontend. `FRONTEND_URL` must be the site address; the link starts with it.
3. People: Admin A with an authenticator app; coach C without one; participant P without two-step sign-in; participant
   Q whose second step is an email code; a blocked account B; a mailbox you can read for each.
4. Two browsers (a computer and a phone).

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-93-01 | Open **Sign In** after the deploy | No email option; **Settings → Security access → Passwordless sign-in** shows both switches **Off** | ☐ |
| AC-93-02 | As A turn on **Email sign-in** only (reason, "Verify it's you"). Sign out; on Sign In press **Admin: sign in by email**; use the link, then the app's code | Signed in after the app's code. As P, Sign In shows no option, and asking at `/sign-in/email` sends no email | ☐ |
| AC-93-03 | Turn on **Let other users use it**. As P press **Email me a sign-in link**; sign in with the link; another time with the code | Both work; P lands on the page they wanted | ☐ |
| AC-93-04 | P is signed in by email. Turn **Let other users use it** off. Ask for a new email as P first, then turn it off | P's email session ends at its next request; the email already sent says "This link no longer works"; P's password works | ☐ |
| AC-93-05 | Turn **Email sign-in** off | Stops for everyone, A included (except A's own session making the change). Switch 2 is grey and keeps its value | ☐ |
| AC-93-06 | **Turn all off** | Email sign-in off in one save. Passkeys only once V91 is merged and wired (see the build note) | ☐ |
| AC-93-07 | Save without a reason; without a fresh code; then a good save | Refused, refused, then one `SECURITY_ACCESS_CHANGED` line with old and new values | ☐ |
| AC-93-08 | Ask for P's address, an unknown address and B's address | The same answer, at about the same speed; only P gets an email | ☐ |
| AC-93-09 | Ask as C and as Q | Each gets an email that explains what to do, with no link or code | ☐ |
| AC-93-10 | Let a mail scanner (or yourself in a private window) open the link first, without pressing **Sign in** | Your own press on **Sign in** still works | ☐ |
| AC-93-11 | Use a link twice; wait 11 minutes; ask twice and use the first | All refused with "This link no longer works. Ask for a new one." | ☐ |
| AC-93-12 | Ask on the computer, open the link on the phone and press **Sign in** | The phone is signed in, the computer is not. The code typed on the computer signs in the computer | ☐ |
| AC-93-13 | Type 10 wrong codes (two emails, 5 each) | Codes stop for that account for 24 hours; the link and the password still work | ☐ |
| AC-93-14 | Register R with your address and a password, sign in as R in another browser. Then sign in by email for the first time; answer **No, remove it** and set a new password | R's session and password no longer work; your new password works | ☐ |
| AC-93-15 | Remove `MAIL_HOST` and restart | Switch 1 cannot be turned on and says "Email is not set up on this server" | ☐ |
| AC-93-16 | Try to turn **Password sign-in** off while some people have only a password | Refused as before; email sign-in does not count as a way in | ☐ |
| AC-93-17 | Repeat AC-93-03 in Khmer, with the keyboard only, at 360 px wide | Screens and emails are in Khmer and usable | ☐ |

## Security log

After the run, **Settings → Security log** filtered on the email sign-in events shows: asked, sent, refused (with the
reason), signed in, failed, address proven, password removed. No line holds a link, a code or the address of someone
without an account.
