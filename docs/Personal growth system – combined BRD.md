# Personal growth system – combined BRD

Dec 16, 2026 · @Sirymony Sot

## Document information

This BRD merges three separate BRDs into one product: a single personal growth system that combines the wisdom, mentoring and dream conversion frameworks of Steven K. Scott's books. It replaces the three source BRDs for build purposes. Bracketed fields are placeholders to fill in.

| Field | Value |
| --- | --- |
| Document | Combined business requirements document (BRD) |
| Product | Personal growth system (working name) |
| Version | 1.0 (draft) |
| Author | \[Name\] |
| Approver | \[Sponsor name\] |
| Framework sources | *The Richest Man Who Ever Lived* (2006), *Mentored by a Millionaire* (2004), *Simple Steps to Impossible Dreams* (1998), all by Steven K. Scott |

### Source BRDs

| Source BRD | Framework | Main contribution to this BRD |
| --- | --- | --- |
| Doc | Daily Proverbs habit, diligence, character | Daily log, verse library, tasks and diligence, character and relationship logs |
| Doc | 15 master strategies of super achievers | Profile assessment, session path, gaps and partners, requests, setbacks |
| Doc | Six chains and booster engines | Vision map with backup paths, chain assessment and plans, criticism log, launch stages |

### Version history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | Dec 16, 2026 | \[Name\] | First draft, merged from the three source BRDs |

## Executive summary

One web application replaces three planned systems: users keep one dream, one daily log and one weekly review, and draw on wisdom, mentoring and dream-conversion tools as they need them.

**Problem.** The three source BRDs described three separate apps with overlapping parts: each had its own goals, daily routine, partner tracker, setback log and weekly review. A user following all three frameworks would enter the same dream, goals and progress three times and see three disconnected dashboards.

**Solution.** A single system with a shared core (one dream with goals and steps, one daily log, one task list, one weekly and monthly review, one dashboard) plus framework tools:

- **Wisdom:** daily Proverbs chapter and verse, verse library, diligence scoring, character log, relationship log
- **Mentoring:** profile assessment, 15-session guided path, gaps and partners, requests, setbacks and attempts
- **Dream conversion:** backup paths on every step, six-chain assessment and plans, criticism log, passion check, launch stages

**Expected value.** Users build one daily habit of about 10 minutes, focus on the right work, close their skill and resource gaps through partners, weaken what holds them back, and see all progress in one place. One build also costs less than three.

## Framework at a glance

*Diagram: Three frameworks share one core and one review (framework at a glance · 3 tool sets, 1 shared core, 1 review)*

Each framework keeps its own tools, but all of them read from and write to the same dream, daily log and tasks, so one weekly review and one dashboard show everything.

## Business objectives

Eight SMART objectives combine the targets of the three source BRDs. Targets are proposals to confirm with the sponsor.

| ID | Objective | Target | Measured by | Deadline | Source |
| --- | --- | --- | --- | --- | --- |
| BO-1 | Build a daily habit | 70% of active users complete the daily routine 5+ days a week, in a median of 10 minutes or less | Daily log; session timing | 3 months after launch | Wisdom |
| BO-2 | Turn the dream into a plan | 80% of new users complete a dream, goals and steps with backup paths in their first week | Dream, goals and steps records | 3 months after launch | Mentor, Dream |
| BO-3 | Work on the right things | 80% weekly diligence and 70% weekly step completion | Tasks and steps | 3 months after launch | Wisdom, Mentor, Dream |
| BO-4 | Finish the mentoring path | 50% of users complete all 15 sessions within 6 months | Session progress | 6 months after launch | Mentor |
| BO-5 | Close gaps through partners | 60% of active users have 1+ partner or mentor at "Agreed" within 90 days | Gaps and partners | 6 months after launch | Mentor, Dream |
| BO-6 | Weaken the strongest chain | Focus-chain score drops 3+ points (1–10 scale) within 90 days | Chain re-assessment | 6 months after launch | Dream |
| BO-7 | Make reflection a routine | 60% of active users complete 3+ weekly reviews a month | Weekly review records | 3 months after launch | All |
| BO-8 | Retain users | 40% of new users still active after 90 days | 90-day retention | 6 months after launch | All |

