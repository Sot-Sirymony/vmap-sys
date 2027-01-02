# Business Requirements Document

> **Document note:** BRD **V136.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions, above all V9 (AI consent, budget and crisis
> rule), V66 and V67 (verses and the Daily Log), V107 (archive and restore) and V114 (language and dates). Everything
> there stays in force unless a requirement below changes it. V136 **improves the Verse Library page and adds an AI
> assistant that translates a saved verse into Khmer**. It removes no feature, field or data.
>
> **Source:** the product owner's request of 29 Dec 2026: the next BRD for improvements to the Verse Library page,
> including an AI assistant that helps translate saved verses into Khmer.
>
> **How the request was read:** the Khmer assistant is the main item. The other improvements (section 6.4) are
> proposals taken from reading the page's code; the product owner may drop any of them.
>
> **Checked against** `main` at `2fec047`, by reading the code. The running app was not used, no AI request was sent,
> and no user was asked.
>
> **Document ID:** BRD_VMS_v136 · **Status:** D-136-1 to D-136-5 answered: option A of each, by
> the product owner on 29 Dec 2026; built (see section 14); 50-verse review and UAT to do · **Date:** 29 Dec 2026

---

## 1. Executive Summary

The Verse Library keeps every verse a person saved, in their own words. The Bible text shown for a linked verse is in
English only (World English Bible), and nothing on the page helps a Khmer reader understand it.

| Part | After V136 |
|---|---|
| **Translate to Khmer** | On each verse: an AI draft of the verse text and the person's own texts |
| **Ask about it** | Make it simpler, more formal, or explain a word |
| **Keep it** | The person edits and saves the Khmer text; it stays with the verse and can be searched |
| **The page** | Pick a Proverbs verse when adding, readable dates, copy, sort |

- **Project Name:** Verse Library in Khmer.
- **Project Description:** AI translation help and small repairs on the Verse Library page.
- **Business Objective:** A person can read and use their saved verses in Khmer.
- **Project Scope:** The Verse Library page and the verse data behind it.
- **Key Stakeholders:** Product owner, Khmer-speaking users, Khmer reviewer, content advisor, developer.
- **Timeline:** Four phases (section 10).
- **Feasibility:** **Possible** with the current stack. VMS already calls Claude, checks consent and budget, and drafts
  Khmer for admins (AI-FR-23). New: one place to keep a translation, and one AI feature.

## 2. Project Background

### 2.1 Today (read in the code)

| Topic | Found |
|---|---|
| Page | `VersesPage.tsx`, `/verses`: search, life-area filter, add, edit, archive, restore, kept drafts |
| A verse | Reference, own words (to 1,000 characters), why it matters (to 1,000), life area, date, "of the day" mark |
| Bible text | Proverbs 1–31 only, World English Bible (public domain), for a verse picked in the Daily Log |
| Search | Reference, own words, why it matters and the linked English text |
| Khmer | The page's labels have Khmer texts. The verse text has none |
| AI | Off without consent; daily limit per person, monthly budget, crisis rule |

### 2.2 Problems addressed

| # | Problem | Cause in the code |
|---|---|---|
| P-1 | A Khmer reader cannot read the verse text in Khmer | `proverbs_verses` holds English only |
| P-2 | A verse added on this page never has its Bible text | The add form has no picker; only the Daily Log has one |
| P-3 | The date shows as `2026-12-29`, unlike dates elsewhere | The stored value is printed as it is |
| P-4 | A screen reader in Khmer may read the English verse with a Khmer voice | The text is not marked `lang="en"` here (the Daily Log marks it) |
| P-5 | An empty library says to use the Daily Log but has no link to it | Plain text |

All are read from the code and **not yet tried** in the running app.

## 3. Business Objectives

