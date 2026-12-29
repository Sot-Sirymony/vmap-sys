# Business Requirements Document

> **Document note:** BRD **V134.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions, above all V8.1 and V79 (Strengths and gaps),
> V38 (Helpers) and V76 (gaps in Build my plan). Everything in those documents stays in force unless a requirement below
> changes it. V134 adds **My current situation**: what a person has today, compared with one dream, and turned into
> actions, helpers and early warnings.
>
> **Source:** the product owner's requests of 29 Dec 2026: a detailed current self-assessment with resume, cover letter,
> personal background and current role; extra custom fields such as the money available; a cost on steps; keep the resume
> file.
>
> **Number:** V133 is used by the open pull request 229, "suggest only the helpers that fit the obstacle".
>
> **Checked against** `main` at `f6ed10b`, by reading the code. The app was not run, no AI request was sent, no file was
> read as a test, and no user was asked.
>
> **Document ID:** BRD_VMS_v134 · **Status:** D-134-1 to D-134-8 answered by the product owner on
> 29 Dec 2026: option A of each; nothing built ·
> **Date:** 29 Dec 2026

---

## 1. Executive Summary

VMS asks a person what they lack for a dream, but it does not know who they are today. Strengths and gaps are typed from
memory, and a plan never says what it costs. V134 puts one step in front: describe the current situation once, then
compare it with each dream.

| Part | After V134 |
|---|---|
| **My current situation** | One private page: role, background, skills, money, time, tools, people and up to 10 custom fields |
| **Resume and cover letter** | Uploaded, kept encrypted, and read into the form after the person checks the facts |
| **Compare with a dream** | Suggested strengths and gaps, each with its evidence. The person accepts, edits or rejects each one |
| **Top 3 gaps** | Each gets a next action, a date, and a helper or resource |
| **Step cost and early warnings** | The plan's cost against the money set aside, by calculation, without AI |

- **Project Name:** Current situation and self-assessment.
- **Business Objective:** A person sees what stands between today and the dream, and leaves with three actions.
- **Key Stakeholders:** Product owner, users, coaches, developer, Khmer reviewer.
- **Timeline:** Five phases. Each is useful by itself.
- **Feasibility:** **Possible** with the current stack. It needs new tables and API calls. Reading text from PDF files,
  above all Khmer ones, is **not yet proven** and is tested first in phase 2.

## 2. Project Background

### 2.1 Today (read in the code)

| Topic | Found |
|---|---|
| Personal data | The account holds name, email, settings and weekly plan hours (`AppUser.planHoursPerWeek`). Nothing about work, education, skills or money |
| Checks | Profile Assessment, Chain Assessment, Work Style and Passion Check measure habits and attitude, not skills or resources |
| Strengths & gaps | Items belong to **one dream** (`SelfAssessmentItem`): evidence, relevance, an outside view, one way to cover a gap (person, delegate, resource, learn, accept), and snapshots to compare after 84 days |
| Gaps by goal | Skill and resource gaps, with a partner or helper as the source (`GoalGap`) |
| Obstacles and helpers | Nine obstacle types, among them Money, Time and Skill. Build my plan turns a gap on a step into an obstacle with helpers |
| Steps | `estimatedHours`, `resources` and `gapKind`. **No cost** on steps or tasks |
| Uploads | Excel only, at most 10 MB. Word can be read with the present Apache POI. OpenPDF is present, today for writing PDFs |
| AI | Consent, daily limit, monthly budget, and structured answers (`AiStructuredRequests`). It takes text only |
| Hosting | `render.yaml` sets no permanent disk, so files on the server may be lost at a deploy |
| Encryption | `SecretCipher` seals short texts with AES-256-GCM; `SecretResealJob` seals them again after a key change |

### 2.2 Problems addressed

