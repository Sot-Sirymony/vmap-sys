# UAT checklist – 100 popular fonts (V43)

For the BRD 43.0.0 acceptance criteria (FCC-01 to FCC-06). Check in Chrome and Safari, light and dark, English and
Khmer, at 1280px and 360px.

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| FCC-01 | Appearance → Font: count the cards; type "gar"; pick each category chip | System default plus 100 fonts; "gar" shows EB Garamond and Cormorant Garamond; chips show 45 / 20 / 15 / 10 / 10 | `FontPicker.test.tsx`, `fontCatalog.test.ts` | ☐ |
| FCC-02 | Pick Lora; sign out; sign in on another browser | All text is in Lora on both | `AppearancePreferenceServiceTest.aCatalogueFontIsStored`, `fonts.test.ts` | ☐ |
| FCC-03 | Pick Pacifico; open Dashboard, Tasks and a dialog | Page titles and headings are in Pacifico; body text, tables and form fields stay in the device font; the Handwriting chip shows the "headings only" note | `fonts.test.ts`, `FontPicker.test.tsx` | ☐ |
| FCC-04 | DevTools → Network, cache cleared: open Appearance without scrolling; scroll the font list; sign in as a System default user and visit several pages | Only fonts for cards in view download; a System default user downloads no font file; no request goes to a font CDN | `FontPicker.test.tsx`, `fonts.test.ts` | ☐ |
| FCC-05 | Switch to Khmer with Lora, Bebas Neue and Fira Code | Khmer text stays in Noto Sans Khmer | `fonts.test.ts` (every stack ends with Noto Sans Khmer) | ☐ |
| FCC-06 | CI | Backend and frontend builds and tests pass | CI | ☐ |

Also check: the Appearance quick menu lists System default, the original seven and the current font, and **More
fonts…** opens Appearance; Tracker with System default still uses Inter; Tracker with Pacifico keeps body text in Inter.

Khmer: review the 14 drafts in `docs/km-review-v43.csv`, above all the five category names.
