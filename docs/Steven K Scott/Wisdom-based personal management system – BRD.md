# Wisdom-based personal management system – BRD

Dec 16, 2026 · @Sirymony Sot

## Document information

This BRD defines what a personal management system must do to help users apply the principles of *The Richest Man Who Ever Lived* (Steven K. Scott, 2006) in daily life. Bracketed fields are placeholders to fill in.

| Field | Value |
| --- | --- |
| Document | Business requirements document (BRD) |
| Product | Wisdom-based personal management system (working name) |
| Version | 1.0 (draft) |
| Author | \[Name\] |
| Approver | \[Sponsor name\] |
| Framework source | *The Richest Man Who Ever Lived* by Steven K. Scott, and the Book of Proverbs |

### Version history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | Dec 16, 2026 | \[Name\] | First draft |

## Executive summary

The system turns daily Proverbs reading into measurable action through a 10-minute daily routine and weekly and monthly reviews.

**Problem.** People who want to live by the book's principles (daily Proverbs study, diligence, vision and character) read scripture in one place, set goals in another and rarely reflect. Nothing links what they read to what they do, so habits fade and progress is invisible.

**Solution.** One web application that guides a five-step daily routine (read, capture, plan, execute, reflect) and stores the results in five modules: verse library, vision board, diligence tracker, character tracker and relationship log. Weekly and monthly reviews score progress and update goals.

**Expected value.** Users build a consistent daily habit, focus effort on the right tasks and see their growth in work, relationships and character over time.

## Business objectives

Five SMART objectives define success for the first release. Targets are proposals to confirm with the sponsor.

| ID | Objective | Target | Measured by | Deadline |
| --- | --- | --- | --- | --- |
| BO-1 | Build a daily habit | 70% of active users complete the daily routine 5+ days a week | Daily entries per user per week | 3 months after launch |
| BO-2 | Focus effort on the right things | Users finish 80% of tasks marked as "right things" | Diligence tracker | 3 months after launch |
| BO-3 | Make reflection a routine | 60% of active users complete 3+ weekly reviews a month | Weekly review records | 3 months after launch |
| BO-4 | Keep users engaged | 40% of new users still active after 90 days | 90-day retention | 6 months after launch |
| BO-5 | Make the routine fast | Median daily routine time of 10 minutes or less | Session timing | At launch |

## Scope

Release 1 is a web app for individual users; team, mobile and social features are deferred.

### In scope

- Daily routine: read, capture, plan, execute, reflect
- Verse library tagged by life area
- Vision board with goals, steps and backup paths per project
- Diligence tracker for tasks
- Character tracker
- Relationship and conflict log
- Weekly and monthly reviews with a summary dashboard
- User accounts, privacy settings and data export

### Out of scope (release 1)

- Native mobile apps (web app must work on mobile browsers)
- Team or company version with shared boards
- Community feed, sharing or social features
- Coaching chat or AI-generated advice
- Payments and subscriptions
- Bible translations other than the one chosen public-domain text

## Stakeholders

Six stakeholder groups shape the requirements; the sponsor approves the BRD.

| Stakeholder | Role | Main interest | Involvement |
| --- | --- | --- | --- |
| Sponsor / owner | Funds the project and approves scope | Adoption and return on investment | Approves BRD and phase gates |
| End users | Individuals building the habit | Simple, fast, private daily use | Interviews, usability tests, beta |
| Product manager | Owns and prioritizes requirements | Clear scope and priorities | Writes and maintains the BRD |
| Design and development team | Designs and builds the system | Clear, testable requirements | Reviews feasibility and estimates |
| QA / testers | Verifies the system | Acceptance criteria for every requirement | Writes test cases from section 9 |
| Content advisor | Reviews scripture and faith content | Accurate, respectful use of scripture | Reviews verse data and wording |

## Current state and future state

Today reading, planning and reflection live in separate places; the system links them in one daily flow.

| Area | Current state | Future state |
| --- | --- | --- |
| Reading | Proverbs read in a paper Bible or app, with no set plan | Today's chapter shown automatically by date |
| Notes | Verses jotted in scattered notebooks or not at all | One verse captured per day, tagged by life area, searchable |
| Goals | Goals kept separately, often vague, with no vision | Each project has a written vision, goals, steps and backup paths |
| Daily work | Busy work and important work treated the same | Each task checked: right thing, quality, finished |
| Character and relationships | No record of how principles were applied | Character practice and conflicts logged with a simple checklist |
| Progress | Invisible; no review habit | Weekly and monthly reviews with scores and trends |

