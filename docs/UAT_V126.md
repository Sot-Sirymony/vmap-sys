# UAT checklist – Show or hide the sidebar (V126)

For [BRD 126.1.0](BRD%20Sprint%202/BRD_VMS_v126.1.md), which corrects V126.

## Before you start

1. Deploy the backend first, then the frontend. Migrations `V183` and `V188` run with the backend.
2. Use two computers (or two browsers) and a phone, with one account.
3. Ask the Khmer editor to check the six new texts under `// V126` in `frontend/src/i18n/km.ts`.

## Checks

| Do this | Expect | Pass |
|---|---|---|
| On a computer press the button at the left of the header | Only the icons show and the page is wider; press again and the words are back | ☐ |
| Collapse it and reload | Still icons | ☐ |
| Sign out, then sign in on the second computer | Icons there too | ☐ |
| Sign in as another person in the same browser | Their own choice, not yours | ☐ |
| With icons on the computer, press **More** on the phone | The full menu opens as before | ☐ |
| Turn the network off, then collapse it | It collapses, and a message says it was not saved | ☐ |
| With the keyboard only press `[` | It collapses and expands | ☐ |
