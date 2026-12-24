# UAT checklist – The Vision Areas table (V95)

For the acceptance criteria in [BRD 95.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v95.0.0.md) (Section 8). Built on the answers to D-95-1 to D-95-6 (all option A).

## Before you start

1. Deploy the frontend. There is no migration and no backend change.
2. People: one new and one experienced participant, each on a computer and on a phone.
3. The experienced participant needs these areas:
   - **Career**, High: three dreams and eight goals; one dream with a target date before today.
   - **Health**, Medium: one dream with a target date next week.
   - **Family**: no dreams.
   - For AC-95-11, an area with the status Archived that was not archived. The form can no longer make one; ask a developer to
     send `PATCH /api/vision-areas/{id}/status` with `{"status":"ARCHIVED"}`.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-95-01 | Turn on a filter, then press the name **Career**. Press Back | Only the Career dreams; then Vision Areas with the filter still on | ☐ |
| AC-95-02 | Look at Career in the **Dreams** column | "3" and "8 goals" | ☐ |
| AC-95-03 | Compare **Progress** with "Vision Area progress" on the Dashboard | The same numbers. An area without goals shows "—" here and 0% on the Dashboard | ☐ |
| AC-95-04 | Look at Career's **Next target** and at the chips | The late date is red and says "… days overdue"; the chip says "1 with overdue dreams" | ☐ |
| AC-95-05 | Complete that dream and come back | The chip and the red date are gone | ☐ |
| AC-95-06 | Press the chip "without dreams" | Only empty areas, each with **Add dream** | ☐ |
| AC-95-07 | Filter by High priority and reload. Copy the address into a new tab | The filter is still on; the new tab shows the same list | ☐ |
| AC-95-08 | Archive an area, turn on **Show archived**, restore it | The numbers are right each time without a reload. After Restore the area has 0 dreams until you restore its dreams | ☐ |
| AC-95-09 | A developer blocks `/api/goals` in the browser; reload. Then unblock it and press **Retry** | Areas can be seen and edited; numbers are "—" with one line above; **Retry** brings them back | ☐ |
| AC-95-10 | Edit an area; then use the board with **Show archived** on | No "Archived" in **Status**; a card cannot be dragged into Archived and the list on the card does not offer it | ☐ |
| AC-95-11 | Edit the half-archived area; choose Active. With another one, use **Archive** | The form explains it; Active works; Archive archives it and everything under it | ☐ |
| AC-95-12 | On a phone 360 px wide: read the cards, tap a name, use **Move down** and **Move up** | Short cards, three on the screen; the dreams open; the order changes | ☐ |
| AC-95-13 | Drag to reorder; bulk archive, restore and delete; the board; the wizard (new participant); the AI assistant | All work as before | ☐ |
| AC-95-14 | Repeat AC-95-01 to AC-95-06 in Khmer | The page's own texts are in Khmer (drafts until `docs/km-review-v95.csv` is reviewed) | ☐ |
| AC-95-15 | Open **Dreams** | It looks and works exactly as before | ☐ |

## Also check

- Light and dark mode, and the three interface styles.
- With the keyboard only: the name, the vision statement (its full text opens), **Add dream**, the chips and the row menu.
