# Business Requirements Document

> **Document note:** BRD **V140.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v137.md](BRD_VMS_v137.md). Everything there stays in force unless a requirement below changes it.
>
> **Source:** the product owner's request of 30 Dec 2026: "integrate this API to show a Bible in the Daily Log, and make
> a place in settings that can change the API key". API notes: [YOUVERSION_API.md](../YOUVERSION_API.md).
>
> **Changes to earlier rules:** V137 ruled out a translation service at reading time and several Khmer versions. V140
> reads the Khmer text from YouVersion while a person uses the Daily Log. D-137-1 gets a third source.
>
> **Checked against:** the code on `main`, and the request shapes in the official SDK `@youversion/platform-core` 3.6.0.
> **No real request has been made**, and YouVersion's terms have not been read (section 5.2).
>
> **Document ID:** BRD_VMS_v140 · **Status:** built; phase 3 (checks and UAT) open ·
> **Date:** 30 Dec 2026
>
> **Decisions, 30 Dec 2026:** the product owner took the recommendation: **D-140-1 to D-140-4 are all A**.
>
> **Build note:** the page uses the permission "Manage AI settings". The verse split was built from a real answer for
> Proverbs 30 in an English version, because the key then had **no licence for version 85** (YouVersion answered "not
> found" and listed no Khmer Bible). **NFR-140-03, one difference:** the server adds the Khmer text for every reader, so
> an English reader can also wait, at most once a day for each chapter.

---

## 1. Executive Summary

The Daily Log will show Proverbs from **ព្រះគម្ពីរភាសាខ្មែរបច្ចុប្បន្ន ២០០៥**, read from the YouVersion Platform API,
when a person chooses **ខ្មែរ**. An administrator enters and changes the YouVersion app key on a Settings page, without
a redeploy.

- **Business Objective:** a Khmer reader reads a published Khmer Bible for every day of the month.
- **Project Scope:** the Proverbs text of the Daily Log, and one Settings page for the connection.
- **Key Stakeholders:** product owner, administrators, Khmer-speaking users, developer.

## 2. Project Background

| Topic | Today (read in the code) |
|---|---|
| Daily Log | English from `proverbs_verses` (World English Bible, 915 verses); the **English / ខ្មែរ** switch of V137 |
| Khmer text | An AI translation of chapters 30 and 31, not checked; or a private file (`PROVERBS_KM_FILE`) |
| API keys | The Claude key is saved on `/settings/ai`, encrypted (`SecretCipher`), shown as its last four characters, behind "Verify it's you" and audited |

**Problem:** 29 of 31 chapters have no Khmer text, and the other two are unchecked.

## 3. Business Objectives

| ID | Objective | Measure | Today | Target |
|---|---|---|---|---|
| BO-140-1 | Khmer is complete | Verses shown in Khmer from a published version | 0 of 915 | **915 of 915** |
| BO-140-2 | The key is easy to change | Redeploys needed to change it | — | **0** |
| BO-140-3 | Reading never breaks | Days with no text when YouVersion fails | — | **0** |

## 4. Project Scope

**In scope:** Khmer for the chapter of the day, the extra reading, the verse picked for Capture and the saved verse of
the day; the version name and copyright notice; a Settings page to save, replace, remove and test the app key.

**Out of scope:** audio; other Bible books; a choice of versions for users; "Sign in with YouVersion"; the Verse
Library, reviews, exports, reminders and the connected Claude app, which keep the English text.

## 5. Assumptions, Constraints & Decisions

### 5.1 Assumptions (none tested)

- The product owner's app key can be licensed for Bible version **85**.
- A chapter can be split into single verses from the API's answer.
- Its verse numbers match the English ones, or can be matched.

### 5.2 Constraints

- The stack in `CLAUDE.md` stays. No new library: the YouVersion SDK is not added; the backend calls the API itself.
- The key stays on the server. It is never sent to the browser, logged, exported or committed.
- **Terms of use must be read before release.** Search results, not the terms themselves, say the platform is for
  non-commercial use, that Scripture must stay free to users and that each version needs a licence.

### 5.3 Decisions for the product owner

| ID | Question | Choices | Recommended |
|---|---|---|---|
| D-140-1 | Whose key, and who changes it? | **A.** One key for the system, changed by an administrator. **B.** Each user has their own | **A**: users need no developer account |
| D-140-2 | Which English text? | **A.** Keep the World English Bible from the database. **B.** King James Version (ID 1) from YouVersion | **A**: already complete, free of rights and works without the API |
| D-140-3 | Is the Khmer text kept? | **A.** In server memory only, for as long as the answer's `Cache-Control` and the licence allow. **B.** Stored in the database | **A**, until the terms say B is allowed |
| D-140-4 | What shows when YouVersion cannot be read? | **A.** The text VMS already has: a private file or the AI translation, else English, with a short notice. **B.** An error | **A** |

## 6. Functional Requirements

Written for the recommended choice of each decision.

### 6.1 Settings

| ID | Requirement | Priority |
|---|---|---|
| FR-140-01 | A page **Settings → Bible** (`/settings/bible`), only for an administrator. Other users neither see it nor reach its API. | Must |
| FR-140-02 | The administrator can save a key, replace it and remove it. The new key is used at once, with no restart. | Must |
| FR-140-03 | After saving, the page shows only the last four characters, who changed the key and when. The whole key is never shown again. | Must |
| FR-140-04 | Saving and removing ask for **Verify it's you**, and are written to the security audit without the key. | Must |
| FR-140-05 | **Test connection** reads one verse with the saved key and says in plain words whether it worked: wrong key, version not licensed, or YouVersion unreachable. | Must |
| FR-140-06 | The page holds the Khmer version ID (first value **85**) and a switch **Use YouVersion for Khmer**, off until a test has passed. | Must |
| FR-140-07 | With no saved key, `YOUVERSION_APP_KEY` of the server is used. The page says which of the two is in use. | Should |

### 6.2 Daily Log

| ID | Requirement | Priority |
|---|---|---|
| FR-140-08 | With the switch on, choosing **ខ្មែរ** shows the chapter from YouVersion, with verses that can be tapped as today. | Must |
| FR-140-09 | The line above the chapter shows the version name and the copyright notice that YouVersion returns. | Must |
| FR-140-10 | The extra reading, the verse picked for Capture and the saved verse of the day use the same source. | Must |
| FR-140-11 | If the text cannot be read, D-140-4 A applies. The person can still read, capture and finish the day. | Must |
| FR-140-12 | A saved verse is still kept by chapter and verse number. Where the Khmer version joins verses, the full range shows (FR-137-10). | Must |
| FR-140-13 | With the switch off or no key, the Daily Log behaves as in V137. | Must |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-140-01 | The server calls only `https://api.youversion.com`; the address cannot be changed from the page. |
| NFR-140-02 | Only the version ID, the passage and the app key go to YouVersion. No name, email or other data of a user. |
| NFR-140-03 | A call gives up after 5 seconds. The Daily Log never waits longer for YouVersion, and English does not wait at all. |
| NFR-140-04 | A chapter already read is not asked for again while it may be kept (D-140-3). |
| NFR-140-05 | The key is encrypted at rest as the Claude key is, and is covered by the re-sealing of `SETTINGS_ENCRYPTION_KEY`. |
| NFR-140-06 | The API only gains fields and new endpoints. New database changes use the next free Flyway number. |
| NFR-140-07 | Khmer type, `lang` marks, phone layout and accessibility follow NFR-137-01 to 04. New labels have Khmer drafts. |
| NFR-140-08 | Tests use a stand-in for YouVersion and never a real key. New-code coverage is at least 80%. |

## 8. User Acceptance Criteria

| ID | As… | Covers |
|---|---|---|
| AC-140-01 | An administrator, I save a key after verifying, and see only its last four characters | FR-140-02 to 04 |
| AC-140-02 | An administrator, I replace the key and test it, without a redeploy | FR-140-02, 05 |
| AC-140-03 | An administrator with an unlicensed version, the test tells me so | FR-140-05 |
| AC-140-04 | A user who is not an administrator, I cannot open the page or call its API | FR-140-01 |
| AC-140-05 | A user, I choose **ខ្មែរ** on any day and read the 2005 text with its notice | FR-140-08, 09 |
| AC-140-06 | A user, I save a Khmer verse, switch to English and see the same verse | FR-140-10, 12 |
| AC-140-07 | A user, while YouVersion is down, I still finish my reading | FR-140-11 |

## 9. Project Timeline and Deliverables

| Phase | Work | Depends on |
|---|---|---|
| 0 Prove access | With the new key, read `PRO.30` of version 85; keep one answer to design the verse split; read the terms; decide D-140-1 to 4 | Product owner |
| 1 Settings | Table, endpoints, page, test connection | Decisions |
| 2 Daily Log | YouVersion client, verse split, cache, fallback | Phase 0 |
| 3 Check | Compare verse numbers of all 31 chapters, UAT, `API.md`, `USER_GUIDE.md`, `CHANGELOG.md`, `docs/UAT_V140.md` | Phases 1, 2 |

## 10. Risks and Mitigation Strategies

| Risk | Impact | Mitigation |
|---|---|---|
| Version 85 is not licensed to the app | No 2005 text | Phase 0 first; D-140-4 A keeps today's behaviour |
| The terms do not allow this use | Not releasable | Read them in phase 0 |
| The answer cannot be split into verses reliably | Verses cannot be tapped | Decide from a real answer; else show the chapter and pick verses by number |
| Rate limits or outages | Slow or missing Khmer | Cache, 5-second limit, fallback |
| A key is exposed | Misuse of the account | Never shown or logged; replaced on the Settings page |

## 11. Project Team

| Role | Responsibility | Name |
|---|---|---|
| Product owner | Key, licence, terms, decisions, sign-off | |
| Developer | Build and test | |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
| | Product owner | | |
