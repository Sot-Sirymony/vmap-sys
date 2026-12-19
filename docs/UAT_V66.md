# UAT checklist – Personal growth system: fill the gaps, keep everything (V66)

For the acceptance criteria in [BRD 66.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v70.0.0.md) (Section 8.3, the V66 rows). All three phases are built (Must, Should,
Could). Migrations `V124` to `V139` only add tables, columns, enum values and reference rows (BR-66-1). `V139` holds
the evening reminder's last-sent day, which GS-FR-34 needed after the BRD was written.

Use a fresh account and a copy of a real account. Check in English and Khmer, light and dark, in every interface style,
on a laptop (1280 px) and a phone (360 px). Session and chain statements are original placeholder wording, pending the
content review (Q-66-1, R-66-3).

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-FR-01 | User B creates a verse, gap, setback, criticism, character and relationship entry; user A opens, changes and archives each by id | 404 each time; nothing returned or changed | `AccessControlSweepTests` | ☐ |
| AC-FR-03 | Dream with an empty "Why it matters" → move it out of Idea | Refused with the kind message | `DreamServiceTest`, `DreamDecisionGateFlowTests` | ☐ |
| AC-FR-04 | Current dream → add 3 goals with a life area and date | Saved under the dream, each "0 of 0 steps" | `GrowthSystemFlowTests`, `GoalsPage.test.tsx` | ☐ |
| AC-FR-05 | Save a step with no backup path | Saved; "Add a backup path" on Steps and in the weekly summary | `GrowthSystemFlowTests`, `GrowthPanels.v66.test.tsx` | ☐ |
| AC-FR-06 | Set the time zone so today is 16 Dec → Daily Log | Proverbs 16 in full (World English Bible) | `GrowthSystemFlowTests`, `DailyLogPage.v66.test.tsx` | ☐ |
| AC-FR-07 | Save a verse with a life area | Verse of the day on the Daily Log, and in the Verse Library | `GrowthSystemFlowTests`, `DailyLogPage.v66.test.tsx` | ☐ |
| AC-FR-09 | Write today's action | On the plan and in the evening reflection | `DailyLogPage.v66.test.tsx` | ☐ |
| AC-FR-10 | Plan two steps for this week → Daily Log | The next open step is suggested; Use this step, Choose another step | `DailyLogPage.v66.test.tsx` | ☐ |
| AC-FR-11 | Evening: Yes / Partly / No and a lesson | Verse and action shown; saved; the day is complete; the streak grows | `GrowthSystemFlowTests`, `DailyLogPage.v66.test.tsx` | ☐ |
| AC-FR-12 | Three top tasks today → add a fourth | "Your top 3 is full" explains the limit; Replace or Keep my three | `TodayPage.v55.test.tsx` | ☐ |
| AC-FR-13 | New user answers all 10 → submit | Band shown (Achiever / Pursuer / Drifter); next take +90 days | `GrowthSystemFlowTests`, `GrowthRulesTest`, `GrowthPages.v66.test.tsx` | ☐ |
| AC-FR-14 | Module 3's action step not done → open module 4 | Locked; points to module 3's action step | `ModuleDetailPage.test.tsx`, `GrowthSystemFlowTests` | ☐ |
| AC-FR-15 | A goal gap with no source → weekly summary | "Source needed" on Gaps & Partners and in the summary | `GrowthPanels.v66.test.tsx`, `GrowthSystemFlowTests` | ☐ |
| AC-FR-18 | Answer all 18 → submit | Six scores; focus chain named (tie → lower chain); next take +30 days | `GrowthRulesTest`, `GrowthPanels.v66.test.tsx` | ☐ |
| AC-FR-19 | Focus chain is chain 2 → Chain Plans | Chain 2's plan first, with its linked inner blockers | `GrowthPages.v66.test.tsx` | ☐ |
| AC-FR-24 | On a Sunday → Weekly Review | Mon–Sun figures; top verse and next week's focus open (closed before Sunday) | `GrowthSystemFlowTests`, `ReviewsPage.v66.test.tsx` | ☐ |
| AC-66-1 | Copy of production (V123) → start the backend | Row counts of every existing table unchanged; only new columns filled | Manual (compare counts before and after) | ☐ |
| AC-66-2 | Open every route in the sidebar, More tools and Admin | Each renders | `AppLayout.test.tsx`, `nav-items.test.ts`, manual | ☐ |
| AC-66-3 | On Daily Log → collapse Wisdom-based management | It stays open; the other groups toggle | `AppLayout.test.tsx` | ☐ |
| AC-66-4 | A partner with status Waiting → Gaps & Partners | Stage "In talks"; stored status still Waiting | `GrowthPanels.v66.test.tsx`, `GrowthSystemFlowTests` | ☐ |
| AC-66-5 | A module completed by the old rule → next module | Unlocked | `GrowthSystemFlowTests` | ☐ |
| AC-66-6 | Passion checks of 2, then 1 | The revisit prompt shows | `GrowthSystemFlowTests`, `GrowthPages.v66.test.tsx` | ☐ |
| AC-66-7 | A setback with no lesson → Complete | Refused | `GrowthSystemFlowTests` | ☐ |
| AC-66-8 | Dreams A and B Active, B current → mark A current | A current, B still Active | `DreamsPage.v66.test.tsx`, `GrowthSystemFlowTests` | ☐ |

## Should and Could (no numbered criterion in the BRD)

| Requirement | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| GS-FR-02 | Build my plan (sidebar) | Six setup items in order, each linked, with done marks; Open the plan builder for the current dream | `GrowthPages.v66.test.tsx` | ☐ |
| GS-FR-10 | Verse Library → search, filter by life area, edit, archive | Works; an archived verse stays in the export | `GrowthSystemFlowTests`, `GrowthPages.v66.test.tsx` | ☐ |
| GS-FR-22 | Requests → fill their loss, my proof and result | Saved and shown again on edit | `GrowthSystemFlowTests`, manual | ☐ |
| GS-FR-23, 26, 28, 29 | Add, edit and archive one entry in each log | Saved; a private notice on each page; coach view has none | `GrowthLogs.v66.test.tsx`, `GrowthSystemFlowTests` | ☐ |
| GS-FR-31 | Monthly Review | Verses by life area, task diligence, steps done, complete days, retake reminders, goal updates | `GrowthPanels.v66.test.tsx` | ☐ |
| GS-FR-32 | Dashboard | Launch stage, this week, three panels, 8-week chart | `GrowthPanels.v66.test.tsx` | ☐ |
| GS-FR-33 | Account → download all records as CSV (zip) and as PDF; Excel export | Every new table included | `GrowthSystemFlowTests` | ☐ |
| GS-FR-34 | Account → turn on morning, evening and Sunday reminders | Off by default; each saved on its own; the evening one is skipped after the reflection | `GrowthReminderFlowTests` | ☐ |
| GS-NFR-06 | Khmer reviewer goes through `km-review-v66.csv` | Each line confirmed or corrected | Manual | ☐ |
