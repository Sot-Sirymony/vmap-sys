# Dream conversion system – BRD

Dec 16, 2026 · @Sirymony Sot

## Document information

This BRD defines what a digital system must do to help users apply the "dream conversion" framework of *Simple Steps to Impossible Dreams: The 15 Power Secrets of the World's Most Successful People* (Steven K. Scott, Simon & Schuster, 1998). Bracketed fields are placeholders to fill in.

| Field | Value |
| --- | --- |
| Document | Business requirements document (BRD) |
| Product | Dream conversion system (working name) |
| Version | 1.0 (draft) |
| Author | \[Name\] |
| Approver | \[Sponsor name\] |
| Framework source | *Simple Steps to Impossible Dreams* by Steven K. Scott: cut six chains that hold you on the launch pad, then ignite seven booster engines fueled by passion |

### Version history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | Dec 16, 2026 | \[Name\] | First draft |

## Executive summary

The system helps a user define one "impossible" dream, find and cut the six chains holding it back, and power it forward with booster-engine habits tracked every week.

**Problem.** The book pictures most people as a rocket stuck on the launch pad: they have the power to reach their dream but are held down by chains such as fear of failure, avoiding criticism and lack of resources. Readers rarely know which chain holds them hardest, and have no tool to plan around it or build the habits that create momentum.

**Solution.** A web application with five parts: a vision map (dream, goals, steps, backup paths); a six-chain assessment with a chain-cutting plan for each; booster-engine tools (productivity, partnering, persuasion, persistence and time management); a weekly passion check; and a launch dashboard showing progress from launch pad to orbit.

**Expected value.** Users name their dream, weaken their strongest chain within 90 days, and complete the weekly steps that move the dream from possible to probable.

## Framework at a glance

*Diagram: Cut the chains, ignite the engines, and the dream lifts off (framework at a glance · dream, six chains, booster engines, launch)*

Each chain and engine maps to one tool in the system; the weekly review measures progress and picks the next focus.

## Business objectives

Five SMART objectives define success for the first release. Targets are proposals to confirm with the sponsor.

| ID | Objective | Target | Measured by | Deadline |
| --- | --- | --- | --- | --- |
| BO-1 | Define the dream clearly | 80% of new users complete a vision map (dream, goals, steps, backup path) in their first week | Vision map records | 3 months after launch |
| BO-2 | Weaken the strongest chain | Active users lower their top chain score by 3+ points (on a 1–10 scale) within 90 days | Chain re-assessment | 6 months after launch |
| BO-3 | Build momentum | Active users complete 70% of their planned weekly steps | Weekly step completion | 3 months after launch |
| BO-4 | Ignite booster engines | 60% of active users use 3+ engine tools each month | Engine activity | 6 months after launch |
| BO-5 | Retain users | 40% of new users still active after 90 days | 90-day retention | 6 months after launch |

## Scope

Release 1 is a self-guided web app for individuals; coaching, teams and community features are deferred.

### In scope

- Vision map: dream, goals, steps and backup paths
- Six-chain assessment (rate each chain 1–10), re-taken every 30 days
- Chain-cutting plan for each chain, with guided prompts
- Booster-engine tools: daily priority planner, partner tracker, persuasion planner, persistence log
- Weekly passion check
- Launch dashboard and weekly review
- User accounts, privacy settings and data export

### Out of scope (release 1)

- Native mobile apps (the web app must work in mobile browsers)
- Live coaching, chat or AI-generated advice
- Team or company version
- Community feed or sharing of dreams
- Payments and subscriptions
- Reproduction of the book's text, exercises or audio

## Stakeholders

Six stakeholder groups shape the requirements; the sponsor approves the BRD.

