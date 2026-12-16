# Usability test – Build my plan, step 3: Goals (V58)

FR-58-20. Five people, **before** (step 3 as left by BRD 57) and **after** (V58). One moderator, one note taker and a
goal reviewer who rates each goal's measure as checkable or not (KPI-01). About 25 minutes per session, on a laptop,
with task 4 also on a phone (360–400 px). Think aloud. No help unless a participant is stuck for 2 minutes.

> **Before round:** V58 is already built in the code. Run the before round on a build of commit `7cbcaf2` (V57), on a
> test server or locally, with the same data. Do not run it on V58 screens.

## 1. Participants

- Five people with a dream they want to plan; at least two who read Khmer first; at least one keyboard or screen
  reader user, if available. None who built or tested Build my plan.

## 2. Test data

Account **Planner**, reset before each session. Dream **D-030 Run a 10 km race**: success "Run a 10 km race without
walking", target date 1 Jun 2027, inner blockers looked at. Account **Planner-NoAI** with AI off and the same dream.

## 3. Tasks

| # | Task (read to the participant) | Success | Measures |
| --- | --- | --- | --- |
| 1 | On **Planner-NoAI**: "Write two goals for this dream." | Two goals with a title, measure and date | Reviewer rating (KPI-01), time |
| 2 | "Get suggestions, and tell me why one of them was suggested." | Suggestions shown; reason said (KPI-02) | Time |
| 3 | "Make the suggestions smaller, but keep the one you like best." | One kept, the others changed | Errors |
| 4 | "One goal is dated after your dream. Fix it." | Date inside the dream, or dream moved knowingly | Taps |
| 5 | "Check your goals would make the dream true, and add what is missing." | Coverage answered; a goal added for the gap (KPI-03) | Time |

After each task: "How did this feel?" from 1 to 5. Time to three approved goals with suggestions (KPI-04).

## 4. After the tasks

System Usability Scale for step 3 (KPI-06). "What does Stretch mean?" "What does Keep do?"

## 5. Report

One table per round: success, time, taps, feel score, SUS, reviewer ratings, quotes; each problem with severity 1–4
and the fix proposed.