## Scope

Release 1 is one self-guided web app for individuals; mobile apps, teams, live coaching and community features are deferred.

### In scope

**Shared core**

- Guided onboarding: assessments, dream, goals, steps, focus chain
- One dream with goals, ordered steps and backup paths
- Daily log: Proverbs chapter by date, verse of the day, action, top dream step, minutes on the dream, evening reflection
- Top-3 daily tasks with diligence scoring
- Weekly review, monthly review and dashboard covering all three frameworks
- User accounts, privacy settings and data export

**Framework tools**

- Wisdom: verse library, character log, relationship log
- Mentoring: profile assessment, 15-session guided path, gaps and partners, requests, setbacks and attempts
- Dream conversion: six-chain assessment, chain-cutting plans, criticism log, passion check, launch stages

### Out of scope (release 1)

- Native mobile apps (the web app must work in mobile browsers)
- Matching users with real mentors, or a partner marketplace
- Live coaching, chat or AI-generated advice
- Team or company version
- Community feed or sharing of dreams
- Payments and subscriptions
- Bible translations other than the one chosen public-domain text
- Any text, exercises or audio reproduced from the three books

## Stakeholders

Six stakeholder groups shape the requirements; the sponsor approves the BRD.

| Stakeholder | Role | Main interest | Involvement |
| --- | --- | --- | --- |
| Sponsor / owner | Funds the project and approves scope | One product instead of three; adoption and return on investment | Approves BRD and phase gates |
| End users | Professionals, business owners, aspiring entrepreneurs, people with a big personal dream | One simple, private place for their daily habit and their dream | Interviews, usability tests, beta |
| Product manager | Owns and prioritizes requirements | Clear scope across three frameworks | Writes and maintains the BRD |
| Design and development team | Designs and builds the system | Clear, testable requirements; one shared data model | Feasibility review and estimates |
| QA / testers | Verify the system | Acceptance criteria for every Must requirement | Write test cases from the acceptance criteria |
| Content and legal advisor | Writes session, chain and prompt content; reviews scripture and rights | Original wording, accurate scripture, no infringement of the books | Reviews all guided content before launch |

## Current state, future state and what was merged

Today the three frameworks live in three books and three planned apps; the future state links reading, planning, doing and reviewing in one flow.

### Current and future state

| Area | Current state | Future state |
| --- | --- | --- |
| Daily wisdom | Proverbs read with no plan; verses forgotten by lunchtime | Today's chapter by date; one verse and one action captured daily |
| The dream | Vague, unwritten, or written in several places | One dream with goals, ordered steps and a backup path for each step |
| Daily work | Busy work and dream work treated the same | Top dream step first each day; top-3 tasks scored for right thing, quality and finished |
| What holds the user back | Unknown | Profile assessment (every 90 days) and six-chain assessment (every 30 days) name the gaps and the focus chain |
| Skills and resources | Users stall or try to do everything alone | Gaps listed with a source; partners and mentors tracked to "Agreed"; requests planned around the other person's gain |
| Setbacks and criticism | Users quit or hide the dream | Setbacks and criticism logged with a lesson and a next try |
| Character and relationships | No record of how principles are applied | Character practice and conflicts logged with a checklist |
| Progress | Invisible | One weekly review, one monthly review and one dashboard |

### What was merged

| Combined module | Replaces from the source BRDs |
| --- | --- |
| Dream, goals and steps | Wisdom vision board; Mentor dream converter; Dream vision map |
| Daily log | Wisdom daily routine; Dream daily priority planner and weekly time check |
| Tasks | Wisdom diligence tracker; Mentor weekly task plan |
| Gaps and partners | Mentor know-how planner, resource planner and partner tracker; Dream gap planner and partner tracker |
| Requests | Mentor persuasion planner; Dream request template |
| Setbacks and attempts | Mentor failure log; Dream persistence log |
| Passion check | Mentor passion check-in; Dream passion check |
| Weekly review, monthly review, dashboard | One of each from all three BRDs |

## Personas and user stories