| ID | Objective | Measure | Today | Target | When |
|---|---|---|---|---|---|
| BO-136-1 | Verses can be read in Khmer | Saved verses of Khmer-language users with a kept translation | 0 | **30%** | 3 months |
| BO-136-2 | Translations are good enough to use | Test-set verses a Khmer reviewer accepts with no change of meaning | Not measured | **45 of 50** | Before release |
| BO-136-3 | Help is quick | Time from press to translation, 9 of 10 cases | — | **Under 10 s** | At release |
| BO-136-4 | Nothing is changed without the person | Saved texts changed without a press on Keep | — | **0** | Always |

The targets are proposals.

## 4. Project Scope & Deliverables

**In scope:** translation from English into Khmer of one saved verse at a time; asking about that translation; keeping,
editing, removing and searching it; the page repairs of section 6.4; phone, tablet and desktop; English and Khmer.

**Out of scope:** other languages; translating many verses at once; a licensed Khmer Bible text; books other than
Proverbs; sound; sharing a verse; translation through the connected Claude app (the `verse` kind); Daily Log and reviews.

| ID | Deliverable | Owner |
|---|---|---|
| DL-136-1 | The translation assistant on the Verse Library | Developer |
| DL-136-2 | The place to keep translations, with its API | Developer |
| DL-136-3 | The page improvements | Developer |
| DL-136-4 | A test set of 50 verses and the reviewer's result | Khmer reviewer |
| DL-136-5 | Tests, `API.md`, `USER_GUIDE.md`, `CHANGELOG.md`, `docs/km-review-v136.csv`, `docs/UAT_V136.md` | Developer |

## 5. Assumptions, Constraints & Decisions

### 5.1 Assumptions

- Khmer-speaking users save verses whose text and notes are in English. Not checked with data.
- Claude's Khmer is good enough for short verses when labelled as a draft. Phase 1 tests it.

### 5.2 Constraints

- The stack in `CLAUDE.md` stays. No new library or translation service.
- AI consent, the daily limit, the monthly budget and the crisis rule apply.
- A published Khmer Bible text may be under copyright. None is copied into VMS without a licence.
- New-code coverage at least 80%.

### 5.3 Decisions of the product owner

The product owner accepted the recommendation, option A, for all five on 29 Dec 2026.

| ID | Question | Choices | Decided |
|---|---|---|---|
| D-136-1 | What is translated? | **A.** Verse text, own words and why it matters, each shown apart. **B.** The verse text only, so no personal text goes to the AI | **A**: the whole card can be read; the person has given AI consent |
| D-136-2 | Where does Khmer scripture come from? | **A.** An AI translation of the World English Bible, labelled as not a Bible version. **B.** A licensed Khmer Bible | **A** now; B can follow once a licence is found |
| D-136-3 | Is the translation saved? | **A.** Only when the person presses **Keep**, and they may edit it first. **B.** Never saved | **A**: no second request, works without AI later |
| D-136-4 | What is the assistant? | **A.** A panel on the verse, with **Translate** and follow-up choices. **B.** One button, no follow-up. **C.** The general Assistant chat | **A**: it stays on the page and on one verse |
| D-136-5 | Who may use it? | **A.** Everyone with AI consent; the admin can switch it off like other page help. **B.** Chosen cohorts only | **A** |

## 6. Functional Requirements

Written for the decided choice of each decision.

### 6.1 WP1 Translate a verse

| ID | Requirement | Priority |
|---|---|---|
| FR-136-01 | Each verse that is not archived has **Translate to Khmer**, in both app languages. | Must |
| FR-136-02 | It opens a panel under the verse with the original beside or above the Khmer: verse text, own words, why it matters. The reference is shown with the Khmer book name. Empty parts are left out. A part already in Khmer is not sent and says so. | Must |
| FR-136-03 | Only that verse's reference and the parts of FR-136-02 are sent to Claude: no name, no email, no other verse or plan record. The panel says what is sent before the first use. | Must |
| FR-136-04 | The verse text is translated from the stored World English Bible text. For a typed reference without text, VMS translates only the person's own texts and never writes scripture from memory. | Must |
| FR-136-05 | Every unsaved or AI-made Khmer text is marked **AI translation · check it before you rely on it**. Under scripture it also says **Not a published Khmer Bible version**. | Must |
| FR-136-06 | While it works, the panel says so and offers **Stop**. A failure says why and offers **Try again**. The English stays in view. | Must |

