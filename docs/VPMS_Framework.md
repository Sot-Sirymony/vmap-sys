# Vision Mapping Management System — Framework

## 1. What the system is for

The Vision Mapping Management System helps a person turn a vague dream into a plan they can carry out, step by step:

```text
Vision Area → Dream → Goal → Step → Task → Partner/Resource → Schedule → Progress → Review
```

It started as a personal planner and has grown into a coached program with three roles:

| Role | What they do |
|---|---|
| **Participant** | Builds and tracks their own plan |
| **Coach** | Reads, but never changes, the plans of the participants in the cohorts they coach |
| **Admin** | Manages accounts, roles and settings, but never sees anyone's plan data |

Claude AI supports the participant throughout, within a monthly cost cap.

## 2. Core planning features (the main method)

| Feature | What it does |
|---|---|
| **Vision Areas** | Major life or work categories (for example Career, Health, Family), each with a priority and status. Areas can be archived instead of deleted |
| **Dreams** | A desired future outcome under one Vision Area. Each has why it matters, a definition of success, a type (short-term, long-term or lifetime) and a target date. If a dream is vague, the system shows coaching questions. "Moonshot" dreams are supported |
| **Goals, Steps and Tasks** | Each dream breaks into goals, each goal into steps, and each step into tasks. Every task has an owner, due date, priority, status and progress. Progress rolls up from tasks to steps, goals and dreams. A manual progress override is allowed but always clearly marked. A step's target date is optional |
| **Vision Map** | A tree view of the whole plan, with tabs for **Map**, **Timeline**, **Management Report** and **Saved reports**. Several items can be ticked and archived at once |
| **Tasks Board** | Kanban columns for Not Started, In Progress, Waiting, Blocked, Completed and Paused, with filters. Overdue and blocked tasks are highlighted. Tasks can repeat on a schedule and keep a history of status changes |
| **Obstacles (blockers)** | Recorded on the step or task they block; the related goal and dream are worked out from it. The plan assistant analyses blockers and suggests what kind of help is needed |
| **Inner blockers** | The person's own mindset blockers (for example fear or doubt), kept separate from gaps in knowledge, skill, time or money |
| **Partners** | Mentors, experts, advisors, colleagues, sponsors, tools or other resources, linked to any level of the plan. An ideal partner profile suggests the right kind of partner for each gap |
| **Communication Builder** | Writes respectful help-request messages to partners using a fixed structure: audience, purpose, hook, problem, request, benefit to the partner and expected outcome |
| **Reviews** | Daily, weekly, monthly and quarterly reviews of progress, blockers, lessons and next actions. Each dream can have its own review rhythm, with reminders when a review is due |
| **Plan checklist and Build my plan** | A guided checklist showing what is still missing from the plan, with direct links into the plan builder |
| **Daily execution** | The Today page, a daily plan, milestones, habits and gratitude entries |
| **Excel import and export** | Export to a 12-sheet workbook with a dropdown on every fixed-list column. Import links each row to its parent by ID or code. A backup is made first, and the original workbook is never overwritten |

## 3. AI features (Claude)

| Feature | What it does |
|---|---|
| **Dream Coach** | Walks the participant through a ten-stage guided plan. Before anything is saved, the plan is checked against eight accuracy rules. The participant can start without a saved dream. If Claude's reply can't be read, the page says "AI unavailable" instead of failing |
| **Plan Builder and Plan Assistant** | Suggests goals, steps and tasks for the participant to approve or edit, and analyses blockers in the Vision Map |
| **Page assistants** | Help on the Modules, Assessment, Obstacles, Communication and Work Style pages |
| **Streamline review** | A five-step review of the plan: question each item, delete what isn't needed, simplify, speed up, then automate. AI suggestions are saved, changes can be applied in a batch and undone, and a weekly reminder prompts the review |
| **AI controls** | Admin settings, a usage log, a monthly cost cap, a record of the participant's consent, safety alerts, and alerts that tell a coach when a participant may need attention |

Journals are sent to Claude only with the participant's consent.

## 4. Self-knowledge and learning

| Feature | What it does |
|---|---|
| **Assessment** | A self-check of how much each of six common barriers holds the participant back. They take a baseline, then retake it later to see change. It also holds their list of inner blockers |
| **Strengths and Gaps** | Records what the participant is good at and what they still need to build |
| **Work Style** | A profile of how the participant works best |
| **Learning Modules** | Short lessons the participant works through. Admins edit the module content |
| **Journal** | Fear entries and attitude check-ins. A coach sees these only when the participant chooses to share them |
| **Insights** | A searchable store of the lessons the participant has already captured, so they reuse them instead of learning them again |
