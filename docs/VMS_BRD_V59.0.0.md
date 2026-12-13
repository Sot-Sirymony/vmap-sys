# BRD – Build my plan, step 4: steps, gaps and helpers in one flow (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Build my plan, step 4 (Steps, gaps and helpers)** user experience |
| Version | 59.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-59-1) |
| Parent documents | BRD 11 (PB-FR-23 to PB-FR-26 helpers, risks, fear journal; PB-FR-40 resources), BRD 17 (D-17-1 obstacles anchored to a step or task; D-17-2 blockers on steps and tasks; BL-FR-37 a risk names its step), BRD 31 (R-03 steps complete, R-06 gaps point to the right helper, D-31-8 fixed gap-to-helper map, DC-FR-31, DC-FR-35), BRD 36 (gaps are on steps; inner blockers are about the person), BRD 38 (Helper library: person, organisation, book, course, tool…; ObstacleHelper; D-38-2 a helper may stand for a partner), [BRD 53](VMS_BRD_V53.0.0.md) (one goal at a time, short step form, helpers and risks per step), [BRD 57](VMS_BRD_V57.0.0.md) (seven steps), [BRD 58](VMS_BRD_V58.0.0.md) (why line, Keep, Change suggestions, remove with undo), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 59.0.0 | First draft. Looks closely at **step 4 of Build my plan**, where each goal is broken into steps, and each step is checked for what it needs that the user does not have yet (a **gap**), and **who or what could help**. Today this is three separate tools (a free-text "Resources and people" field with a "Kind of gap" on the step, a list of risks, and a list of helpers that become partners) using the same words for different things. V59 joins them into **one flow per step**: does this step have everything it needs? If not, what is missing, and who or what can help? It aligns the builder with the Helper library of BRD 38 (D-59-2). It proposes one data change for the product owner (D-59-1: a gap becomes an obstacle on its step). It changes no rule level, no AI rule and no privacy rule | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has in step 4 of Build my plan: how easy it is to break goals
into steps and see what each step is missing, how efficient and enjoyable it feels to find help, and whether the plan
they add is one they can really carry out. Each requirement names the quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Does the user understand the difference between a step, a gap and a helper, and where each goes? | E |
| **Efficient** | How quickly can they list steps, mark what is missing, and name help, without retyping? | F |
| **Pleasant** | Does naming what is missing feel like finding a way forward, not listing failures? | P |
| **Useful** | After adding the plan, is every gap an obstacle with help attached, ready to act on? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026): `StepsStage.tsx` (step fields; `GapKindField` shown when "Resources
  and people" has text; helper hint from `suggestPartnerFor`), `HelpersStage.tsx` (helpers with role, kind of support,
  For, Who; risks with kind of gap, severity, For, Who could help, first way to handle it; AI resources; a fixed
  "If you are missing / Look for" table; its own `HELPER_FOR_GAP` map), `draftModel.ts` (`stepFromSuggestion` joins
  resources and people into one text and does not keep the AI's `reason`), and the add-plan code in
  `PlanBuilderDraftService.java`:
  - a step's resources text and gap kind are saved **on the step only**;
  - helpers become **partners** (To contact) or links to existing partners;
  - risks become **Open obstacles** on a step, with a V38 helper standing for the chosen partner (To ask);
  - AI resource ideas are held in page memory only and are **never saved** (lost on leaving the step).
- **BRD 53, 57 and 58 are assumed built first** (one goal at a time; short step form with More details; step 4 in a
  seven-step builder; why line; Keep; remove with undo).
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-59-7).

Assumption A-01: each goal has 3 to 8 steps; about one step in three needs something the user does not have yet;
most help is a person they know or should meet, but a fair share is a book, course, tool or fund.

---

## 2. Executive summary

Step 4 breaks each goal into steps (title, owner, date, priority, hours, starts after, complex) and asks what the plan
is missing. Today the "missing" part is spread across three tools that do not talk to each other:

