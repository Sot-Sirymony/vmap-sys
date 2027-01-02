# UAT checklist – Clear a date (V129)

For [BRD 129.0.0](BRD%20Sprint%202/BRD_VMS_v129.md).

## Before you start

1. Deploy the frontend. There is no migration and the backend does not change.
2. Use a task, a step and a goal that each have a start date.
3. Run the checks on the device where the problem was seen, and on an iPhone and Safari on a Mac if you can.

## Checks

| Do this | Expect | Pass |
|---|---|---|
| Edit a task, open **More details**, press **×** by Start Date, **Save**, open it again | No start date | ☐ |
| Do the same, but **Cancel** | The start date is kept | ☐ |
| Look at the task's Due Date | No **×** | ☐ |
| Open a task's record window and press **×** by Start date | Saved, with **Date cleared** and **Undo** | ☐ |
| Press **Undo** | The date is back | ☐ |
| Edit a step, clear its Target Date and **Save** | The step has no target date | ☐ |
| Edit a goal and a dream, clear each date and **Save** | The dates are gone | ☐ |
| Log a contact and clear a point's date, then type more in the point | The date stays empty | ☐ |
| Edit a message and clear **Follow up** | The message has no follow-up date | ☐ |
| Clear a date with the keyboard: Tab to **×**, press Enter | The date is cleared and the field has the focus | ☐ |
| Change the language to Khmer | The button's name is Khmer | ☐ |
