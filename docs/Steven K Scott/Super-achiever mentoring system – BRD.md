# Super-achiever mentoring system – BRD

Dec 16, 2026 · @Sirymony Sot

## Document information

This BRD defines what a digital mentoring system must do to help users apply the master strategies of *Mentored by a Millionaire: Master Strategies of Super Achievers* (Steven K. Scott, Wiley, 2004). Bracketed fields are placeholders to fill in.

| Field | Value |
| --- | --- |
| Document | Business requirements document (BRD) |
| Product | Super-achiever mentoring system (working name) |
| Version | 1.0 (draft) |
| Author | \[Name\] |
| Approver | \[Sponsor name\] |
| Framework source | *Mentored by a Millionaire* by Steven K. Scott: 15 mentoring sessions of master strategies, with "Actions for Traction" exercises |

### Version history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | Dec 16, 2026 | \[Name\] | First draft |

## Executive summary

The system guides users through a 15-session mentoring path that turns one big dream into goals, steps and daily tasks, then helps them overcome missing know-how and resources through partners.

**Problem.** The book's core observation is that most people have great ideas but never act on them because they lack an action plan. Readers finish a success book motivated, but have no tool to convert the dream, find the skills and partners they lack, or keep going after failure.

**Solution.** A web application with a guided session path, a dream converter (dream → goals → steps → tasks), a know-how gap planner, a partner and resource planner, a failure analysis log, a persuasion planner and a passion check, all tied together by weekly reviews.

**Expected value.** Users move from "pursuer" to "achiever": they finish the sessions, complete the tasks that move their dream forward, and recruit at least one mentor or partner.

## Framework at a glance

*Diagram: Every weekly task traces back to one dream, with tools to close the gaps (framework at a glance · dream to weekly tasks, with support tools)*

The session path teaches each strategy; the dream converter turns one dream into weekly tasks; gap tools and resilience tools feed the plan; and the weekly review closes the loop.

## Business objectives

Five SMART objectives define success for the first release. Targets are proposals to confirm with the sponsor.

| ID | Objective | Target | Measured by | Deadline |
| --- | --- | --- | --- | --- |
| BO-1 | Turn dreams into action plans | 80% of new users convert one dream into goals, steps and tasks in their first week | Dream converter records | 3 months after launch |
| BO-2 | Keep users moving through the path | 50% of users complete all 15 sessions within 6 months | Session completion | 6 months after launch |
| BO-3 | Close know-how and resource gaps | 60% of active users recruit at least one mentor or partner within 90 days | Partner planner status | 6 months after launch |
| BO-4 | Build consistent execution | Active users complete 70% of planned weekly tasks | Task completion rate | 3 months after launch |
| BO-5 | Retain users | 40% of new users still active after 90 days | 90-day retention | 6 months after launch |

## Scope

Release 1 is a self-guided web app for individuals; live human mentors, teams and marketplaces are deferred.

### In scope

- Starting self-assessment (achiever profile)
- 15-session guided mentoring path with an "action step" exercise per session
- Dream converter: dream → goals → steps → tasks
- Know-how gap planner ("power-pass" missing skills)
- Partner and resource planner (partnering strategy)
- Failure analysis log
- Persuasion planner for pitches and requests
- Passion check-in
- Weekly review and progress dashboard
- User accounts, privacy settings and data export

### Out of scope (release 1)

- Native mobile apps (the web app must work in mobile browsers)
- Matching users with real mentors or a partner marketplace
- Live coaching, chat or AI-generated advice
- Team or company version
- Payments and subscriptions
- Audio or video of the original book or course

## Stakeholders

Six stakeholder groups shape the requirements; the sponsor approves the BRD.

| Stakeholder | Role | Main interest | Involvement |
| --- | --- | --- | --- |
| Sponsor / owner | Funds the project and approves scope | Adoption and return on investment | Approves BRD and phase gates |
| End users | Aspiring entrepreneurs, professionals, career changers | A clear plan and steady progress toward a big goal | Interviews, usability tests, beta |
| Product manager | Owns and prioritizes requirements | Clear scope and priorities | Writes and maintains the BRD |
| Design and development team | Designs and builds the system | Clear, testable requirements | Feasibility review and estimates |
| QA / testers | Verify the system | Acceptance criteria for every requirement | Write test cases from the acceptance criteria |
| Content and legal advisor | Reviews session content and rights | Original wording, no infringement of the book | Reviews session text before launch |

## Current state and future state

Today the book's strategies stay on the page; the system turns each one into a guided action with a record of progress.

