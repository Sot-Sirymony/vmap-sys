# Business Requirements Document

> **Document note:** BRD **V137.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions, above all V66 and V67 (the Daily Log and
> Proverbs), V101 (the Daily Log page) and V114 (language). Everything there stays in force unless a requirement below
> changes it. V137 **lets a person read the Bible Proverbs on the Daily Log in English or in Khmer**. It removes no
> feature, field or data.
>
> **Source:** the product owner's request of 29 Dec 2026: the next BRD for improvements to the Daily Log page, with two
> language options, English and Khmer, for the Bible Proverbs.
>
> **Related:** V136 (Verse Library, draft) translates a person's saved verses into Khmer with AI. V137 is about the
> Proverbs text of the Daily Log, and does not depend on V136.
>
> **Checked against** `main` at `2fec047`, by reading the code. The running app was not used.
>
> **Document ID:** BRD_VMS_v137 · **Status:** built; phase 1 (permission for the Khmer text) and the text checks open;
> UAT to do · **Date:** 29 Dec 2026
>
> **Build note:** built with the recommended choice of D-137-2 to D-137-4. D-137-1 stays open: the build takes either
> source, as a private file ([KHMER_PROVERBS.md](../KHMER_PROVERBS.md)). Until a text is loaded the choice of FR-137-01
> is not shown.
>
> **D-137-1, 30 Dec 2026:** the product owner asked for it to work now, so **B** is used: an AI translation of the
> World English Bible, built into the app and labelled. First sample: chapters 30 and 31; all 31 chapters (915 verses) followed. It is **not yet checked** by a
> Khmer reader, which B requires; the label says so. A permitted published text replaces it as a private file.

---

## 1. Executive Summary

The Daily Log starts with the Proverbs chapter for the day of the month. The text is in English only (World English
Bible), also when the app is in Khmer. V137 adds a choice, **English** or **ខ្មែរ**, above the chapter.

- **Project Name:** Proverbs in English and Khmer.
- **Project Description:** A language choice for the Proverbs text on the Daily Log.
- **Business Objective:** A Khmer reader can do the daily reading in their own language.
- **Project Scope:** The Proverbs text on the Daily Log page and where it is stored.
- **Key Stakeholders:** Product owner, Khmer-speaking users, Khmer reviewer, holder of the Khmer text's rights,
  developer.
- **Timeline:** Three phases (section 10). The first one, permission for the Khmer text, decides the date of release.

## 2. Project Background

| Topic | Today (read in the code) |
|---|---|
| Daily Log | `/daily-log`: Read, Capture, Plan, Execute, Reflect |
| Reading | One chapter for each day of the month; on the last day of a short month, the remaining chapters as extra reading |
| Text | Table `proverbs_verses`: chapters 1 to 31, 915 verses, English only, World English Bible (public domain) |
| Saved verse | Keeps the chapter and verse number; its text is looked up when shown |
| Khmer | The page's labels have Khmer texts; the chapters are marked as English |

**Problem:** a person who reads Khmer can use every label of the page but not the text they are asked to read, so the
first two steps of the day are hard or are skipped. How many users this touches has not been measured.

## 3. Business Objectives

The targets are proposals.

| ID | Objective | Measure | Today | Target | When |
|---|---|---|---|---|---|
| BO-137-1 | The reading is complete in Khmer | Verses with Khmer text | 0 of 915 | **915 of 915** | At release |
| BO-137-2 | The text is correct | Differences from the approved source in a check of 50 verses | — | **0** | Before release |
| BO-137-3 | Khmer readers use it | Khmer-language users who mark a reading done in a week | Not measured | **+20%** over the 4 weeks before | 3 months |

## 4. Project Scope & Deliverables

**In scope:** English and Khmer for the chapter of the day, the extra reading, the verse picked for Capture and the
saved verse of the day on the Daily Log; phone, tablet and desktop.

**Out of scope:** other languages or Bible books; several Khmer versions to choose from; both languages side by side;
sound; the Verse Library (V136), reviews, exports, reminders and the connected Claude app, which keep the English text.

| ID | Deliverable | Owner |
|---|---|---|
| DL-137-1 | Written permission for the Khmer text, with its notice | Product owner |
| DL-137-2 | Khmer text of Proverbs 1 to 31 in the database | Developer |
| DL-137-3 | The language choice on the Daily Log | Developer |
| DL-137-4 | Result of the text check | Khmer reviewer |
| DL-137-5 | Tests, `API.md`, `USER_GUIDE.md`, `CHANGELOG.md`, `docs/km-review-v137.csv`, `docs/UAT_V137.md` | Developer |

## 5. Assumptions, Constraints & Decisions

### 5.1 Assumptions

- A published Khmer version can be licensed for use in VMS. Not asked yet.
- Its chapter and verse numbers match the English ones, or can be matched verse by verse.

### 5.2 Constraints

- The stack in `CLAUDE.md` stays. No new library and no translation service at reading time.
- **Rights.** A search on 29 Dec 2026 found no Khmer Bible text that is public domain or openly licensed. The
  eBible.org listings it found name the Bible Society in Cambodia as rights holder, and reproducing a whole book needs
  written permission. This comes from search results only; the licence pages could not be opened from the build
  environment. The product owner must confirm it with the rights holder.
- No Khmer scripture is added to VMS or its repository, which is public, before the permission is written down and
  allows it.