### 6.2 WP2 Ask the assistant

| ID | Requirement | Priority |
|---|---|---|
| FR-136-07 | Under the draft: **Simpler words**, **More formal**, **Explain a word** (the person picks or types it) and **Another wording**. Each answer is in Khmer. | Should |
| FR-136-08 | The assistant answers only about the translation of this verse. Another question gets a short note pointing to the Assistant. | Should |
| FR-136-09 | A new wording never replaces a kept or edited one by itself; the person chooses **Use this**. | Must |

### 6.3 WP3 Keep and use a translation

| ID | Requirement | Priority |
|---|---|---|
| FR-136-10 | The Khmer fields can be edited. **Keep** saves them with the verse; **Discard** saves nothing. Unsaved edits follow V98 (kept drafts). | Must |
| FR-136-11 | A verse with a kept translation shows **Show Khmer** / **Show original**. It opens in Khmer when the app is in Khmer. The choice needs no AI and no request. | Must |
| FR-136-12 | A translation the person changed is marked **Edited by you**; the Bible-version note of FR-136-05 stays. | Should |
| FR-136-13 | When the original is changed, the translation stays and is marked **The English changed since this translation**, with **Translate again**. | Must |
| FR-136-14 | **Remove translation** deletes only the Khmer text, after a question. Archive and Restore carry the translation with the verse. | Must |
| FR-136-15 | Search also finds words of a kept translation. | Must |
| FR-136-16 | Kept translations are part of the person's data export and are deleted with the account. | Must |

### 6.4 WP4 Page improvements

| ID | Requirement | Priority | Repairs |
|---|---|---|---|
| FR-136-17 | The add and edit forms can pick a Proverbs chapter and verse, as the Daily Log does. Typing a reference stays possible. | Should | P-2 |
| FR-136-18 | Dates use the app's one form of dates, in English or Khmer (V114). | Must | P-3 |
| FR-136-19 | English verse text is marked `lang="en"` and Khmer text `lang="km"`. | Must | P-4 |
| FR-136-20 | The empty library has a link to the Daily Log and **Add a verse**. | Could | P-5 |
| FR-136-21 | **Copy** copies the reference and the text in the language on screen, and says "Copied". | Could | |
| FR-136-22 | The page shows the number of verses found and can sort by date (newest, oldest) or by Proverbs order. | Could | |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-136-01 | **Privacy.** A person sees and translates only their own verses. A coach and an admin see no translation. |
| NFR-136-02 | **Safe text.** AI output is drawn as plain text, never as HTML. |
| NFR-136-03 | **Cost.** Each request to Claude counts once against the daily limit and the monthly budget, and is logged as its own AI feature. |
| NFR-136-04 | WCAG 2.1 AA in light, dark and high contrast; keyboard use; a screen reader hears once that work started and then the result. |
| NFR-136-05 | No sideways scroll at 320, 390 or 1,440 px; Khmer text does not overlap (line height 1.7). |
| NFR-136-06 | Without AI (off, no consent, limit or budget reached) the page works as before, kept translations stay readable, and the button says why it cannot be used. |
| NFR-136-07 | Every new label has a Khmer draft for review. |
| NFR-136-08 | New data comes by a Flyway migration with the next free number; existing verses are not changed. |

## 8. Business Rules

