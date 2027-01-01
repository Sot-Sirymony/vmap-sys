# UAT V147: Claude with every detail, and a whole Streamline review

[BRD 147](BRD%20Sprint%202/BRD_VMS_v147.md). Connect Claude with reading, changing and archiving ticked
(**Account → Connected apps**). Ask in your own words; the sentences are examples.

| # | Ask Claude | Expect | Result |
|---|---|---|---|
| 1 | "Show me everything about step S-…" and the same for a vision area, partner and helper | All that you saved, also description, resources and backup path | Pass through the connector, 1 Jan 2027 |
| 2 | "Show my obstacle … in full" when it has a conflict note | The obstacle with its root cause; the conflict note is not shown | Partly: root cause shown; hiding a conflict note not tested live |
| 3 | "Add a step with 3 hours, high priority, that starts after S-…" | It asks first; the step in the app has all of it | Pass (connector) |
| 4 | "Take the resources and the hours off that step", then "undo that" | They are empty, then back as they were | Pass (connector) |
| 5 | "Set a backup path for S-… and switch to it", then "undo that" | The step is on its main path with no backup path | Pass (connector) |
| 6 | "Write last week's review with next week's focus and my top three" | The review in the app has the focus and the three items | Defect 1, fixed in 147.0.1; to be tried again |
| 7 | "What is worth streamlining?" | The same suggestions as the Streamline page; "Not now" hides one there too | Pass (connector) |
| 8 | "Streamline goal G-…" | It says what the review covers and asks whether to start with Boil it down | Pass (connector) |
| 9 | Do Boil it down with Claude: real goal, three beliefs, one new answer | The page **Streamline** shows the same; stage 1 opens when it is complete | Pass (connector) |
| 10 | Answer stage 1 for several items at once | All are answered; the stage completes only when none is left | Pass (connector) |
| 11 | In stage 2 agree to cut one item and merge two others together | All are saved at once; "undo that batch" brings them back | Pass (connector) |
| 12 | Cut the only open task of a step | Claude asks whether the step may be left empty before it cuts | Pass (connector) |
| 13 | Finish stages 3, 4 and 5 and ask for the result | The review is completed; the figures match the app | Pass (connector) |
| 14 | In claude.ai choose the prompt **Streamline a goal or step** | It leads you stage by stage and asks before each change | Not tested |
| 15 | "Archive my verse …", then "bring it back" | It leaves the list, then it is back | Pass, with defect 2, fixed in 147.0.1 |
| 16 | Ask the in-app Assistant for 1 and 3 | The same result | Not tested |

Connector: tried on the live site with test data only, archived afterwards. The app's pages were not looked at.

**Defects found**

1. A list or object sent as text (top three items, diligence answers) was left out while the rest was saved.
2. Archiving or restoring a verse answered "verse null" instead of the verse.
