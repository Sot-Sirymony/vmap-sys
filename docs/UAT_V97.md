# UAT checklist – Wider titles in the Obstacles table (V97)

For the acceptance criteria in [BRD 97.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v97.0.0.md) (Section 8). Built with option A of D-97-1 to D-97-4,
the recommended options, under the go-ahead of 24 Dec 2026 to implement all phases.

**Status: not done yet.** The browser tests passed, but no person has tried this list.

## Before you start

1. Deploy the frontend. There is no migration and no backend change.
2. People: one person with long obstacle titles and helpers in their own plan, on a laptop; one with Khmer titles.
3. Have obstacles with a title of about 80 characters, one of 220 (the most allowed), one with a long web address and one in Khmer.
   Have one resolved obstacle, and one with a helper whose name is long.
4. Use a window about 1,280 px wide with the sidebar open, on **Obstacles**, **List**.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-97-01 | Look at the title of about 80 characters | At most 2 lines | ☐ |
| AC-97-02 | Read the title of 220 characters | The whole title is there, without pointing at it or opening it | ☐ |
| AC-97-03 | Scroll the table sideways | Every column can be reached; only a small part of Action was out of view | ☐ |
| AC-97-04 | Switch on all extra columns with **Columns** | The title is as wide as before | ☐ |
| AC-97-05 | Open the page on a large screen (1,920 px) | The title, Where and Next action have plenty of room; no sideways scrolling | ☐ |
| AC-97-06 | Look at the title with a long web address | It wraps inside the column; the table does not stretch | ☐ |
| AC-97-07 | Read the long Khmer title | Fully readable; lines do not touch | ☐ |
| AC-97-08 | Press the next step, the help icon and the ⋮ menu of an open obstacle | The next step stands above the two icons; each works as before | ☐ |
| AC-97-09 | Look at the resolved obstacle | Its icons have no empty line above them | ☐ |
| AC-97-10 | Look at the obstacle whose helper has a long name | The whole name is readable inside the button; the column does not get much wider | ☐ |
| AC-97-11 | Open an obstacle from its title; sort; select two; archive and restore one | All as before | ☐ |
| AC-97-12 | Open Obstacles on a phone, and the **Board** view on a computer | As before | ☐ |
| AC-97-13 | Open Dreams, Goals, Steps, the Vision Map, Helpers, Partners and Tasks | As before | ☐ |