| Stakeholder | Role | Main interest | Involvement |
| --- | --- | --- | --- |
| Sponsor / owner | Funds the project and approves scope | Adoption and return on investment | Approves BRD and phase gates |
| End users | People with a big personal, business or family dream | Clarity on what holds them back and steady progress | Interviews, usability tests, beta |
| Product manager | Owns and prioritizes requirements | Clear scope and priorities | Writes and maintains the BRD |
| Design and development team | Designs and builds the system | Clear, testable requirements | Feasibility review and estimates |
| QA / testers | Verify the system | Acceptance criteria for every requirement | Write test cases from the acceptance criteria |
| Content and legal advisor | Writes prompts and checks rights | Original wording, no infringement of the book | Reviews all guided content before launch |

## Current state and future state

Each chain and engine in the book becomes a guided tool with a measurable result.

### The six chains

| Chain | Current state | Future state |
| --- | --- | --- |
| 1. Programming for mediocrity | Users aim for "realistic" and dismiss big dreams | Guided prompts surface limiting beliefs and replace each with a written counter-statement |
| 2. Fear of failure | Users never start, or quit after a setback | Each step has a planned backup path; setbacks are logged as lessons |
| 3. Avoiding criticism | Users hide or drop the dream to avoid judgment | A criticism log separates useful feedback from noise and records the change made |
| 4. Lack of a clear vision | The dream is vague and unwritten | The vision map captures the dream, goals, steps and backup paths |
| 5. Lack of know-how | Missing skills stall progress | A skills-gap list names who or what can supply each skill |
| 6. Lack of resources | "No money, time or contacts" ends the plan | A resource-gap list links each gap to a possible partner |

### The booster engines

| Engine | Current state | Future state |
| --- | --- | --- |
| Productivity | Busy days, little progress on the dream | A daily priority planner puts the top dream step first |
| Partnering | Users try to do everything alone | A partner tracker records what each partner brings and the status of each approach |
| Persuasive communication | Requests are improvised | A persuasion planner prepares each request around the other person's benefit |
| Persistence | Momentum stops after rejection | A persistence log tracks attempts, results and the next try |
| Managing time minute by minute | Time drains into low-value work | A weekly time check shows hours spent on dream steps |
| Passion as fuel | Motivation fades unnoticed | A weekly passion check flags falling energy early |

The book names seven engines; this BRD lists those its descriptions confirm. The content advisor confirms the full list before Phase 2.

## Personas and user stories

Three personas drive release 1; each user story maps to the functional requirements that deliver it.

### Personas

| Persona | Profile | Dream | Strongest chain |
| --- | --- | --- | --- |
| Sara, nurse (31) | Full-time shifts, limited savings | Open her own home-care business | Lack of know-how and resources |
| Tom, sales rep (44) | Stable job, family of four | Write and publish a book | Fear of failure and avoiding criticism |
| Mei, graduate (24) | First job, big ambitions | Work abroad in international development | Programming for mediocrity ("people like me don't do that") |

### User stories

| ID | User story | Linked requirements |
| --- | --- | --- |
| US-01 | As a user, I want to write my dream as a clear vision, so that I know exactly where I am heading. | FR-01 |
| US-02 | As a user, I want to break my dream into goals, steps and backup paths, so that it feels achievable. | FR-02, FR-03 |
| US-03 | As a user, I want to rate the six chains, so that I see which one holds me back most. | FR-04 |
| US-04 | As a user, I want a guided plan for my strongest chain, so that I know how to weaken it. | FR-05 |
| US-05 | As Tom, I want to log criticism and decide what to learn from it, so that it stops controlling me. | FR-06 |
| US-06 | As Sara, I want to list missing skills and resources with who can supply them, so that I am not stuck. | FR-07, FR-08 |
| US-07 | As a user, I want my top dream step first in my daily plan, so that the dream moves every day. | FR-09 |
| US-08 | As a user, I want to plan requests to partners around their benefit, so that more of them say yes. | FR-10 |
| US-09 | As a user, I want to track attempts after rejection, so that I keep going. | FR-11 |
| US-10 | As a user, I want a weekly passion check and review, so that I notice when I am losing momentum. | FR-12, FR-13 |
| US-11 | As a user, I want my dream and notes kept private, so that I can be honest. | FR-15, NFR-03 |

