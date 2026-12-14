# UAT checklist – Build my plan, stage 1: a dream clear enough to plan (V56)

For the acceptance criteria in BRD 56.0.0 (AC-56-01 to AC-56-16). No migration: the draft's JSON gains
`dreamPlannedAnyway`. New: `GET /dreams/{id}/clarity` and `POST /ai/plan/dreams/{id}/restate`. Changed: the clarify
request takes `parts` and can return `field: TITLE`; `clarified-field` takes `TITLE`; R-02 gains four Should items;
the Plan checklist's Dream statement row gains `numbers.unclearParts`. Proposed answers used: Q-56-2 (Plan anyway
counts as Done, labelled "Done (planned anyway)"), Q-56-3 (Use as is on for empty and unclear parts), Q-56-4 (about 20
vague and test words per language), Q-56-5 (Khmer: 4 Khmer letters count as one word, until the Khmer reviewer sets
it), Q-56-6 (yes, as the row's detail), Q-56-8 (yes, a server check on numbers).

Account **Planner** with the data in `docs/UX_TEST_PLAN_STAGE1.md` §2. Check in English and Khmer, light and dark, in
every interface style, on a laptop (1280 px) and a phone (360 px).

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-56-01 | Dream "Get fit", why "yes", no success, no date → Build my plan | "0 of 4 parts clear"; What you want and Why it matters **Could be clearer**; Success and When **Missing**; each with a hint and an example | `PlanBuilderV56.test.tsx`, `DreamClarityFlowTests`, `DreamClarityTest` | ☐ |
| AC-56-02 | That dream → go straight to Check and add | R-02 lists the same four items as Should, with the same hints | `DreamClarityFlowTests`, `PlanRuleServiceTest` | ☐ |
| AC-56-03 | Type success "Run 5 km without stopping" and leave the field | Saves with **Saved** and **Undo**; Success becomes Clear; the line counts one more | `PlanBuilderV56.test.tsx`, `DreamClarityTest` | ☐ |
| AC-56-04 | AI on, Why unclear → **Help me make it clearer** | The first question shows under Why it matters with **Use as Why it matters** ticked | `PlanBuilderV56.test.tsx`, `PlanBuilderPhase3.test.tsx`, `DreamClarityFlowTests` | ☐ |
| AC-56-05 | Answer it | Why it matters holds the answer, with Undo; it is also in **Your notes for the plan** | `PlanBuilderV56.test.tsx` | ☐ |
| AC-56-06 | Edit a note → ask for goal suggestions | The suggestion request carries the edited note | `PlanBuilderV56.test.tsx` (notes) | ☐ |
| AC-56-07 | Answer two questions → **That's enough questions** | "OK. 1 part could still be clearer; you can plan anyway." No "clear enough" message | `PlanBuilderV56.test.tsx`, `PlanBuilderPhase3.test.tsx` | ☐ |
| AC-56-08 | **Say it in one sentence** | The sentence shows; the title changes only on **Use as my dream title**, with Undo | `PlanBuilderV56.test.tsx`, `DreamClarityFlowTests` | ☐ |
| AC-56-09 | AI off, Success missing → **Answer a question** on Success | The method question shows in place; the answer fills Success | `PlanBuilderV56.test.tsx` | ☐ |
| AC-56-10 | This draft's AI requests used up → open Your dream | The method questions are offered; a line says AI questions are used up for this draft | `PlanBuilderV56.test.tsx` | ☐ |
| AC-56-11 | All four parts clear → open Your dream | "Your dream is clear." with **Looks good, plan it** | `PlanBuilderV56.test.tsx` | ☐ |
| AC-56-12 | Two parts unclear → **Plan anyway** | Goals opens; Your dream reads **Done (planned anyway)**; R-02 still lists the two Should items | `PlanBuilderV56.test.tsx`, `DreamClarityFlowTests` | ☐ |
| AC-56-13 | Target date last month | "That date has passed." and Could be clearer | `PlanBuilderV56.test.tsx`, `DreamClarityTest` | ☐ |
| AC-56-14 | Type in Why and press **Next** at once | The text is saved before Goals opens | `PlanBuilderV56.test.tsx` (flush) | ☐ |
| AC-56-15 | Language Khmer → open Your dream | Labels, hints, examples and states in Khmer; the checks work on Khmer text | `DreamClarityTest` (Khmer), manual | ☐ |
| AC-56-16 | 360 px screen: edit parts and answer a question | One column; context chips wrap; no sideways scroll; Next and Plan anyway stay visible | Manual (e2e phone) | ☐ |

Also check: the Dream Coach starts a new dream at Goals and the Your dream mark already says Done or To do from the same
check (FR-56-16); Show me on a dream item at Check and add opens Your dream at that part; the Plan checklist's Dream
statement row says "Written. {n} parts could still be clearer." when written but unclear (Q-56-6).