- **"Kind of gap" means two things.** On a step, it describes free text in "Resources and people" and is saved on the
  step. On a risk, the same label describes an obstacle. A user who writes "need a laptop" on a step and "no money for
  a laptop" as a risk has said the same thing twice, in two places, with two results.
- **A gap on a step leads nowhere.** It is stored as a step field. It does not become an obstacle, does not appear on
  the Obstacles page, gets no helper, and never shows on Today's Stuck group or Get help.
- **"Helper" means two things.** In the builder, a helper is a person who becomes a partner. In the rest of VMS (BRD
  38), a Helper is anyone or anything that can remove an obstacle: a person, organisation, book, course, tool, fund.
  The builder cannot add a book or a course as help, and cannot reuse the user's Helper library.
- **AI resource ideas vanish.** Suggested books, courses and tools show as a list and are lost when the user leaves the
  step; they cannot be attached to a step.
- **Help is matched by hand, far from the step.** Helpers and risks are separate lists for the whole dream, each with a
  "For" picker; the gap-to-helper guide is a static table at the bottom; two maps of that guide exist in the code.
- **Small rough edges**: the AI's reason for each step is dropped; "Resources and people" joins two answers in one
  text box ("People: …"); "Starts after" lists only earlier new steps; the fear journal tick does not say what is used;
  a risk without a step is a Must fix, shown in small orange text.

V59 fixes these in three phases: **clear steps** (per-goal step list, why line, order and starts after, the steps-cover-
the-goal check), **one gap flow per step** (Has everything / Something is missing → what → how serious), then **help
that sticks** (who or what can help from partners and the Helper library, saved AI resources, one guide, review,
phone, close-out).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Words | "Kind of gap" labels a step's resources and a risk's type; "Helper" means a partner here and a Helper (BRD 38) elsewhere | E |
| P-02 | Step gap | "Resources and people" free text; "Kind of gap" appears only after typing; saved on the step only, no obstacle, no helper | U |
| P-03 | Risks | A separate list for the whole dream; each risk must pick its step from a long "For" list (BL-FR-37 Must); a new step can be made for it | F, E |
| P-04 | Helpers | A separate list for the whole dream; each helper picks "For" (dream, goal or step) and "Who" (link partner or new contact) | F |
| P-05 | Helpers | Only people (partners); no book, course, tool, process or fund; the Helper library (BRD 38) is not offered | U |
| P-06 | AI resources | Shown as text with links; kept in page memory only; lost when leaving the step; cannot be attached to a step | U, P |
| P-07 | Guide | A static six-row table "If you are missing / Look for" at the bottom; obstacle types have nine kinds; a second copy of the map in `HelpersStage` can drift from the server's | E |
| P-08 | Suggestions | The AI's `reason` for each step is not kept; resources and people are joined into one text ("People: …") | E |
| P-09 | Order | "Starts after" lists only earlier new steps of the same goal; existing steps cannot be chosen | E |
| P-10 | Coverage | Nothing asks whether the steps, done, would meet the goal's measure | U |
| P-11 | Fear journal | "Also use my fear journal for this" does not say what is sent or that it uses AI | P |
| P-12 | Risk on step | "Choose the step this risk holds up, or a new step for it." in small orange text; becomes a Must at Check and add | E |
| P-13 | Wording | Risks, gaps, obstacles, blockers: four words for close ideas, none defined on the step | E, P |
| P-14 | Phone | Helpers and risks cards with four selects each; static table scrolls sideways | E |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | Users can tell a step, a gap and a helper apart | Test question (KPI-01) |
| OBJ-02 | Every gap recorded in the builder is actionable after adding (an obstacle with help) | Database check (KPI-05) |
| OBJ-03 | Help can be any kind of helper, reused from the library | Test task (KPI-02) |
| OBJ-04 | Marking gaps and naming help is quick | Test time (KPI-03) |
| OBJ-05 | The steps of each goal are enough to meet its measure | Test question (KPI-04) |

---

## 4. Scope

### 4.1 In scope