Four personas, drawn from the source BRDs, cover the main ways people will use the combined system.

### Personas

| Persona | Profile | Goal | Main need |
| --- | --- | --- | --- |
| Anna, busy professional (35) | Manager, reads on her phone each morning | Apply daily wisdom to work and family | A 10-minute routine that turns reading into action |
| Ben, small business owner (48) | Runs a 12-person company | Grow the business with vision and diligence | Know that each day's work moves the business forward |
| Maya, aspiring entrepreneur (29) | Office job, side-business idea | Launch an online jewellery business | Borrow the skills, money and contacts she lacks |
| Tom, sales rep and writer (44) | Stable job, family of four | Write and publish a novel | Get past fear of failure and criticism |

### User stories

| ID | User story | Linked requirements |
| --- | --- | --- |
| US-01 | As a new user, I want a guided setup, so that I go from assessments to a full plan in one sitting. | FR-02 |
| US-02 | As a user, I want to write one dream with goals and steps, so that I know exactly where I am heading. | FR-03, FR-04, FR-05 |
| US-03 | As Tom, I want a backup path for every step, so that one setback doesn't stop me. | FR-05 |
| US-04 | As Anna, I want today's Proverbs chapter shown by date and one verse turned into an action, so that I apply what I read. | FR-06, FR-07, FR-09 |
| US-05 | As a user, I want my top dream step first each day and my minutes logged, so that the dream moves every day. | FR-10 |
| US-06 | As Ben, I want to score my top 3 tasks, so that I focus on the right things. | FR-12 |
| US-07 | As Maya, I want to know my profile and the strongest chain holding me back, so that I know what to work on. | FR-13, FR-18 |
| US-08 | As Maya, I want one mentoring session a week with an action step, so that I learn and act in small pieces. | FR-14 |
| US-09 | As Maya, I want to list what I lack and who can supply it, and plan my ask, so that I can get help. | FR-15, FR-16 |
| US-10 | As Tom, I want a plan for my focus chain and a place to log criticism, so that they stop controlling me. | FR-19, FR-20 |
| US-11 | As a user, I want to log setbacks with a lesson and a next try, so that I keep going. | FR-17 |
| US-12 | As Anna, I want to log character practice and conflicts with a checklist, so that I grow in how I treat people. | FR-21, FR-22 |
| US-13 | As a user, I want one weekly review and one dashboard for everything, so that I see my progress in one place. | FR-23, FR-24, FR-26 |
| US-14 | As a user, I want my data private, so that I can be honest. | FR-01, NFR-03 |

## Functional requirements