### 5.3 Decisions for the product owner

| ID | Question | Choices | Recommended |
|---|---|---|---|
| D-137-1 | Where does the Khmer text come from? | **A.** A published Khmer Bible used with written permission. **B.** An AI translation of the World English Bible, checked verse by verse by a reviewer and labelled as not a Bible version. **C.** Wait | **A**: readers know and trust a published version. B only if no permission is given |
| D-137-2 | Which language shows first? | **A.** The app's language until the person chooses; then their choice. **B.** Always the app's language. **C.** Always English | **A** |
| D-137-3 | Where is the choice remembered? | **A.** On the device, like the app language. **B.** In the account, on every device | **A**: no account change |
| D-137-4 | How are the two shown? | **A.** One at a time, with a switch. **B.** Side by side | **A**: readable on a phone |

## 6. Functional Requirements

Written for the recommended choice of each decision.

| ID | Requirement | Priority |
|---|---|---|
| FR-137-01 | The Read step has a choice **English / ខ្មែរ** above the chapter, in both app languages. Each name is written in its own language. | Must |
| FR-137-02 | Choosing one shows the chapter in that language at once, without reloading the page. | Must |
| FR-137-03 | The first time, the text follows the app language. After a choice, the choice is kept on that device. It does not change the app language, and a later change of app language does not change it. | Must |
| FR-137-04 | The choice also applies to the extra reading, the verse picked for Capture and the text of the saved verse of the day. | Must |
| FR-137-05 | Switching keeps the chosen verse, the text already typed, the open steps and what is marked done. | Must |
| FR-137-06 | A reading counts the same in either language: the streak and the complete day do not change. | Must |
| FR-137-07 | A saved verse is kept by chapter and verse number, not by language. Its reference, and the person's own words, are never translated or rewritten. | Must |
| FR-137-08 | The line above the chapter names the version on screen. The Khmer text carries the notice the rights holder asks for. | Must |
| FR-137-09 | If a verse has no Khmer text, its English text is shown and marked as English. An empty line is never shown. | Must |
| FR-137-10 | Where the Khmer version numbers or joins verses differently, each saved chapter and verse number still shows the matching words. A joined verse shows its full number range. | Must |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-137-01 | Khmer text is in Noto Sans Khmer, line height 1.7, at least 13px, and follows the Text size setting. |
| NFR-137-02 | The verses are marked `lang="km"` or `lang="en"`, so a screen reader uses the right voice. |
| NFR-137-03 | WCAG 2.1 AA in light, dark and high contrast; the choice works by keyboard and says which one is on; targets of 44px on a phone. |
| NFR-137-04 | No sideways scroll at 320, 390 or 1,440 px. |
| NFR-137-05 | The Khmer text comes by a Flyway migration with the next free number. The English text and saved verses are not changed. |
| NFR-137-06 | The API only gains fields, so existing clients keep working. |
| NFR-137-07 | Every new label has a Khmer draft for review. New-code coverage is at least 80%. |

## 8. User Acceptance Criteria

| ID | As a user… | Covers |
|---|---|---|
| AC-137-01 | With the app in Khmer and no earlier choice, I open the Daily Log and the chapter is in Khmer | FR-137-03 |
| AC-137-02 | I choose **English** and the same chapter shows in English at once; after a reload it is still English | FR-137-02, 03 |
| AC-137-03 | With the app in English, I choose **ខ្មែរ**; the labels stay English and the chapter is Khmer | FR-137-01, 03 |
| AC-137-04 | I pick a verse, type my own words, switch language, and both are still there | FR-137-05 |
| AC-137-05 | I save verse 5 while reading Khmer, switch to English, and see verse 5 in English with my words unchanged | FR-137-04, 07 |
| AC-137-06 | On 30 April, the extra reading is in the language I chose | FR-137-04 |
| AC-137-07 | I read in Khmer, press **I have read it**, and my day counts | FR-137-06 |
| AC-137-08 | I see which Bible version I am reading, with its notice | FR-137-08 |
| AC-137-09 | At 360px the Khmer chapter reads without overlapping letters or sideways scroll | NFR-137-01, 04 |

## 9. Project Timeline and Deliverables

| Phase | Work | Size | Depends on |
|---|---|---|---|
| 1 Permission | D-137-1 to 4; ask the rights holder; receive the text and its notice; compare verse numbers | Outside our control | — |
| 2 Build | Migration, API fields, language choice, tests | Small | Phase 1 |
| 3 Check | 50-verse check, Khmer review of labels, UAT, documents | Small | Phase 2 |

## 10. Risks and Mitigation Strategies

| Risk | Impact | Mitigation |
|---|---|---|
| Permission is refused or slow | No Khmer text to release | Ask first; D-137-1 B as the second choice |
| Licence limits storage, copying or a public repository | The planned way of loading the text is not allowed | State these uses in the request; load from a private file if required |
| Verse numbers differ | A saved verse shows other words | FR-137-10; compare all 915 before loading |
| Text damaged on import | Wrong scripture shown | Check the verse count and 50 verses against the source |

## 11. Project Team

| Role | Responsibility | Name |
|---|---|---|
| Product owner | Decisions, permission, sign-off | |
| Developer | Build and test | |
| Khmer reviewer | Text check and labels | |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
| | Product owner | | |
