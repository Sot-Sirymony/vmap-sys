# UAT V137: Proverbs in English and Khmer

[BRD 137](BRD%20Sprint%202/BRD_VMS_v137.md). **First** load the approved Khmer text ([KHMER_PROVERBS.md](KHMER_PROVERBS.md)).
Until then there is nothing to choose and these checks cannot be done.

| # | Do | Expect | Result |
|---|---|---|---|
| 1 | With the app in Khmer and no earlier choice, open the Daily Log | The chapter is in Khmer | |
| 2 | Choose **English**, then reload | English at once, and still English | |
| 3 | With the app in English, choose **ខ្មែរ** | Labels stay English; the chapter is Khmer | |
| 4 | Pick a verse, type your own words, switch language | The verse and the words are still there | |
| 5 | Save verse 5 while reading Khmer, switch to English | Verse 5 in English; your words unchanged | |
| 6 | Open `/daily-log?date=2026-04-30` | The extra reading is in the chosen language | |
| 7 | Read in Khmer and press **I have read it** | The reading counts | |
| 8 | Look above the chapter | The version's name and its notice | |
| 9 | At 360px wide, read a Khmer chapter | Letters do not overlap; no sideways scroll | |
| 10 | Compare 50 verses with the approved source (Khmer reviewer) | No differences | |
| 11 | Check the drafts in `km-review-v137.csv` (Khmer reviewer) | Accepted or corrected | |