| ID | Rule |
|---|---|
| BR-136-1 | The original verse, own words and why it matters are never overwritten by a translation. |
| BR-136-2 | Nothing is sent to Claude until the person presses a button. |
| BR-136-3 | The person's own texts and typed questions pass the crisis rule (D-5). Bible text is not screened as the person's words. |
| BR-136-4 | The assistant translates and explains wording. It gives no religious ruling or personal counsel. |
| BR-136-5 | When **hide wisdom** is on, no translation help appears outside the Verse Library itself. |

## 9. User Acceptance Criteria

| ID | As a user… | Covers |
|---|---|---|
| AC-136-01 | I press **Translate to Khmer** on Proverbs 3:5 and see the English and the Khmer, with the AI label | FR-136-02, 05 |
| AC-136-02 | I ask for simpler words and choose **Use this** | FR-136-07, 09 |
| AC-136-03 | I edit, keep, reload, and my Khmer is there with **Edited by you** | FR-136-10, 12 |
| AC-136-04 | I search a Khmer word and find the verse | FR-136-15 |
| AC-136-05 | I change my own words and see that the translation is out of date | FR-136-13 |
| AC-136-06 | With AI off, I still read my kept translations | NFR-136-06 |
| AC-136-07 | I add a verse here, pick it from Proverbs, and its text shows | FR-136-17 |
| AC-136-08 | A verse I typed by hand gets no invented Bible text | FR-136-04 |
| AC-136-09 | Another person cannot read or translate my verse (404) | NFR-136-01 |

## 10. Project Timeline and Deliverables

| Phase | Work | Size |
|---|---|---|
| 1 Confirm | Translate the 50 test verses; reviewer judges them; measure tokens. **Stop if BO-136-2 is not met** | Small |
| 2 Translate and keep | WP1 and WP3 | Medium |
| 3 Assistant follow-ups | WP2 | Small |
| 4 Page and checks | WP4, documents, Khmer review, UAT | Small |

## 11. Risks and Mitigation Strategies

| Risk | Impact | Mitigation |
|---|---|---|
| A translation changes the meaning of scripture | Users are misled and lose trust | Phase 1 test set; original always shown; labels; person can edit |
| The AI text is taken for an official Khmer Bible | Religious and reputation harm | FR-136-05; D-136-2 |
| Personal notes sent to an outside service | Privacy concern | Consent, FR-136-03, BR-136-2; D-136-1 B as the stricter choice |
| Cost grows with use | Monthly budget reached early | Kept translations are reused; daily limit and budget apply |
| Khmer reviewer not available | Release delayed | Name the reviewer in phase 1 |

## 12. Project Team

| Role | Responsibility | Name |
|---|---|---|
| Product owner | Decisions, sign-off | |
| Developer | Build and test | |
| Khmer reviewer | Translation quality and labels | |
| Content advisor | Use of scripture | |

## 13. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
| | Product owner | | |

## 14. Record of the Build (29 Dec 2026)

The product owner asked to implement all phases.

| Point | What was built or found |
|---|---|
| Phase 1, BO-136-2 | **Open.** The 50-verse test is ready (`VerseKhmerEvalRunTests`) but was not run: it needs a Claude key and a Khmer reviewer. Phases 2 to 4 were built without waiting for it. Admins can switch **Verses in Khmer** off |
| Token cost, BO-136-3 | **Not measured**; the same test reports the tokens |
| Phases 2 to 4 | Built. A real reply from Claude has not been seen; tests use stood-in replies |
| FR-136-08 | The only free text is the word to explain; a word that is not about the text gets a note pointing to the Assistant |
| FR-136-13 | A translation remembers which English it was made from. Keeping an edit of it does not clear the mark; **Translate again** does |
| FR-136-16 | The Khmer is kept on the verse, so export and account deletion cover it |
| Khmer labels | Drafts in `docs/km-review-v136.csv`, to review |
| UAT | `docs/UAT_V136.md`, to do |
| Browser check | Page seen at 1,280 and 360 px against a local database, without AI. Dark mode, high contrast and a screen reader were not checked |
| Also repaired | The life-area filter was squeezed to "L…" on a wide screen |