| Framework strategy | Current state | Future state |
| --- | --- | --- |
| Know where you stand | Readers don't know if they are drifting, pursuing or achieving | A starting self-assessment shows the user's profile and retakes it every 90 days |
| Run with a big idea | Dreams stay vague and unwritten | The dream converter breaks one dream into goals, steps and tasks |
| Power-pass your lack of know-how | Users stall because they lack skills | The gap planner lists missing skills and who can supply each one |
| Remove the limits of limited resources | "No money, no time" ends the plan | The resource planner lists what is missing and possible partners |
| Partnering (the Spielberg strategy) | Users try to do everything alone | Partner records track outreach, what each side gives, and status |
| Turn failure into building blocks | Setbacks cause users to quit | The failure log captures each setback, its causes and the lesson |
| Persuasive communication | Requests and pitches are improvised | The persuasion planner prepares each pitch around the other person's gain or loss |
| Passion as fuel | Motivation fades with no check | A weekly passion check-in flags dropping energy early |

## Personas and user stories

Three personas drive release 1; each user story maps to the functional requirements that deliver it.

### Personas

| Persona | Profile | Goal | Pain point |
| --- | --- | --- | --- |
| Maya, aspiring entrepreneur (29) | Office job, side-business idea | Launch her online business within a year | No business skills, no money, no contacts |
| David, mid-career professional (42) | Team lead in a large company | Earn a promotion to director | Works hard but has no plan or mentor |
| Lena, career changer (36) | Teacher moving into UX design | Land her first design job | Repeated rejections are draining her motivation |

### User stories

| ID | User story | Linked requirements |
| --- | --- | --- |
| US-01 | As a new user, I want a quick self-assessment, so that I know where I stand today. | FR-01 |
| US-02 | As a user, I want one session at a time with an action step, so that I learn and act in small pieces. | FR-02, FR-03 |
| US-03 | As an aspiring entrepreneur, I want to break my dream into goals, steps and tasks, so that I know what to do this week. | FR-04, FR-05 |
| US-04 | As a user without the right skills, I want to list my know-how gaps and who can fill them, so that I don't stall. | FR-06 |
| US-05 | As a user without money or time, I want to plan partners who bring what I lack, so that my plan can still move. | FR-07, FR-08 |
| US-06 | As a career changer, I want to analyse each rejection, so that I turn it into a lesson instead of quitting. | FR-09 |
| US-07 | As a user preparing a pitch, I want to plan it around the other person's benefit, so that I am more persuasive. | FR-10 |
| US-08 | As a user, I want a weekly passion check, so that I notice when my motivation drops. | FR-11 |
| US-09 | As a user, I want a weekly review of tasks and partners, so that I see whether I am progressing. | FR-12, FR-13 |
| US-10 | As a user, I want my plans and failure notes kept private, so that I can be honest. | FR-14, NFR-03 |

## Functional requirements

