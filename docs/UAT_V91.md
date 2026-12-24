# UAT checklist – Biometric sign-in (V91)

For the acceptance criteria in [BRD 91.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v91.0.0.md) (Section 8).
Built on the answers to D-91-1 to D-91-8 (each the recommended option); the differences are in the BRD's build note.

## Before you start

1. **Domain.** Passkeys are tied to the web address. Use a test server on its own domain (not `onrender.com`). On the
   backend set `WEBAUTHN_RP_ID` to that domain (for example `vms-test.example.org`) and `WEBAUTHN_ORIGINS` to the
   frontend address (`https://vms-test.example.org`). Deploy (migration `V175`).
2. **Mail** is set up (`MAIL_HOST` and the rest), so "Verify it's you" codes and the notices arrive.
3. People: Admin A (with a phone and a computer that unlock with a finger, face or PIN), Admin B, coach C, participant
   P (with a phone), and a role R with only "View security log".
4. Devices: an iPhone (Face ID), an Android phone (fingerprint), a Windows PC (Windows Hello) and a Mac (Touch ID), if
   you have them; one browser or device without passkeys, for AC-91-16.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-91-01 | Open Sign In and Security access right after the release | Both switches off; Sign In looks as before | ☐ |
| AC-91-02 | As A turn on **Biometric sign-in** only (reason, code). Add your phone under Settings → Security; sign out; use **Admin: sign in with fingerprint or face** | You are in. C and P see no card and no link; a direct `POST /api/v1/account/biometric-devices/options` as P answers 403 | ☐ |
| AC-91-03 | Turn on **Let other users use it**. As P add your phone, sign out, press **Sign in with fingerprint or face** | P is in without typing an email, password or code | ☐ |
| AC-91-04 | As A turn switch 2 off | P's biometric session ends at the next click; signing in with the phone says "Biometric sign-in is turned off. Use your password or Google."; P's password works; A's own biometric session stays | ☐ |
| AC-91-05 | Turn switch 1 off | Biometric sign-in stops for everyone, A included; switch 2 is grey and keeps its value; A signs in with the password | ☐ |
| AC-91-06 | Turn both on again | P's phone signs in without being added again | ☐ |
| AC-91-07 | With biometrics on, try to turn off password sign-in while someone has only a password | Refused as in V24: biometrics never count as a way in on their own | ☐ |
| AC-91-08 | Save a switch without a reason, then without a code; then a good save | The first two are refused; the security log shows the change with old and new values | ☐ |
| AC-91-09 | As R open Security access | R sees both switches, cannot change them | ☐ |
| AC-91-10 | As P (with a device) download your data; then change your reminder email | The data download offers **Use fingerprint or face**; confirming the new reminder address still asks for the emailed code | ☐ |
| AC-91-11 | As P remove the phone under Settings → Security | It can no longer sign in; P gets an email | ☐ |
| AC-91-12 | As A, on **Two-step sign-in**, press **Remove** next to a person's device count, give a reason | They are signed out everywhere, get an email, and can sign in with their password | ☐ |
| AC-91-13 | Covered by the automated tests (`PasskeyVerifierTest`, `BiometricDevicesFlowTests`, `BiometricSignInFlowTests`): used, expired and altered challenges, a wrong address, a person not verified | All refused | ☐ |
| AC-91-14 | Search the database (`user_passkeys`, `webauthn_challenges`), the server log and the browser's requests | Only public keys, counters, hashes and names; no fingerprint, face or template | ☐ |
| AC-91-15 | Block P; try P's phone | Refused: "This account is blocked." | ☐ |
| AC-91-16 | On a browser without passkeys open Sign In and Settings → Security; then the screens in Khmer, by keyboard only, at 360 px | No broken button ("This device has no fingerprint or face sign-in."); everything readable and usable | ☐ |

## Abuse cases

- As P try to rename or remove another person's device by its number: "not found".
- As P try to remove your own device without a fresh code: refused.
- Copy a sign-in answer and send it again: refused ("This fingerprint or face check has ended").