- Step 4 of Build my plan: the per-goal step list (on BRD 53's one-goal-at-a-time view), step suggestions with their
  reason, order and starts after, the steps-cover-the-goal check, the per-step **What this step needs** flow (gaps),
  **Who or what can help** (partners and Helper library), AI helpers and resources, the fear journal choice, the
  review of gaps and help for the dream, the step heading and words, phone and accessibility, English and Khmer.
- Add-plan changes for D-59-1 and D-59-2.

### 4.2 Out of scope

Removed under step 2 of the method (see §7.6):

- Tasks (step 5 of the builder; its own BRD).
- AI choosing helpers from the user's partners without the user (matching stays a suggestion, PB-FR-23).
- Contacting helpers from the builder (messages come after adding: BRD 48 Get help, outreach drafts).
- Inner blockers (step 2, BRD 57): they stay about the person.
- Changing rule levels (R-03, R-06, BL-FR-37).

Unchanged: obstacles are anchored to a step (D-17-1); helpers per obstacle at most 10 (V38); the fixed gap-to-helper
map from the server (D-31-8), never AI; AI consent and allowance; fear journal used only when ticked for the request
(PB-FR-26); D-23-3.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides D-59-1 and D-59-2 | To be named (Q-59-1) |
| Design reviewer | Screens, words, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording for gap, helper, obstacle | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V59 gives them |
| --- | --- | --- |
| **Step writer** | List the steps of a goal in order | Numbered steps, starts after any step, why line on suggestions |
| **Honest about gaps** | Say what a step is missing without a long form | One question per step: has everything / something is missing |
| **Help finder** | Find the right person or thing to fill a gap | Who or what can help: their partners, their Helper library, new, with the right kind first |
| **Reader** | Use suggested books and courses | AI resources saved and attachable as helpers |
| **After adding** | Act on gaps on Today and Obstacles | Each gap is an obstacle on its step with its helpers, ready for Get help |

---

## 6. Current-state vs future-state journey

| Moment | Current state | Future state (V59) |
| --- | --- | --- |
| Heading | "Steps, gaps and helpers" stage; helpers and risks lists below all steps | Step 4 **Steps, gaps and helpers**, one goal at a time (BRD 53). A line under the heading defines the words: "A **step** is an action. A **gap** is something a step needs that you don't have yet. A **helper** is a person or thing that can fill a gap." |
| Steps | Cards with nine fields | BRD 53 short form; numbered; suggestions show "Why this step: {reason}" (BRD 58 pattern); **Starts after** lists every other step of this goal, existing or new |
| Coverage | Nothing | Under the steps: "When these steps are done, will '{goal measure}' be met?" **Yes** / **Not yet** with **Add a step** and, with AI, **Suggest a step for this** |
| Gap on a step | "Resources and people" text; Kind of gap after typing | Each step ends with **Does this step have everything it needs?** **Yes** / **Something is missing**. Missing opens: **What's missing?** (nine kinds as plain choices: Know-how, A skill, Time, Money, A decision, People, Motivation, A tool or system, Other) and a short note ("e.g. a laptop for editing"); **Could it stop this step?** (No, slows it / Yes, it could stop it) |
| Risks | Separate list with For picker | Gone as a separate list. A risk is a gap marked "could stop it"; it already sits on its step, so BL-FR-37 is met by design. "Something might go wrong later" uses the same flow |
| Help | Separate helpers list; persons only | Under each gap: **Who or what can help?** with the right kind first (server map: e.g. Money → financial partner, sponsor, fund): (1) your partners, (2) your Helper library, (3) **New**: person or organisation (becomes a partner To contact and a helper), or a book, course, tool, process, rule, access or fund (becomes a Helper). Up to 10 per gap |
| AI | Suggest helpers and risks for the whole dream; resources lost | **Suggest helpers** per gap and **Find gaps in these steps** per goal; AI resources come as helper cards (kind Book, Course, Tool…, "Check before use") that the user can **Use for this gap**; they stay in the draft |
| Fear journal | A tick by the button | "Also look at my fear journal (sends your recent fears to the AI for this request only)" next to Find gaps |
| Review | Two lists for the dream | **Gaps and help for this dream** (folded, end of step): every gap with its step, kind, could-stop, helpers; filter "No helper yet" |
| After adding | Step field, partners, obstacles | Each gap → an **Open obstacle** on its step (type = the kind, severity from could-stop) with its helpers linked (To ask); new people → partners To contact; the step keeps its gap kind for the plan checks |

---

## 7. Business requirements

The five-step method is applied to the step 4 UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-59-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the user |
| BR-59-02 | No change alters R-03, R-06, BL-FR-37 levels, D-17-1, the fixed gap-to-helper map (D-31-8), AI rules or D-23-3 | Product owner | Trust |
| BR-59-03 | Step 4 is tested with five users before changes ship, and again after | Design reviewer | Measure first |
| BR-59-04 | Each idea has one word and one place: step, gap, helper | Design reviewer | P-01, P-13 |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-59-05 | Remove the free-text "Resources and people" as the way to record a gap | Planner | P-02 |
| BR-59-06 | Remove the separate risks and helpers lists for the whole dream | Planner | P-03, P-04 |
| BR-59-07 | Remove the static gap table and the second copy of the map | Developer | P-07 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-59-08 | One question per step: does it have everything it needs? | Planner | P-02 |
| BR-59-09 | A risk is a gap that could stop the step, recorded the same way | Planner | P-03, P-13 |
| BR-59-10 | Help is any helper (BRD 38), picked or created in one place | Planner | P-05 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-59-11 | The right kind of help is offered first, from the user's own partners and library | Planner | P-04 |
| BR-59-12 | AI resources can be used as helpers in one tap | Planner | P-06 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-59-13 | Every gap becomes an obstacle with its helpers when the plan is added (D-59-1) | Product owner | P-02; OBJ-02 |
| BR-59-14 | The gap-to-helper guide comes from the server's one map | Developer | P-07 |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Keep risks as a separate list | Same idea as a gap that could stop a step; two places confuse | Test users need to record risks not tied to any step (only partner conflicts, D-17-1) |
| Gaps on goals or the dream | D-17-2: blockers go on steps and tasks | – |
| Contact helpers from step 4 | Planning first; Get help and outreach after adding | – |
| AI fills every gap automatically | The user says what is missing; AI suggests help only when asked | – |
| A probability score for risks | "Could it stop this step?" yes or no is enough to set severity | Users want finer risk levels (severity can be edited after adding) |
| A full helper form in the builder | Name and kind are enough; details on the Helpers page | – |

Kept, but **simplified**: severity is set from one question (No, slows it → Medium; Yes, could stop it → High) and can
be changed after adding.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-59-01 | **Words line**: under the step heading: "A step is an action. A gap is something a step needs that you don't have yet. A helper is a person or thing that can fill a gap." The labels Kind of gap, Risk and Resources and people leave this step | E | 4 | Must |
| FR-59-02 | **Step suggestions keep their reason**: `stepFromSuggestion` keeps the AI's `reason` (new optional draft field) and shows "Why this step: {reason}" read-only; `people` from a suggestion becomes a suggested gap of kind People with the named role as a helper idea, not text in resources | E | 8 | Must |
| FR-59-03 | **Order and starts after**: steps are numbered; **Starts after** lists every other step of this goal (existing and new), not only earlier new ones; a step cannot wait for itself or create a loop (a loop shows "These steps wait for each other.") | E | – | Must |
| FR-59-04 | **Steps cover the goal**: under a goal's steps, "When these steps are done, will '{goal measure}' be met?" **Yes** / **Not yet** (note kept for suggestions) with **Add a step** and, with AI, **Suggest a step for this**. Never blocks | U | – | Must |
| FR-59-05 | **Does this step have everything it needs?** At the end of each step card: **Yes** (records "no gap") / **Something is missing** / unanswered. A step with an answer shows a short summary ("Missing: Money · could stop it · 2 helpers") | E, F | 8 | Must |
| FR-59-06 | **The gap**: kind (nine plain choices mapped to obstacle types: Know-how = KNOWLEDGE, A skill = SKILL, Time = TIME, Money = MONEY, A decision = DECISION, People = PARTNER, Motivation = MOTIVATION, A tool or system = SYSTEM, Other = OTHER), a note ("What exactly?", required, 200 characters), and **Could it stop this step?** No, it slows it / Yes, it could stop it. A step may have up to three gaps | E, U | 8, 9 | Must |
| FR-59-07 | **Who or what can help?** under each gap: the kind of help that fits, from the server map (D-31-8), as one line ("Money: a financial partner, sponsor or fund usually helps"); then choices in this order: the user's **partners** whose support type fits, the user's **Helper library** entries in the gap's category, **New person or organisation**, **New book, course, tool or other**. Up to 10 helpers per gap (V38 limit). Each chosen helper shows its kind and **Remove** | F, U | 10, 11 | Must |
| FR-59-08 | **New helper**: a person or organisation needs a name (or how you will find them) and optionally a role; a non-person helper needs a name, kind and optional link (http/https only). Nothing is created until Add plan (PB-FR-31) | F | 10 | Must |
| FR-59-09 | **AI per gap and per goal**: **Suggest helpers** on a gap (matching to the user's partners on the server, PB-FR-23) and **Find gaps in these steps** on a goal (suggests gaps on steps, each to approve, BRD 53 FR-53-08). AI resources arrive as helper cards with kind, why, link and "Check before use", with **Use for this gap**. Suggestions and resources are kept in the draft | U, P | 12 | Must |
| FR-59-10 | **Fear journal**: next to Find gaps, "Also look at my fear journal (sends your recent fears to the AI for this request only)". Gaps from it keep the "From your fear journal" chip | P | – | Must |
| FR-59-11 | **Gaps and help for this dream**: a folded summary at the end of step 4 listing every gap across goals with its step, kind, could-stop and helpers; filter **No helper yet**; each row opens its step and gap | E | 6 | Must |
| FR-59-12 | **One guide**: the gap-to-helper map comes only from the server (`suggestPartnerFor` source); the static table and `HELPER_FOR_GAP` copy are removed | E | 14 | Must |
| FR-59-13 | **D-59-1, a gap becomes an obstacle**: on Add plan, each gap becomes an **Open obstacle** anchored to its step (D-17-1), type = kind, title = the note, severity Medium (slows it) or High (could stop it), with its helpers linked as To ask (ObstacleHelper). The step's `gapKind` is set to the first gap's kind and `resources` to its note, so R-06 and existing step views keep working. Today's risks (draft `risks`) are read as gaps on their steps. (Subject to Q-59-2) | U | 13 | Must |
| FR-59-14 | **D-59-2, helpers are Helpers**: on Add plan, a chosen partner is linked through the Helper that stands for it (`helperForPartner`, as risks do today); a new person or organisation becomes a partner To contact and its Helper (D-38-2); a new non-person helper becomes a Helper in the gap's category; a library Helper is linked as is. Helpers chosen for a gap are linked to that gap's obstacle. A helper "for the whole dream" (today's helpers with no step) stays possible as a partner linked to the dream, under **More** in the summary | U | 10 | Must |
| FR-59-15 | **Old drafts**: drafts with `helpers` and `risks` open with risks shown as gaps on their steps (a risk with no step shows "Choose its step", Must as today) and helpers shown under the gaps they were picked for, or in the summary's "For the whole dream" | – | – | Must |
| FR-59-16 | **Plan rules**: R-06 reads gaps (kind set; help kind fits); BL-FR-37 is met by design for gaps; "no helper yet" is an INFO line at Check and add, never a fail | E | 2 | Must |
| FR-59-17 | **Phone (below 600 px)**: the gap flow opens as a bottom sheet per step; helper choices as a searchable list; summary as cards; no tables | E | – | Must |
| FR-59-18 | **API**: draft step gains `reason` and `gaps[]` (kind, note, couldStop, helpers[]: partnerId, helperId, or new {kind, name, role, url}); add-plan implements FR-59-13 and FR-59-14 in the same transaction (all or nothing, undo archives created obstacles, partners and helpers, PB-FR-32); suggestion endpoints for per-gap helpers and per-goal gaps reuse PB-FR-23 to PB-FR-26 | – | 13 | Must |
| FR-59-19 | **Usability test**: `docs/UX_TEST_PLAN_STEP4.md`, five tasks (list four steps for a goal in order; mark a step missing money that could stop it; pick an existing partner and add a book as help; use an AI-suggested course for a gap; after adding, find the gap on Today or Obstacles with its helpers), five users before (phase 1) and after (phase 3) | U | 3 | Must |
| FR-59-20 | Docs: `UAT_V59.md`, user guide (Build my plan, Steps, gaps and helpers), API (draft gaps, add-plan), DATA_MODEL note on gaps → obstacles, CHANGELOG, `km-review-v59.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-59-01 | Performance | A goal with 10 steps and 6 gaps opens in under 500 ms; helper choices (partners and library, up to 300 entries) filter in under 200 ms; Add plan with 30 gaps and 60 helpers in under 3 s |
| NFR-59-02 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. The Yes / Something is missing question is a radio group; the gap sheet traps focus and returns it to the step; helper chips are buttons with names |
| NFR-59-03 | Integrity | Add plan stays all or nothing; Undo archives every obstacle, partner, helper and link it created; no helper is created twice for the same partner (`helperForPartner`) |
| NFR-59-04 | Privacy | Fear journal sent only when ticked for that request (PB-FR-26); gaps and helpers are the user's own; admins never see plan data (D-23-3) |
| NFR-59-05 | Security | Links accept http/https only (`safeHttpUrl`); new endpoints user-scoped (404 otherwise) and in the access sweep; a gap can only link the user's own partners and helpers |
| NFR-59-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-59-01 – Clear steps** (Step writer)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-59-01 | Suggested steps | I read one | "Why this step: …" under its title |
| AC-59-02 | An existing step "Book the venue" | I set a new step's Starts after | "Book the venue" is in the list |
| AC-59-03 | Two steps waiting for each other | – | "These steps wait for each other." on both |
| AC-59-04 | Goal measure "3 clients signed" | I answer Not yet to the coverage question | Add a step and Suggest a step for this are offered |

**US-59-02 – One gap flow** (Honest about gaps)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-59-05 | A step | I choose Something is missing → Money, "a laptop for editing", Yes it could stop it | The step shows "Missing: Money · could stop it · no helper yet" |
| AC-59-06 | That gap | I look for the help line | "Money: a financial partner, sponsor or fund usually helps" |
| AC-59-07 | A step | I choose Yes | It shows "Has everything it needs" and no gap form |
| AC-59-08 | An old draft with a risk on a step | I open step 4 | The risk shows as a gap on that step |

**US-59-03 – Help that sticks** (Help finder, Reader)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-59-09 | A Money gap; a partner "Aunt Mary" (Financial) and a Helper "Youth grant" (Funding) | I open Who or what can help | Aunt Mary and Youth grant are offered first |
| AC-59-10 | I choose New book, course, tool or other → Course "Video editing basics" with a link | – | It shows as a Course helper on the gap |
| AC-59-11 | I choose Find gaps in these steps; a resource "Free editing course" arrives | I choose Use for this gap | It becomes a Course helper on that gap; it is still there after I leave and return |
| AC-59-12 | Fear journal tick on | I read the tick's text | It says recent fears are sent to the AI for this request only |

**US-59-04 – After adding** (After adding)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-59-13 | The plan with the Money gap, Aunt Mary and the course | I add it | An Open obstacle "a laptop for editing" (Money, High) on its step, with two helpers (To ask); Aunt Mary unchanged; the course a new Helper |
| AC-59-14 | A new person "a local editor" on a Skill gap | I add the plan | A partner To contact and its Helper, linked to the obstacle |
| AC-59-15 | I undo the add | – | The obstacle, the new partner and both new helpers are archived |
| AC-59-16 | A blocked task later under that step | I open Today | The obstacle and its helpers show in Stuck (BRD 55) with Get help |
| AC-59-17 | A 360 px screen | I mark a gap and pick helpers | A bottom sheet; no tables; no sideways scroll |

---

## 11. Success metrics / KPIs

Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are
proposals (Q-59-7).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Test users who explain the difference between a step, a gap and a helper | Usability test | 5 of 5 |
| KPI-02 | Test users who add a non-person helper (book, course, tool) to a gap | Usability test | 5 of 5 |
| KPI-03 | Time to mark one gap and name two helpers | Usability test | Under 90 seconds for 4 of 5 users |
| KPI-04 | Test users who check that steps cover the goal | Usability test | 4 of 5 |
| KPI-05 | Obstacles created by Add plan that have at least one helper | Database counts | 70% after 8 weeks |
| KPI-06 | System Usability Scale (SUS) for step 4 | Usability test | 75 or more |
| KPI-07 | V59 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | Users build steps as described in §1.2 |
| A-02 | The nine gap kinds map one to one to obstacle types |
| A-03 | `helperForPartner` and the Helper service can be called inside add-plan's transaction |
| A-04 | Users want gaps from the builder to appear on Obstacles and Today (D-59-1) |

### 12.2 Constraints

- Rule levels, D-17-1, D-31-8 map, AI rules unchanged (BR-59-02).
- Add plan all or nothing with undo (PB-FR-31, PB-FR-32).
- At most 10 helpers per obstacle (V38).
- No book text in the interface.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | BRD 53, 57, 58 built; BRD 38 Helper library and ObstacleHelper (built) |
| DEP-02 | Product owner decisions D-59-1 (Q-59-2) and D-59-2 (Q-59-3) before phase 2 |
| DEP-03 | Five test participants and a design reviewer, phases 1 and 3; Khmer reviewer for gap, helper and obstacle words |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | D-59-1 fills the Obstacles page with small gaps users see as notes | Medium | Medium | Severity Medium for "slows it"; obstacles can be resolved or accepted; Q-59-2 |
| R-02 | Users pick Yes for every step to move on | Medium | Low | Unanswered is allowed; Find gaps offers an AI second look; Plan checklist Resources row (BRD 54) |
| R-03 | Old drafts with risks lose their step link | Low | Medium | FR-59-15 mapping; tests per old shape |
| R-04 | Duplicate helpers in the library (same book added twice) | Medium | Low | Library entries offered first; name match warns "You already have …" |
| R-05 | The words line feels like a lecture | Low | Low | One sentence; can be folded after first visit |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-59-1 | Who is the named product owner? | Needed before sign-off |
| Q-59-2 | D-59-1: does every gap become an Open obstacle on its step (not only gaps that could stop it)? | Yes; "slows it" gaps as Medium |
| Q-59-3 | D-59-2: do builder helpers become Helpers (BRD 38), with partners only for people? | Yes |
| Q-59-4 | Keep the stepper name "Steps" (BRD 53) or "Steps, gaps and helpers"? | Stepper "Steps"; heading "Steps, gaps and helpers" |
| Q-59-5 | How many gaps per step? | Up to three |
| Q-59-6 | Should "for the whole dream" helpers remain? | Yes, under More in the summary, as partners linked to the dream |
| Q-59-7 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's step 4 (FR-59-19); words line, step reason, starts after, steps cover the goal (FR-59-01 to 04); one guide (FR-59-12) | Baseline, then clear steps |
| 2 | Has everything / Something is missing, the gap, could it stop (FR-59-05, 06); D-59-1 in add-plan, old drafts, plan rules (FR-59-13, 15, 16); draft API (FR-59-18, part) | One gap flow, after Q-59-2 |
| 3 | Who or what can help, new helpers, AI per gap and goal, fear journal, summary (FR-59-07 to 11); D-59-2 in add-plan (FR-59-14); phone (FR-59-17); second test; UAT, Khmer, docs, CHANGELOG (FR-59-19, 20) | Help that sticks, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