| # | Problem | Effect |
|---|---|---|
| P-1 | Gaps come from memory only | Real gaps are missed, and real strengths are not used |
| P-2 | A plan has hours but no cost | A person finds out too late that the money is not there |
| P-3 | Not every gap leads to an action | The assessment ends as a list |
| P-4 | AI suggests helpers without knowing the person | General advice |
| P-5 | The same background would be typed again for each dream | People stop |

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-134-1 | The page is quick to fill | Time to a first saved situation, in user tests with a resume | 10 minutes or less |
| BO-134-2 | The assessment leads to action | Top gaps with an action and a date one week after they were chosen | 80% |
| BO-134-3 | Suggestions can be trusted | Accepted AI facts without a source in the resume or form, over 20 test resumes | 0 |
| BO-134-4 | Money problems show early | Test plans where the shortage month agrees with a hand calculation | 20 of 20 |
| BO-134-5 | Nothing private leaks | Places other than the owner's own pages that show a file, an amount or a private field | 0 |

The targets are proposals. They are measured with counts only, never with a person's text or amounts (D-23-3).

## 4. Project Scope & Deliverables

**In scope:** the situation page; custom fields; upload, download, replace and delete of a resume and cover letter; AI
reading; comparison with a dream and an optional job description; top 3 gaps; step cost; early warnings; repeat and
compare; sharing with a coach; English and Khmer; phone and desktop.

**Out of scope:** scanned files and photos; the old `.doc` format; writing or improving a resume; reading a job from a web
address or LinkedIn; job search; bank connections; exchange rates; cost on tasks; full budgeting or accounting; a score or
a chance of success; reading the situation through the Claude connector.

| ID | Deliverable |
|---|---|
| DL-134-1 | The situation page and its API |
| DL-134-2 | Encrypted file storage and the reader for Word and PDF |
| DL-134-3 | The comparison and the top 3 flow |
| DL-134-4 | Step cost, money check and early warnings |
| DL-134-5 | Repeat, comparison and coach sharing |
| DL-134-6 | Tests, `API.md`, `USER_GUIDE.md`, `CHANGELOG.md`, `SECURITY.md`, `THREAT_MODEL.md`, `docs/UAT_V134.md`, Khmer drafts `docs/km-review-v134.csv` |

## 5. Assumptions, Constraints & Decisions

### 5.1 Decided by the product owner (29 Dec 2026)

| ID | Decision |
|---|---|
| PO-1 | Resume, cover letter, background and current role can be uploaded or typed |
| PO-2 | People can add custom fields, and can give the money they have available |
| PO-3 | Steps get an optional estimated cost |
| PO-4 | The resume file is **kept**, not deleted after reading |

### 5.2 Assumptions and constraints

- The stack in `CLAUDE.md` stays. A new library for reading PDF files needs approval (R-3).
- The page must be fully usable without AI, without a resume and without any amount.
- Migration numbers are taken at merge time (the highest on `main` today is V194).
- V133 changes how helpers are matched. If it is merged first, V134 uses its rule and adds no second one.
- New-code coverage at least 80%.

### 5.3 Decisions

**Answered by the product owner on 29 Dec 2026: option A of each**, as recommended.

| ID | Question | Choices | Decided |
|---|---|---|---|
| D-134-1 | Which dreams can be compared by AI? | **A.** Dreams about work or study: the person answers "Is this dream about work or study?" once. **B.** Every dream | **A.** A resume says little about health or family. VMS has no "career" mark today, because area names are free text |
| D-134-2 | Compare with a job description too? | **A.** Optional pasted text. **B.** The dream only | **A.** Much sharper gaps |
| D-134-3 | May a coach see the situation? | **A.** Only after the person shares it, and never files, amounts or private fields. **B.** Never | **A** |
| D-134-4 | Do coaches see the assessed strengths and gaps? They are private today (BR-64) | **A.** Only with the sharing of D-134-3. **B.** They stay private | **A.** This is a new exception to BR-64, approved by the product owner |
| D-134-5 | Currency | **A.** One for each dream, USD or KHR. **B.** Both in one dream, with a rate | **A.** No rate to keep up to date |
| D-134-6 | Where are files kept? | **A.** Encrypted in PostgreSQL. **B.** Separate file storage | **A** for now. No new service; the limits keep it small. Change to B if the database grows too much |
| D-134-7 | How many versions of a file? | **A.** The present one and one before it. **B.** The present one only | **A** |
| D-134-8 | Place in the menu | **A.** **My situation** in My plan, before Vision Areas. **B.** In Super-achiever, beside Strengths & gaps | **A.** It is the first step |

