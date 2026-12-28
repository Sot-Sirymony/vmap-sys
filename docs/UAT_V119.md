# UAT checklist – Admin settings that save clearly (V119)

For [BRD 119.0.0](BRD%20Sprint%202/BRD_VMS_v119.md).

## Before you start

1. Deploy the backend (migration `V192`) and the frontend.
2. Sign in as an admin. For the checks of the order, have a second person signed in.
3. FR-119-34 asks for one admin and one Khmer editor. Give them the five tasks below without help, and note where they stop.

## Five tasks for the try-out (FR-119-34)

| Task | Admin | Khmer editor |
|---|---|---|
| Turn AI on | ☐ | ☐ |
| Find what AI cost this month | ☐ | ☐ |
| Change one text in both languages | ☐ | ☐ |
| Move a module | ☐ | ☐ |
| Leave in the middle of a change | ☐ | ☐ |

## Checks

| Do this | Expect | Pass |
|---|---|---|
| Type on each of the four pages, then press **Tasks**, Back, or close the tab | VMS asks; **Stay on this page** keeps every letter | ☐ |
| Change a role, or type a reason, and press Esc | VMS asks | ☐ |
| Type half a key on AI settings and leave | The question does not show the key | ☐ |
| Open AI settings | On or off, why, and the cost, without scrolling | ☐ |
| Change the daily limit and save; change it again | **Saved.** appears, then goes | ☐ |
| Open **Reports**, choose 7 days, reload | The same tab; all figures of before are there | ☐ |
| Walk through the Claude connector choices with the arrow keys | Nothing is live until you save | ☐ |
| Change a sign-in method and the behaviour check, then save | One window, by section, with a reason and a code | ☐ |
| Remove a person from the pilot list; turn off a client | VMS asks by name | ☐ |
| Interface text: **No Khmer yet**, open one, save, **Undo** | The line shows the new text, then the old one | ☐ |
| Delete `{count}` from a text | You are told at once, and **Save** is off | ☐ |
| Module content: type, then choose another module or language | VMS asks | ☐ |
| Put Khmer text in the English form and save | VMS asks once | ☐ |
| Save a text, then **Bring back the text from before** | Both texts are shown, then swapped | ☐ |
| Move module 15 to place 1; look with the second person; **Save order** | They see it only after the save; **Undo** takes it back | ☐ |
| Two admins change the same module text | The second is told, and keeps what was typed | ☐ |
| Open every page on a phone, in Khmer | No sideways scrolling | ☐ |
| Sign in without the permission | None of these pages can be changed | ☐ |

## For others

- **Khmer reviewer:** [km-review-v119.csv](km-review-v119.csv).
- **Safeguarding lead:** the help lines now stand fourth on AI settings, after budget and limits. Is this the right place? ☐
