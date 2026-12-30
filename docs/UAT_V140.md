# UAT V140: YouVersion key and Khmer on the Daily Log

Sign in as an administrator.

| # | Do | Expect | Result |
|---|---|---|---|
| 1 | Open **Admin → Bible settings** | The page opens; no key yet, or "From the server setting" | |
| 2 | Paste the app key, **Save key**, verify it's you | Only the last four characters show | |
| 3 | **Test connection** | Says connected, or why not (wrong key, not licensed, unreachable) | |
| 4 | Save another key | The new last four characters show; the old test result is gone | |
| 5 | **Remove key** | No key yet | |
| 6 | Sign in as a user who is not an administrator, open `/settings/bible` | Refused | |
| 7 | After a passed test, turn on **Use YouVersion for Khmer**, open the Daily Log, choose ខ្មែរ | The YouVersion text, its name and notice | |
| 8 | Compare five verses, and a whole chapter's verse numbers, with bible.com | Same words on the same numbers | |
| 9 | Save a Khmer verse, switch to English | The same verse | |