## 6. Functional Requirements

Written for the decisions in 5.3.

### 6.1 WP1 My current situation (phase 1)

| ID | Requirement | Priority |
|---|---|---|
| FR-134-01 | A page **My situation**, one for each person, used for all their dreams. Its parts save one by one, and no field is required. | Must |
| FR-134-02 | **Work:** current role, organisation, since when, main duties; earlier roles as rows. **Background:** a short text, education, certificates, languages. **Skills:** a list, each with an optional example. | Must |
| FR-134-03 | **Resources:** hours a week, tools and equipment, people who could help, and limits. The hours are the existing plan hours, not a second number. A person can be picked from Partners or Helpers, or typed. | Must |
| FR-134-04 | **Custom fields:** at most 10. Each has a name (60 characters), a type (text, number, money, date, yes or no), a value, and "How does this affect your dreams?": **It helps**, **It limits**, **Just information**. | Must |
| FR-134-05 | Every part and custom field has **Don't send to AI**. | Must |
| FR-134-06 | The page never asks for ID or bank numbers, total savings, salary, religion, health or family status, and a line tells people not to add them. | Must |
| FR-134-07 | The page shows when it was last checked. After 30 days it asks "Is this still right?" with **Yes, still right** and **Update**. | Should |
| FR-134-08 | Build my plan and the guided setup list name this page as an optional first line. It never holds back a plan. | Should |

### 6.2 WP2 Resume and cover letter (phase 2)

| ID | Requirement | Priority |
|---|---|---|
| FR-134-09 | Upload a resume and a cover letter as `.docx` or `.pdf`, at most 5 MB each, or paste the text. The cover letter is optional and is used for motivation, not as proof of a skill. | Must |
| FR-134-10 | The original file is kept (PO-4). The person can download, replace or delete it. Replacing keeps one earlier version. | Must |
| FR-134-11 | Deleting a file is permanent, after a question. Confirmed facts stay. The question says that database backups may hold a copy until they expire. | Must |
| FR-134-12 | Refused with a clear reason: another type than the name says, macros, a password, damage, too large. A file without readable text is refused with "Paste the text instead". | Must |
| FR-134-13 | **Read it for me** needs AI consent. Emails, phone numbers and web addresses are taken out first. The person then sees the exact text that will be sent, can remove more, such as name and street, and presses **Send to AI**. | Must |
| FR-134-14 | The answer opens as proposed facts beside the present values, each with the words it came from. Nothing is saved before **Use this**. A fact whose words are not in the text is not shown. | Must |
| FR-134-15 | A new file never changes confirmed facts by itself. | Must |

### 6.3 WP3 Compare with a dream (phase 3)

| ID | Requirement | Priority |
|---|---|---|
| FR-134-16 | **Compare with my situation** on a dream and on Strengths & gaps. It uses the dream, its goals, the confirmed facts, and an optional pasted job description (at most 6,000 characters). | Must |
| FR-134-17 | The answer lists what the dream asks for, each as **Have it**, **Partly** or **Not shown**, with the evidence and one sentence of reason. It says "not shown in what you wrote", never "you lack this". There is no score. | Must |
| FR-134-18 | Each line has **Accept**, **Edit** and **Reject**. An accepted **Have it** becomes a strength; **Partly** and **Not shown** become gaps. They are saved as the present Strengths & gaps items with a new source, **Current situation**. | Must |
| FR-134-19 | An item already on the list is not suggested again. | Must |
| FR-134-20 | Without AI, the person sees the situation beside the dream and types strengths and gaps with the present form. | Must |
| FR-134-21 | **Choose your top 3:** the person marks at most three gaps for each dream. The app may propose three; it never chooses. | Must |
| FR-134-22 | Each top gap asks for a **next action** (a step or task under a goal of the dream), a **date**, and a **helper or resource**, or a written reason to accept the gap. The present cover choices are used. The limit of two "Learn it myself" stays (BR-62). | Must |
| FR-134-23 | Helper suggestions come first from the person's own Partners and Helpers, with the reason for the match; then as kinds of helper, never as an invented name. | Must |
| FR-134-24 | A gap that holds up a step can be made an obstacle on **that step**, with its type and helper. A gap without a step never becomes an obstacle (D-17-1). | Must |