Twenty-eight requirements cover the shared core and the three sets of framework tools; 16 are Must for release 1. Priority uses MoSCoW (Must, Should, Could, Won't).

### Shared core

| ID | The system shall… | Module | Source | Priority |
| --- | --- | --- | --- | --- |
| FR-01 | Provide user accounts with all entries private by default | Account | All | Must |
| FR-02 | Guide new users through setup in order: profile assessment, chain assessment, dream, goals, steps, focus-chain plan | Onboarding | All | Should |
| FR-03 | Let the user write one dream: what it looks like, why it matters, target date | Dream and goals | Mentor, Dream | Must |
| FR-04 | Let the user add goals to the dream with life area, "done well looks like" and target date | Dream and goals | All | Must |
| FR-05 | Let the user break each goal into ordered steps, each with a backup path, a switch trigger, an active path and a planned week | Dream and goals | Mentor, Dream | Must |
| FR-06 | Show the Proverbs chapter matching today's date (1–31) | Daily log | Wisdom | Must |
| FR-07 | Let the user save one verse of the day in their own words, tagged by life area | Daily log | Wisdom | Must |
| FR-08 | Keep all saved verses in a searchable library, filterable by life area | Verse library | Wisdom | Should |
| FR-09 | Let the user write one action for today based on the verse | Daily log | Wisdom | Must |
| FR-10 | Let the user set today's top dream step (linked to a step), mark it done and log minutes spent on the dream | Daily log | Mentor, Dream | Must |
| FR-11 | Provide an evening reflection: verse applied (yes, partly, no), lesson learned | Daily log | Wisdom | Must |
| FR-12 | Let the user add up to 3 top tasks a day, linked to a goal and step, and rate each: right thing (Y/N), quality (1–5), finished (Y/N) | Tasks | Wisdom, Mentor | Must |

### Mentoring tools

| ID | The system shall… | Module | Source | Priority |
| --- | --- | --- | --- | --- |
| FR-13 | Provide a 10-statement profile assessment (drifter, pursuer, achiever), retaken every 90 days | Profile assessment | Mentor | Must |
| FR-14 | Provide 15 sessions in order, each with one action step; completing a step unlocks the next session | Session path | Mentor | Must |
| FR-15 | Let the user list skill and resource gaps per goal with a source, and track partners and mentors: what they bring, what the user offers, status | Gaps and partners | Mentor, Dream | Must |
| FR-16 | Provide a request template: who, what I want, their gain, what they miss if they say no, my proof, my exact ask, result | Requests | Mentor, Dream | Should |
| FR-17 | Provide a setbacks-and-attempts log: what happened, result, causes, lesson, next try, status | Setbacks and attempts | Mentor, Dream | Should |

### Dream-conversion tools

| ID | The system shall… | Module | Source | Priority |
| --- | --- | --- | --- | --- |
| FR-18 | Provide a six-chain assessment (3 statements per chain, scored 1–10), retaken every 30 days, that names the focus chain | Chain assessment | Dream | Must |
| FR-19 | Provide a plan per chain (limiting belief, counter-statement, this week's action, status), focus chain first | Chain plans | Dream | Must |
| FR-20 | Provide a criticism log: source, what was said, useful part, change I will make | Criticism log | Dream | Should |
| FR-23 | Provide a weekly passion check (energy 1–5, why the dream matters) and flag two low weeks in a row | Passion check | Mentor, Dream | Should |

### Wisdom tools

| ID | The system shall… | Module | Source | Priority |
| --- | --- | --- | --- | --- |
| FR-21 | Provide a character log: quality practised, situation, what I did, result | Character log | Wisdom | Should |
| FR-22 | Provide a relationship log with a 4-step checklist: listened first, answered gently, admitted my part, did good to them | Relationship log | Wisdom | Should |

### Reviews and account

| ID | The system shall… | Module | Source | Priority |
| --- | --- | --- | --- | --- |
| FR-24 | Generate one weekly review: days complete, verses, diligence %, steps done %, hours on the dream, sessions, partner updates, requests, attempts, criticism and character entries, open conflicts and setbacks, engines used, passion; plus the user's top verse and focus | Weekly review | All | Must |
| FR-25 | Generate a monthly review: verses by life area, diligence %, steps done, retake reminders for both assessments, goal updates | Monthly review | All | Should |
| FR-26 | Show one dashboard: launch stage, this week, wisdom, mentoring and dream-conversion results against targets, with charts | Dashboard | All | Should |
| FR-27 | Export the user's data to CSV and PDF | Account | All | Could |
| FR-28 | Send optional reminders for the morning routine, evening reflection and weekly review | Notifications | All | Could |

## Acceptance criteria

Each Must requirement has Given / When / Then criteria that QA turns into test cases; Should and Could criteria are written before their phase starts.

| Req. | Given | When | Then |
| --- | --- | --- | --- |
| FR-01 | A user is logged in | Another user opens their records by URL | Access is denied and nothing is shown |
| FR-03 | The "why it matters" field is empty | The user tries to save the dream | The system asks the user to complete it first |
| FR-04 | A dream exists | The user adds 3 goals with life area and target date | The goals are saved under the dream with progress 0 of 0 steps |
| FR-05 | A step has no backup path | The user saves it | The step is saved and flagged "Add a backup path" in the weekly review |
| FR-06 | Today is December 16 | The user opens the daily log | Proverbs 16 is shown in full |
| FR-07 | The user is reading today's chapter | The user saves a verse with a life area | It is stored as the verse of the day and appears in the verse library |
| FR-09 | Today's verse is saved | The user writes an action | The action appears on today's plan and in the evening reflection |
| FR-10 | Steps are planned for this week | The user opens the daily log | The next open step is suggested as today's top dream step |
| FR-11 | Today has a verse and action | The user opens the evening reflection | The verse and action are shown; the user picks yes, partly or no and adds a lesson |
| FR-12 | The user has 3 tasks today | The user adds a fourth | The system explains the 3-task limit and offers to replace one |
| FR-13 | A new user answers all 10 statements | The user submits | A profile (drifter, pursuer or achiever) is shown and the retake date is set to +90 days |
| FR-14 | Session 3's action step is not done | The user opens session 4 | Session 4 stays locked and points to the pending action step |
| FR-15 | A gap has no source | The weekly review opens | The gap is listed as "Source needed" |
| FR-18 | The user answers all 18 chain statements | The user submits | Six chain scores (1–10) are shown, the highest is named the focus chain, and the retake date is set to +30 days |
| FR-19 | The focus chain is "Lack of know-how" | The user opens chain plans | That chain's plan opens first |
| FR-24 | It is Sunday | The user opens the weekly review | All Monday–Sunday scores are shown, with fields for top verse and next week's focus |

## Non-functional requirements

The system must be fast, private and quick to use every day on any device, with an encouraging tone.

| ID | Category | Requirement | Measure |
| --- | --- | --- | --- |
| NFR-01 | Performance | Screens load quickly | Under 2 seconds on a 4G connection |
| NFR-02 | Usability | Daily use is short | Morning and evening routine together take 10 minutes or less (median); onboarding takes 60 minutes or less |
| NFR-03 | Privacy and security | Reflections, beliefs, conflicts, setbacks and criticism notes are protected | Private by default; encrypted in transit (TLS 1.2+) and at rest |
| NFR-04 | Availability | The service is reliably available | 99.5% monthly uptime |
| NFR-05 | Accessibility | People with disabilities can use it | WCAG 2.1 AA |
| NFR-06 | Responsiveness | Works on phones, tablets and desktops | Layout supports 360 px width and up |
| NFR-07 | Data protection | Users control their data | Data export and account deletion within 30 days, in line with GDPR where it applies |
| NFR-08 | Scalability | Handles growth without slowing down | Supports 10,000 daily active users in release 1 |
| NFR-09 | Backup | Entries are never lost | Daily backups, kept 30 days |
| NFR-10 | Tone | Content encourages without shaming | Content advisor approves all prompts and messages |

## Data requirements

One shared data model replaces three: every record belongs to one user, and every step, task and gap traces back to one dream.

| Entity | Key fields | Related to |
| --- | --- | --- |
| User | ID, name, email, time zone, start date, reminder settings, privacy settings | Owns all other records |
| Dream | Statement, why it matters, target date, status | Many Goals |
| Goal | ID, description, life area, done-well description, target date | One Dream; many Steps, Tasks and Gaps |
| Step | ID, order, description, backup path, switch trigger, active path, planned week, done | One Goal |
| DailyEntry | Date, chapter, verse of the day, action, top dream step, step done, minutes on dream, read/captured/planned/reflected flags, applied, lesson | One User; one Verse; optionally one Step |
| Verse | Reference, own words, life area, why it matters | Many DailyEntries |
| Task | Date, title, right thing, quality (1–5), finished | One Goal; optionally one Step |
| ProfileAssessment | Date, 10 answers, total, profile | One User |
| ChainAssessment | Date, 18 answers, score per chain, focus chain | One User |
| ChainPlan | Chain, limiting belief, counter-statement, weekly action, status | One User |
| SessionProgress | Session (1–15), action step done, note, completed date | One User; one Session (reference data) |
| Gap / Partner | Type, description, source, role, what they bring, what I offer, status, status date | One Goal |
| Request | Date, who, ask, their gain, their loss, proof, exact words, result | One User; optionally one Partner |
| SetbackAttempt | Date, what happened, result, causes, lesson, next try, status | One Goal |
| CriticismEntry / CharacterLog / RelationshipLog | Fields as in FR-20, FR-21, FR-22 | One User |
| PassionCheck / Review | Weekly energy and note; weekly and monthly totals, focus | One User |

Reference data (Proverbs text, 15 sessions, 18 chain statements) is read-only and written or licensed as set out in the constraints.

## Business rules

Sixteen rules govern dates, scoring, unlocking and progress across the combined system.

| ID | Rule | Source |
| --- | --- | --- |
| BR-01 | The chapter shown equals the day of the month in the user's time zone. | Wisdom |
| BR-02 | A day is complete only when read, captured, planned and reflected are all done; complete days in a row form the streak. | Wisdom |
| BR-03 | Each day has one verse of the day; more verses can go to the library. | Wisdom |
| BR-04 | A user may set at most 3 top tasks per day. | Wisdom |
| BR-05 | Diligence % = right-thing tasks finished ÷ all right-thing tasks, per week. | Wisdom |
| BR-06 | A user has one active dream in release 1; finished or paused dreams stay in history. | Mentor, Dream |
| BR-07 | Every step links to a goal and every goal to the active dream; a step without a backup path is flagged. | Mentor, Dream |
| BR-08 | Step completion % = steps done ÷ steps planned for that week. | Mentor, Dream |
| BR-09 | Launch stage = goals done ÷ all goals: launch pad 0–24%, lift-off 25–49%, climb 50–74%, near orbit 75–99%, orbit 100%. A goal is done when all its steps are done. | Dream |
| BR-10 | Profile: total 40–50 = Achiever, 25–39 = Pursuer, 10–24 = Drifter; retake unlocks after 90 days. | Mentor |
| BR-11 | Chain score = average of its three statements, rounded to a whole number; the highest is the focus chain, ties going to the lower chain number; retake unlocks after 30 days. | Dream |
| BR-12 | Sessions unlock in order; session N+1 opens when session N's action step is done. | Mentor |
| BR-13 | Partner status follows Identified → Contacted → In talks → Agreed, or Declined; a gap with no source is flagged "Source needed". | Mentor, Dream |
| BR-14 | A setback is complete only when the lesson and next try are filled in. | Mentor, Dream |
| BR-15 | Two passion checks in a row at 2 or lower trigger a prompt to revisit why the dream matters. | Mentor, Dream |
| BR-16 | The weekly review covers Monday–Sunday and unlocks on Sunday; engines used (0–5) counts productivity, partnering, persuasion, persistence and time used that week. | All |

## Assumptions, constraints and dependencies

The biggest constraint is content rights: all three books are copyrighted, and scripture must come from a public-domain or licensed translation.

### Assumptions

- Users spend about 60 minutes on setup once, 10 minutes a day, 20 minutes on the weekly review and 30 minutes a month.
- Users work toward one major dream at a time.
- Release 1 launches in English only.
- Users are adults managing their own data.

### Constraints

- **Scripture text:** use a public-domain translation such as the King James Version (KJV) or the World English Bible (WEB), or license a modern translation.
- **Book content:** *The Richest Man Who Ever Lived*, *Mentored by a Millionaire* (and its audio series) and *Simple Steps to Impossible Dreams* are copyrighted. The product follows their general principles in original wording and must not copy their text, exercises, examples, session or chapter titles.
- **Branding:** the book titles and the author's name must not be used in product naming or marketing without written permission.
- **Framework content to confirm:** the content advisor confirms the final 15-session outline and the full list of seven booster engines before Phase 2.
- **Not therapy:** assessments and prompts address goals and habits, not mental health; the app links to professional help where answers suggest distress.
- **Legal review:** a lawyer confirms the content approach before any public or paid launch.
- **Budget and team size:** \[to be confirmed by the sponsor\].

### Dependencies

- A source file or API for the chosen public-domain Bible text
- Content advisor to write session, chain and prompt content and review scripture data
- Hosting and database platform
- Email or push notification service for reminders (FR-28)
- The temporary Excel tracker stays in use until Phase 1 launches; its data should be importable

## Risks and mitigations

The combined product adds one new high risk to those in the source BRDs: too many tools can overwhelm users. Guided onboarding and phasing address it.

| ID | Risk | Impact | Likelihood | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- |
| R-01 | Users stop the daily routine after 2–3 weeks | High | High | 10-minute routine, streaks, reminders, weekly review | Product manager |
| R-02 | Too many tools overwhelm new users | High | High | Guided onboarding; show framework tools only when a session or the focus chain calls for them; phase the release | Product manager |
| R-03 | Copyright or trademark claims over book content, names or scripture | High | Medium | Public-domain translation, original wording, no book branding, legal review before launch | Sponsor |
| R-04 | Breach of private reflections, conflicts or setback notes | High | Low | Encryption, private by default, security testing | Development lead |
| R-05 | Users cannot find real partners or mentors, so BO-5 is missed | Medium | High | Request templates; partner marketplace considered for Phase 3 | Product manager |
| R-06 | Users feel judged by assessment scores, or find the content too faith-specific or too generic | Medium | Medium | Encouraging tone (NFR-10), one focus at a time, persona testing in beta | Content advisor |
| R-07 | Assessments touch on distress the app cannot handle | High | Low | Clear "not therapy" message and links to professional help | Content advisor |
| R-08 | Scope creep from Should and Could features | Medium | Medium | MoSCoW priorities, phase gates, change control | Product manager |

## Success metrics and traceability

Each business objective has one KPI and traces to the requirements that deliver it.

| Objective | KPI | Target | Delivered by |
| --- | --- | --- | --- |
| BO-1 Daily habit | % of active users with 5+ complete days a week; median routine time | 70%; 10 min or less | FR-06, FR-07, FR-09, FR-10, FR-11, FR-28, NFR-02 |
| BO-2 Dream into a plan | % of new users with dream, goals and steps with backup paths in week 1 | 80% | FR-02, FR-03, FR-04, FR-05 |
| BO-3 Right things | Weekly diligence % (BR-05); weekly step completion (BR-08) | 80%; 70% | FR-10, FR-12, FR-24 |
| BO-4 Mentoring path | % of users completing 15 sessions within 6 months | 50% | FR-13, FR-14, FR-26, FR-28 |
| BO-5 Partners | % of active users with 1+ partner at "Agreed" within 90 days | 60% | FR-15, FR-16 |
| BO-6 Weaker chains | Average drop in focus-chain score within 90 days | 3+ points | FR-18, FR-19, FR-20, FR-17 |
| BO-7 Reflection | % of active users with 3+ weekly reviews a month | 60% | FR-24, FR-25 |
| BO-8 Retention | 90-day retention of new users | 40% | FR-01, FR-21, FR-22, FR-23, FR-26 |

Secondary metrics: daily and weekly active users, average streak, hours on the dream per week, engines used per month, setbacks closed with a lesson, conflicts resolved, and users reaching each launch stage (BR-09).

## Timeline and phases

*Diagram: One product released in three phases, each opened by a gate (release roadmap · 3 phases, 2 gates)*

Phase 1 ships the 16 Must requirements; Phase 2 adds the Should tools once Gate 1 is passed; Phase 3 adds Could features and future growth after Gate 2. The temporary Excel tracker stays in use until Phase 1 launches. Dates are set once the sponsor confirms budget, team and launch date (see open questions).

## Approval and sign-off

Development starts once the sponsor and product manager sign below. Once approved, this BRD replaces the three source BRDs; later changes go through change control.

| Name | Role | Decision | Signature | Date |
| --- | --- | --- | --- | --- |
| \[Name\] | Sponsor / owner |  |  |  |
| \[Name\] | Product manager |  |  |  |
| \[Name\] | Development lead |  |  |  |
| \[Name\] | Content and legal advisor |  |  |  |

### Open questions

- [ ] Which public-domain translation will be used: KJV or WEB?
- [ ] Who writes the 15 sessions and the 18 chain statements, and what is the final session outline?
- [ ] What is the full list of seven booster engines, and which ones become tools?
- [ ] Should experienced users be able to skip a locked session?
- [ ] Should all framework tools show from day one, or unlock as sessions and the focus chain call for them (R-02)?
- [ ] Will the product mention any book by name? If so, who requests permission from the publishers?
- [ ] What is the budget, team size and target launch date for Phase 1?
