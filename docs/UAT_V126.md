# UAT checklist – Show or hide the sidebar (V126)

For [BRD 126.0.0](BRD%20Sprint%202/BRD_VMS_v126.md). Built with the recommended answers of D-126-1 to D-126-5.

## Before you start

1. Deploy the backend first, then the frontend. Migration `V183` runs with the backend.
2. Use two computers (or two browsers) and a phone, with one account.
3. Ask the Khmer editor to check the six new texts under `// V126` in `frontend/src/i18n/km.ts`.

## Checks

| Do this | Expect | Pass |
|---|---|---|
| On a computer press the button at the left of the header | The sidebar is gone and the page is wider; press again and it is back | ☐ |
| Hide it and reload | Still hidden, without appearing first | ☐ |
| Sign out, then sign in on the second computer | Hidden there too | ☐ |
| Show it and reload | Shown | ☐ |
| Sign in as another person in the same browser | Their own choice, not yours | ☐ |
| Press **Collapse to icons**, hide the sidebar, show it | The icon rail comes back | ☐ |
| With it hidden on the computer, press **More** on the phone | The menu opens as before | ☐ |
| Turn the network off, then hide the sidebar | It hides, and a message says it was not saved | ☐ |
| Hide it, open **Customise sidebar** from Appearance settings, **Reset to default** | It stays hidden | ☐ |
| With the keyboard only: `[`, then Tab through the page | It hides and shows; Tab never goes into a hidden sidebar | ☐ |
| Open the Vision Map and Timeline with the sidebar hidden | They use the full width, with no sideways scroll | ☐ |