### 6.4 WP4 Step cost and early warnings (phase 4, no AI)

| ID | Requirement | Priority |
|---|---|---|
| FR-134-25 | A step has an optional **Estimated cost**. Empty means "not known", never zero; 0 means free. Build my plan offers the same field. | Must |
| FR-134-26 | **Paid** on a step asks what it really cost, filled in with the estimate, and the date. It can be undone. | Must |
| FR-134-27 | A dream has an optional **Money for this dream**: amount left today, amount added each month, and currency. The page asks for money set aside for the dream, not for savings. | Must |
| FR-134-28 | Goals and dreams show the sum of their steps' costs, with "2 steps have no cost yet" when there are any. Sums are never typed. | Must |
| FR-134-29 | **Early warnings** on the dream page and the Plan checklist, each with its reason and one way to act. The kinds are in 6.5. | Must |
| FR-134-30 | For a money shortage, the choices are: move the step, change the cost, ask for funding help, remove the step, or **Make it an obstacle** (Money, on that step). Nothing changes without a press. | Must |
| FR-134-31 | A warning can be hidden until its figures change. Warnings do not send emails or notifications. | Should |
| FR-134-32 | The owner's Excel export has cost, paid cost and currency as new last columns of **Steps**. Import reads them when present; older workbooks work as before. | Should |

### 6.5 The warnings

| Warning | Shown when |
|---|---|
| Money runs short | In a month, the costs so far are more than the money so far (6.6) |
| Hours do not fit | The present hours check of the plan says so; no second calculation |
| Costs missing | Money is given and at least one open step has no cost |
| Top gap waits | A top gap has no action, date, or helper or reason |
| No helper | An open obstacle on a step of the dream has no helper |
| Situation is old | It was last checked more than 30 days ago and another warning uses it |

### 6.6 How the money check counts

1. The money begins with the amount left, on the day it was given. Each payment dated on or after that day is taken off.
   Giving a new amount starts the count again.
2. The monthly amount is added on the first day of each later month.
3. A cost is needed in the month of the step's start date, or of its target date when it has no start date.
4. An unpaid cost dated in the past counts for this month. A cost without any date counts in the total only, and the page says so.
5. Archived steps, goals and dreams do not count. A completed step that is not paid still counts.
6. The first short month is named, with the amount missing.

**Example.** $1,500 left in January and $100 a month. Steps: $300 in January, $500 and a $900 course in February, $400
in August.

| Month | Money so far | Costs so far | Result |
|---|---|---|---|
| January | $1,500 | $300 | $1,200 left |
| February | $1,600 | $1,700 | **Short by $100** |
| March | $1,700 | $1,700 | $0 left |
| August | $2,200 | $2,100 | $100 left |

Moving the course to March solves it.

### 6.7 WP5 Repeat, compare and share (phase 5)