The daily routine at the centre of the future state is: read today's chapter, capture one verse, plan one action and the top 3 tasks, execute with diligence, and reflect in the evening.

## Personas and user stories

Two personas drive release 1; each user story maps to one or more functional requirements in section 8.

### Personas

| Persona | Profile | Goal | Pain point |
| --- | --- | --- | --- |
| Anna, busy professional (35) | Manager, reads on her phone each morning | A 10-minute routine that improves her work and relationships | Forgets what she read by lunchtime |
| Ben, small business owner (48) | Runs a 12-person company | Apply diligence and vision to business projects | Busy all day but unsure the work moves the business forward |

### User stories

| ID | User story | Linked requirements |
| --- | --- | --- |
| US-01 | As a user, I want today's Proverbs chapter shown by date, so that I never have to choose what to read. | FR-01 |
| US-02 | As a user, I want to save one verse and tag it by life area, so that I build my own wisdom library. | FR-02, FR-03 |
| US-03 | As a user, I want to turn my verse into one action for today, so that I apply what I read. | FR-04 |
| US-04 | As a business owner, I want a written vision for each project, so that I know what "done well" looks like. | FR-05 |
| US-05 | As a user, I want to link each task to a goal and rate it, so that I focus on the right things. | FR-06, FR-07 |
| US-06 | As a user, I want to log the character quality I practised, so that I see which ones I neglect. | FR-08 |
| US-07 | As a user, I want a checklist when I log a conflict, so that I handle it the way Proverbs teaches. | FR-09 |
| US-08 | As a user, I want a short evening reflection, so that I close each day's loop. | FR-10 |
| US-09 | As a user, I want a weekly summary of my scores, so that I see whether I am improving. | FR-11 |
| US-10 | As a user, I want my private notes protected, so that I can write honestly. | FR-14, NFR-03 |

## Functional requirements