## Functional requirements

Eighteen requirements cover the vision map, six chains, booster engines, reviews and account features; 8 are Must for release 1. Priority uses MoSCoW (Must, Should, Could, Won't).

| ID | The system shall… | Module | Framework element | Priority |
| --- | --- | --- | --- | --- |
| FR-01 | Let the user write one dream as a vision statement: what it looks like, why it matters, target date | Vision map | Clear and precise vision | Must |
| FR-02 | Let the user break the dream into goals and each goal into ordered steps | Vision map | Dream conversion | Must |
| FR-03 | Let the user add at least one backup path to any step | Vision map | Fear of failure | Must |
| FR-04 | Provide a six-chain assessment that rates each chain 1–10 with 3 guided questions per chain, and allow a retake every 30 days | Chain assessment | Six chains | Must |
| FR-05 | Generate a chain-cutting plan starting with the highest-scoring chain, with prompts, one action per week and a counter-statement for limiting beliefs | Chain plans | Cutting the chains | Must |
| FR-06 | Provide a criticism log: what was said, by whom, what is useful, what I will change | Chain plans | Avoiding criticism | Should |
| FR-07 | Let the user list missing skills per goal and who or what can supply each | Gap planner | Lack of know-how | Should |
| FR-08 | Let the user list missing resources per goal and link each to a partner with status | Gap planner / partner tracker | Lack of resources; partnering engine | Should |
| FR-09 | Provide a daily priority planner that puts the top dream step first and marks it done | Engines | Productivity | Must |
| FR-10 | Provide a request template: who, what I ask, their benefit, my proof, the next step | Engines | Persuasive communication | Should |
| FR-11 | Provide a persistence log: attempt, result, lesson, next try | Engines | Persistence | Should |
| FR-12 | Provide a weekly passion check (energy 1–5, why the dream matters) and flag two low weeks in a row | Passion fuel | Passion as fuel | Should |
| FR-13 | Generate a weekly review: steps done %, chain scores, engine activity, passion score, focus for next week | Weekly review | Review and adjust | Must |
| FR-14 | Show a launch dashboard with progress from launch pad to orbit, based on % of goals done | Dashboard | Rocket metaphor | Should |
| FR-15 | Provide user accounts with all dream data private by default | Account | Trust | Must |
| FR-16 | Provide a weekly time check of hours spent on dream steps | Engines | Managing time minute by minute | Could |
| FR-17 | Export the user's data to CSV and PDF | Account | User owns their data | Could |
| FR-18 | Send optional reminders for the daily step and weekly review | Notifications | Consistency | Could |

## Acceptance criteria

Each Must requirement has Given / When / Then criteria that QA turns into test cases; Should and Could criteria are written before their phase starts.

| Req. | Given | When | Then |
| --- | --- | --- | --- |
| FR-01 | A new user has no dream saved | The user saves a vision with all three fields filled | The dream is saved and shown at the top of the dashboard |
| FR-01 | The "why it matters" field is empty | The user tries to save | The system asks the user to complete it first |
| FR-02 | A dream exists | The user adds 3 goals with 2 ordered steps each | The tree is saved and shown as dream → goals → steps in order |
| FR-03 | A step exists | The user adds a backup path | The backup path is shown under the step and can be switched to active |
| FR-04 | A user has not taken the assessment | The user answers all 18 questions | Each chain shows a score from 1 to 10 and the highest is highlighted |
| FR-04 | The last assessment is under 30 days old | The user tries to retake it | The system shows the date the retake unlocks |
| FR-05 | The assessment is complete | The user opens chain plans | The plan for the highest-scoring chain opens first with this week's action |
| FR-09 | Today's plan exists | The user opens it | The next open dream step is listed first, above other tasks |
| FR-13 | It is Sunday | The user opens the weekly review | Steps done %, current chain scores, engine activity, passion score and a focus field for Monday–Sunday are shown |
| FR-15 | A user is logged in | Another user opens their records by URL | Access is denied and nothing is shown |

## Non-functional requirements

The system must be fast, private and quick to use every day on any device.

| ID | Category | Requirement | Measure |
| --- | --- | --- | --- |
| NFR-01 | Performance | Screens load quickly | Under 2 seconds on a 4G connection |
| NFR-02 | Usability | Setup and daily use are short | Vision map in 30 minutes or less; daily planner in 5 minutes or less |
| NFR-03 | Privacy and security | Dreams, beliefs and criticism notes are protected | Private by default; encrypted in transit (TLS 1.2+) and at rest |
| NFR-04 | Availability | The service is reliably available | 99.5% monthly uptime |
| NFR-05 | Accessibility | People with disabilities can use it | WCAG 2.1 AA |
| NFR-06 | Responsiveness | Works on phones, tablets and desktops | Layout supports 360 px width and up |
| NFR-07 | Data protection | Users control their data | Data export and account deletion within 30 days, in line with GDPR where it applies |
| NFR-08 | Scalability | Handles growth without slowing down | Supports 10,000 weekly active users in release 1 |
| NFR-09 | Tone | Content encourages without shaming | Content advisor approves all prompts and messages |

## Data requirements

Thirteen entities hold the data; every record belongs to one user, and every step and gap traces back to one dream.

| Entity | Key fields | Related to |
| --- | --- | --- |
| User | ID, name, email, time zone, reminder settings, privacy settings | Owns all other records |
| Dream | Vision statement, why it matters, target date, status | Many Goals |
| Goal | Description, target date, status | One Dream; many Steps and Gaps |
| Step | Description, order, status, active path | One Goal; many BackupPaths |
| BackupPath | Description, trigger (when to switch), status | One Step |
| Chain | Number (1–6), name, guided questions | Reference data, same for all users |
| ChainAssessment | Date, score per chain (1–10), answers | One User; six Chains |
| ChainPlan | Chain, weekly action, counter-statement, status | One User, one Chain |
| CriticismEntry | Date, source, what was said, useful part, change made | One User |
| Gap | Type (skill or resource), description, source, status | One Goal; optionally one Partner |
| Partner | Name or label, what they bring, what I offer, status | Many Gaps |
| EngineEntry | Engine type, date, details (daily priority, request, attempt, hours) | One User |
| PassionCheck / Review | Energy score and note; weekly totals and focus | One User |

Chain questions and prompts are original wording written for this product (see constraints) and stored as read-only reference data.

## Business rules

Ten rules govern scoring, ordering and progress.

| ID | Rule |
| --- | --- |
| BR-01 | A user has one active dream in release 1; finished or paused dreams stay in history. |
| BR-02 | Every step links to a goal, and every goal to the active dream. |
| BR-03 | A chain score is the average of its three answers, rounded to a whole number from 1 to 10. |
| BR-04 | The chain with the highest score is the focus chain; ties go to the lower chain number. |
| BR-05 | Chain re-assessment unlocks 30 days after the last one; progress = first score minus latest score. |
| BR-06 | Weekly step completion % = steps marked done ÷ steps planned for that week. |
| BR-07 | Launch progress = goals done ÷ all goals, shown as launch pad (0–24%), lift-off (25–49%), climb (50–74%), near orbit (75–99%) and orbit (100%). |
| BR-08 | A gap with no named source or partner is flagged "source needed" in the weekly review. |
| BR-09 | Two passion checks in a row scoring 2 or lower trigger a prompt to revisit why the dream matters. |
| BR-10 | The weekly review covers Monday to Sunday and unlocks on Sunday. |

## Assumptions, constraints and dependencies

The biggest constraint is content rights: the book is copyrighted, so all prompts, questions and explanations must be original wording based on its general ideas.

### Assumptions

- Users will spend about 30 minutes on setup, 5 minutes a day and 15 minutes on the weekly review.
- Users work toward one major dream at a time.
- Release 1 launches in English only.
- Users are adults managing their own data.

### Constraints

- **Book content:** *Simple Steps to Impossible Dreams* (Simon & Schuster, 1998) is copyrighted. The product must not copy its text, exercises, examples or chapter titles.
- **Branding:** the book's title and the author's name must not be used in product naming or marketing without written permission.
- **Framework names:** "six chains" and "booster engines" are described in original wording; final labels are approved by the content and legal advisor.
- **Engine list:** the book names seven engines; this BRD covers the ones its published descriptions confirm. The content advisor confirms the full list before Phase 2.
- **Not therapy:** the chain prompts address goals and habits, not mental health; the app links to professional help where a user's answers suggest distress.
- **Budget and team size:** \[to be confirmed by the sponsor\].

### Dependencies

- Content advisor to write chain questions, prompts and engine guidance
- Legal review before public or paid launch
- Hosting and database platform
- Email or push notification service for reminders (FR-18)

## Risks and mitigations

Drop-off after setup and content rights are the two highest risks; both have mitigations built into the requirements.

| ID | Risk | Impact | Likelihood | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- |
| R-01 | Users set up a dream but stop using the app within 3 weeks | High | High | 5-minute daily planner, reminders, launch dashboard, weekly review | Product manager |
| R-02 | Copyright or trademark claims over the book's content or name | High | Medium | Original wording, no book branding, legal review before launch | Sponsor |
| R-03 | Breach of private dreams, beliefs or criticism notes | High | Low | Encryption, private by default, security testing | Development lead |
| R-04 | Users feel judged by high chain scores and leave | Medium | Medium | Encouraging tone (NFR-09), focus on one chain at a time, progress shown as improvement | Content advisor |
| R-05 | Chain questions touch on distress the app cannot handle | High | Low | Clear "not therapy" message and links to professional help | Content advisor |
| R-06 | Scope creep from Should and Could features | Medium | Medium | MoSCoW priorities, phase gates, change control | Product manager |

## Success metrics and traceability

Each business objective has one KPI and traces to the requirements that deliver it.

| Objective | KPI | Target | Delivered by |
| --- | --- | --- | --- |
| BO-1 Clear dream | % of new users with a complete vision map in week 1 | 80% | FR-01, FR-02, FR-03 |
| BO-2 Weaker chains | Average drop in focus-chain score within 90 days (BR-05) | 3+ points | FR-04, FR-05, FR-06, FR-07, FR-08 |
| BO-3 Momentum | Average weekly step completion (BR-06) | 70% | FR-09, FR-13, FR-14, FR-18 |
| BO-4 Engines | % of active users using 3+ engine tools a month | 60% | FR-08, FR-09, FR-10, FR-11, FR-16 |
| BO-5 Retention | 90-day retention of new users | 40% | FR-12, FR-13, FR-14, FR-15 |

Secondary metrics: weekly active users, backup paths used, criticism entries with a change made, partners reaching "Agreed", and users reaching each launch stage (BR-07).

## Timeline and phases

*Diagram: Release in three phases, each opened by a gate (release roadmap · 3 phases, 2 gates)*

Phase 1 ships the Must requirements; Phase 2 adds the remaining chain and engine tools once Gate 1 is passed; Phase 3 adds growth features after Gate 2. Dates are set once the sponsor confirms budget, team and launch date (see open questions).

## Approval and sign-off

Development starts once the sponsor and product manager sign below; later changes go through change control and a new version in the history table.

| Name | Role | Decision | Signature | Date |
| --- | --- | --- | --- | --- |
| \[Name\] | Sponsor / owner |  |  |  |
| \[Name\] | Product manager |  |  |  |
| \[Name\] | Development lead |  |  |  |
| \[Name\] | Content and legal advisor |  |  |  |

### Open questions

- [ ] What is the full list of seven booster engines, and which ones become tools?
- [ ] Who writes the chain questions and prompts?
- [ ] Should users be able to pursue more than one dream in a later release?
- [ ] What is the budget and team size for Phase 1?
- [ ] Will the product mention the book by name? If so, who requests permission from the publisher?
- [ ] What is the target launch date for Phase 1?