| ID | Requirement | Priority |
|---|---|---|
| FR-134-33 | After 84 days (the present rule), the dream offers a new comparison. The result shows new strengths, closed gaps and gaps still open. | Must |
| FR-134-34 | **Share with my coach** is off by default and shows what the coach will see before it is turned on. The coach reads facts and assessed items. Turning it off works at once. | Must |
| FR-134-35 | A coach never sees a file, an amount, a warning about money, or a part marked private. **Keep private** can be set for each part. | Must |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-134-01 | **Files are encrypted** (AES-256-GCM) before they reach the database, and stay readable after a key change: `SecretCipher` must learn to seal bytes, and `SecretResealJob` must include files. |
| NFR-134-02 | A file is sent only to its owner, as a download, never shown inside the page, with a safe name. Another person's file answers 404. |
| NFR-134-03 | Limits against harmful files: checks on content, on unpacked size, on pages and on reading time; at most 10 uploads an hour for each account. |
| NFR-134-04 | Resume text, facts and amounts are never written to a log, an error report or a cache. The text read from a file is not stored apart from the file. |
| NFR-134-05 | Resume and job text goes to AI as data, so that instructions hidden in it are not followed. The answer can only propose; it cannot change records. |
| NFR-134-06 | AI requests count in the daily limit and the budget. The size of the text sent is capped, and the person is told when it was shortened. |
| NFR-134-07 | The files, the situation, costs and amounts are in the account's data export and are removed with the account. |
| NFR-134-08 | Lists of files never load the file content. The daily pages stay within the limits of V130. |
| NFR-134-09 | Amounts are exact decimals: two places for USD, none for KHR. |
| NFR-134-10 | `DESIGN.md` is followed: keyboard use, contrast, 390 px, Khmer, dark and high contrast. |

## 8. Business Rules

| ID | Rule |
|---|---|
| BR-134-1 | The situation, files and amounts are private to their owner. An admin has no page or API that shows them. |
| BR-134-2 | **Coaches can read steps today (D-6). Cost, paid cost and money must be left out** of coach pages, shared plans, shared reports and the Claude connector. |
| BR-134-3 | The plan PDF and reports leave out amounts, because they are often passed on. The owner's Excel export has them. |
| BR-134-4 | AI proposes, the person decides. No AI result is saved without a press. |
| BR-134-5 | Every suggested strength or gap shows its evidence, or says that nothing was found. |
| BR-134-6 | AI must not use or guess age, sex, nationality, religion, health, family status or a photo. |
| BR-134-7 | VMS speaks of **early warnings**, never of predictions or a chance of success. |
| BR-134-8 | Files are the exception to "archive, not delete": the owner can delete them for good. |
| BR-134-9 | The Assistant does not receive the situation unless the person is on this page or asks for a comparison. |
| BR-134-10 | Money for one dream is never counted for another. |

## 9. Data and API (outline)

| Record | Main fields |
|---|---|
| `CurrentSituation` (new, one for each person) | role, organisation, since, duties, background, tools, limits, private and no-AI marks by part, checked at |
| `SituationEntry` (new) | kind (earlier role, education, certificate, language, skill, person), title, details, dates, evidence, source, partner or helper |
| `SituationCustomField` (new) | name, type, value, currency, effect, private, no AI, order |
| `SituationFile` (new) | kind, file name, type, size, encrypted content, current or earlier, uploaded at |
| `Dream` (changed) | about work or study, currency, money left, given on, money each month |
| `VisionStep` (changed) | estimated cost, paid cost, paid on |
| `SelfAssessmentItem` (changed) | level, top gap, linked action; new source `CURRENT_SITUATION` |

| Method | Path (proposal) |
|---|---|
| GET, PUT | `/api/current-situation`, with its entries and custom fields |
| POST, GET, DELETE | `/api/current-situation/files`, `/files/{id}`, `/files/{id}/content` |
| POST | `/api/ai/current-situation/read`, `/api/ai/dreams/{id}/compare` |
| GET, PUT | `/api/dreams/{id}/money` |
| GET | `/api/dreams/{id}/early-warnings` |

## 10. User Acceptance Criteria