Sixteen requirements cover the daily routine, five modules, reviews and account features; 9 are Must for release 1. Priority uses MoSCoW (Must, Should, Could, Won't).

| ID | The system shall… | Module | Book principle | Priority |
| --- | --- | --- | --- | --- |
| FR-01 | Show the Proverbs chapter matching today's date (1–31) | Daily routine | Daily Proverbs habit | Must |
| FR-02 | Let the user save one verse as the verse of the day | Verse library | Daily Proverbs habit | Must |
| FR-03 | Let the user tag saved verses by life area (Work, Money, Relationships, Character, Faith) and search the library | Verse library | Apply wisdom to every area | Must |
| FR-04 | Let the user write one action for today based on the verse | Daily routine | Wisdom = truth applied to behaviour | Must |
| FR-05 | Let the user create a project vision with goals, steps and backup paths | Vision board | Vision | Should |
| FR-06 | Let the user add up to 3 top tasks a day and link each to a goal | Diligence tracker | Doing the right things | Must |
| FR-07 | Let the user rate each task: right thing (Y/N), quality (1–5), finished (Y/N) | Diligence tracker | Diligence | Must |
| FR-08 | Let the user log a character quality practised (honesty, kindness, generosity, graciousness), the situation and the result | Character tracker | Qualities of a valued person | Should |
| FR-09 | Let the user log a conflict with a checklist: listened first, answered gently, admitted my part, did good to the other person | Relationship log | Resolve conflict, turn enemies into allies | Should |
| FR-10 | Provide an evening reflection: did I apply today's verse, what happened, one lesson | Daily routine | Daily application | Must |
| FR-11 | Generate a weekly summary: routine streak, diligence %, character count, open conflicts, top verse | Weekly review | Review and adjust | Must |
| FR-12 | Provide a monthly review that shows verse patterns by life area and prompts vision updates | Monthly review | Vision | Should |
| FR-13 | Show a dashboard with streaks and trends over the last 12 weeks | Dashboard | Measure growth | Should |
| FR-14 | Provide user accounts with all entries private by default | Account | Trust and honesty | Must |
| FR-15 | Export the user's data to CSV and PDF | Account | User owns their data | Could |
| FR-16 | Send an optional daily reminder at a time the user chooses | Notifications | Consistency | Could |

## Acceptance criteria

Each Must requirement has Given / When / Then criteria that QA turns into test cases; Should and Could criteria are written before their phase starts.

| Req. | Given | When | Then |
| --- | --- | --- | --- |
| FR-01 | Today is December 16 | The user opens the daily screen | Proverbs 16 is shown in full |
| FR-01 | Today is the 31st of a month | The user opens the daily screen | Proverbs 31 is shown |
| FR-01 | The month has 30 days or fewer | The last day of the month ends | The user is offered the skipped chapters as optional extra reading |
| FR-02 | The user is reading today's chapter | The user selects a verse and taps Save | The verse is stored as today's verse of the day and appears in the library |
| FR-03 | The library holds tagged verses | The user filters by "Work" or searches a word | Only matching verses are listed, newest first |
| FR-04 | Today's verse is saved | The user writes an action and saves | The action appears on today's plan and in the evening reflection |
| FR-06 | The user has 3 tasks today | The user tries to add a fourth top task | The system explains the 3-task limit and offers to replace one |
| FR-07 | A task exists for today | The user rates it right thing = Y, quality = 4, finished = Y | The rating is saved and counted in the weekly diligence % |
| FR-10 | It is evening and today has a verse and action | The user opens the reflection | The verse and action are shown, and the user can answer Yes/No plus a note |
| FR-11 | It is Sunday | The user opens the weekly review | Streak, diligence %, character count, open conflicts and top verse for Monday–Sunday are shown |
| FR-14 | A user is logged in | Another user tries to open their entries by URL | Access is denied and nothing is shown |

## Non-functional requirements

The system must be fast, private and usable in a 10-minute morning session on any device.

| ID | Category | Requirement | Measure |
| --- | --- | --- | --- |
| NFR-01 | Performance | The daily screen loads quickly | Under 2 seconds on a 4G connection |
| NFR-02 | Usability | The full daily routine is quick to complete | Median 10 minutes or less in usability tests |
| NFR-03 | Privacy and security | Personal entries are protected | Private by default; encrypted in transit (TLS 1.2+) and at rest |
| NFR-04 | Availability | The service is reliably available | 99.5% monthly uptime |
| NFR-05 | Accessibility | People with disabilities can use it | WCAG 2.1 AA |
| NFR-06 | Responsiveness | Works on phones, tablets and desktops | Layout supports 360 px width and up |
| NFR-07 | Data protection | Users control their data | Data export and account deletion within 30 days, in line with GDPR where it applies |
| NFR-08 | Scalability | Handles growth without slowing down | Supports 10,000 daily active users in release 1 |
| NFR-09 | Backup | Entries are never lost | Daily backups, kept 30 days |

## Data requirements

Ten entities hold the data; every record belongs to one user, and each daily entry ties a verse to that day's action, tasks and reflection.

| Entity | Key fields | Related to |
| --- | --- | --- |
| User | ID, name, email, time zone, reminder time, privacy settings | Owns all other records |
| DailyEntry | Date, chapter number, action, reflection (applied Y/N, note, lesson) | One Verse, many Tasks |
| Verse | Chapter, verse number, text, translation, life area, my own words | Many DailyEntries; one LifeArea |
| LifeArea | Name (Work, Money, Relationships, Character, Faith) | Many Verses |
| Vision | Project name, vision statement, deadline, status | Many Goals |
| Goal | Description, target date, backup path | One Vision; many Tasks |
| Task | Title, date, right thing (Y/N), quality (1–5), finished (Y/N) | One Goal; one DailyEntry |
| CharacterLog | Date, quality, situation, result | One User |
| RelationshipLog | Person (first name or label), issue, four checklist answers, outcome, open/closed | One User |
| Review | Type (weekly/monthly), period, scores, focus for next period | Summarises all of the above |

The Proverbs text comes from one public-domain translation (see section 13) and is stored as read-only reference data, not user data.

## Business rules

Eight rules govern how the system calculates chapters, scores and review periods.

| ID | Rule |
| --- | --- |
| BR-01 | The chapter shown equals the day of the month in the user's time zone. |
| BR-02 | Each daily entry has exactly one verse of the day; the user may save more verses to the library. |
| BR-03 | A user may set at most 3 top tasks per day. |
| BR-04 | Diligence % = tasks marked right thing AND finished ÷ all tasks marked right thing, per week. |
| BR-05 | A day counts toward the streak only when read, capture, plan and reflect are all completed. |
| BR-06 | The weekly review covers Monday to Sunday and unlocks on Sunday. |
| BR-07 | The monthly review covers the calendar month and unlocks on its last day. |
| BR-08 | A relationship log entry stays open until the user marks it resolved; open entries appear in every weekly review. |

## Assumptions, constraints and dependencies

The biggest constraint is content rights: scripture must come from a public-domain or licensed translation, and the book's text and name must not be used without permission.

### Assumptions

- Users will spend about 10 minutes a day on the routine.
- Users have internet access on a phone or computer.
- Release 1 launches in English only.
- Users are adults managing their own personal data.

### Constraints

- **Scripture text:** use a public-domain translation such as the King James Version (KJV) or the World English Bible (WEB), or license a modern translation. Many modern translations are copyrighted.
- **Book content:** the product follows the book's general principles in original wording. It must not copy the book's text, and must not use the book's title or the author's name in product branding without written permission.
- **Legal review:** a lawyer confirms the content approach before any public or paid launch.
- **Budget and team size:** \[to be confirmed by the sponsor\].

### Dependencies

- A source file or API for the chosen public-domain Bible text
- Hosting and database platform
- Email or push notification service for reminders (FR-16)
- Content advisor availability for scripture review

## Risks and mitigations

Habit drop-off and content rights are the two high-impact risks; both have mitigations built into the requirements.

| ID | Risk | Impact | Likelihood | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- |
| R-01 | Users stop the routine after 2–3 weeks | High | High | 10-minute routine, streaks, optional reminders, weekly review | Product manager |
| R-02 | Copyright or trademark issues with scripture or book content | High | Medium | Public-domain translation, original wording, legal review before launch | Sponsor |
| R-03 | Breach of private reflections or relationship notes | High | Low | Encryption, private by default, security testing | Development lead |
| R-04 | Scope creep from Should and Could features | Medium | Medium | MoSCoW priorities, phase gates, change control | Product manager |
| R-05 | Users find the routine too faith-specific or too generic | Medium | Medium | Persona testing with both target groups during beta | Product manager |
| R-06 | Scripture text or verse data contains errors | Medium | Low | Content advisor review of the verse data before launch | Content advisor |

## Success metrics and traceability

Each business objective has one KPI and traces to the requirements that deliver it, so every requirement has a reason to exist.

| Objective | KPI | Target | Delivered by |
| --- | --- | --- | --- |
| BO-1 Daily habit | % of active users with 5+ completed days a week | 70% | FR-01, FR-02, FR-04, FR-10, FR-16 |
| BO-2 Right things | Weekly diligence % (BR-04) | 80% | FR-05, FR-06, FR-07 |
| BO-3 Reflection | % of active users with 3+ weekly reviews a month | 60% | FR-11, FR-12, FR-13 |
| BO-4 Engagement | 90-day retention of new users | 40% | FR-13, FR-14, FR-16 |
| BO-5 Speed | Median daily routine time | 10 minutes or less | NFR-01, NFR-02 |

Secondary metrics to track from launch: daily and monthly active users, average streak length, verses saved per user per month, and share of relationship log entries resolved.

## Timeline and phases

*Diagram: Release in three phases, each opened by a gate (release roadmap · 3 phases, 2 gates)*

Phase 1 ships the Must requirements; Phase 2 completes the five modules once Gate 1 is passed; Phase 3 adds growth features after Gate 2. Dates are set once the sponsor confirms budget, team and launch date (see open questions).

## Approval and sign-off

Development starts once the sponsor and product manager sign below; later changes go through change control and a new version in the history table.

| Name | Role | Decision | Signature | Date |
| --- | --- | --- | --- | --- |
| \[Name\] | Sponsor / owner |  |  |  |
| \[Name\] | Product manager |  |  |  |
| \[Name\] | Development lead |  |  |  |
| \[Name\] | Content advisor |  |  |  |

### Open questions

- [ ] Which public-domain translation will be used: KJV or WEB?
- [ ] What is the budget and team size for Phase 1?
- [ ] Will the product mention the book by name? If so, who requests permission?
- [ ] What is the target launch date for Phase 1?
