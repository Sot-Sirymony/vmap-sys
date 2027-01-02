# UAT V143: filter buttons above the lists

[BRD 143](BRD%20Sprint%202/BRD_VMS_v143.md).

| # | Do | Expect | Result |
|---|---|---|---|
| 1 | Open **Vision Areas** | Buttons with an icon, a label and a count: blue total, amber **Without dreams**, green **Active** | |
| 2 | Press **Without dreams** | The button is tinted with a filled count; only those areas show; the box in **Filters** is ticked | |
| 3 | Press **Active** too | Both are on; the list shows the areas that match both | |
| 4 | Press both again | All areas show | |
| 5 | Press the total, **Vision areas** | Nothing happens; it is a count | |
| 6 | Open `/vision-areas?empty=true`, then reload | **Without dreams** is on | |
| 7 | Go through the buttons with Tab, and press Space or Enter | A clear ring; the filter goes on and off; the total is passed over | |
| 8 | Look at **Dreams**, **Goals**, **Steps**, **Tasks**, **Obstacles**, **Resources** and **People** | The same kind of buttons, with the right counts | |
| 9 | On **Tasks**, press **My overdue**, then **Due this week** | They work as before | |
| 10 | Do 1 and 2 on a phone | The buttons stand on one line; swipe to reach the last one | |
| 11 | Do 1 in dark mode and in Khmer | Everything is readable; nothing is cut | |
