# UAT V136: Verse Library in Khmer

[BRD 136](BRD%20Sprint%202/BRD_VMS_v136.md). Sign in with AI allowed, one verse picked from Proverbs and one typed by hand.

**Before release (phase 1, BO-136-2):** run the 50-verse test and give the file to a Khmer reviewer. It needs a Claude key:

```bash
cd backend
VERSE_EVAL_ANTHROPIC_KEY=sk-ant-... mvn test -Dtest=VerseKhmerEvalRunTests
```

The reviewer fills `target/verse-khmer-eval.csv`. At least **45 of 50** must keep their meaning. If not, an admin switches
**Verses in Khmer** off in the AI settings.

| # | Do | Expect | Result |
|---|---|---|---|
| 1 | Press **Translate to Khmer** on a Proverbs verse | The panel says what is sent; **Translate** shows English and Khmer with the AI label | |
| 2 | Press **Keep**, reload | The Khmer is there; **Show original** shows the English | |
| 3 | **Edit Khmer**, change a word, **Keep** | **Edited by you** is shown | |
| 4 | **Edit Khmer**, **Simpler words** | A new wording with **Use this** and **Keep mine** | |
| 5 | Type a word, **Explain a word** | A short explanation in Khmer | |
| 6 | Change your own words and save | "The English changed since this translation." | |
| 7 | Search for a Khmer word of the translation | The verse is found | |
| 8 | **Remove translation** | It asks first; the verse stays | |
| 9 | Translate the typed verse | No Bible text is made up | |
| 10 | Switch AI off | Kept Khmer can be read and edited; the page says why the assistant cannot be used | |
| 11 | **Add a verse**, pick a chapter and verse, save | The Bible text shows | |
| 12 | **Copy**, then sort by Proverbs order | The text on screen is copied; the order follows chapter and verse | |
| 13 | Repeat on a phone, in dark mode and in Khmer | Everything fits and can be read | |