| ID | As a user… | Covers |
|---|---|---|
| AC-134-01 | I fill in my situation without a resume and without AI, and it is there the next day | FR-134-01, 20 |
| AC-134-02 | I add "Driving licence: Yes, it helps", and "Money for tools: $200" marked Don't send to AI | FR-134-04, 05 |
| AC-134-03 | I upload my resume, sign out, sign in, and download the same file | FR-134-10 |
| AC-134-04 | I see the text before it is sent, without my email and phone number | FR-134-13 |
| AC-134-05 | I correct a wrong job title before it is saved | FR-134-14 |
| AC-134-06 | I compare with a dream, and every suggestion shows where it came from | FR-134-17 |
| AC-134-07 | I choose three gaps, and each has an action, a date and a helper or resource | FR-134-22 |
| AC-134-08 | With the plan of 6.6, I read "Short by $100" for February; I move the course to March and the warning goes | FR-134-29, 30 |
| AC-134-09 | A step without a cost is named as missing, not counted as free | FR-134-25, 28 |
| AC-134-10 | My coach sees my steps, but no cost, file or amount | BR-134-2 |
| AC-134-11 | I stop sharing, and my coach's page no longer opens my situation | FR-134-34 |
| AC-134-12 | I delete my resume; it cannot be downloaded, and my facts remain | FR-134-11 |
| AC-134-13 | With another account, the address of my file answers 404 | NFR-134-02 |
| AC-134-14 | I do all of this in Khmer on a phone | NFR-134-10 |

## 11. Project Timeline and Deliverables

| Phase | Work | Size |
|---|---|---|
| 1 | WP1: situation page and custom fields | Medium |
| 2 | First a test with about 20 real-style files, English and Khmer, Word and PDF; then WP2 | Large |
| 3 | WP3: comparison, top 3, actions and helpers | Large |
| 4 | WP4: step cost, money check, early warnings. It needs neither AI nor files, so it can come straight after phase 1 | Medium |
| 5 | WP5, documents, UAT | Medium |

Custom fields of type money are for information and AI only. The money check uses **Money for this dream** and step costs.

## 12. Risks and Mitigation

| ID | Risk | Mitigation |
|---|---|---|
| R-1 | A kept resume leaks | Encryption, owner-only download, no admin or coach access, permanent delete, threat model updated before phase 2 |
| R-2 | AI invents a skill or misses one | Words of the source shown and checked, nothing saved without a press, test set of BO-134-3 |
| R-3 | Text from PDF files is wrong, above all in Khmer | Test first in phase 2; paste as the way round; another library only with approval |
| R-4 | Name or address reaches the AI, because they cannot be found reliably by a rule | The person sees and edits the exact text first (FR-134-13) |
| R-5 | A step cost shows to a coach or in a shared link through a present API | BR-134-2, with a test for each place that shows steps |
| R-6 | The database grows | At most four files of 5 MB for each person, so 20 MB; watch the size; D-134-6 B. **The disk size of the present database plan is not confirmed** |
| R-7 | A long form puts people off | Nothing required, saved in parts, resume fills it in |
| R-8 | Seen as a fifth assessment beside four others | The result lives in Strengths & gaps; no new result page |
| R-9 | V133 or another open change touches the same helper and obstacle files | Merge `main` before each phase |

## 12a. Record of the Build

All five phases were built in December 2026 (migrations V195 to V199). `docs/UAT_V134.md` has the checks for the product owner.
Where the build differs from this document:

| Topic | What was built, and why |
|---|---|
| Amounts (section 9) | Costs and money are in tables of their own (`step_costs`, `dream_money`), not in new columns of `VisionStep` and `Dream`. A page that shows steps then cannot show an amount by mistake (BR-134-2, R-5) |
| PDF (FR-134-13) | The PDF library of that time broke words and lost Khmer, so at first the person pasted the words. After a test with 40 files the product owner approved Apache PDFBox, which reads them. A PDF whose Khmer is broken inside is recognised and refused, and pasting stays the way round |
| Excel (FR-134-32) | A last column **Paid On** was added beside the costs, so that an exported file can be imported without losing the day |
| Payment on the day the money is typed (FR-134-26) | A payment recorded before **Left today** was typed is not taken off again, because the person already counted it |
| Closing a gap (FR-134-33) | A new comparison asks before a gap becomes a strength. An archived gap is listed with the closed ones |
| Coach's view (FR-134-34) | Outside views and notes on how a gap is covered are left out, because they are often about other people |
| Key change (NFR-134-01) | A present fault was found and fixed: after a change of the encryption key, some values could not be sealed again |

## 13. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
|  | Product owner |  |  |
