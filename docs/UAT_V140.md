# UAT V140, phase 1: the YouVersion key in Settings

Sign in as an administrator. Phase 2 (the Daily Log reading from YouVersion) is not built yet.

| # | Do | Expect | Result |
|---|---|---|---|
| 1 | Open **Admin → Bible settings** | The page opens; no key yet, or "From the server setting" | |
| 2 | Paste the app key, **Save key**, verify it's you | Only the last four characters show | |
| 3 | **Test connection** | Says connected, or why not (wrong key, not licensed, unreachable) | |
| 4 | Save another key | The new last four characters show; the old test result is gone | |
| 5 | **Remove key** | No key yet | |
| 6 | Sign in as a user who is not an administrator, open `/settings/bible` | Refused | |
