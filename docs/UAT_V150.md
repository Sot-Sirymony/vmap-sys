# UAT V150: Claude with My situation, costs, money and gap actions

[BRD 150](BRD%20Sprint%202/BRD_VMS_v150.md). Turn AI on in **Settings → AI**. Disconnect Claude in **Account →
Connected apps**, connect again and tick **Read and change My situation and money** and **Add and change items**.

| # | Ask Claude | Expect | Result |
|---|---|---|---|
| 1 | Connect without the new box, then "what is in My situation?" | It says the box to tick | |
| 2 | With the box: "what is in My situation?" | What the page shows, without anything marked Don't send to AI | |
| 3 | "My role is … since …" and "add the skill …" | It asks first; the page shows both, other rows unchanged | |
| 4 | "Remove the skill …" | It asks first and says it is for good | |
| 5 | "Money for tools is $200, it limits me" | A new own field | |
| 6 | "Step S-… costs $300", then "I paid $280 today", then "take that back" | The step shows each change | |
| 7 | "For dream D-… I have $500 and add $100 a month. Does it run short?" | Totals and the warning as on the dream page | |
| 8 | "Hide that warning", then "show it again" | Same on the dream page | |
| 9 | "Put this gap in my top 3 and give it a next step" | Strengths & gaps shows both | |
| 10 | "Make a find-help step for what is missing on S-…" | A new step before it | |
| 11 | **Stop sharing My situation** in Connected apps, then ask again | Refused | |

## Decisions to confirm (BRD 150, section 11)

D-150-1 own permission · D-150-2 marked parts never sent · D-150-3 no files · D-150-4 no undo for situation changes.