Sixteen requirements cover the session path, six planning tools, reviews and account features; 9 are Must for release 1. Priority uses MoSCoW (Must, Should, Could, Won't).

| ID | The system shall… | Module | Book strategy | Priority |
| --- | --- | --- | --- | --- |
| FR-01 | Provide a 10-question self-assessment that places the user in an achiever profile (drifter, pursuer, achiever) and allow a retake every 90 days | Self-assessment | Know where you stand | Must |
| FR-02 | Provide 15 sessions in order, each unlocked when the previous session's action step is done | Session path | 15 mentoring sessions | Must |
| FR-03 | Attach one action step to each session and let the user mark it done with a short note | Session path | Actions for Traction | Must |
| FR-04 | Let the user convert one dream into goals, each goal into steps, and each step into tasks | Dream converter | Dreams → goals → steps → tasks | Must |
| FR-05 | Let the user schedule tasks into a weekly plan and mark them done | Dream converter | Action plans | Must |
| FR-06 | Let the user list missing skills per goal and, for each, a person or resource that can supply it | Know-how planner | Power-pass your lack of know-how | Must |
| FR-07 | Let the user list missing resources (money, time, equipment, contacts) per goal | Resource planner | Remove the limits of limited resources | Should |
| FR-08 | Let the user track partners and mentors: what they bring, what the user offers in return, outreach date and status | Partner tracker | Partnering (Spielberg strategy) | Must |
| FR-09 | Let the user log a setback with what happened, causes, lesson and next attempt | Failure log | Failure as building blocks | Should |
| FR-10 | Provide a pitch template: who, what I want, their gain, their risk of loss, my proof, my ask | Persuasion planner | Persuasive communication | Should |
| FR-11 | Provide a weekly passion check-in (energy 1–5, why this dream matters) and flag two low weeks in a row | Passion check | Passion as fuel | Should |
| FR-12 | Generate a weekly review: tasks done %, sessions completed, partner status changes, open setbacks, passion score | Weekly review | Review and adjust | Must |
| FR-13 | Show a dashboard of progress from dream to tasks over the last 12 weeks | Dashboard | Measure progress | Should |
| FR-14 | Provide user accounts with all plans and logs private by default | Account | Trust | Must |
| FR-15 | Export the user's plans and logs to CSV and PDF | Account | User owns their data | Could |
| FR-16 | Send optional reminders for the weekly plan and review | Notifications | Consistency | Could |

## Acceptance criteria

Each Must requirement has Given / When / Then criteria that QA turns into test cases; Should and Could criteria are written before their phase starts.

| Req. | Given | When | Then |
| --- | --- | --- | --- |
| FR-01 | A new user has registered | The user answers all 10 questions | A profile (drifter, pursuer or achiever) is shown with a one-line explanation and saved |
| FR-01 | The last assessment is under 90 days old | The user tries to retake it | The system shows the date the retake unlocks |
| FR-02 | Session 3's action step is not done | The user opens session 4 | Session 4 stays locked and points to the pending action step |
| FR-03 | The user is in a session | The user marks its action step done with a note | The step is saved as done and the next session unlocks |
| FR-04 | The user has written a dream | The user adds 3 goals, 2 steps per goal and tasks per step | The full tree is saved and shown as dream → goals → steps → tasks |
| FR-04 | A task has no parent step | The user tries to save it | The system asks the user to link it to a step first |
| FR-05 | Tasks exist for this week | The user marks 7 of 10 done | The weekly completion shows 70% |
| FR-06 | A goal is open | The user adds a missing skill without a source | The skill is saved and flagged "source needed" in the weekly review |
| FR-08 | A partner record exists | The user changes its status to "Agreed" | The change appears in that week's review |
| FR-12 | It is Sunday | The user opens the weekly review | Tasks done %, sessions completed, partner changes, open setbacks and passion score for Monday–Sunday are shown |
| FR-14 | A user is logged in | Another user opens their records by URL | Access is denied and nothing is shown |

## Non-functional requirements

The system must be fast, private and easy to use in short sessions on any device.

| ID | Category | Requirement | Measure |
| --- | --- | --- | --- |
| NFR-01 | Performance | Screens load quickly | Under 2 seconds on a 4G connection |
| NFR-02 | Usability | Each session is short | A session and its action step take 20 minutes or less in usability tests |
| NFR-03 | Privacy and security | Plans, partner notes and failure logs are protected | Private by default; encrypted in transit (TLS 1.2+) and at rest |
| NFR-04 | Availability | The service is reliably available | 99.5% monthly uptime |
| NFR-05 | Accessibility | People with disabilities can use it | WCAG 2.1 AA |
| NFR-06 | Responsiveness | Works on phones, tablets and desktops | Layout supports 360 px width and up |
| NFR-07 | Data protection | Users control their data | Data export and account deletion within 30 days, in line with GDPR where it applies |
| NFR-08 | Scalability | Handles growth without slowing down | Supports 10,000 weekly active users in release 1 |
| NFR-09 | Backup | Plans are never lost | Daily backups, kept 30 days |

## Data requirements

Twelve entities hold the data; every record belongs to one user, and every task traces back up to a dream.

| Entity | Key fields | Related to |
| --- | --- | --- |
| User | ID, name, email, time zone, reminder settings, privacy settings | Owns all other records |
| Assessment | Date, answers, profile (drifter, pursuer, achiever) | One User |
| Session | Number (1–15), title, content, action step text | Reference data, same for all users |
| SessionProgress | Session number, status, action step done (Y/N), note, completed date | One User, one Session |
| Dream | Statement, why it matters, target date, status | Many Goals |
| Goal | Description, target date, status | One Dream; many Steps; many SkillGaps and ResourceGaps |
| Step | Description, order, status | One Goal; many Tasks |
| Task | Title, planned week, done (Y/N) | One Step |
| SkillGap / ResourceGap | Type, description, source person or resource, status | One Goal; optionally one Partner |
| Partner | Name or label, what they bring, what I offer, outreach date, status | Many Gaps |
| Setback | Date, what happened, causes, lesson, next attempt | One User; optionally one Goal |
| Pitch / PassionCheck / Review | Pitch fields; energy score and note; weekly totals | One User |

Session content is original wording written for this product (see section on constraints) and stored as read-only reference data.

## Business rules

Nine rules govern unlocking, linking and scoring.

| ID | Rule |
| --- | --- |
| BR-01 | Sessions unlock in order; session N+1 opens only when session N's action step is marked done. |
| BR-02 | A user has one active dream at a time in release 1; finished or paused dreams stay in history. |
| BR-03 | Every task must link to a step, every step to a goal, and every goal to the active dream. |
| BR-04 | Weekly completion % = tasks marked done ÷ tasks planned for that week. |
| BR-05 | A skill or resource gap with no named source is flagged "source needed" until one is added. |
| BR-06 | Partner status follows: Identified → Contacted → In talks → Agreed, or Declined. |
| BR-07 | A setback entry is complete only when the lesson and next attempt fields are filled. |
| BR-08 | Two passion check-ins in a row scoring 2 or lower trigger a prompt to revisit why the dream matters. |
| BR-09 | The weekly review covers Monday to Sunday and unlocks on Sunday. |

## Assumptions, constraints and dependencies

The biggest constraint is content rights: the book and its audio course are copyrighted, so all session content must be original wording based on general principles.

### Assumptions

- Users will spend about 20 minutes per session and 15 minutes on a weekly review.
- Users work toward one major dream at a time.
- Release 1 launches in English only.
- Users are adults managing their own data.

### Constraints

- **Book content:** *Mentored by a Millionaire* (Wiley, 2004) and its Nightingale-Conant audio series are copyrighted. The product must not copy their text, exercises, examples or session titles.
- **Branding:** the book's title and the author's name must not be used in product naming or marketing without written permission.
- **Legal review:** a lawyer confirms the content approach before any public or paid launch.
- **Session mapping:** this BRD names strategies the book is known to cover. The final 15-session outline is confirmed by the content advisor.
- **Budget and team size:** \[to be confirmed by the sponsor\].

### Dependencies

- Content advisor to write the 15 sessions and action steps
- Hosting and database platform
- Email or push notification service for reminders (FR-16)

## Risks and mitigations

Drop-off mid-path and content rights are the two highest risks; both have mitigations built into the requirements.

| ID | Risk | Impact | Likelihood | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- |
| R-01 | Users stop before finishing the 15 sessions | High | High | Short sessions, one action step each, reminders, progress dashboard | Product manager |
| R-02 | Copyright or trademark claims over the book's content or name | High | Medium | Original wording, no book branding, legal review before launch | Sponsor |
| R-03 | Users cannot find real partners or mentors, so BO-3 is missed | Medium | High | Outreach and pitch templates; partner marketplace considered for Phase 3 | Product manager |
| R-04 | Breach of private plans or failure notes | High | Low | Encryption, private by default, security testing | Development lead |
| R-05 | Locked sessions frustrate experienced users | Medium | Medium | Beta test the unlock rule; consider a "skip with note" option | Product manager |
| R-06 | Scope creep from Should and Could features | Medium | Medium | MoSCoW priorities, phase gates, change control | Product manager |

## Success metrics and traceability

Each business objective has one KPI and traces to the requirements that deliver it.

| Objective | KPI | Target | Delivered by |
| --- | --- | --- | --- |
| BO-1 Dreams into plans | % of new users with a full dream → task tree in week 1 | 80% | FR-01, FR-04, FR-05 |
| BO-2 Finish the path | % of users completing all 15 sessions within 6 months | 50% | FR-02, FR-03, FR-13, FR-16 |
| BO-3 Close gaps | % of active users with 1+ partner at "Agreed" within 90 days | 60% | FR-06, FR-07, FR-08, FR-10 |
| BO-4 Consistent execution | Average weekly task completion (BR-04) | 70% | FR-05, FR-12 |
| BO-5 Retention | 90-day retention of new users | 40% | FR-09, FR-11, FR-12, FR-14 |

Secondary metrics: weekly active users, average sessions per user per month, setbacks logged with a lesson, and share of users whose profile improves on the 90-day retake.

## Timeline and phases

*Diagram: Release in three phases, each opened by a gate (release roadmap · 3 phases, 2 gates)*

Phase 1 ships the Must requirements; Phase 2 adds the remaining planning and resilience tools once Gate 1 is passed; Phase 3 adds growth features after Gate 2. Dates are set once the sponsor confirms budget, team and launch date (see open questions).

## Approval and sign-off

Development starts once the sponsor and product manager sign below; later changes go through change control and a new version in the history table.

| Name | Role | Decision | Signature | Date |
| --- | --- | --- | --- | --- |
| \[Name\] | Sponsor / owner |  |  |  |
| \[Name\] | Product manager |  |  |  |
| \[Name\] | Development lead |  |  |  |
| \[Name\] | Content and legal advisor |  |  |  |

### Open questions

- [ ] Who writes the 15 sessions, and what is the final session outline?
- [ ] Should experienced users be able to skip a locked session (R-05)?
- [ ] What is the budget and team size for Phase 1?
- [ ] Will the product mention the book by name? If so, who requests permission from the publisher?
- [ ] What is the target launch date for Phase 1?
