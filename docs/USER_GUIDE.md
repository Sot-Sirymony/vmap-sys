# User Guide

## Start

1. Run the backend.
2. Run the frontend.
3. Register a new account or sign in with the demo account.

Demo account:

```text
demo.vision.mapping@example.com
Password123
```

## Dashboard (V25)

Since V102 the Dashboard is shorter: see [A shorter Dashboard (V102)](#a-shorter-dashboard-v102). The parts below are all still there,
most of them inside a topic; the chart **Progress trend** is gone.

The Dashboard is the first page after you sign in. It answers two questions at a glance, *what should I do next* and
*how am I doing*, and reads in three parts from top to bottom. A preview of the design is in
[design/v25-dashboard-preview.html](design/v25-dashboard-preview.html).

**Today**

- **Next up** lists up to five open tasks: overdue first, then tasks due today, then the rest by priority and due
  date. A late task shows how many days late it is. A Blocked or Waiting task shows its status and the reason you
  gave. Tick the circle to mark a task done. A Blocked task may first need a note saying what changed; the
  message tells you if so.
- **Overall progress** is the ring: the average progress across your plan, how much it moved over the last 12
  weeks, and how many areas, dreams, goals and open tasks you have.
- **Due this month**, **Overdue Tasks** and **Blocked Tasks** each open the Tasks board filtered to exactly those
  tasks. When nothing is overdue or blocked, the figure says **All clear**.

**Plan health**

- **Vision Area progress** lists your areas with the lowest progress first, so the top row is the one that needs
  attention. Click an area to see its dreams.
- **Goals and tasks by status** shows one bar for goals and one for tasks, with Completed on the right, so the bar
  fills towards green as you finish things. Paused is striped. Under the bars: how many dreams each area holds.

**Insights**

- The attention panel lists places your plan is stuck, such as blocked tasks with no partner.
- **Progress trend** shows the last 12 weeks.
- The tabs show **Obstacles** (open obstacles by type, largest first), **Partners** (where your partners are, from
  first contact to done) and **Reviews** (how many weeks in a row you have reviewed, and a 12-week calendar).
- Your energy budget, gratitude, progress metrics and reminder cards sit at the bottom.

Every chart has **View as table**, which shows the same numbers as a table (useful with a screen reader). Use **Vision
Area** and **Period** at the top to narrow the page; the address keeps your choice, so you can bookmark it.

When you finish a goal, the next time you open the Dashboard it celebrates once, with a short burst of confetti and a
message. With **Reduce motion** on (Appearance, or your device's setting), nothing on the Dashboard moves: numbers
appear at once and there is no confetti.

On a phone, the page is ordered by what you most need: your progress, then Next up, then the three figures. The trend
and the status bars open from **Show …** buttons.

**Colours mean the same everywhere (V25).**

| Colour and icon | Means |
| --- | --- |
| Blue, dot in a circle | In progress, active, contacted |
| Indigo, hourglass | Waiting on someone |
| Orange, crossed octagon | Blocked (a task that cannot move) |
| Berry, exclamation | An open obstacle or issue |
| Red, slashed circle | Declined |
| Green, tick | Completed, resolved |
| Grey, empty circle | Not started |
| Dark slate, pause | Paused or archived |

Every status also has its word, so you never need to rely on colour alone.

## Today: your day in five minutes (V52)

**Today** (in the sidebar under **More tools**) is the page for the day. It always reads in the same order:

1. **The day in numbers.** Under the date: "4 to do · 2 late · 3 done" and a thin bar for how much of today is done.
   Tap a number to jump to that group. On a phone the line stays at the top while you scroll. **Tomorrow** shows what
   is due tomorrow; after 17:00 there is also **Close the day**.
2. **Notices.** One line each, most important first: a new comment from your coach (**Read**), your weekly review
   (**Start review**), steps that keep slipping (**Get ideas**), steps with no date (**Set dates**). Three show; the
   rest wait behind "{n} more". **Hide for today** hides a notice on this device until tomorrow.
3. **Your day.** **Late** (oldest first), **Due today** (most important first) and **Done today** (folded; tap it to
   open). A late item says "3 days late", or "Late since 1 Dec" after a week. When more than five items are late,
   a link to **Move dates** on the Timeline helps you move the ones that can wait.
   - **Tick** an item to finish it. It moves to Done today at once and "Done: {title}" offers **Undo** for 10
     seconds; Undo puts back its earlier status and progress. If the app cannot finish it (for example a complex step
     with no tasks), the item goes back and the reason shows under it with **Try again**.
   - **The title** opens the item's details on the right.
   - **⋯** (a sheet from the bottom on a phone): **Start**, **Move to tomorrow**, **Move to next week** (next Monday),
     **Move to… pick a date** (each with Undo), **I'm blocked** and **Open details**.
   - **I'm blocked** asks what is missing (knowledge, skill, time, money, decision, partner or motivation) and why.
     The item is saved as Blocked with your reason, an obstacle is recorded, and **Get help** opens with that kind
     already chosen.
   - **Help me choose** (when AI is on) asks how much time you have and suggests the best next item; a suggestion
     opens that item.
   - Nothing due? Today shows the next item due and **Start it early**, or a link to your plan. No dream yet? See [The first minutes](#the-first-minutes-v99).
4. **Also today.** Follow-ups due in the next three days and the reminders you asked Streamline for, each with
   **Done**.
5. **Check-in.** How your attitude is today: 1 Low, 2 Flat, 3 Steady, 4 Good, 5 Great. A tap saves it. The note saves
   when you leave the box, even without a score, and says **Saved**.
6. **Habits.** Up to three. Tick (a large target), your streak and the last seven days as dots. **⋯ → Archive** asks
   first, keeps the history and offers Undo.
7. **Close the day.** Five short questions (what you completed, what moved forward, what is delayed, what is blocked,
   the next action tomorrow), already drafted from your day. Change anything and save: it becomes today's Daily
   review on **Reviews**, the block says **Day closed** with **Edit**, and **Tomorrow** opens.

Left open overnight, Today notices the new date when you come back, says "It is a new day." and loads it.

Note: steps finished before V52 do not appear under Done today (the app started recording when a step is finished
with V52).

## Today, part two: plan the day and see what is in motion (V55)

V55 adds to Today. Everything above still works the same way.

- **Plan my day.** On your first visit of the day, Your day shows "Plan your day · 1 minute" with **Plan my day** and
  **Not today** (hides it until tomorrow). Plan my day has three parts: your day at a glance, **Pick up to 3** (late
  items first, then by priority; yesterday's unfinished focus items are already ticked, untick any you like) and
  **Does it fit?** (the hours of your picks against your hours a day). **Start my day** saves your Focus. On a phone
  each part has its own screen with **Next**.
- **Focus.** Your picks show first, in your order, with "{n} of {m} done" and **Change**. Each shows "For {dream}:
  {why it matters}". When all are done: "Focus done. Anything else is a bonus." Focus never changes an item's
  priority, status or dates. An item you move to another day leaves the Focus.
- **Each item shows once**, in the first group that fits: Focus, **Stuck** (blocked, due within a week or late, with
  the reason, "2 helpers · 1 asked", **Get help** and **Unblock** with Undo), **Waiting on others** (with the next
  action, "Follow up {date}", **Follow up** and **Still waiting → Move**), Late, Due today, **In progress** (folded;
  start date and %) and **Coming up** (folded; due in the next 7 days, with **Start early** and Undo). Stuck and
  waiting items are not counted as to do; the summary adds "· {n} stuck · {n} waiting".
- **The day's load.** "About 7 h planned today · you have about 3 h a day" counts the estimated hours of Focus, Late
  and Due today against your hours a week ÷ 5. Items without an estimate are counted, not guessed. Over your hours:
  **Move some** lists the other items lowest priority first, each with **Tomorrow** and **Next week** (with Undo). No
  hours a week yet? **Set hours a week** right there.
- **Add to today** (in the Your day header): a title, the step it belongs to (your recent steps first, then search),
  hours if you know them, and **Add to my focus**. It creates a task due today, owned by you, priority Medium. On a
  phone it opens from the bottom.
- **This week.** Monday to Sunday: what you finished each day and a mark on days you closed. Tap a past day to see
  its list. No streaks, no red.
- **Customise Today** (⋯ next to the page title): show or hide the why line, Also today, Check-in, Habits and This
  week, and turn on **Start on Today** to open Today first after you sign in (the Dashboard stays in the sidebar).
  Your choices follow you to every device. A hidden block keeps its data.

## Today as a dashboard (V131)

V131 rearranges Today. Everything described above still works; where the order above differs, this section is right.

- **At the top:** the date, **Customise Today** (⋯), **Tomorrow** (and **Close the day** after 17:00), and five numbers: **to do**, **late**, **done today**, **stuck** and **waiting**. Press one to see only that group. Press it again, or **Show all groups**, to see everything. A number that is 0 says "Nothing here."
- **On a wide screen** your day is on the left. The Daily Log, Reminders, Check-in, Habits and This week are on the right. **Close the day** is across the bottom.
- **On a narrow screen or a phone** there is one column: Focus, your next dream step, the reminders line, the other groups, then check-in, habits, the week and Close the day.
- **Groups** open and fold when you press their heading. Today remembers this on the device until the date changes.
- **In the Modern style** Today has its own colours and the Inter font. If you choose your own accent, background, font or High contrast in Appearance, your choice is used.

## Create a Vision Map

1. Open `Vision Areas`.
2. Create a major area such as Career Development.
3. Open `Dreams`.
4. Create a dream under the Vision Area.
5. Open `Goals`.
6. Create goals under the dream.
7. Open `Steps`.
8. Create ordered steps under each goal.
9. Open `Tasks`.
10. Create executable tasks under steps.

### Build my plan (guided)

Instead of the pages above, you can build the plan for one dream in a single guide:

1. Open the dream and choose **Build my plan**.
2. Work through the seven steps: **Your dream**, **Inner blockers**, **Goals**, **Steps**, **Tasks**, **When**, and
   **Check and add**. The line under the steps says where you are, for example "Stage 3 of 7 · Goals · 1 to fix". Each stage shows
   Done, To do, or how many things need fixing. On a phone the stages are numbered dots; tap one to go there.
   Go back with **Back** or by choosing a stage.
3. **Your dream** is one card with five parts: **What you want**, **Why it matters**, **What success looks like**,
   **When** and **Priority**, under a line with the vision area, the dream type and the priority (tap one to change
   it). Each part says **Clear**, **Could be clearer** or **Missing**, and an unclear part shows one hint with an
   example. The line at the top counts the clear parts, for example "2 of 4 parts clear". What counts as clear:
   - What you want: at least three words, and more than a general word like "happy" or "better".
   - Why it matters: at least eight words.
   - What success looks like: a number, a date, or a test such as "without", "every", "at least", "pass" or "finish".
   - When: a date after today. Under it you see how far away it is, or "That date has passed."
   In Khmer, about four Khmer letters count as one word.

   Tap a part (or press Enter on it) to type. It saves when you leave the field, or on Enter for one-line parts, and
   shows **Saved** with **Undo** for 10 seconds. Pressing **Next** or **Back** while typing saves first. If a save
   fails, your text stays with **Try again**.

   With AI on, **Help me make it clearer** asks up to three short questions (it uses your AI allowance). Each question
   shows under the part it is about. **Use as {part}** is ticked when that part is missing or unclear, so your answer
   fills it in one tap, with Undo. Answers are also kept in **Your notes for the plan**, where you can **Edit** or
   **Remove** them; they shape your goal suggestions. **That's enough questions** stops at any time. **Say it in one
   sentence** restates your dream from your own words; your title changes only if you choose **Use as my dream title**.
   Without AI (or when this draft's AI requests are used up), each unclear part offers **Answer a question**.

   The card ends with one line. When all four parts are clear: "Your dream is clear. Next: goals." Otherwise you can
   **Keep improving** or **Plan anyway**; the stage then shows **Done (planned anyway)**. Nothing ever stops you moving
   on, and Check and add lists the same unclear parts as things worth a look. When you are done, **Next** opens **Inner blockers**.

   **Inner blockers** (step 2) asks "What might hold you back inside?" It takes about two minutes and is private: your
   coach sees it only if you share your journals, it is never in your plan PDF and never sent to AI.
   - With no check, or one older than three months, the six statements of the chain check are right there. Rate each
     from 1 (not like me) to 5 (very like me) and choose **See my result**. This is the same check the Assessment page
     shows. **Not now** puts it aside.
   - The result names at most two things that may slow this dream (scores of 3 or less, lowest first), each with a kind
     title such as "Holding back in case it fails", the line "You rated '…' 2 of 5." and one practice that names your
     dream. The others fold under **Your other results**. When nothing is low: "Nothing stands out right now. Good."
   - **This is me** saves that chain as your blocker for this dream, with its practice (**Edit** and **Undo** show).
     **Not really** sets it aside.
   - **For this dream** lists your blockers for this dream and for all your dreams. **Add my own** asks only "What holds
     you back?" and "One small practice"; **More** shows the rest. **Make it a daily habit** adds the practice to
     Today's habits in one tap, with **Undo**. **Manage all inner blockers** opens the full list in a new tab.
   - **More about the six chains** opens the Assessment page in a new tab; after you save a check there, **Back to your
     plan** returns here.
   - At the bottom, **Continue to goals** records that you looked at this; **Skip for now** moves on and the step shows
     **Skipped** (Check and add reminds you once). When you come back with a recent check and nothing new, the step
     says "You looked at this on {date}. Nothing changed?" with **Continue** or **Look again**.
4. Goals and steps already in your plan are folded under **Already in your plan**. You only add what is missing.

   **Goals** (step 3) keeps your dream in view at the top ("Done when: …", "By …"); on a phone tap **Show the dream**.
   A line counts your goals ("3 goals · 2 to 5 usually work best") and warns past five new ones. Each goal is numbered
   ("Goal 2"); **Move up** and **Move down** set the order, and that order is kept when the plan is added (the vision
   map and the plan checklist show it).
   - **Goal** is a result, not an activity. **How you'll know it's done** should hold a number, a date or a test
     someone could check; otherwise it says "Could be clearer" with an example. **By when** shows the latest date your
     dream allows; a later date says "This is after your dream's date." with **Use {date}** or **Move the dream to
     {date}**.
   - A suggested goal shows **Why this goal** (the AI's reason) and, under **More**, its description. A stretch goal
     has a **Stretch** chip. **Keep** (then **Kept**) stops refining from changing a suggestion; edited ones are never
     changed either. **Change suggestions** offers Fewer, More, Smaller or Bolder goals, Sooner or Later dates, says how
     many suggestions will change, and takes an optional note. While suggestions load you see placeholders and
     **Cancel** (a cancelled request still counts).
   - Under the goals: "If all {n} goals are done, will this be true: '…'?" Answer **Yes** or **Not yet**. With Not yet,
     write what is still missing; it is sent with your next goal suggestions, and **Suggest a goal for this** asks at
     once. It never stops you.
   - Removing a goal says what went with it (its new steps) and offers **Undo** for 10 seconds. Goals already in your
     plan show their measure, date, status and step count, with **Add steps**. After you approve, edit or remove a
     suggestion, **Rate these suggestions** asks once.
5. With AI consent, **Suggest goals**, **Suggest steps** and **Suggest tasks** add suggestions waiting for you. Each
   one has **Approve**, **Edit** and **Remove**. Once approved it folds to one line. After the last suggestion,
   **Approve all** asks once and approves them all as they are. Without AI, use **Add a goal**, **Add a step** and
   **Add a task** with the questions shown at each stage. **Refine**, **Another option** and the lock work as before.
6. Steps and Tasks show one goal at a time. The switcher at the top says "Goal 1 of 4" and marks the goals with
   something to fix. **Next goal** moves on.
7. A step asks only for its title, owner, an optional date and **Needs several tasks**. **More details** holds
   priority, hours and **Starts after** (any other step of the goal; steps that wait for each other are marked).
   Each step ends with **Does this step have everything it needs?** Choose **Something is missing** to add a gap:
   what kind, what exactly, could it stop the step, and who or what can help. See "Gaps and helpers in Build my plan
   (V76)" at the end of this guide.
8. **When** puts a date on every item, checks the plan against your weeks, and sets when you look back. See "When (V76)"
   at the end of this guide.
9. Problems show only once you reach their stage. **{count} to fix** opens **Things to fix**. Choose **Show me** to go
   straight to the field.
10. Your draft saves as you work: the line says "Saving…", "Saved 10:42" or "Not saved." with **Try again**. If a save is
   still pending, leaving the page asks first. Leave and come back on any device within 90 days and it is still there (V113).
   **⋯ → Discard draft** says exactly what will be removed and never touches your saved plan.
11. **Check and add** says what will be created and changed, and lists what to look at before you add. See "Check and add
   (V76)" at the end of this guide. Everything is added together, or nothing is.
12. **Plan added** shows what was added, **Undo** (for 7 days), and next steps: see it on the vision map, open the plan
   checklist, write to new contacts, or **Build more**, which starts an empty draft at Goals.
13. One plan session can use up to 15 AI requests (an admin can change this). The number left is in the tooltip on the
   progress line. After that the guide carries on with the questions at each stage.

After adding dreams from **Suggest dreams**, choose **Build my plan for ...** to go straight into the guide for that dream.

### Plan assistant

On the **Plan** page and in **Build my plan**, the round button at the bottom right opens the plan assistant
instead of the Dream Coach. Each section also has a **Help with this section** button (in Build my plan, **Ask the assistant**).

- The panel says what it is helping with, what the section needs, why it matters, questions to think about, and
  what the plan check found in that section. This part works even when AI is off.
- In Build my plan it follows you from stage to stage. Tick **Keep this topic when I move to another section** to stay on one.
- With AI consent, pick one of three ready questions or type your own. The assistant sees only that section of your plan.
- **Suggest changes** gives small change cards, such as a clearer title, a missing step or a likely risk. Edit a card
  if you like, then choose **Apply to draft** (Build my plan) or **Save to my plan** (Plan page), or **Dismiss** it.
  Nothing changes unless you choose it.

### Working in the Tree (V47)

Open a dream on the **Vision Map** to see its **Tree**: the dream, its goals, their steps and their tasks.

- **Toolbar.** It stays at the top while you scroll.
  - **Find in plan** looks for a title or a code (such as T-014). Matching rows stay with their parents; the rest
    fold away. **Enter** goes to the next match, **Shift+Enter** to the previous one, **Esc** clears it and brings
    the Tree back as it was.
  - **Needs attention** shows only late or blocked work, **Due this week** what is due by Sunday.
  - **Filters** holds Vision Area, Priority, Status and **Show archived**. When nothing matches, **Clear filters** turns
    them all off.
  - **View** holds everything about how the plan is shown: **Hide completed**, **Select**, **Fold**, **Show assistant**,
    **Show dream panel** and **Tree help**. What is on shows as a small chip below; press the chip to turn it off.
  - **Fold** opens or closes every branch at once: **Expand all**, **Collapse all**, **Goals only**, **Down to steps**.
    The first time you open a dream with more than 15 tasks, its tasks are closed: each step says how many it has and how
    many are late or blocked. What you open stays open.
  - **Select** shows a tick box on every row, to archive, restore or delete several rows at once. **Done** leaves
    Select and clears the ticks. Without Select, a row's tick box shows when you point at the row or move to it with
    the keyboard.
  - **Tree help** (or **?** on a row) lists the keys and what the progress colours mean.
- **What needs you.** The dream row sums up the plan, for example "4 late · 2 blocked · 6 due this week"; choose a
  part to show just those. Late and blocked tasks say **Late** or **Blocked**, and their steps and goals say how many
  sit under them ("2 late").
- **Adding.** Each goal ends with **+ Add step**, each step with **+ Add task**, the dream with **+ Add goal** (or
  press **N** on a row). The add row keeps the owner you used last in this dream. Paste a list (one item per line,
  bullets and numbers are removed) and choose **Add 5** to add them all in order with the same owner and date. A task
  with no date of its own takes its step's, goal's or dream's date; when none has one, you are asked for a date first.
- **Changing.** Change a status, rename a row (**Enter**, or **Rename** in ⋮) or type a progress right on the row:
  **Saved** shows beside it for a moment. If a change fails, the row says why and offers **Try again**.
- **Editing.** **Edit** on a goal, step or task opens its record details at the side (see *Record details*), with
  every field. The dream keeps its own form.
- **Dream panel.** On a wide screen the dream's commitment, sharing and Build my plan sit in a panel to the right of
  the Tree. The panel is hidden at first: **Show dream panel** opens it, and it stays open for that dream in this browser
  until you turn it off. On smaller screens these parts come after the Tree.
- **Keys.** ↑ ↓ move · → ← open or close · **Enter** rename · **N** add · **/** or **Ctrl/⌘+F** find · **\*** open all
  under the row · **-** close all · **S** Select.
- **Phone.** Each row is one line (title, status, progress); owner, date and Late or Blocked go on a second line when
  there are any. The toolbar keeps Find and puts the rest under **Filters** and **⋯**.

The Tree remembers its folds, quick filters and Select for each dream, in this browser.

## Strengths and Gaps

Take an honest look at what you bring and what you lack for one dream. You are not trying
to fix every weakness.

1. Open `Strengths and Gaps` (under Plan). Your top-ranked dream is chosen first. The dream
   picker shows only when you have more than one dream.
2. Choose **Strength** or **Gap**, type one line and press **Enter** or **Add**. The box clears
   so you can add the next one. A new item matters a lot to the dream.
3. The line at the top says what is left, for example
   `3 strengths · 2 gaps · 1 gap needs a plan · 1 needs an example`, or `Complete`.
4. An item without a real example shows *No example yet*. Use **Add an example** (or the pencil)
   to write one, untick *Matters a lot to this dream*, or type what someone else said. If you do
   not agree with them, the item is marked *Outside view differs*.
5. For each gap under **What I lack**, use **Cover it** and choose one way:
   - Ask someone to help: only their name is needed; they are added to your Partners.
   - Hand it off or automate: adds a row to the Multiply Your Effort module.
   - Get a resource: adds a row to the Close Your Resource Gaps module.
   - Learn it myself: adds a learning step to the dream's first goal, due in 30 days (both can
     be changed). At most 2 at a time.
   - Accept it: write one line on why it does not matter enough.
6. Items that matter less are folded under **Recorded only**. The skill and resource gaps of
   each goal are folded under **Gaps by goal** on the same page.
7. Your items are saved as you add them. **Save a snapshot to compare later** keeps today's
   list; after about 12 weeks, save another to see what changed. When you remove a gap, you
   choose whether to keep what it added.

The profile appears on the Plan page after the dream statement and in the plan PDF. It
never stops the plan from being ready. Suggestions from Work Style are added in one click;
add an example to them when you can.

## Manage Tasks

The Tasks page shows a board with these columns:
- Not Started
- In Progress
- Waiting
- Blocked
- Completed
- Paused

Use the status select on a task card to move it between columns.

If a task is blocked, enter a blocker reason.

## Page assistant and helpers (V15)

The **Modules**, module, **Assessment**, **Obstacles**, **Communication** and **Work Style** pages have a page assistant.
Use the **Help** button at the top of the page, or a **Help with this** button next to a part of the page (a question,
a form, a message field, a row, a partner). The round button at the bottom right opens the same panel; on these pages it
takes the place of the Dream Coach.

- The panel says what it is helping with, what that part needs, questions to think about, and any problems the
  program's own checks found. This works even when AI is off, over budget or not consented.
- With AI on, ask one of three ready questions or type your own. The assistant sees what you have typed but not saved.
- **Suggest changes** gives change cards. A card only fills the form; nothing is saved until you press the page's own
  **Save**. **Dismiss** drops it.
- On the Assessment and Work Style pages, the assistant never suggests a score or picks a quiz answer for you.

**Obstacles.** In the obstacle form: **Who could help** and **Match my partners** (your own partners who fit), **Draft a
message to them** for the required partner, and with AI: **Suggest type and severity**, **Find the root cause** (up to
three "why" questions you answer in place), **What could I try?** and **Turn this into a task** (opens the task form,
filled, owned by you, dated within the step). On the conflict worksheet and criticism mining, **Help me think this
through** separates the useful point from the emotion; your private reaction is sent only if you tick it, for that one
request. Above the list: **Blocked tasks without an obstacle** (**Make this an obstacle**) and **Which obstacle should I
tackle first?**

**Communication.** **Help with this** on any field explains what it is for, with an example. In the message form:
**Check my message**, **Rebuild message**, and for a sent or replied message **Draft a follow-up** or **Thank and report
back** (both open a new message to the same partner). With AI: fill the empty fields from one sentence, change the tone
or language, **Prepare for objections**, **Practise this ask**, **Adapt to this partner** (uses the partner's work style
and motivator, never their contact details), **Read a reply** (paste a reply; it is never saved) and, after a reply
agreeing to meet, **Prepare for the meeting**. Above the list: **Messages to follow up** and **Which message should I send
first?**

**Modules.** **Which module should I do next?** and **How far have I come?** on the list. On a module: **Explain this
module**, answer boxes under the **Help me start** questions (used by **Draft my answer**), **Refine the draft** (rows you
changed are kept), **Check before I save**, and for modules done on another page, what to do there and whether it is done.

**Assessment.** **What does this mean?** under each statement, **What should I practise this week?** (one practice per
barrier scored 3 or less, with **Do it now** and **Add as a habit**), a reminder to retake 4 weeks after your last take
once you finish a module, and **What changed since last time?**

**Work Style.** **What does my result mean?**, **Put my style to work**, **Balance my partners** (with **Estimate their
style** for partners with none, **Working with them** and **Adapt my message**), and the switch **Let AI helpers use my
work style** (off until you turn it on; when on, only your main and second style are used).

Admins turn the page assistant and helpers off per page on **AI settings**, or for one cohort on **Cohorts**. A page that
is off still shows the program's own help. The admin **AI settings** page also shows **Page assistant quality**: requests,
cost, ratings, and how many suggestions were applied, edited or dismissed, per feature.


## Streamline a goal or step (V27)

Plans tend to grow: goals gain steps, steps gain tasks. A **Streamline review**
helps you trim a goal (its steps and tasks) or a single step (its tasks) before
you try to go faster. Open it from **Streamline** in the menu of any goal or
step (on the Goals and Steps pages or in the Vision Map), or from a suggestion
card on the Streamline page or the Dashboard. After a review, the goal or step
shows a chip such as "Streamlined 12 Nov: −5 steps"; click it to see the review.

The review has five stages, and they open in order. If a stage doesn't apply,
choose **Not needed…** and say why in a sentence.

1. **Question.** For each step and task, say who asked for it, why it is needed,
   and whether it is really needed. To answer many at once, tick them (or
   **Select its tasks** on a step) and use **Apply to selected**. If you're not
   sure who asked for something, that is the first thing to question.
2. **Delete.** Cut whatever you can. **Delete** archives the item straight away
   (a step takes its tasks with it) and shows **Undo**. **Merge into** moves one
   item into another of the same kind. Everything you cut is listed with a
   **Restore** button.
3. **Simplify.** Shrink the scope, lower the estimate, give work one owner, or
   mark a complex step simple. The before-and-now numbers update as you go.
4. **Speed up.** See how many days tasks take from start to done, and how long
   they sat Waiting or Blocked. Pick ways to speed up each item and set a target.
5. **Automate.** Let the app create a routine task again daily, weekly or
   monthly (the next one appears once the current one is due), use your email
   reminders, or note that someone else will do it. Repeating tasks are listed
   on the Streamline page, where you can change how often they come back, or
   stop and restart them; tasks already made stay.

**AI suggestions** can help at each stage. They only suggest: nothing changes
until you choose **Apply**. They need your AI consent and stop for the day or
month when the AI limits are reached; the review works fully without them.

When you finish, the **summary** shows what you cut, what you brought back (as
a count), how much simpler the plan is, and how fast tasks now finish. If you
cut things but brought nothing back, it suggests you may be able to cut more next
time. Items cut in a review can be restored for 90 days and still count as
brought back. Your coach can read your reviews but not change them.

Days from start to done are measured from the first time a task moves to
In progress, so tasks you finished before this release don't have a figure.

*Background: this order follows a five-step method popularised by Elon Musk for
engineering and manufacturing — question the requirement, delete, simplify,
speed up, and only then automate.*

### Faster Streamline AI (V32)

- **Suggestions are kept.** When you come back to a stage, the last suggestions show at once, marked "Suggested on"
  with the date, without asking the AI again. They can still be applied when AI is off. A card disappears once you
  act on it or choose **Dismiss**. **Suggest again** always asks for fresh ones.
- **Apply selected / Apply all, then Undo.** Applying several cards at once can be undone in one click, until you
  finish the stage and for up to 24 hours. **Recent changes** on the stage lists what you applied, each batch with its
  own **Undo**. Anything you changed by hand afterwards is left as it is, and named.
- **Draft all stages.** One request drafts this stage and every later one. You can read the later stages' drafts
  under **Drafts for later stages**, but you apply them only when you reach each stage, as always. Cards about items
  you cut in an earlier stage are left out. It needs at least US$0.50 left in this month's AI budget.
- **Remind me really reminds.** In stage 5, choose how often (every day, every week on a weekday, or every month on
  a day). On those days the item appears under **Reminders** on your Today page, and in your daily reminder email if
  reminders are on. It stops once the item is completed or archived.
- **"Taking twice as long as before".** The Streamline page also suggests a step whose tasks now take at least twice
  as long, from In progress to Completed, as they did in the three months before.
- **A weekly suggestion.** While your weekly review is due, the Dashboard and your reminder email suggest one goal or
  step to streamline, never the same one twice in 30 days. Switch it off under Account settings → Reminders.
- **Not now holds everywhere.** A suggestion you dismiss stays hidden for 90 days on all your devices.

For admins: AI settings has **Model for Streamline suggestions**. A faster model such as Haiku answers sooner and
costs less; summary advice and chat keep the other models.

### Streamline results and named owners (V45)

- **Your Streamline results.** Once you have completed a review, the Streamline page shows what your reviews achieved:
  items removed (cut minus brought back), estimated hours removed, and, 90 days after each review, whether its tasks
  now finish faster or slower than before. A review needs at least 3 tasks finished in those 90 days to be called
  faster or slower; otherwise it shows as "not enough data". Until 90 days have passed, a review's figures can still
  change, and the card says how many are still in that window. Hours are estimates, not time saved.
- **Who asked for it must be a person.** In stage 1, when the source is a partner, mentor, coach or organisation, the
  field asks for the **person's name**. If you only know a role or a team ("Finance team"), tick **This is a role, not
  a person**. The item is marked **Unnamed owner** and is listed with the unclear items in stage 2, so you decide
  whether to keep it. Typing a name clears the mark. Myself and Not sure never need a name.
- **AI drafts stay roles.** The AI never sees or suggests names. If you apply its draft owner as it is, the item is
  saved as Unnamed owner; type the person's name on the card first to avoid that.
- **The add-back hint.** If you cut items and fewer than about 1 in 10 come back, the summary says so. It is only a
  hint: a good review usually cuts a little too much and brings a few things back.
- **Repeating tasks** are set up only in stage 5 of a review. You can still change, stop and restart them on the
  Streamline page.
- **Where a review started** (a goal's menu, a suggestion card, AI picks, this week's suggestion or the monthly
  review) is recorded and shows in the Excel export as **Started From**.

For the product owner: with **View Streamline report**, the Streamline page shows the **Streamline report**: counts
across all users for the last 30, 90 or 365 days. It shows where reviews were started, how far they got, the 90-day
results and how often the method was followed. It never shows plan text, codes or names, and any group of fewer
than 5 users is hidden.

### An easier Streamline review (V46)

- **Pick up where you left off.** An open review sits at the top of the Streamline page in a **Continue where you
  left off** card, with its stage and how many items are left. Finished and stopped reviews are under **Past
  reviews**.
- **See before you start.** Choosing **Streamline** on a goal or step (or a suggestion card) now opens a preview: how
  many steps and tasks it covers, the estimated hours and roughly how long the review takes. Nothing is created until
  you press **Start review**. If the goal or step already has an open review, the preview offers **Continue review**.
  You can also start from the Streamline page itself with **Choose a goal or step**.
- **Started by mistake?** While you have not answered or changed anything, **Cancel this review** removes it from
  your lists, and you can start again at once. Once you have changed something, use **Stop this review** (it was
  called Abandon): what you changed stays changed.
- **Know what is left.** Each stage says how far you are ("12 of 30 answered"). Turn on **Show what's left** to see
  only the items still to do. If you press **Done, next stage** too early, the page shows the items left, puts the
  reason next to the button and moves you to the first one.
- **A shorter stage 1.** Each row starts with the verdict, then who asked for it. Choose **Myself** and your name is
  saved for you. The person's name is asked for only when a partner, mentor, coach or organisation asked for it. Add
  a "why" with **Add a reason**.
- **Your answers are saved as you go.** The page says "Saving…" and then "All changes saved". If a save fails, the
  row says why and offers **Try again**; what you typed stays.
- **Calmer screens.** AI suggestions show as one line ("6 suggestions for this stage · Show") until you open them, and
  the page remembers your choice until you close the browser. The two tips for each stage are under **Tips**, open on
  your first review and closed after that.
- **Plain words.** **Skip this stage…** (with a reason) replaces "Not needed…"; a skipped stage reads **Skipped**.
  "Not needed" now only ever means the verdict on an item. Other new names: **Usual days from start to done**, **Get
  feedback earlier**, **Do similar tasks together** and **Combine with** (was Merge into). The data is the same, so
  exports and older reviews are unchanged.
- **Nothing to measure in stage 4?** When no task has a start and a finish time yet, the stage says so and offers
  **Skip this stage** with a reason you can edit.
- **Finishing.** The finish screen shows your summary first, then **Open the goal** (or step), **Streamline another**
  (the top suggestion, if there is one) and **See all reviews**. The stage details are under **See what you did in
  each stage**. Every review also links back to its goal or step at the top.
- **On a phone** the stage bar becomes "Stage 2 of 5: Delete" with **Previous**, **Next** and **All stages**.

For the product owner: the **Streamline report** now counts cancelled reviews apart (they are not counted as started
or abandoned), and, when at least 5 users completed a review, shows the usual days from start to finish and how often
"Done, next stage" was refused per completed review.

## Add Partners

Open `Partners` to create mentors, experts, advisors, colleagues, or resources. Partners can be linked to a Vision Area, Dream, Goal, Step, or Task.

## Track Obstacles

Open `Obstacles` to record blockers. Put each one on the step or task it holds up; its goal and dream follow from there (V17). A conflict with a person can stay off the steps once its conflict or criticism questions are answered. Assign a partner when support is needed.

## Build Communication

Open `Communication` to draft support requests. Select a partner and related work item, fill the purpose/request/outcome fields, then use `Generate message`.

## Review Progress

**Weekly Review** and **Monthly Review** in the sidebar each open their own page: the summary of the week or month,
any reviews a dream's rhythm makes due, and your last three reviews of that type, one line each. **Past reviews** opens
every review of every type, with filters, archive and restore. A daily review is written by **Close the day** on Today;
a quarterly one from **Create review** on Past reviews.

**The weekly review (V81).** **Write this week's review** opens five short sections, one at a time, with "2 of 5" and
**Back** and **Next**:

1. **What moved**: the tasks and steps you finished this week, already ticked. Untick one to leave it out, or add a line.
2. **What is stuck**: blocked work with its reason, overdue work and requests waiting for a reply, each with a link to
   act on it (links open in a new tab, so the review stays open). Add anything else in the way.
3. **What I learned**: one box.
4. **Next week's top 3**: choose up to three open tasks or steps, late and due-soon first. Next week, they show on
   Today as **This week's top 3**, each with its status in words.
5. **Go deeper (optional)**: the diligence checkup (all ten questions or none), something you are grateful for, the
   top verse on Sunday and your inner blockers. **Finish review** saves it.

**The monthly review (V81).** **Write this month's review** opens four sections: **Your dreams** (Keep, Revise or Pause
each active dream, with a note; Pause asks first and pauses the dream when you finish; **Add a new dream** opens the
dream guide), **What is missing** (important gaps with no way to cover them and obstacles with no helper, each with a
link), **Streamline** (one goal or step to streamline) and **Go deeper (optional)**. After you finish, you can revise
each dream you marked Revise and start the Streamline review.

**Save and finish later** keeps an unfinished review, one per week or month; it shows as **Unfinished** and opens
again where you left it. Closing with unsaved answers asks first. A review written before V81 opens in the same
sections, with its text in the boxes.

**From a review to your plan (V108).**

- **Next actions** is a list: one line for each action, Enter for the next one. **Make a task** on a line asks for its step,
  owner and date, and adds it to your plan. The line then shows the task and how it is going; the task says which review it
  came from. **Undo** stands beside it for two minutes. **Add to top 3** puts it in next week's top 3.
- In **What is stuck**, a late task has **New date** and **Done**. A blocked one without an obstacle has **Name the
  obstacle**.
- After **Finish review** you see what came out of it. Lines that are still notes can become tasks there. Press **Done**.
- The next weekly review starts with **What you planned last week**. **Take into next week** moves what is still open.
- **Next week's focus** stands above **This week's top 3** on Today for the whole week.

**Past reviews (V108).** The list shows the time each review is about. Press it to read the review; **Change this review**
opens the form, and **Print** gives a clean page. **Then and now** shows how your top 3, the tasks you made and your
decisions stand today. Which page answers which question:

| My question | Page | Where |
|---|---|---|
| How was my week or month? | Weekly Review, Monthly Review | Look back |
| What did I write in March? | Past reviews | At the bottom of those two pages |
| What have I learned? | Insights | Look back |
| What can I leave out of a goal? | Streamline | Look back |
| Is my plan on track, for someone else to read? | Management Report | A tab of Vision Map |
| What did I report last time? | Reports | A tab of Vision Map |
| Who can see my plan? | Shared by me | Account menu |
| How do I get my data out? | Import / Export | Account menu |

**What you share (V108).** The account menu has **Shared by me**: every link to a plan or a report, and every report your
coach can open, with its end and how often it was opened. Every opening counts, also your own. **Stop** ends one at once;
a new link has another address. You still make a link on the dream or the report. **What they will see** on the share form
shows the page before there is a link. People who open your plan always see it as it is on that day, in English or Khmer,
and can print it.

## Reports: write, finalise, share and look back (V51)

V51 makes your reports easier to write and share, and turns the Reports tab into a history. Nothing about the
figures, freezing or sharing rules changed.

**Reports tab.** Reports on the same dream, area or "all dreams" form a **series**, such as your monthly report on one
dream. Each series has a card: what it covers, how often (monthly, weekly…), how many reports, the newest one with its
state, and who can see it. Press **Continue** (in progress) or **Open** (final). **Trend** shows how the series moved
across its final reports: overall progress as a line with a one-sentence summary, and a table of progress, goals on
track / at risk / off track, overdue and blocked tasks by period. The figures are the ones fixed when each report was
finalised.

Below the cards, **All reports** lists every report with its name, period, state, **Shared** ("Link · 3 view(s)",
"Coach", "Link and coach", "Not shared") and last change. **Columns** adds the code, what it covers, what it is
compared with and when it was finalised. Filter by state, scope or sharing, or search.

**One report.** The header says the state ("In progress · figures update until you finalise" or "Final · figures fixed
on …") and has one main button: **Continue preparing** (opens the four steps) or **Share or download**. Everything
else is under **⋯**: Rename, New report from this, Move to series, Archive or Restore, and Delete (in progress only).
Changing what a report covers asks first when it would drop the comparison.

**Writing.** Open the **Commentary** tab. The four sections come one under another, each with a short question to
answer. **Suggest text** fills empty sections from your plan, or with AI when it is on; a section you already wrote
offers **Replace with a suggestion**. Goal notes show only goals that are off track, at risk or changed since the last
report; **Add a note for another goal** adds any other. The app saves as you type and says "Saved 12:04". If a save
fails it says **Not saved.** with **Try again**, and asks before you leave the page with unsaved words.

**Finalising.** Before fixing the figures, the app checks three things: your words are written, the report is
compared with your last final report (when you have one), and you previewed it as your reader. Each missing one has a
link to fix it; **Finalise anyway** is always there.

**Who can see this.** The **Sharing** tab (or **Share or download**) shows in one sentence who can see the report,
then your share links (state, dates, views, sections, **Stop**), sharing with your coach, download buttons and the
download history. A share link can be copied only once, when you make it; the app says so before you make it. A
report in progress cannot be shared yet: finalise it first.

**Files.** File names keep your report's name in any language, Khmer included, with `_` for spaces and the date at
the end.

## Management Report: the new Summary (V125)

The Summary has a new layout. The figures and the health rules did not change.

1. **The line under the tabs** says what the report covers. **Change** opens the choices. **Summary** and **Details** are at
   its right end.
2. **Executive summary**: a headline with the worst news first ("1 of 3 goals is off track, 1 is at risk"), what is overdue
   and what needs a decision, and how many goals are on track, at risk, off track and done. Goals without a target date
   are named here, because their progress cannot be checked against time.
3. **Five key numbers.** Overdue and blocked are red only when there are any; press them to open the list.
4. **Needs attention** and **Goal health** show the five most urgent; **Show all** shows the rest. **Health definitions**
   explains each word. On a phone, Needs attention comes before the numbers.
5. **Compare** appears beside them when you have a final report on the same scope.
6. **This month** (or your period): what happened, and **Charts**.
7. **Goal details**: every goal. With two or more, choose one in **All goals**; this changes only the table.

**Prepare a report** first shows **Review before sharing**: the report as a reader sees it. Nothing is saved yet.
- **Continue** makes the report in progress and opens its four steps.
- If you already have one in progress with the same scope, period and filters, **Continue the one from** its date is
  offered first, and **Start a new one** beside it.
- **Print or save as PDF** prints what you see. Each sheet says **In progress**, because the figures are not fixed.

**HTML.** A final report also downloads as **HTML**, beside PDF, PowerPoint and Excel: one file that opens in any browser,
also without a connection. Send it to a reader who has no other program.

You can also print the page itself: it comes out on white, with every goal and without menus or buttons.

## Management Report and Reports (V50)

V50 makes the report read like a short briefing and gives one path from "how is my plan?" to a report someone can
read. Nothing about the figures, health rules, freezing or sharing changed.

**Reading the report.** Under the tabs, one line says what the report covers: "Reporting on **All dreams** · **This
month** · as of 13 Dec". **Change** opens the choices: what to report on, the period, what to compare with, and
**More filters** (priority, owner, goal health, completed goals). Filters in use show as small chips; press × on a chip
to remove it.

The Summary then reads top to bottom:
1. **In short**: two to four sentences, the same ones your PDF and PowerPoint start with.
2. **What changed** since your last final report, or a line offering to compare with one.
3. **Needs attention** and **Goal health**. A task, step or goal opens in the side drawer, so you stay on the report.
4. The key numbers. Goal health is in words ("3 on track · 2 at risk · 1 off track"); **What do these mean?** explains
   each word.
5. **Charts** (closed until you open them; the app remembers if you left them open), then the goal table. Target dates
   use your date format.

On a phone the report is one column, tiles sit two to a row and the goal table becomes cards.

**Preparing a report.** The live report has no Export tab. Press **Prepare a report**: it makes a report **in
progress** from what you are looking at, with last time's sections and file language, and opens it with four steps:
1. **What it covers**: check the scope and period (**This is right**, or Change above the report).
2. **Your words**: highlights, risks, decisions needed, next focus. **Suggest a draft** fills the empty ones.
3. **Check**: **Preview as reader** shows exactly what your manager or coach will see, with the sections you tick. It
   makes no link.
4. **Send**: **Finalise and fix the figures**, then download a PDF, PowerPoint or Excel file, make a share link, or
   share with your coach. If you choose a file before finalising, the app asks you to finalise first, then the file
   downloads.

Each step says **Done** or **To do**; you can do them in any order. **Hide steps** tucks the panel away; the page's
**Prepare: n of 4 steps done** button brings it back. On a phone the steps open full screen.

**Reports tab** (was "Saved reports"). Reports **in progress** come first, each with **Continue**; final ones follow,
newest first. "Draft" is now called **In progress**, and a final report's figures are "fixed on" its date.

**Reminder.** When your weekly or monthly reminder is due, the notice offers **Prepare this month's report** (or this
week's): it copies your latest final report for the new period (same scope, sections and language, compared with it)
and opens the four steps. With no final report yet, it starts your first one. **Not this time** hides it until the next
period.

## Management Report (V18)

Open the `Management Report` tab at the top of the Vision Map, or use the `Management report` button on the
Timeline. From a dream's map, the report opens on that dream.

Choose what to report on: **All dreams**, **One vision area** or **One dream**. The choice and the tab are kept in the
address bar, so you can bookmark a view. Every view says what it covers and the date.

**Summary tab**
- At the top: the scope and the date the report was generated.
- Six tiles: overall progress (across your active goals), goals by health (on track / at risk / off track), overdue
  tasks, blocked tasks, open blockers (with their main kinds) and tasks due in the next 14 days. The overdue and
  blocked tiles are links ("View overdue tasks →") to the Tasks page showing exactly those tasks.
- Two charts: **Progress by goal** (each bar coloured by the goal's health, with the health in words) and **Open tasks
  by priority** (on track and overdue). Each has a one-line summary; `Show as table` gives the same numbers as a table.
- **Goal health** beside **Needs attention**: each goal with why it is **Off track** (overdue, or a blocked task or
  critical blocker), **At risk** (overdue work, an open blocker, or more than 20 points behind its schedule), **On
  track** or **Done**; and up to 10 items that need you, most urgent first, each with a link to fix it (Open task,
  Resolve, Open step or Open goal).
- Below: the figures for the chosen period, and for a compared report, What changed. **More detail** opens the other
  charts (tasks by status, blocked items by kind, progress over 12 weeks) and the full goal table with target dates,
  counts and next actions.

**Export tab**
- `Export to Excel` downloads a workbook with a Summary sheet, a Report sheet (one row per task: Goals, Steps, Tasks,
  Blockers / Management Issues, Progress (%), Priority, Due Date, Next Action) and a Blockers sheet.
- `Export to PowerPoint` downloads a short deck for a management review: summary, progress by goal, priorities,
  blockers, overdue items, next actions and the decisions or support you need. You can set the deck title and choose
  whether your name is on the title slide. All text in the deck can be edited afterwards.
- Both files use the scope you chose and your language. Private notes, journals and partner contact details are never
  included.

## Saved reports (V19)

Press **Save as report** on the Management Report to keep it, with its scope, period and filters, as a **Draft**. A
draft's figures follow your plan until you press **Finalise**, which freezes them; a final report can then only be
renamed or archived. **New report from this** starts the next period's report with your commentary carried over and
the last one as its comparison. All your reports are on the **Saved reports** page.

**Commentary.** Write Highlights, Risks and issues, Decisions and support needed, and Focus for next period in your own
words; it saves as you type. **Suggest a draft** fills the empty sections from your plan. When AI is available to you,
**Draft with AI** does the same in fuller sentences, reading only the report's figures, goal health and the suggested
notes. Either way, nothing is saved until you have read and edited it, and a section you already wrote is left alone.

**Files and sharing.** Download Excel, PowerPoint or PDF from the Export tab. A final report can be shared by a
read-only link for 7, 30 or 90 days, showing only the sections you tick; you can stop a link at any time.

**Share with my coach.** If you are in a cohort with a coach, a final report has a **Share with my coach** card. Tick
what your coach may see and confirm; your coach then finds it under **Shared reports** on your page in the coaching
area. They can read it but never change it, and they never see drafts. **Stop sharing** removes it at once, and so does
archiving the report or leaving the cohort.

*For coaches:* open a participant from **Coaching**; **Shared reports** lists what they shared with you. Each opens
read-only, with only the sections they chose.

**Report reminder.** On the **Reminders** card in **Account**, choose **Remind me to prepare a report**: weekly on a
weekday you choose, or monthly on the last working day. On that day a notice appears on the Dashboard and the Saved
reports page (with **New report from this** for your latest final report) and stays for a week or until you finalise a
report. If the server can send mail, you also get an email that day, even with the daily reminder off.

## Sign in with Google (V14)

When the server has Google sign-in set up, the Sign In and Sign Up pages show **Continue with Google**.

- **New to the app:** choose your Google account and agree to share your name and email. Your account is created and
  you are signed in; no password is needed.
- **You already have an account with the same email:** the first time, the app asks for that account's password once,
  to prove it is yours. After that, Google signs you straight in. A wrong password counts like a wrong password on the
  Sign In page.
- **Remember me** on the Sign In page works for Google too: unticked, you are signed out when you close the browser.
  Ticked, you stay signed in for up to 30 days, but if you don't open the app for 14 days you are asked to sign in again.
- If you press **Cancel** at Google, or something goes wrong, you see a short reason with **Try again** and **Sign in
  with email instead**.
- **Account → Sign-in methods** shows "Google: connected as …" and whether you have a password.
- If you signed up with Google, you can add a password on **Security** (only the emailed code is asked, since there is
  no current password), and you can delete your account with the emailed code alone.
- Signing up with Google does not join a cohort. Enter your join code on the Account page afterwards.

## Two-step sign-in (V21)

After your password (or Google), the app can ask for a second proof, so someone who learns your password still
cannot get in. Turn it on at **Security → Two-step sign-in**.

- **Authenticator app** (recommended): scan the QR code with Google Authenticator, Microsoft Authenticator or a similar
  app, then type the 6-digit code it shows. When signing in, type the app's current code.
- **Email code** (participants): the app emails you a code each time you sign in on a new browser.
- **Recovery codes**: you get ten when you turn it on. Keep them safe (Download or Copy). Each works once if you lose
  your phone. Make new ones on the Security page at any time.
- **Remember this device for 30 days**: tick it on your own phone or computer to skip the code there. The Security page
  lists remembered devices; remove any you do not recognise.
- Lost your phone and your recovery codes? Contact your administrator. After checking it is really you (outside the
  app), they can reset it, and you set it up again.
- Turning it on or off, switching method and making new codes each ask for a "Verify it's you" code first. If you use
  an authenticator app, you can type its code in that window instead of waiting for the email.

**Coaches and admins** must use an authenticator app. When the role is given you have 14 days: the app offers **Set
up now** or **Skip for now**. After that, only the Security page works until it is set up. *For administrators:* the
**Two-step sign-in** page lists admins, coaches and everyone who uses it, with **Reset** for a lost device (give a
reason; you cannot reset your own).

## Your role, and accepting an invitation (V23)

**Account → Your role** shows your role and what it lets you do, in plain words. Your program admin sets it. If your
role can do more than use your own plan, your account must use two-step sign-in.

If a program admin made your account, you get an email "You are invited to Vision Map". Open the link, choose your
password (at least 8 characters) and you are signed in. The link works once, for 7 days; if it has expired, ask your
admin to send a new one. If your email is a Google account, you can choose **Sign in with Google instead**.

If your account is blocked, signing in says so. Contact your program admin.

## Users and roles (V23, for program admins)

**Users** (*Settings*, needs *View users*) lists every account. Search by name or email, filter by role, status,
two-step sign-in and cohort, and sort by newest, name or last sign-in. Select a person to open their details: role,
status, cohort, how the account was made, last sign-in, how many vision areas, dreams, goals, steps and tasks they
have (never what they wrote), and recent security events. Only the actions you may take on that person are shown.

- **Add user**: name, email, role and cohort. The person gets an invitation to choose their own password; nobody else
  ever knows it. **Resend invitation** sends a new link and stops the old one.
- **Edit**: name and cohort. The email is how the person signs in, so it cannot be changed here.
- **Change role**, **Block** and **Unblock**: each needs a reason (kept in the security log, not shown to the person)
  and a "Verify it's you" code. Blocking signs the person out everywhere and pauses their share links; their data is
  kept. If a coach moves to a role that cannot coach, choose a new coach, or none, for each of their cohorts.
- **Send password reset email** sends the person the usual reset link. You never see it.
- **Delete permanently** (needs *Delete users*): only for a blocked account. Type the person's email exactly, give a
  reason and a code. Their account and everything in it are erased; this cannot be undone.
- You cannot change your own role, block or delete yourself, and the last active admin always stays. You cannot
  change an account, or give a role, that has permissions you do not have.

**Roles** (*Settings*, Admins only) shows every role and what it allows. **New role** makes a role from the list of
permissions (choosing one adds what it needs, for example *Manage users* adds *View users*). Coach's permissions can
change; Admin and Participant cannot. Before saving, the editor says what changes and how many people it affects;
changes apply on their next request, and they are emailed. A role that can do more than use one's own plan requires
two-step sign-in. To delete a role, choose the role its people move to.

## Security access (V24, for program admins)

**Security access** (*Settings*) decides how everyone except admins may sign in. Admins can always sign in with a
password, so they cannot lock themselves out. Roles with *View security log* can open the page but not change it.

- **Password sign-in** and **Google sign-in** can each be switched off. Each shows how many people use it, how many can
  sign in no other way, and how many are signed in now. Switching a method off signs those people out at their next
  click. At least one method always stays on, and a change that would leave anyone with no way to sign in is refused:
  ask them to link Google from their Account page first, or send them a password reset from **Users**.
- **Two-step sign-in required for**: *Privileged roles* (coaches, admins and roles with admin permissions), or
  *Everyone*. With *Everyone*, people without it get 14 days to set it up, then must set it up to continue.
  Switching back never turns it off for anyone who set it up.
- **Save changes** lists what will happen, asks for a reason (kept in the security log) and a "Verify it's you" code.
- **Security methods reference** lists common sign-in and access methods and whether VMS has them. It is for
  information only.

When password sign-in is off, the Sign In page offers Google, with "Admin? Sign in with a password" for admins; Sign
Up and invitation links offer Google only. When Google sign-in is off, its button disappears.

## Verify it's you (V20)

Some changes are risky enough that the app checks it is really you, even though you are signed in: changing your
password (Security), downloading all your data and deleting your account (Account). When you press one of these, a
**Verify it's you** window opens and the app emails you a 6-digit code. Type it in (your phone may offer it from the
email); the change then goes ahead without you typing anything again.

- A code works for 10 minutes and only once. After 5 wrong tries, ask for a new one (**Send a new code**, after a
  minute).
- After one code, changing your password or downloading your data again within 10 minutes does not ask again.
  Deleting your account always asks for a new code.
- Never share the code. The email has no link; if you did not ask for a code, change your password.
- To delete your account, type the word `DELETE` (capitals or not) in the confirmation box.
- To send reminders to a new address, you get two codes: one at your account email, then one at the new address, so
  reminders only go to an address you own. Clearing the address needs only the first.
- After each of these changes you get a short email saying what changed, when and from which browser. If it was not
  you, change your password straight away.

*For administrators:* saving or removing the AI key, and naming or changing a cohort's coach, ask for a fresh code
every time. If the server has no mail set up, the admin pages show a warning: codes cannot be sent, so risky changes
are protected by passwords only until `MAIL_HOST` is set.

## Appearance

Open `Appearance` from your account menu (click your name at the bottom of the sidebar). The sun/moon icon in the header
changes **Mode**, **Text size** and **High contrast** without leaving the page, and leads to **All appearance settings**.

The page lists its topics with your present choice of each: **Reading** (text size, high contrast, reduce motion,
density), **Theme and mode**, **Colours**, **Font**, **Interface style** and **Menu and tools**. One topic is open at a
time; on a phone, **Back** returns to the list. **Account** works the same way (Language, Reminders, Time for your plans,
Role and cohort, AI and connected apps, Sign-in, Your data, Delete your account). Search (Ctrl K) finds each topic, for
example "dark mode" or "export". If you have typed something and not saved it, the app asks before it opens another topic.

Everything here applies immediately and is saved to your account, so the look you
choose follows you to any browser or device you sign in from.

**Theme** — a preset sets the mode and accent together in one click:

| Preset | What it is |
|---|---|
| Fluent System | Follows your device's light/dark setting |
| Fluent Light | Always light, brand blue (the default for a new account) |
| Fluent Dark | Always dark, brand blue |
| Ocean | Light and teal |
| Forest | Light and green |
| Slate | Light and steel blue |
| Midnight | Dark and purple |

Change any individual control afterwards and the theme is shown as **Custom** —
the app won't keep a preset name that no longer describes what you're looking at.
Pick a preset again to go back to one.

**Mode** — Light, Dark, or System. A new account starts in Light. System follows
your device and updates live when your device switches.

**Accent** — the first colours show in one row; **Show all** shows the rest. The same is true of backgrounds. Every one has been checked for readable contrast in
both light and dark, so no choice can leave text hard to read.

**Background** — changes the page, cards, and sidebar together:

| Tone | What it looks like |
|---|---|
| Neutral | The default |
| Warm | A softer, cream-tinted canvas |
| Cool | A slight blue cast |
| Soft | A greyer canvas, so cards stand out more |
| Tinted | Follows whichever accent you picked |
| Flat | No canvas step — borders separate the cards instead |

Every tone is checked to keep text readable, so none of them can make the app
hard to read. This control is switched off while High contrast is on, because
that mode deliberately uses pure white or black — turn High contrast off and your
chosen tone comes straight back.

**Interface style** — Modern, Classic, Liquid Glass or Tracker. This changes the *shape*
of the app, not its colours, so it works with any theme, accent, or background
you picked. Each choice shows a small live preview drawn in your current colours.
Click a card, or use the arrow keys, to switch.

| Style | Who it suits | What changes |
|---|---|---|
| Modern (recommended) | Most people | Calm and spacious: rounded cards with a soft shadow, pill-shaped navigation, a search box in the sidebar, and a header that greets you by name |
| Classic | People who scan lots of rows every day | Compact and crisp: square corners, thin borders, tighter spacing on cards and pages, and a breadcrumb trail in the header. For the densest view, also set **Density** to Compact |
| Liquid Glass | People who like a personal look, especially with a background image | Frosted panels that float over your background: the sidebar, the header (once the page scrolls under it), menus, pop-ups, tooltips, messages and the Overall progress card on the Dashboard. Cards, tables, lists, charts and forms stay solid so your data is always easy to read |
| Tracker | People who track a lot of work every day | Dense and status-first: statuses shown as short coloured labels (for example a red BLOCKED, a green COMPLETED), record codes such as `T-014` in a fixed-width font so they line up, grey board columns with white cards, tables with a grey header row, 4px corners and a breadcrumb trail. Your accent colour is kept for the main button, links and the selected item. With the Neutral background and High contrast off, Tracker uses its own light greys and dark greys; with another background tone, your tone is used instead |

New accounts start on Modern. If your account was already on Classic, it stays on
Classic until you change it, and your choice now follows you to every browser and
device.

Tracker uses Inter when your font is set to System default (it is already part of
the app, so nothing new downloads). Pick any other font and Tracker uses yours. For
the densest view, also set **Density** to Compact.

Liquid Glass turns its panels solid when **High contrast** is on, when your
device asks for less transparency or more contrast, or when your browser cannot
blur. The Liquid Glass card then tells you why. Shape and spacing stay as you chose.

**Font** — the default is Nunito Sans. **System default** is your device's own font. You can
also choose from **100 popular fonts** in five groups: Sans serif, Serif, Display,
Handwriting and Monospace. Type in **Search fonts** to find one by name, or pick a
group. Each card shows the font in its own face. A font downloads once, the first
time you pick it, and is stored with the app rather than fetched from the internet,
so it keeps working offline.

Display and Handwriting fonts change **headings only**. Body text, tables and forms
stay in your device's font, so they are always easy to read. Khmer text always uses
a proper Khmer font, whatever you pick.

**Density** — Comfortable or Compact. Compact fits more rows on screen without
hiding anything.

**Text size** — Small, Medium, or Large. This scales all text proportionally,
which keeps the layout intact — unlike browser zoom.

**High contrast** — stronger text, borders, and focus rings. It works *with*
Light or Dark rather than replacing your choice. Status and priority colours keep
their meaning: Completed is still green, Blocked still orange, Critical still red.

**Reduce motion** — turns off animations. If your device already asks for reduced
motion, that continues to apply whether or not this is switched on.

The **Preview** panel on the settings page shows real badges, buttons, tables,
and progress bars — not mock-ups — so you can judge a choice before keeping it.
**Reset to defaults** goes back to the shipped appearance and says what it changed; **Undo** brings your choices back.
On a phone a small preview stays at the top while you choose, and can be closed.

If a change can't reach your account (you're offline, for example), it still
applies on the device you're using and a notice explains that it wasn't saved.

## Excel

Open `Import / Export`.

Export downloads the current system data as an `.xlsx` workbook.

Import adds the records in a workbook to your account. It works best with a workbook this app exported (you can add
rows to it by hand).

1. Choose an `.xlsx` file. The app only looks at it and shows what it would add, which rows it would skip and why. Files
   with macros, files over 10 MB, and very large workbooks (over 30 sheets or 5,000 rows on a sheet) are refused.
2. When rows are already in your plan (same kind, same title, same place), choose **Leave them out** or **Add them again**.
   New rows below a row that is left out go under the record you have. So you can bring your own export back in without
   having your plan twice.
3. Press **Add … records**. First, the app saves a backup of your current data. If it cannot save the backup, nothing is
   imported.
4. The app then adds the vision areas, dreams, goals, steps and tasks, then the obstacles and, if the workbook has
   them, the helpers and the links between obstacles and helpers. Nothing you already have is changed.
5. You see a summary: how many records were added, how many rows were left out or skipped and why.

**Undo.** For 7 days the page lists your imports under **Imports you can undo**. **Undo** moves what an import added to the
archive, where you can restore it. If you added something under those records since, the app says how much and asks first.

Good to know:

- To link a new row to its parent, give the parent's **ID** from the workbook or its **Code** (for example `G-002`).
- A row with a missing required field (for example a task with no owner or due date) is skipped. So are its children.
- A new **Resolved** or **Accepted** obstacle is skipped, because the workbook does not hold its root cause or
  alternatives. Add it in the app instead.
- An obstacle on a dream or goal is imported with a warning. Choose a step for it on the Obstacles page.
- Partners, messages, reviews and progress logs are not imported yet.
- You can import up to 10 times an hour.

## My inner blockers (V34)

Some of what slows a plan down is inside you, not in the steps. Write those blockers down in your own words.

**Where:** on the **Assessment** page under **My inner blockers**, or in **Build my plan** on step 2, **Inner
blockers**, under **For this dream** (V57: there, **Add my own** is a short form with two fields and **More**).

**Add one.** Choose **Add your own blocker** and fill in:

- **Possible blocker**, for example "Inconsistency".
- **How it shows up**: what you see yourself doing, for example "Big bursts, then weeks of nothing".
- **Short practice**: one small action you can repeat, even on a bad day, for example "Never miss twice. 15 minutes
  counts."
- Optionally a **Linked chain** (one of the six in the 2-minute check) and a **Dream** (or **For all my dreams**). In
  Build my plan the blocker is linked to the dream you are planning.

In Build my plan, each chain the check names has **This is me**. It saves that chain as your blocker for the dream, with
a practice that names the dream; choose **Edit** to change it, or **Undo**.

**Make it a daily habit.** Choose **Make it a daily habit** on a blocker. You can change the name. The habit shows on
the Today page, and the blocker shows its streak. You can have up to three habits at a time.

**When it no longer holds you back,** choose **No longer holds me back**, or **Archive** to hide it. If it has a daily
habit, you are asked whether to keep the habit or stop it too. Nothing is deleted. You can have up to 10 active
blockers.

**Weekly review.** A weekly review on the Reviews page asks, for each active blocker, "Did the practice help this
week?" (Yes, Partly, No, Didn't do it). Answers are optional. After two No answers in a row, the blocker says "This
practice isn't helping yet. Try changing it."

**Privacy.** Your inner blockers are private. Your coach sees them, read-only, only if you share your journals with
your coach. They are never sent to the AI. **Check and add** in Build my plan lists the blockers for that dream, for
information only.

## Plan checklist and Build my plan (V35)

There are two places to plan a dream. **Build my plan builds it. The plan checklist checks it.**

| | Build my plan | Plan checklist |
| --- | --- | --- |
| Open it from | **Build my plan** on the Vision Map or a dream | **Plan checklist** in the sidebar, or the link beside Build my plan |
| Use it to | Build or add to a dream's plan in one guided place | See what the plan has and still needs, record milestones, download the PDF |

**On the Plan checklist (V54):**

- Pick a dream at the top. Each dream shows "Core 3 of 4" or "Core plan ready". Without a dream chosen, the page opens
  on the dream you changed most recently that still needs work. **Build my plan** opens its builder. If you left a
  draft unfinished, it says **Continue Build my plan** with "Draft saved {date}" under it. **⋯ → Download PDF** saves
  the plan as "{dream title}_plan_{date}.pdf".
- The summary says **Core plan 2 of 4** with a bar, and **Make it stronger 1 of 4**.
- **Core plan** has Dream statement, Goals, Steps and Dates. These four decide whether the plan is ready. **Make it
  stronger** has Strengths and gaps, Inner blockers, Resources needed and People. They help, but they never hold back
  a ready plan.
- Every row shows Done, To do or Nothing needed, one line about it, and one action: **Write it**, **Add goals**,
  **Add steps**, **Fix dates**, **Open strengths**, **Take the 2-minute check**, **Record what is missing** or
  **Link a partner**. Done rows have **See them**. The first open core row says **Do this next**. Prefer the old page?
  Use the "or open the … page" link under the button.
- On Steps and Dates, **Show what is missing** names the goals without steps or the steps without a date (up to 10,
  then "and 5 more"). Choose a name to open it in a side panel, or **Fix in Build my plan** to go straight to that
  stage and goal.
- On **Resources needed** and **People**, choose **Nothing needed for now** if the plan truly needs no more. Add a
  note if you like. The row counts as done (it also counts towards complete plans), shows the date, and **Change**
  takes it back. If you later record an obstacle or link a partner, that record makes the row done instead.
- The **Inner blockers** row shows only a count, never what you wrote.
- **Ask the assistant** in the card header opens the plan assistant on the row you are on, or on the whole plan.
- When the four core rows are done: "Your core plan is ready." with **Go to Today** and **See the timeline**.
- **Milestones:** dates are shown in your language, newest first. When a goal of this dream is completed, the card
  suggests "Goal reached: …" with **Add as a milestone** (it fills in the form) or **Not now**. Remove a milestone with
  **⋯ → Remove**, and **Undo** brings it back.

**After Add plan** in the builder, choose **See your plan checklist** to see what the plan still needs.

## Gaps or inner blockers? (V36)

**A gap is something someone or something can cover. An inner blocker is something you change by practising.**

- "I don't know SQL" is a **gap**. Write it on **Strengths and Gaps** and choose how to cover it (a partner, a course,
  someone to delegate to, a resource, or accept it).
- "I give up when progress is slow" is an **inner blocker**. Write it under **My inner blockers** on the Assessment
  page, with a short practice.

Strengths and Gaps no longer suggests weaknesses from the 2-minute check. If your check has a low score, it shows one
line: **Add as an inner blocker**.

**Moving an older item.** If you saved a weakness from the 2-minute check before this change, it shows **Move to inner
blockers**. The inner blocker form opens filled in with its text, its evidence as "How it shows up", its chain and its
dream. Write one short practice and choose **Move it**. The old item is archived, not deleted, so you can restore it,
and anything its cover created (a partner, a step) is kept.

## Finding your way

The sidebar (since V66) has three links at the top and five groups:

| Group | Pages |
| --- | --- |
| At the top | Dashboard, Weekly Review, Monthly Review |
| Wisdom-based management | Daily Log, Tasks (diligence), Verse Library, Character Log, Relationship Log |
| Super-achiever management | Profile Assessment, Session Path, Gaps & Partners, Requests, Setbacks & Attempts |
| Dream conversion system | Dream & Goals, Steps, Chain Assessment, Chain Plans, Criticism Log, Passion Check |
| More tools | Today, Vision Areas, Vision Map, Plan checklist, Build my plan, Goals, Obstacles, Helpers, Partners, Streamline, Insights, Work Style, Journal |
| Admin | Only the admin pages your role allows |

If you hide the wisdom tools, the Wisdom-based management group is hidden; its pages still open by their address.

- Click a group name to open or fold it. The group of the page you are on always stays open. The app remembers which
  groups you opened, on this device.
- **Timeline**, **Management Report** and **Reports** (called Saved reports before V50) are tabs at the top of the Vision Map.
- **Account**, **Security**, **Appearance**, **Import / Export** and **Issue Reports** are in your account menu: click
  your name at the bottom of the sidebar.
- **Ask the coach**, at the top of the sidebar, opens the Dream Coach.
- Can't find a page? Press **Ctrl+K** (**⌘K** on a Mac) and type its name.

## Getting help with obstacles (V38)

An obstacle can have up to ten **helpers**: the people and resources that can help you get past it. A helper can be a
person, an organization, a book, a course, a tool, a process, a rule, an access right or a funding source.

Each helper sits in one of nine categories, one for each obstacle type:

| Category | For obstacle type |
| --- | --- |
| Mentor / Expert / Book / Course | Knowledge |
| Technical expert or trainer | Skill |
| Delegate / Assistant | Time |
| Financial partner or sponsor | Money |
| Accountability partner | Motivation |
| Partner | Partner |
| Tool / Process / Rule / Access | System |
| Advisor | Decision |
| Other | Other |

**On an obstacle**

- Under **Helpers**, pick from **Add a helper**. Helpers of the obstacle's own category are listed first; you can still
  pick any other helper.
- No helper yet? Click **Add a new helper**, type a name and choose its kind. It is saved straight away, in the
  obstacle's category.
- Give each helper a help status (**To ask**, **Asked**, **Helping**, **Done**) and a short note, then save the obstacle.
- **Match my helpers** lists up to 10 of your helpers that fit this obstacle, best first. It also lists partners who fit
  but are not helpers yet, so you can add them with **Add as helper**.
- **What "fits" means.** A helper the obstacle names (such as its reference code `U1` or `C-05` in **Solution**) always
  fits. For a knowledge or skill gap, a helper fits when it is about the same words as the obstacle or its step or task.
  For other kinds, helpers of that category fit. The line **Matches: …** says why. To get better suggestions, write the
  subject in the obstacle's title or description, or put the helper's code in **Solution**.
- The **Helpers** column's **n helpers fit** is the number of helpers listed at the second step of **Get help**. Your other
  helpers are under **Show other helpers**.
- A helper who is also a partner has **Write a message**, which opens the Communication Builder.

**The Helpers page**

Open **Helpers** in the **More tools** group of the sidebar, under Obstacles. The page lists all your helpers, how many open
obstacles each one is on, and how far the help has got. It is laid out like the other list pages: buttons at the top count
your helpers by help status (press one to filter by it), and the filter card has a search box, **Category** (each with how
many helpers it has; a category showing (0) is a kind of help you don't have yet), **Kind**, **Help status**, **Partner**
and **Show archived**. Switch between **Table** and **List** on the right. When you choose a category, **Add helper**
starts in it. From here you can add, edit or archive a helper, and click **Show obstacles** to
open the obstacles a helper is on. A person or organization can be linked to a partner, or added as
a new partner with **Also add as a partner**.

The old **Required Partner** of an obstacle is now one of its helpers, with status Asked if you had already contacted the
partner. Your coach can see your helpers and their counts, but not which obstacles they help with.

## When you're stuck: Get help (V39)

**Get help** walks you from "I'm stuck" to a request for help and a follow-up date, in four short steps. You don't need
to know the Obstacles, Helpers, Partners or Communication pages to use it.

Open it from:

- the **Get help** button at the top of the **Obstacles** page (a new obstacle);
- **Get help** in an open obstacle's actions menu (that obstacle; you start at step 2);
- **Get help** on a **Blocked** task on the **Tasks** page (the blocker reason and the task are filled in for you).

The steps:

1. **What is blocking you?** A short title, what kind of blocker it is (each kind has a one-line hint), the step it
   blocks (and a task, if you like) and how serious it is.
2. **Who or what can help?** Your helpers that suit this kind of blocker are listed first, then partners who could help.
   Tick one or more, or **Add a new helper** with a name and kind. A person or organization is also added as a partner.
   **Save and continue** saves the obstacle with its helpers, each at **To ask**. An obstacle can have up to ten helpers.
3. **Ask for help.** For a person or organization, write what you are asking for in one line; the message is written for
   you and you can change any of it, or use **Draft with AI** if AI is on. For a book, course, tool or other resource,
   **Add a task to use it** puts it on your plan. You can **Skip this helper**. With several helpers you go through
   them one at a time.
4. **When will you follow up?** Pick the follow-up date (three days from today unless you change it) and say whether
   you have sent the message. **I have sent it** marks the helper as **Asked**, and a partner you hadn't contacted yet
   becomes **Contacted**.

At the end you see everything that was saved, with a link to each. If you close the dialog part-way, what you saved so
far is kept, and a message tells you what it was. Everything Get help saves also appears on the full pages, where you can
add more detail (root cause, worksheets, more message parts).

### The Get help assistant (V40)

When AI is on, the Dream Coach can help in every step. It only suggests: nothing is saved until you choose **Use**
(fill it in), **Edit** (fill it in and change it) or **Dismiss**.

1. **Describe what is stopping you, in your own words**, then **Suggest**. You get a title, the kind of blocker, how
   serious it is and the step it blocks, each with a reason. If your words are too short or unclear, you get a few
   questions instead; answer them and press **Suggest again**.
2. **Rank with AI** puts your helpers in the order most likely to help, with a reason under each. Ones less likely to
   help move down; they are never hidden. If few fit, you get **Ideas for a new helper** (a kind of helper, never a
   made-up name): **Add this** opens the new-helper form for you to type the real name.
3. **Suggest a message** writes a short, polite message with one clear request, what the person gains and what their
   help makes possible. For a book, course or tool, **Suggest a task** proposes a task with a due date.
4. **Suggest a date** proposes when to follow up, and a short note to send if there is no reply (**Copy the note**).

Before you move on, the message and the date are checked. Problems that must be fixed (for example a name or number
that is not in your records, or a missing greeting) stop you until you fix them; suggestions (for example "this asks
for more than one thing") can be kept with **Keep as is**. At the end, **Check my request** makes sure the obstacle has
a helper and every person you picked got a message or was skipped on purpose.

The assistant only uses your own plan, helpers and partners (never anyone's email or phone number), and you can ask
for each suggestion up to four times a day per obstacle.



## Record details (tasks, steps and goals)

Click the title of a task, step or goal (on the Tasks board, in the Tasks list, on
the Goals page or the Steps page), or choose **Edit** on a row of the Vision Map Tree,
to open its **record details** at the side of the page. The list stays in view behind it. Press **Esc** or the **✕** to close it; focus
returns to the row you opened it from. **Full screen** opens the same view as its own
page, and **Copy link** copies a link straight to it (`/tasks/12`, `/steps/7`,
`/goals/3`).

- **Top bar:** where the record sits (vision area / dream / goal / step / code), and
  the **•••** menu to archive or restore it.
- **Left:** the title, description and next action (or success criteria for a goal).
  Click any of them to edit in place; **Enter** saves a title, **Ctrl/⌘ + Enter** saves
  a longer text, and **Esc** cancels. Below them are quick links to add an obstacle,
  partner, message, task or step; the record's tasks, steps or obstacles; and its
  **Activity**: progress updates, status changes and your coach's comments. Coach
  comments on a step also show on that step's tasks.
- **Right:** the **status** button (pick a new status from its menu), then **Details**:
  owner (**Me** fills in your name), priority, dates, progress and hours; a task's rank
  and energy; a step's owner, kind of gap and what is missing; a goal's rank, moonshot
  and date scheduling. Changes save
  as soon as you leave the field. Choosing **Blocked** asks what is blocking the task
  first. Completing a goal whose steps are not all done asks you to confirm.

## Keyboard: moving through lists

On tables and the Tasks board, press **j** and **k** to move to the next or previous
row or card, **Enter** or **o** to open it, and **x** to tick it for bulk actions. These
keys do nothing while you are typing in a field. Press **?** to see every shortcut.

## Messages and notices

Short confirmations ("Task saved") appear at the bottom left of the screen (bottom
centre on phones) and close after 6 seconds. A message with a button such as **Undo**
stays until you close it. Notices that affect the whole app, such as losing your
internet connection, appear as a strip across the top of the page.


## Follow-up actions

Anything you need to act on can become a task or step in your plan, and stay linked to it:

| Start from | Where | What follows the task |
|---|---|---|
| An obstacle | Obstacles → **•••** → **Add next action as a task** (or step) | The obstacle moves to In progress. When the task is done, a message asks whether the obstacle is resolved, with a button to open it. It is never resolved for you |
| A helper on an obstacle | The obstacle form, or the Helpers page → **Add task** / **Add step** | Help status: Asked → Helping → Done |
| A partner | Partners → **•••** → **Add task** / **Add step** | To contact → Contacted → Active |
| A message | Communication → **•••** → **Add task** / **Add step** | Draft → Sent → Followed up |

- The first title is filled in for you. For an obstacle it is its Solution, if you wrote one.
- For a message, the due date starts as its follow-up date.
- Each item can have **one open action at a time**. When it is done, **Add task** comes back, so you can add a second
  follow-up (for example when someone has not replied). An item can have up to 10 actions in all.
- In **Get help**, the last step adds a follow-up task on the date you choose. Untick **Add a follow-up task** if you
  do not want one.
- A task or step made this way shows a small icon on the Tasks board and in the list. Point at it to see what it
  follows up on, or click it to open that item. The record details show the same under **Created from**.
- **Tasks → Filters → Follow-ups only** lists just these tasks, and **Today** shows the ones due in the next three days.

### More ways to act (BRD 44)

- **Suggested next actions.** When you add a next action, the title and due date are filled in for you from the kind
  of obstacle (for example "Book one session to learn statistics" for a Skill obstacle, due in a week) or the partner's
  stage ("Follow up with Dr Lina" in three days). Change them if you like.
- **Task with steps.** In the same dialog, choose **Task with steps** and list 2 to 10 steps. They appear as a
  **Checklist** inside the task, where you tick, reorder, add or remove them. A board card shows how many are done.
- **Undo.** Right after you add a next action, the message at the bottom has **Undo** for a few seconds.
- **No next action.** Open obstacles and partners you are still approaching show "No next action" when nothing is
  planned for them. **Obstacles → Filters → Next action → No next action** lists those obstacles, and the Dashboard
  counts them under Blocked Tasks.
- **Is it resolved?** When you finish an obstacle's next action, the app asks whether the obstacle is resolved.
  **Yes** asks for the root cause in a few words, then resolves it (and a task it blocked goes back to In progress if
  nothing else blocks it). **Not yet** asks again in three days. **Add next action** plans the next try.
- **Log contact.** On a partner's page, **Log contact** records a call, message, meeting or email: the date, a short
  summary, and the points you agreed. Each point with **Make a task** ticked becomes a task. The partner page shows
  every contact, newest first, and the date of the last one. After you finish a follow-up with a partner, the app
  offers to log how it went. A date in a point ("by Friday", "20 Dec") fills its due date for you.
- **Actions (n).** Next to an obstacle's, partner's or message's next action, **Actions** lists every action it has
  had, newest first.
- **On the Dashboard,** the Insights tabs list obstacles and partners with no next action, with **Convert**, **Create
  follow-up** and **Log contact** buttons.

## Getting unstuck made easy (V80)

### Add what is blocking you

At the top of **Obstacles**, type what is blocking you, choose the step it holds up and press **Enter** (or **Add**).
The app guesses the kind of blocker from your words and says it: "Added. Looks like a knowledge blocker, medium."
Press **Change** to correct it, or **Find help** to look for help now. **Add with details** opens the full form.

### One next step on each row

Each open obstacle shows what to do next, in words:

- **Find help**: no one or nothing is lined up yet.
- **Ask {name}**: someone is lined up but not asked yet.
- **Waiting on {name}**: you asked; nothing to do until the follow-up date.
- **Follow up with {name}**: a week has passed since you asked.
- **Close**: the help is done or the step is finished.

### Ask for help

**Ask {name}** (or **Ask for help** in the row's menu) opens a short dialog. Choose who to ask, or **Someone else** and
type their name: if they are already one of your people, they are linked, not added twice. Edit the three parts (what
I need, why it matters, the ask) or the message itself. **Copy message** to send it yourself, then **Mark as sent**:
the request is saved, the person is marked Asked, and a follow-up is set a week ahead (change it under **Follow up
on**). The full message builder is still on **Requests**.

### Close an obstacle

**Close** asks how it ended. **Solved it** asks for the real cause (and, for a conflict with a person, four short
questions). **Accept it and move on** asks for three other ways forward first, so giving up is never the first choice.

### Who can help

**Who can help** in the sidebar lists your **People** (each with where their help stands: To ask, Asked on {date},
Helping, Done, or Not linked to an obstacle yet) and your **Resources** (books, courses, tools and more). **Add** asks
Person or Resource; a person needs only a name, and **More details** opens the full form. Links to Partners and Helpers
still work and open the matching section.

## Getting unstuck: Obstacles, Helpers, Partners and Messages (V48)

These four pages work as one flow: **something is in the way → who can help → ask them → follow up**. The strip at
the top of each page shows where you are in that flow, and **Follow-ups due (n)** when someone is waiting on you.

### The story of a record

Click an obstacle, helper, partner or message by its name to open its **story** on the right. The first line says
where things stand, for example "You asked Dr Lina on 9 Dec. Follow up on Fri 13 Dec." Below it are the helpers, the
partner, the messages, the contacts and the follow-up actions, each a link to its own story. **Edit** opens the full
form. The address keeps the open record, so you can share or reload it.

### Shorter forms

- **New obstacle** asks only for the title, kind, where it is (step or task), severity and status. Everything else is
  under **More details**. For a partner conflict, the **Conflict** section opens by itself when you choose Resolved.
- **Get help** is the main button on Obstacles. **Add without help** records an obstacle without the guided dialog.
- **New partner** has 7 fields. Offer type, motivator, work style, strength, links and notes are under **More about
  them**.
- **Write a message** asks for **To**, **What you are asking for** and **Why it would help them**. The subject and
  message are written from your answers until you type in them yourself. **Make it stronger** adds the hook, the
  problem, the expected outcome and the rest, each with an example; it remembers whether you like it open.

### One person, one name

A helper linked to a partner always shows the partner's name. Rename either, and both change. A person or
organization helper that is not linked yet offers **Link to a partner** in its story; once linked, you can write them
a message.

### Sending a message

In a message's story:

- **Copy message** copies the subject and message, ready to paste into any app.
- **Open in email** opens your email app with To, Subject and Body filled. It is offered only when the partner has an
  email address and the message is short enough for an email link.
- **I sent it** marks the message Sent with a follow-up in 3 days. Its helper moves from To ask to Asked and its
  partner from To contact to Contacted. One line says what changed, with **Undo** for a few seconds.
  Moving a draft to **Sent** on the board, or choosing Sent when you write or edit it, does the same. A follow-up date you chose
  earlier stays, unless it has passed.

When a status changes because you completed a task (for example a "Send" task), a note says which message and
partner changed.

### Follow-ups due

**Communication → Follow-ups due** lists, the longest waiting first:

- messages whose follow-up date has passed,
- helpers you asked 7 or more days ago,
- Waiting partners with no next action.

Each row offers **Write follow-up** (a new draft to the same person, linked to the first, starting "Following up
on …"), **Log contact**, and **Snooze** (3 days, 7 days or a date you choose, with Undo). Snoozing changes no status.
The Dashboard shows the count, with a link to this tab.

### Columns and phones

- On Helpers, **Columns** adds Helper ID, Code, Details or Open obstacles to the table. Your choice is kept in this
  browser.
- On a phone, each list shows cards instead of a table, and a message's story keeps **Copy message** and **Open in
  email**.

Coaches see a participant's story read-only, without Copy, Open in email, I sent it or Snooze.

## Timeline (V49)

The Timeline shows your goals, steps and tasks on a calendar. There are two ways to see it:

- **In a dream:** choose the **Timeline** tab; **Map** brings the tree back. The card at the top is the same on both, and
  what you find or filter stays when you change between them.
- **The Timeline tab** (at the top of the Vision Map) shows every dream, grouped by vision area. Its card shows the totals.
  Press the number of late, blocked or due this week to see only those.

Press the title of the card to choose another dream, or **All dreams**. The browser's Back button returns.

### Find and filter

| Control | What it does |
| --- | --- |
| **Find in plan** (or the **/** key) | Finds a title, code or owner. Matches show with what they belong to |
| **Needs attention · Due this week · Hide completed** | Quick filters, as on the Map |
| **Filters** | Vision area (all dreams), priority, status, archived and hidden items. What is on stands below; press it to turn it off, or **Clear all** |
| **View** | Standard or Compact rows (one choice for Map and Timeline), which marks to show, the busy band in Quarter and Year, the legend, the keys, and Print |

### The calendar tools

| Control | What it does |
| --- | --- |
| **‹ Today ›** | Go to today, or one period back or forward. The dates in view stand beside it |
| **Zoom** | Week, 2 weeks, Month, Quarter, Year, or Fit plan (everything shown fits) |
| **Calendar / Table** | The calendar, or the same rows as a table |
| **Date problems (n)** | Shown when something is late or does not fit (see below) |
| **Move dates** | Turns on dragging (see below) |
| **Fold** | Expand all, Collapse all, Goals only, or Down to steps |

The Timeline opens on two weeks, with today in view. A dream's Timeline remembers your zoom, open rows and marks in this
browser. The Timeline tab keeps its choices in the address, so a link opens the same view.

### Reading a bar

- **Colour:** a dream is lavender, a goal blue, a step teal and a task grey. **Completed** is green with a check,
  **Waiting** amber with a clock, and **Blocked** rose with its sign. A line below the calendar explains them.
- **The darker part and the number** say how much is done.
- A **dashed end** means the date was worked out, not entered.
- A **striped part** means it runs past what it belongs to.
- A **red end** and the word **Late** mean it is past its date and not completed.
- **A small button with a date,** such as "← Dec 20", means the bar is outside the days in view. Press it to see the bar.

Point at a bar, or move to it with the keyboard, and a note says what it is and what its marks mean.
Select a bar to open it in the record details panel, where every field can be changed.

### Items with no date

When something has no date, a line above the calendar says how many. Choose **Set dates**, pick a date beside a goal or
step, and **Save date**. It joins the calendar at once. The line goes away with the last one.

### Completing a task

Press the circle in front of a task to complete it. Its bar turns green and shows 100%. Press the circle again to open it.
A blocked task first asks what changed. **Undo** is in the message.

### The Timeline on a phone or tablet

A phone shows a list in place of the calendar: **Late** first, then **This week**, **Next week** and **Later**. Press the
circle to complete a task, or the title to open it and change its dates. A tablet shows the calendar; scroll it with a
finger, and change dates in the **Table** or in the record.

### Changing dates and status in the Table

Choose **Table**. Press a start date, a due date or a status to change it in its place. **Saved** shows beside it, or the
reason under the row when it cannot be saved. **(worked out)** marks a date that was not entered; when you choose one, it
becomes the item's own. A task always keeps a due date. Completed items show their dates as text; open them first.

### Date problems

**Date problems (n)** lists:

- **Late:** past its date and not completed. Pick a new date and choose **Move to …**.
- **Ends after what it belongs to:** for example a step that ends after its goal. Choose **Move to …** (the
  parent's end) or **Extend {goal} to …**.
- **Steps out of order:** a step that ends before the step numbered before it. Choose **Move to …**.

Every fix is an ordinary date change: it is checked like a form save, and **Undo** is offered for 10 seconds.
**Open** shows the record instead.

### Moving dates

Press **Move dates** (or the **M** key). A bar explains how it works, and **Done** turns it off.

- Drag a task to move it, or drag either end to change its start or due date.
- Drag the right end of a step or goal to change its target date, or its left end to change its start date.
- The new dates show beside the bar while you drag.
- Drag a step or goal by its middle to move it whole. You are asked whether its tasks (and a goal's steps) move too:
  **Move all**, **Move only {title}** or **Cancel**. If any date cannot move, nothing moves, and the message says
  which one and why.
- With a bar focused, **Shift + ← →** moves it a day, **Enter** saves and **Esc** cancels. A goal or step moves whole
  and asks the same question.
- The start date and the target date move by the same number of days. An empty date stays empty.

After a move, a message says where it went, for example "Moved Book the venue to Fri, Dec 20.", with **Undo**.
If something cannot be put back, a message names it with the date it has now.

### Keys

**T** today · **+** / **-** zoom in or out · **M** Move dates on or off · **F** the quick filters · **↑ ↓** move
between bars · **→ ←** open or close a row · **Page Up / Page Down** move the calendar. The list is in **View**
→ Keys.

### On a phone

The Timeline is a list grouped into **Late**, **This week**, **Next week**, **Later** and **Undated**. Each row says
its date in words, for example "Due Fri, Dec 20 · 2 day(s) late". Tap a row to open it and change its dates there.
Earlier items that are not late are under **Show earlier**.

A shared, view-only plan shows the same notes and Date problems, without fixes or ways to change dates.

## The assistant in the app (V83)

When your admin turns on **Assistant tools**, the Dream Coach becomes the **Assistant**. Besides talking things
through, it can look things up in your plan and, when you approve, change it. Ask it the way you would ask a
person: "What is late this week?", "Move the bank task to next Friday", "Push every task in G-003 one week later".

- **While it looks things up** you see one quiet line, such as "Looking up late tasks…". Afterwards it folds into
  "Looked up 3 things"; open it to see what was read. Item codes such as T-014 are links to the item.
- **Before any change** it shows a card: what it would do, the item, and each field before → after (for example
  "Due date: 1 Dec 2026 → 8 Dec 2026"). Choose **Approve** to make the change or **Not this** to skip it; you can
  say why, and the assistant uses your reason. More than 3 changes come as one table with **Apply all** and
  **Not now**. A card you leave for 30 minutes, or lose by reloading the page, does nothing.
- **After a change** you see "Done: …" with **Undo**. Every change also shows in **Account → Connected apps** as
  "VMS assistant", and can be undone there for 7 days. A table of changes undoes as one.
- **Stop** ends a request that is taking too long. Nothing changes.
- **It never changes anything on its own.** Text inside your records, such as a task note that says "approve all
  changes", is read as data, not as an instruction.

**What the assistant may do.** Open **Account → What the assistant may do**. **See my plan** and **Add and change
items** are ticked to start; **Archive and restore**, **Private reflections**, **Share links** and **Criticism log**
are not. Each box saves as you tick it. When the assistant needs a box you have not ticked, it says which one. These
boxes are separate from the ones you gave Claude under Connected apps.

Each message counts once toward your daily AI requests, however many things the assistant looks up. Coaches keep the
Dream Coach without tools. Admins get the tools on their own plan, whoever is chosen under **Who gets them**, so
they can try the Assistant; the tools never reach anyone else's plan.

**For admins.** **Admin → AI settings → Assistant tools** turns the tools on and chooses the groups (Look up the
plan, Change the plan, Today, Other records, Checks and insights, Archive and restore). **Assistant use** shows how
many messages used tools and how many changes were approved, declined, expired or undone.

## The Vision Map Tree on a phone (V85)

On a screen narrower than 600 px (most phones), the Tree on **Vision Map** is laid out for reading and tapping:

- **Each row** shows its title across the full width, then its status and progress bar underneath. Tap the
  **arrow** to open or close a branch, and tap **⋮** for more.
- **Tap a title** to open the record. Rename it there, or press and hold the title on a wide screen as before.
- **Tap the status** to change it. A sheet opens with every status as a large button. For a task, the sheet also has
  **0%, 25%, 50%, 75% and 100%** buttons and a box for any other number. Choosing **Blocked** asks what is blocking
  the task before anything is saved.
- **Move things without dragging:** in ⋮, use **Move up** or **Move down** (the message that follows has **Undo**),
  or **Move to…** to put a step under another goal, or a task under another step.
- **Deep plans:** in a goal's or step's ⋮, choose **Show only this goal** (or step). **Back to the whole dream**
  shows everything again.
- **Filters:** the **Filters** menu above the tree also holds Priority, Status and Show archived. While a filter or
  Find is on, a line says how many rows are shown, with **Clear**.
- **Dream details** (on the dream row) opens the commitment, the dream's progress and the other dream cards in a
  sheet from the bottom of the screen.

## VMS on a phone (V86)

On a screen narrower than 600 px, Today, Tasks, Steps, Goals, Obstacles and Build my plan are laid out for reading and
tapping. Every button and field is at least 44 px, and no page scrolls sideways.

- **Cards.** Each task, step, goal and obstacle is one card: its title, then its status and progress, then one small
  line with the date and where it sits in the plan. Tap the title to open the record.
- **Change the status** by tapping it: the same sheet as on the Vision Map. For a task it also sets the progress, and
  **Blocked** asks what is blocking it first.
- **Reorder without dragging:** in a card's **⋮**, use **Move up** or **Move down** (the message that follows has
  **Undo**). You can still hold **⠿** and drag.
- **Create** is the **+** beside the page title. The counts under the title ("Tasks 8", "Overdue 2") are filters, one to a
  line: tap one. Search and **Filters** share one row.
- **Today** starts with your Focus. Reminders such as the weekly review and the Daily Log are folded into one line
  ("2 reminders") under Focus; tap it to open them. Each row says when it is due, how late it is and how important,
  in words; the dream shows once above its rows. **Get help**, **Break into smaller tasks**, **Unblock** and **Follow
  up** are in the row's **⋯**.
- **Build my plan:** the seven stages are numbered dots (swipe them on a small phone). **‹ All dreams** takes you
  back. When AI suggestions are off, a one-line note says so once per visit; tap **Why?** for more.
- **The assistant** button sits in the header at the top of the screen, so it never covers a card or a button.

## The assistant for everyone (V84)

- **Cards stay after a reload.** A change the assistant asked about shows again under its reply when you come back,
  until you answer it or it expires after 30 minutes. Answered cards read "Done", "You chose not to make this
  change." or "Not done: this request expired."
- **Approve all.** When one reply asks for 2 or 3 related changes, **Approve all (N)** above the cards makes them in
  order, then the assistant goes on once. Each change keeps its own **Undo**. Archive and share-link changes are
  always approved one by one.
- **Review my week with the assistant.** On **Reviews → Weekly Review**, choose **Review my week with the
  assistant**. It looks up what you did, what is late and what is blocked, asks each question in turn and fills in
  the review as you answer ("Filled in: What moved"). You can ask it to move a task or add a follow-up; that comes
  as a card. Nothing is saved until you choose **Finish review**. A review counts as one AI request for up to 12
  messages. Coming back the same week continues the same conversation.
- **One Assistant on every page.** On the pages that had a page assistant (Obstacles, Communication and others) and
  on the Plan page, **Help with this** now opens the Assistant with that page in view. It can read the form you are
  filling in and fill it for you; nothing is saved until you save. On Obstacles and Communication a change that
  breaks a rule of the page, such as a date in the past or a phone number in a message, shows the rule and cannot be
  approved. **Build my plan** keeps its own draft cards.

- **Work with my plan (MCP).** A switch at the top of the chat chooses how the Assistant works. **On**: it can look
  things up in your plan and propose changes for you to approve. **Off**: it is the Dream Coach, just talking; it
  does not read or change your plan, and if you ask for a change it tells you to turn the switch on. The words beside
  the switch say which is on, and the title reads **Assistant** or **Dream Coach** to match. The app remembers your
  choice on this device. The weekly review always works with your plan, so it has no switch.

**For admins.** **Admin → AI settings → Assistant tools → Who gets them** gives the tools to **Every participant**
or only to **These cohorts**. **Assistant accuracy** shows the last run of the assistant's test set and warns when
it is missing, below 85%, failed a safety check or used another model; you can still turn the tools on.
**Assistant use** adds the undo rate, weekly reviews, use by chat, page and review, and use by cohort.

## Use VMS in Claude (V72)

You can connect Claude (claude.ai) to your plan and ask about it in a chat: "What is on my Today?", "Which tasks
are blocked?", "Add three steps to *Prepare one concept note*".

**Connect.** Open **Account → Connected apps → How to use VMS in Claude** and copy the address. In claude.ai go to
**Settings → Connectors → Add custom connector**, name it "Vision Mapping", paste the address and choose **Connect**.
Sign in to VMS if asked. VMS then asks **Allow Claude to use your plan?**

- Claude can always **read** your plan: Today, dreams, goals, steps, tasks, blocked and late work, helpers and partners.
- **Add and change items in my plan** is unticked. Tick it only if you want Claude to add goals, steps, tasks and
  obstacles, change a task or step, or put a task on Today. Claude asks you before each change.

Choose **Allow** to go back to Claude, connected, or **Cancel** to connect nothing.

**What Claude never sees.** Private conflict notes, criticism entries, journals and anything belonging to another
person. Changes follow the same rules as the app: a blocked task needs a reason, and Today holds three tasks.

**See and undo.** **Account → Connected apps** lists each connected app with what it may do and when it was last
used, and the last changes Claude made, each with a link to the item. **Disconnect** stops Claude's access at once.
Changing your password or turning on two-step sign-in also disconnects every app, so you then connect again.

### Claude can change everything (V72.1)

Since V72.1, with **Add and change items in my plan** ticked, Claude can also add and edit vision areas and dreams,
edit goals and steps, set **start and target dates**, priorities, statuses and progress, reorder and move items, and
add or edit helpers, partners, messages, reviews and progress notes. A third box, **Archive and restore items**, can be
ticked only together with changing. Without it Claude cannot archive anything. With it, Claude shows what else would
be archived and asks you first; nothing is ever deleted, and **restore** brings it back.

**Start dates.** Dreams, goals and steps now have an optional **Start Date** next to the target date, in their forms
and in the record details. The Timeline draws their bars from that date when it is set.

**Plan a year at once.** Ask, for example: "Set start and target dates and priorities for D-001 to D-007 for the next
12 months, preview them, then save." Claude first shows a **preview** of every change, with anything that would be
refused and any child that falls outside its parent's dates. Nothing is saved until you agree. Then Claude saves
all of it, or nothing if anything changed in the meantime. "Move every date in D-002 two weeks later" works the same
way, and "Which dates do not fit together?" lists date problems.

**Undo.** Ask Claude to undo a change, or choose **Undo** next to it under **Account → Connected apps**. A change can
be undone for 7 days, as long as nothing changed that item since. Changes saved together from one preview are undone
together. If you connected before V72.1 and want Claude to archive, disconnect and connect again.

**For admins.** **Security access → Claude connector** turns the connector **Off**, on for a **Pilot** list, or on for
**Everyone**. It starts in Pilot, and admins can always connect in Pilot. An admin with *Manage roles* can add or
remove pilot accounts and make a fixed app client for a team. The client's secret is shown once.

### Claude can use all of VMS (V73)

Since V73, Claude can reach almost everything you can do in VMS on your own plan: your week plan, follow-ups,
checklists, repeating tasks, contact logs, milestones, habits, inner blockers, ideal partners, Streamline reviews,
assessments, saved reports and the learning journey. It can also put things on Today in the order you want, show
what fell behind (**Catch up**), and save **Close the day**.

**Ready-made conversations.** In Claude, open the **+** menu and choose **Vision Mapping**: *Plan my day*, *Close my
day*, *Weekly review*, *Monthly review* and *Plan 12 months*. Each one reads your plan first, asks you the review
questions, and shows you what it will save before saving.

**Files.** Ask "Export my plan to Excel" or "Give me my December report as a PDF". Claude gives you a link. It works
once, for 10 minutes, and your original workbook is never touched.

**Private reflections.** When you connect, a fourth box, **Read and write my private reflections**, is unticked. Tick
it only if you want Claude to read and write your fear and gratitude journals, attitude check-ins, Daily Log
reflections, goal gaps, setbacks, and character and relationship entries. AI must also be turned on in
**Settings → AI**. What Claude reads is sent to Anthropic. Your criticism journal and obstacle conflict notes are
never shared, because they name other people. To stop sharing reflections without disconnecting, choose **Stop
sharing reflections** under **Account → Connected apps**. Edits to a reflection cannot be undone through Claude.

**What Claude cannot do.** Change your account, password, sign-in or security settings, use admin or coach pages,
change your settings, import Excel files, make share links, take the dream commitment pledge, or delete anything for
good. The help page (**Use VMS in Claude**) lists every part of VMS and whether Claude can read it, change it, or not
reach it, and why. If you connected before V73, plan tools work at once; to share reflections, connect again.

### More with Claude (V74)

- **Bring in a plan.** Paste a plan from elsewhere and say "Bring this into VMS under Career". Claude shows every new
  dream, goal, step and task first, skips the ones you already have, and saves only after you agree. One Undo takes
  it all back.
- **Checks and help.** "Check my research dream" uses the same rules as the Dream Coach and asks you what is missing.
  "I'm stuck on T-045" finds the kind of help that fits and the partners and helpers you already have.
- **Calendar and email.** Claude can list your dated items for a week, give you a calendar file, or draft an email
  to a partner, ready to send. Claude marks a message sent only after you say you sent it.
- **What changed.** "What's changed since last week?" lists what was added, finished, late or newly blocked.
- **Growth systems.** Claude can run your wisdom morning and evening, rate your top three, keep your verses, take the
  achiever profile and the six-chain check, save chain plans, passion checks and goal gaps, and add backup paths.
  Chain answers always come with a note that this is not therapy.
- **Two new boxes when you connect**, both unticked: **Create links that show my plan or reports to people outside VMS** (needs
  changing the plan) and **Include my criticism log** (needs private reflections). Who said a criticism is never sent.
  You can stop either one in Account → Connected apps without disconnecting.
- **My situation and money (V150).** Tick **Read and change My situation and money** when you connect (off by
  default; turn AI on in **Settings → AI** too). Then ask Claude to add a skill, change your role, compare a dream with
  what you have, set a step's cost, or say what money runs short. What you marked **Don't send to AI** is never sent,
  and resume files stay in VMS. Removing a row is for good, so Claude asks first. **Account → Connected apps** can
  stop this at any time.
- **Ready-made in Claude:** Get unstuck, Clarify a dream, Break it down, Ask a partner for help, Plan my week, Bring
  in a plan, Wisdom morning, Wisdom evening, Mentoring session, Chain-cutting week, and the growth weekly and monthly
  reviews.

## Today: one daily flow (V71)

New accounts open on **Today** after sign-in. You can turn this off in Customise Today.

### Daily Log on Today

When the wisdom features are shown, the Daily Log card on Today lets you do the first two steps without leaving the
page:

1. **Read:** the chapter for the date, with **Read the chapter** and **Mark as read**.
2. **Capture:** **Capture a verse** opens the same fields as the Daily Log page (reference, your own words, life area,
   why it matters).

Plan and Reflect stay on the Daily Log page (**Open the Daily Log**). Everything saves to the same Daily Log, so the
page shows it at once. To hide the card, turn off **Daily Log** in Customise Today.

### Close the day

**Close the day** is one sheet in three parts:

1. **Your day:** the five review questions, drafted from your day.
2. **Reflect (Daily Log):** did you live it out, what happened, the lesson. Only shown with the wisdom features.
3. **Gratitude (optional):** one thing you are grateful for today.

One Save saves each part to its own place: Reviews, the Daily Log and Gratitude. Each part says *Saved* or *Not saved*.
If one part is not saved, its text stays; tap **Try again** for that part, or **Close without the rest**.

### Put my first task on Today

After Build my plan, **Put my first task on Today** adds your plan's first open task (the earliest due date, then plan
order) to today's top 3. Today then opens with that task outlined. If your top 3 is full, Today asks which one to
replace, or you keep your three.

### Catch up

When 5 or more items are late, or you have been away 3 days or more with at least one late item, Today offers
**Catch up**. It shows the late items one at a time, oldest first. For each, choose:

- **Done:** it is finished. Undo is offered for 10 seconds.
- **Do today:** it goes into your top 3.
- **Move:** to tomorrow, next week, or a date you pick.
- **Archive:** after you confirm. You can restore it later.
- **Skip:** nothing changes.

At the end you see what changed, then **Back to Today**. **Not now** hides the offer until tomorrow on this device.

### When something is stuck

A blocked task offers the same two actions everywhere: on Today, the Tasks board, the Vision Map and the details
drawer.

- **Get help** opens the Get help dialog with that task already chosen. The obstacle you add is saved on that task.
- **Break into smaller tasks** splits the task.

A blocked step offers **Get help**.

### Text you have not saved

While you write a dream, an obstacle, a message, a Daily Log reflection or Close the day, the app keeps what you type
in this browser tab. If the page reloads, the form offers **Restore what you typed** or **Discard**. The text is never
sent anywhere until you save. It is removed when you save, discard or sign out.

On a phone, Catch up and Close the day fill the screen, with their buttons in a bar at the bottom. The details drawer
also has a bar at the bottom, with Get help or Mark complete.

## Personal growth system (V66)

V66 adds daily habits, two assessments and a few short logs around the plan you already have. Nothing was removed:
every page you used before is still there, most of them under **More tools** in the sidebar.

### The sidebar

At the top, with no heading: **Today**, **Tasks**, **Dashboard** and **Ask the coach**. Below them, groups you can
fold: **My plan** (My situation, Vision Areas, Dreams, Goals, Steps, Vision Map, Build my plan, Plan checklist), **Get unstuck**
(Obstacles, Helpers, Partners, Requests), **Look back** (Weekly Review, Monthly Review, Streamline, Insights, Journal),
then **Wisdom**, **Super-achiever** and **Dream conversion**. Hover a short heading to see its full name. My plan starts
open; the group that holds the page you are on always stays open.

A small grey number beside **Today**, **Obstacles** or **Requests** says how much is waiting; **Due** beside a review
means it is due. When the sidebar is collapsed, a dot on a group's icon says the same; click the icon to see the
group's links.

**Customise** at the end of the list (also in your account menu and in Appearance settings) lets you hide groups or
links, pin up to 5 pages to the top, and turn the numbers off. Your choices are saved to your account, so your phone
shows the same sidebar. Search (Ctrl K or ⌘ K) still finds hidden pages. **Reset to default** brings everything back,
and **Undo** puts your choices back for 10 seconds.

**Collapse the sidebar to icons** with the button at the left of the header, or the `[` key; the same button brings the
words back. Your choice is saved to your account, so it is the same after you sign in again and on your other computers.

On a phone, the bar at the bottom reads Today, Tasks, Map, Dashboard and More.

### Start here: Build my plan

**Build my plan** lists the setup in order: take the profile assessment, take the full chain check, choose your current
dream and write why it matters, add goals, add steps, and write a plan for your focus chain. Each line links to its
page and is ticked when done. **Open the plan builder** opens the step-by-step builder for your current dream.

### Your current dream

On **Dream & Goals**, choose **Make this my current dream** on the dream you are working on now. Only one dream is
current; choosing another moves the mark, and your other dreams keep their status. A dream needs "why it matters" first.
Goals can have a **life area**, and each goal shows how many of its steps are done ("0 of 0 steps" for a new goal).

### Daily Log (a few minutes, morning and evening)

The page opens at the next step that is not done. The other steps are one line each, with what you did. When you save a step
it closes and the next one opens. Press the line of any step to open it yourself, also one that is done.

1. **Read**: the chapter of Proverbs for today's date (day 16 → chapter 16). Press **I have read it**, or choose a verse and
   press **Capture this verse**.
2. **Capture**: write one verse of the day in your own words, with a life area and why it matters. More verses go to the
   **Verse Library**.

#### Verses in Khmer (V136)

On **Verse Library**, press **Translate to Khmer** on a verse, then **Translate**. Claude gets the reference, the verse text,
your own words and why it matters. The Khmer is an AI draft, not a published Khmer Bible: check it, change it if you like, and
press **Keep**. Nothing is saved before that. **Simpler words**, **More formal**, **Another wording** and **Explain a word**
help with the draft. Kept Khmer can be read without AI, found by search and removed with **Remove translation**. You need to
allow AI in Account settings.
3. **Plan**: one action for today from the verse, one dream step and your top 3. The log suggests the next open step planned
   for this week; use it or choose another. Mark it done and log your minutes.
4. **Execute** (optional): score your top 3, then press **Done scoring**. Without a top 3 there is nothing to score.
5. **Reflect** (evening): did you live it out today? **Yes**, **Partly** or **No**, and one lesson. It opens by itself from
   5 p.m., or once the four other steps are done.

A day with Read, Capture, Plan and Reflect is **complete**; complete days in a row make your **streak**. Today does not break the streak until
it is over. **Today** shows a short Daily Log card.

**Proverbs in Khmer (V137).** When your installation has a Khmer Bible text, **English / ខ្មែរ** appears above the
chapter. It starts in the app's language and then remembers your choice on this device, without changing the app
language. A verse you saved, your own words and its reference stay as they are. A verse without Khmer text shows in
English. Where the Khmer version joins verses, they show as one line with both numbers.

### Today's top 3 and task diligence

On **Tasks (diligence)**, the **Today's top 3** panel above the board lets you score each of your three daily focus items: was it the
right thing, how good was it (1 to 5), and did you finish it. **Task diligence %** is the right things you finished out
of all right things, Monday to Sunday. Your top 3 holds three: adding a fourth asks you to replace one.

### Steps: backup paths and planned week

On **Steps**, **Backup path and week** lets you write another way to finish the step, the sign that tells you to
switch, which path you are on, and the week you plan to do it. Steps with no backup path show **Add a backup path**.

### Assessments

- **Profile Assessment**: ten statements, 1 to 5. Total 40–50 Achiever, 25–39 Pursuer, 10–24 Drifter. You can take it
  again after 90 days; earlier results are kept.
- **Chain Assessment → Full chain check**: eighteen statements, 1 to 10, three for each chain. The highest chain is your
  **focus chain** (a tie goes to the earlier chain). Again after 30 days. The quick check is still there.
- **Chain Plans**: one plan per chain (the limiting belief, a truer statement, one action this week), the focus chain
  first, with the inner blockers linked to it.

### Session Path

Each module has one **action step**. Ticking **I did this action step** completes the module and opens the next one. A
module completed the old way still opens the next.

### Gaps & Partners and Requests

**Gaps & Partners → By goal** lists what each goal is missing (a skill or a resource) and where it will come from. A gap
with no source shows **Source needed**. Partners show a stage: Identified, Contacted, In talks, Agreed or Declined, and
what they bring and what you offer. **Requests** (the message builder) adds their loss if they say no, your proof, and
the result.

### Private logs

**Setbacks & Attempts**, **Criticism Log**, **Character Log**, **Relationship Log** and **Passion Check** are yours only:
your coach and the AI never read them.

- A setback can be marked **Complete** once it has a lesson and a next try.
- The Relationship Log has four steps to tick: listened first, answered gently, admitted my part, did good to them.
- The Passion Check asks once a week how much energy your current dream gives you. Two low weeks in a row (2 or lower)
  suggest revisiting the dream.

### Reviews and the dashboard

The **Weekly Review** shows a summary of Monday to Sunday: complete days, verses, task diligence, planned steps done,
minutes, sessions, partner updates, requests, attempts, entries, open conflicts and setbacks, passion, and how many of
the five engines you used. On Sunday you can also pick the **top verse of the week** and write **next week's focus**.
The **Monthly Review** shows verses by life area, task diligence, steps done, complete days, retake reminders and goals
that changed. The **Dashboard** shows your current dream's launch stage, this week, the three framework panels and the
last 8 weeks.

### Reminders and downloads

In **Account**, you can turn on a morning, an evening and a Sunday review reminder (all off at first); see
[Reminders (V87)](#reminders-v87). Under **Export
your data**, **Download my data** also comes **As CSV files (zip)** or **As a PDF**, and the Excel export includes the
new sheets.

## Gaps and helpers in Build my plan (V76)

A **step** is an action. A **gap** is something a step needs that you don't have yet. A **helper** is a person or
thing that can fill a gap.

1. In **Steps**, at the end of a step, answer **Does this step have everything it needs?** You can leave it unanswered.
2. **Something is missing** opens the gap (a sheet from the bottom on a phone). Choose the kind, write **What
   exactly?**, and say whether it could stop the step. A step can have up to three gaps.
3. **Who or what can help?** says who usually helps with that kind of gap, then lists your own partners and helpers
   that fit. Search for others, or add a new person, organisation, book, course, tool or other. If the name is already
   in your lists, **Use it** picks the one you have. A gap can have up to 10 helpers.
4. The step then shows one line, such as "Missing: Money · could stop it · 2 helpers".
5. With AI on, **Suggest helpers** gives ideas for one gap, and **Find gaps in these steps** looks at all the steps of
   the goal. Approve, edit or remove each suggested gap; one you have not approved is not added to your plan. Your fear
   journal is used only when you tick the box, for that request only.
6. Under the steps, say whether the goal will be met when they are done. **Not yet** offers to add or suggest a step.
7. **Gaps and help for this dream** lists every gap. Tick **No helper yet** to see what still needs one, and choose a
   row to open it. **More** holds helpers for the whole dream.

When you add the plan, each gap becomes an open obstacle on its step, with its helpers marked **To ask**. A new person
or organisation is added to your partners as **To contact**; anything else new is added to your helpers. **Undo** on the
Plan added screen archives what was made and leaves the partners and helpers you already had.

A draft you started earlier opens with its risks and resources as gaps on the steps. A risk that had no step asks for one.

### Tasks (V76)

1. **Tasks** shows one step at a time. Steps that need tasks come first. A simple step says **Break into tasks**; you can
   do this for a step already in your plan too. It becomes a complex step when you add the plan.
2. Type under **One task per line** and press Enter, or paste a list of up to 20 lines. A step can have 40 new tasks.
3. Below each task choose its owner, date, hours and priority. **Confirm owner** means the AI thinks someone else does this
   task; choose who. If a date is after the step's date, the task says so and offers the step's date.
4. The **⋮** menu holds the rest: **Can't start yet**, move, merge, notes and **Remove**. Remove can be undone for 10 seconds.
5. **Can't start yet** asks what is missing, as for a step. When you add the plan, the task is Blocked for that reason and
   shows in Today's Stuck group.
6. "This might be two tasks" is only a hint. **Split** makes two; **It's one task** hides it.
7. With AI on, **Suggest tasks for {n} steps without tasks** works through the steps one by one. You can cancel at any time.
8. Say whether the step is done when its tasks are. **Next step without tasks** goes to the next one.

Tasks keep this order on the vision map, in the step's record, and on the **Tasks** page when it shows one step.

### When (V76)

**Dates** lists your dream, goals, steps and tasks in order. A date already in your plan is locked here; change it on the
Timeline after adding.

1. A row with a problem says what is wrong and offers a fix, such as **Use {date}**, **Move to {date}** or **Pick a date**.
   Turn on **Problems only** to see just those rows.
2. **Suggest dates** fills only the empty dates. **Fix all** also moves dates that do not fit. Both show every change first;
   nothing changes until **Apply**, and **Undo** stays for 10 seconds.
3. A later date for the dream itself always asks first, because it changes the dream at once.

**Your weeks and reviews** checks the plan against your time.

1. Set **Hours a week** and **Days you work on your plans**. They are saved to your account, used on Today too, and also
   found in Account settings under **Time for your plans**.
2. The chart shows the hours of each week: what is already in your plan and what is new. The dashed line is your hours.
   **Show as a table** gives the same numbers. An item's hours are spread from its start to its due date.
3. Items without hours or a date are not in the chart. **Add hours** lists them on Tasks; **Add dates** shows them above.
4. When a week is too full: **Spread the work**, **Give me more time** (a later dream date), **I have more hours**, or
   **It's fine as it is**.
5. Choose your reviews: daily, weekly, monthly (a day from 1 to 28, or the last day) and quarterly. Each says where it shows
   and when it is next. Reminder emails are turned on in Settings, not here.

Today's weekly review notice now comes on the day you chose. Without a chosen day it still comes after 7 days.

### Check and add (V76)

1. **What this will create** counts the goals, steps, tasks, obstacles, helpers and new contacts. Choose a count to see the
   names. **What this changes** shows only when something already in your plan will change.
2. **Before you add** is one list, in the order of your plan:
   - **Needs fixing** has to be fixed first. Use the fix on the item, or **Show me** to open it.
   - **Your call** is yours to decide: fix it, or choose **Keep as is**. If you change a kept item later, it asks again.
   - **Ideas** never hold you back. **Add a helper** and **Make it fit** take you to the right place.
3. When you open an item from here, **Back to Check and add** brings you back.
4. With AI on, **Ask AI to look** gives more ideas, marked **AI suggestion**. It runs only when you choose it.
5. If **Add plan** can't be pressed, the reason is beside it. Choose the reason to go to those items.

**Undo for 7 days.** After adding, **Undo** is on the Plan added screen, and for 7 days on the dream's page and in Build my
plan. It archives what was added and puts back what was changed. Once something in that plan has changed, Undo is refused, and
you can archive items one by one on the vision map. If the Dream Coach made the dream for this plan, choose **Undo all** to
archive the dream too, or **Undo plan only** to keep it.

## Move dates (V112)

**Move dates…** is in the menu of a row on the Timeline, under **⋯** of a task, step or goal, beside **Build my plan**
on a dream, in Date problems (**Other date…**) and on Today (**Move to… pick a date**).

1. Choose **This and everything under it** or **Only this**.
2. Choose how far: **Tomorrow**, **Next Monday**, **1 week later**, **2 weeks later** or **Pick a date**.
3. Read the sentence: what moves, by how many days, and the last day. **Show all dates** lists each one.
4. If a date does not fit, choose **Move it too**, **Extend … to …** or **Choose another date**.
5. Press **Move**. **Undo** stays for 10 seconds and brings back every date.

Finished items keep their dates. Tick **Only what is late** to leave the rest where it is.

In **Catch up**, late items are listed by goal first. **Move them together** opens this window for that goal,
**One by one** goes through its items, and **Skip** leaves them for later.

## Items with no date and paused dreams (V112)

**Items with no date** (the line on Today, or the Timeline) lists dreams, goals and steps without a date. Each line may
hold a suggested date with its reason. Nothing is saved until you press **Save** or **Save all**; both can be undone.
**Not now** hides a line for 30 days on this device.

A **paused** dream rests: its steps and tasks are not on Today, not in reminders and not called late. When you make it
active again, you are offered once to move its open dates later.

## Reminders (V87)

The **Reminders** card is in **Account**. It has three parts.

- **What:** the morning reminder (due work, your focus and reviews), the evening one, plan your week, the weekly review and
  the report reminder.
- **When:** the morning and evening time and your time zone. You get at most one message in the morning and one in the
  evening, and none on a day with nothing to say.
- **Where:** your email, your devices, or both.

Messages are in the language you use in the app. **See an example** shows tomorrow's morning message without sending it.
**Send a test** sends one now and says for each place if it was sent.

**From the message.** Each item has **Done**, **Move to tomorrow** (when it is due or late) and **Open**. Done and Move open a
small page; press the button there to make the change, without signing in. **Undo** is there for 10 minutes. A link works
once, for 48 hours. Someone you forward the email to can use its links, so take care who you send it to.

**On your phone.** On the card, choose **Turn on notifications** and allow them in the browser. On an iPhone or iPad, add
Vision Map to your Home Screen first; the card shows the steps. A notification shows only numbers, for example "2 tasks
are due today", so nobody can read your plan on a locked screen. Turn on **Show task names** if you want the names. **Your
devices** lists where reminders show and lets you remove one. Signing out or changing your password also stops them.

**When you are away.** After 3 days without a visit or a change, the daily reminders rest. You get a short message on days 3, 7
and 14, then nothing. Come back and your reminders start again the next day.

**Stop them.** Every email has **Turn off these reminders** at the bottom: one press, no sign-in.

## The Tasks board on a computer (V88)

- **Titles show in full.** Point at a step name to see its goal and step.
- **Fold a column** with the double arrow in its heading. It becomes a narrow strip with its name and count; press the
  strip to open it. Folding only hides cards from view. **Completed** and **Paused** start folded. Your choice is kept on
  this device, and each board (Goals, Steps, Obstacles and the others) keeps its own.
- **Drop a card on a folded strip** to move it there.
- **More columns to the side?** The edge of the board fades and a round arrow button appears. Press it to go one column
  further, or swipe sideways, or hold Shift and turn the mouse wheel.
- **Move a card with its status menu** and the board scrolls to it and highlights it for a moment.
- **Completed** shows the 20 tasks you finished last. **Show all** shows the rest until you leave the page. A search, or
  the completed filter, always looks at all of them.
- **A blocked card** has **Get help** and **Break it down** next to each other. Break it down splits the task into smaller
  tasks.

On a phone the board has not changed: one column at a time, chosen by the tabs.

## The Dashboard on a phone or tablet (V89)

Since V102 the folded cards are inside three topics: see [A shorter Dashboard (V102)](#a-shorter-dashboard-v102).

On a phone the Dashboard starts with your work.

- **At the top:** your greeting, **Filters** and **+** (a new task). **Filters** holds the Vision Area and Period menus. When
  one is on, the button shows how many, and a line under the date says what you see, such as "Career · This quarter". Tap
  the line to change it, or **Clear** in the sheet to go back to everything this month.
- **Next up:** **Start next task** starts the first task that waits. Tap a circle to complete a task, or a title to open it.
- **Summary:** your overall progress, then **Due**, **Late** and **Blocked**. Tap a number for its list.
- **Folded cards:** Growth, Energy, Gratitude, Your objectives and Streamline show their answer in one line, such as "Energy:
  0 charge · 5 neutral · 0 drain". Tap to open one. It stays open until you close the browser tab.
- **The Growth chart:** tap a line's name to hide or show it, or choose **View as table**.

On a tablet the cards sit in two columns and nothing is folded. On every touch screen buttons are at least 44 px.

**Reminders** are now one line on the Dashboard at every width, such as "Reminders: morning at 08:00 · Change". **Change**
opens the settings in **Account**.

## Fingerprint or face sign-in (V91)

Your administrator decides whether you can sign in with the fingerprint, face or PIN you use to unlock your phone or
computer. Vision Map never receives your fingerprint or your face: your device checks it and only tells Vision Map that
it was you.

**Add this device.** Go to **Settings → Security → Fingerprint or face sign-in** and press **Add this device**. Confirm
it is you (a code or, if you already have a device, your finger or face), give the device a name and follow what your
device asks. Add only a device that you alone use: anyone who can unlock it could sign in as you. You can save up to 10
devices. A device marked **Saved in your cloud account** (Apple or Google) also works on your other devices signed in to
that account. If the card is not there, your administrator has not turned it on for you; if it says "This device has no
fingerprint or face sign-in", use another browser or device.

**Sign in.** On the sign-in page press **Sign in with fingerprint or face**. You do not type your email: your device
shows the accounts it holds. You are not asked for a two-step code. Your password and Google keep working.

**Verify it's you.** When Vision Map asks you to confirm a risky change, press **Use fingerprint or face**, or **Send a
code instead**.

**Lost or replaced a device.** Sign in with your password or Google and **Remove** the device under **Settings →
Security**. This also signs out the sessions it opened. If you cannot sign in at all, ask an administrator: they can
remove all your devices (they can never add or use one). Changing your password does not remove your devices; the email
about the new password says how many you have.

**For administrators.** **Settings → Security access → Biometric sign-in** has two switches, both off at first.
*Biometric sign-in* turns it on for Admins (and off for everybody, Admins included). *Let other users use it* adds
everyone else. Turning either off signs out the people it covered; their devices are kept and work again when you turn
it back on. The server must be set up first (`WEBAUTHN_RP_ID` and `WEBAUTHN_ORIGINS`, see the README). **Two-step
sign-in** shows how many devices each person has and lets you remove them all, with a reason.

## Sign in by email (V93)

When an Admin has turned it on, **Sign In** has **Email me a sign-in link** (or, for Admins only, a small link
**Admin: sign in by email**). Type your address and press the button. Whatever the address, the page says an email is on
its way if the address can use it.

The email has a **Sign in** button and an 8-digit code. Both work once, for 10 minutes; a new email replaces the old one.

- **The button** opens a page that shows part of your address. Press **Sign in** there; the browser where you press it is
  signed in. On another device, tick **Remember me on this device** if you want to stay signed in.
- **The code** works only in the browser where you asked for the email. Type it there.

If you use an authenticator app, it asks for its code next, as after a password. Admins and coaches need an app before
they can sign in by email; people whose second step is an email code cannot use it. Either way the email says what to do.

**The first time.** If your account has a password that was never confirmed through your email, VMS asks once: "Did you
create the password of this account?" Choose **Yes, keep it**, or **No, remove it** and set a new password; the old
password, every other session and remembered device stop working.

After a sign-in from a browser not used before, you get a short email. If it was not you, its **This was not me** link
opens the password reset.

**For Admins.** **Settings → Security access → Passwordless sign-in** has **Email sign-in** (Admins) and **Let other users
use it**. Saving needs a reason and a "Verify it's you" code. Turning one off stops unused emails and ends email sessions.
**Send me a test email** checks the mail server; **Turn all off** turns everything in the section off in one save.


## Behaviour check (V92)

An extra check that notices when someone else seems to be using your open session, from the rhythm of your typing and
how your mouse moves. It never signs you in and never blocks your account. It is off until an Admin turns it on **and**
you agree.

**Turn it on.** **Settings → Security → Behaviour check → Read and turn on**. Read the five points, then **I agree, turn it
on**. It works on a computer with a keyboard; on a phone nothing is measured.

**What is measured:** how long you hold keys, the time between them, pauses, how often you press Backspace, and how fast
and straight your mouse moves. **What is never collected:** what you type, which keys you press, passwords, codes or
email fields, or where your mouse is on the screen. Only summary numbers for each 100 key presses leave the page.

**Learning.** The card shows "Learning" with a percentage until it has seen 10 blocks on 3 different days. It learns only
in a session where you used two-step sign-in or "Verify it's you", so nobody else can teach it.

**When it looks unusual.** While your Admin has chosen "Only record", nothing is shown. With "Ask to verify", the page
asks "Is it still you?". Press **Verify it's you** and type the code: your unsaved text stays and you can go on; you are
not asked again in that session for 8 hours. **This was me, stop asking** pauses the check for 7 days. After five wrong
codes that session ends and you get an email; sign in again as usual.

**Your choice.** **Pause for 7 days**, **Start learning again**, or **Turn off and delete my data** at any time. Download
all your data (**Settings → Account**) to see your consent history and the averages kept for you. Admins see counts
only, never your numbers or results; coaches see nothing.

**For Admins.** **Settings → Security access → Behaviour check**: switch 1 turns it on for Admins who agree, switch 2 lets
other users agree, and "When it looks unusual" chooses **Only record (test)** or **Ask to verify**. Keep "Only record"
until the 4-week test (BRD 92 phase 4) says go. Each change needs a reason and "Verify it's you".

## When something could not be saved (V94)

If a save, archive or delete is refused, the window you were working in stays open and tells you why. Everything you typed
is still there.

- **In a form,** the message is above the buttons. Fields that need a change are marked, with a sentence under them such as
  "Use at most 220 characters.". Correct them and press the same button again.
- **In a question** such as "Archive this record?", the reason is shown there. Try again, or press **Cancel**.
- **For many records at once,** you see how many worked ("3 of 5 archived.") and which did not, with the reason. **Try
  again** repeats only those. **Close** leaves them selected.
- **Without internet,** the form says VMS could not be reached and keeps your text. Try again when you are back online.
- **While it is saving,** the window cannot be closed. If it takes longer than 30 seconds you can close it; check the list
  before you try again, because it may still have been saved.

A message on the page itself, with **Retry**, means only that the list could not be loaded.

## Many changes at once with the assistant (V90)

Ask for everything in one message: "Add 5 vision areas: Career, Health, Family, Finance, Learning", or "Plan my marathon:
a dream with goals, steps and tasks". The Assistant answers with **one table** of up to 200 changes.

- **Choose.** Every row is ticked. Untick what you do not want; what belongs under it goes too. Rows that break a rule are
  not ticked and say why. Rows already in your plan are skipped. Changes to an item show the old and the new value.
- **Approve and run** saves the ticked rows. Nothing is saved before that. **Not now** drops the table. A table you leave
  for 24 hours expires.
- **Watch, or leave.** The card shows each row as it is saved, with a link to the new item. You may close the page: the work
  goes on. A ring on the Assistant button shows how far it is. If reminders reach your devices, one message says when it is done.
- **If something is not saved,** the rest still is. A short problem on the server is tried again by itself. Then choose
  **Retry failed**, or **Fix with the assistant** to get a corrected table for rows with a wrong value. Nothing is added twice.
- **Stop the rest** stops the rows that have not started.
- **Undo all** puts back everything the table changed, for 7 days. It tells you what it could not undo, for example an item
  you changed later.

**Account → Changes made together** lists the tables of the last 30 days, also the ones you approved in Claude.

**In Claude (claude.ai).** Ask for many changes in the same way. Claude shows them, asks you once, and tells you how it goes.

**For admins.** **AI settings → Batches of changes** shows counts by week: how many, how many were saved, and why the others
were not. A week with fewer than 10 people is not shown.

## The Vision Areas table (V95)

**Vision Areas** shows what is happening in each area without opening anything else.

- **Name.** Press it to open the area (V142). To see its dreams, press **View dreams** in that window or in the ⋮ menu. Your vision statement is on the line below; point at it, or move to it
  with the Tab key, to read all of it.
- **Dreams.** The number of dreams, with the number of goals below. An area without dreams offers **Add dream**.
- **Progress.** The average of the area's goals, the same number as on the Dashboard. "—" means there are no goals yet.
- **Next target.** The earliest target date of the dreams that are not completed. A late date is red and says how late it is.
- **Chips above the table** count your areas. Press one, for example "1 with overdue dreams", to see only those; press it
  again to see all. The filters stay in the page's address, so you can save a filtered list as a bookmark.
- **On a phone** each area is a short card. Tap the name to open it. The ⋮ menu has **Move up** and **Move down**.

If you see "Dream and goal numbers could not be loaded.", your areas still work. Press **Retry**.

**Archiving an area.** Use **Archive** in the row menu. It archives the area and everything under it. "Archived" is no
longer in the **Status** field, because it changed only the word. If an area still has that status, its form says "This area
is not fully archived": choose another status, or use **Archive**. On the board, turn on **Show archived** to see it.
**Restore** brings back the area with all that was archived with it (see *Archive and restore* below).

## Long titles in tables (V96)

On a computer, the tables of **Dreams**, **Goals** and **Steps**, and the table view of the **Vision Map**, show every title in
full. The title column is wider and takes all the free space; a long title continues on the next line.

If a table has more columns than fit on your screen, scroll it sideways to see the rest. Closing the sidebar also gives the
title more room.

## Long titles on Obstacles (V97)

On a computer, the list on **Obstacles** shows every title in full, in a wider column. On a large screen, **Where** and
**Next action** become wider too.

In the **Action** column the next step, for example **Ask Dr Sok Dara**, stands on the first line. The help icon and the ⋮ menu
are directly below it. If the table is wider than your screen, scroll it sideways to see the rest.

## Shorter forms (V99)

- **Save is always there.** In every form the buttons **Save**, **Save & add another** and **Cancel** stay at the bottom while you scroll the
  fields. If something could not be saved, the reason is just above them.
- **Only the first fields.** A new dream asks for six things; a goal, a step and a task for five.
- **More details.** Everything else is behind **More details**; the line below it names what is inside. It opens by itself when you edit
  something that already uses one of those fields, or when one of them needs correcting. Progress and actual hours appear when you
  edit a task.
- **Rank.** Press **What is this?** for the explanation.
- **A clear dream.** Below the fields of a dream stands a small question. It gets a tick when your answer is clear enough.
- **Messages.** The helpers are in one line above the message; slide the line sideways to see the rest. With AI on, **More with AI** opens
  the AI helpers.

## The first minutes (V99)

1. A new account opens on **Today** with one button: **Start my first dream**.
2. Choose a part of your life, press **Next**, and describe the dream. You can press **Use the form instead** for the plain form.
3. **Build my plan** opens. Add goals, steps and first tasks, then add the plan.
4. Until your first task exists, Today shows **Your first plan** with what is done, and a button to the next open line. **Hide** takes it
   away.

- Nothing is called due before you have a dream. Your first weekly review is due seven days after it.
- The assessments and the 2-minute check are on **Build my plan**, once you have a dream.
- **Create task** without a step (or a goal, or a dream) tells you what to make first and takes you there. Then the form you wanted opens.
## Lists, search and unsaved text (V98)

**One toolbar on every list.** Tasks, Goals, Steps, Dreams, Vision Areas, Obstacles, Who can help and Requests have the same
line above the list: the search box, **Filters**, and **Board** or **List**. The number on **Filters** says how many are in use.

**You always see why a list is short.** Each filter in use is a chip below the search box, for example "Status: In progress".
Press its **x** to remove one, or **Clear all** to remove them all.

**Your list waits for you.** The search, the filters, the sorting and the page number are in the page's address:

- Open a record and press **Back**: you see the same list, at the same place.
- Reload the page, or save it as a bookmark: the same list opens again.
- To start from the full list, press the page's name in the menu.

Because of this, the words you search for in a list also appear in your browser's history. Keep that in mind on a computer
that other people use.

**Today's top 3** on Tasks is one line. Press **Score today** to score your three tasks.

**Unsaved text is kept.** You closed a form by accident, or the page reloaded? Open the same form again. It says "You have text here
that was not saved." Press **Restore what you typed** to go on, or **Discard** to remove it.

- It works for new and saved vision areas, dreams, goals, steps, tasks, obstacles, people, resources and messages.
- The text belongs to that form and that record, and stays in this browser tab only. It goes when you save, discard, sign out or
  close the tab.
- Your private notes about a conflict, passwords, codes and settings are never kept this way.

**Search finds your records.** Press **Ctrl+K** (**⌘K** on a Mac), or **Search** in the menu, and type at least two letters of a
title, a name or a code such as T-012.

- You see pages and actions first, then your vision areas, dreams, goals, steps, tasks, obstacles, people, resources and requests,
  at most five of each. The small text says where a record belongs, for example the goal of a step.
- Use the arrow keys and **Enter**, or press a result, to open it. **Show all in Tasks** opens the list with the same search.
- Archived records and your private reflections, such as the journal, are never found. Nobody else's records are either.

**On a phone,** press **+** beside the title to add a person or a resource, or to write a message. On the Timeline, press **Filters**
to choose what you see.

**One name for a page.** Communication is now called **Requests**, as in the menu, and Modules is called **Session Path**.

## When a page cannot be opened, and new versions (V100)

VMS no longer turns white when something goes wrong. The menu stays, and the place of the page says what happened.

- **You are offline.** The page opens by itself when the connection is back. You can also go to another page, or back.
- **The connection was lost,** or the page's file could not be loaded: press **Try again**.
- **Something went wrong on this page.** Press **Try again** or **Go to Today**. If it happens again, use **Report an issue** and give
  the reference shown.
- **This part could not be shown.** Only one chart, window or panel failed. Press **Retry**; the rest of the page works.

What you saved is safe in each case.

**New versions.** When a new version of VMS comes out while you have it open, the next page you open loads it. You do not need to do
anything. If a form is open or you have text that is not saved, VMS leaves it alone and says "A new version is ready". Save your text,
then press **Update**.

**In Khmer.** VMS loads the Khmer texts when you choose Khmer. If they cannot be loaded, VMS opens in English and tells you in Khmer.
Press **ព្យាយាមម្តងទៀត** (Try again); your choice of language is kept.

## Changing a status, and taking it back (V100)

In the lists of tasks, steps and goals, press the status and choose the new one. This now works on a computer as on a phone. **Blocked**
on a task asks what is blocking it.

After each change of status a message says what changed and has **Undo**. It puts back the status, the progress and the reason for being
blocked. It stays until you close it or go to another page. This works in the lists, on the boards, on the Dashboard, on Today, on the page
of a task, step or goal, and in the Vision Map.

- The row stays where it is until the list is loaded again, also when it no longer fits your filter.
- If finishing a task also finished its step or goal, Undo opens those again.
- If the item was changed somewhere else in the meantime, Undo changes nothing and tells you.

## Archive and restore (V102)

**Archive** hides a record and everything under it. Nothing is deleted. **Undo** in the message, or **Restore** later, brings all
of it back as it was: status, progress, dates, order and links.

- **Undo** shows after every archive: in the lists, on the Vision Map, on the Timeline, on a record's own page, in **Catch up** on
  Today, and after archiving several records at once.
- **A single task** is archived with one press, because Undo follows. A goal, step, dream or area asks first and says how many
  records go with it.
- **Restore** says what came back, for example "Restored: 1 goal, 2 steps, 6 tasks." If that was a mistake, press **Undo**: exactly
  the same records are archived again.
- **What you archived on its own earlier stays archived** when you restore the goal above it.
- **Restore one step or task** of an archived goal: it comes back with the goal above it. The message says how many others are
  still archived. **Restore all** brings them back too.
- **Records archived before this version:** VMS does not know what was archived together, so it asks: **Restore all**, or only
  that record.
- **Left behind by an earlier Restore?** Open the goal, step or dream. A line such as "6 tasks under this step are still
  archived." offers **Look at them**, **Restore all** and **Leave them archived**. It shows until you choose one.
- **Delete permanently** is for archived records only and cannot be undone. The question names the record and says how many
  goals, steps and tasks go with it, archived ones included.

## Names, keyboard, Daily Log and the page of a dream (V101)

### Page names

Each page has its own name in the browser tab, the history and your bookmarks, for example "Tasks | Vision Map". The page of a
dream, goal, step or task shows its title. Other people who use the same computer can read these titles in the browser
history. Partners, journals, logs, reviews and messages are never named there.

### Using VMS with the keyboard

- **Skip to the page** appears when you press **Tab** once on a page. Press **Enter** to go past the menu; the next **Tab** is
  the first button of the page.
- **After you open another page,** you are at its heading, and a screen reader reads it. The next **Tab** goes to the first
  button of that page.
- **Going back** in the browser returns you to the place on the page where you were.

## Show and hide (V102.1)

Press the **eye** on a vision area, dream, goal, step or task to take it off your lists. A message says what was hidden,
with **Undo**. A crossed eye shows it again.

- Hiding a parent hides everything under it. Show the parent and each child returns to its own setting.
- A row under a hidden parent says which one, such as "Hidden with goal G-004", and offers **Show goal G-004**.
- Turn on **Show hidden** to see hidden rows, faded and marked "Hidden". With it off, a list says "3 hidden. Show".
- Today, the Dashboard lists, Search and the choices in forms leave hidden records out. Search has its own **Show hidden**.

| | Hide | Archive |
|---|---|---|
| What changes | Only what the screens show | The record is put away, with what is under it |
| Progress and reports | Still counted | No longer counted |
| Undo | The eye, at any time | Restore |

Hiding is not privacy: reports, the PDF, the Excel file and your account export include hidden records.

## Changing a value where it stands (V103)

- In a list or on a card, press the **priority**, **date** or **status** and choose. It is saved at once.
- For a date choose **Today**, **Tomorrow**, **Next Monday**, **A week later**, type a date, or choose **No date**.
- On a phone a sheet opens from the bottom. The date sheet also offers the priority.
- **Undo** in the message puts the record back. If a change cannot be made, the reason stands under the row with
  **Try again** or a link to what is needed.
- Completed records show priority and date as text; change them in the record's details.

## Keys, selecting on a phone and Columns (V103)

- With a computer keyboard, press `j` or `k` to go to a row or card. Then `s` changes its status, `p` its priority, `d`
  its date, `x` selects it and `u` undoes the last change. Press `?` for the whole list.
- On a phone, press **Select** in the toolbar, tick the cards and use the bar at the bottom. Press **Done** to leave.
- On Tasks, Goals, Steps and Dreams, press **Columns** to hide what you do not need. It is remembered on this device.

## Changing several records at once (V103)

1. Tick the records on Tasks, Goals, Steps, Dreams, Obstacles or People. Tick the box in the heading for a whole page;
   **Select all … results** then takes the rest.
2. In the bar choose **Status**, **Priority** (**Severity** on Obstacles) or **Date**. The choice is saved at once.
   **Date** sets one date for all, or moves each date by days or weeks.
3. Press **Undo** in the message to put everything back.

VMS asks once when it needs something, such as what is blocking the tasks. When some records cannot be changed, it lists
them with the reason; they stay selected. Records hidden by a filter or search leave the selection, so only what you see
is changed. Archived records are left out, and completed ones keep their priority and date.

## The same numbers everywhere (V102)

- **Late, blocked, at risk and off track** mean the same on the Dashboard and in the Management report. **What is this?** next to
  the figures gives each rule in one sentence.
- **Blocked** counts blocked tasks, and steps with an open critical obstacle. Press it to see both, each with what holds it up.
- **"All clear"** shows only while no goal is off track and no critical obstacle is open, also not on something you hid. Hidden
  items count here without their names: "1 more in hidden items".
- **A wrong address** shows "This page does not exist" with **Go to Today** and **Search**.
- **Dates** in lists show the year only when it is not the present one.

## Coach and admin pages (V104)

**Coaching (coaches).** Open wellbeing alerts stand first, then **Needs you**: everyone quiet for 7 days or more, or with a
reason such as overdue work. The row says why and when you last wrote. Search by name or filter by cohort and reason.

On a participant's page the reasons and **Write a comment** are at the top; **Comment** beside a goal or step fills in what
it is about. **Previous** and **Next** follow the list you came from. Text you have not sent is kept for that person. The
plan is read-only.

A number beside **Coaching**, and a line on Today, mean that a wellbeing alert is open. While a coach is blocked,
their open alerts show to the administrators. VMS is not an emergency service.

**Cohorts (admins).** **New cohort** asks for the name and coach and then shows the join code. **Open** a cohort for its
members, AI switches and actions. A new join code stops the old one and cannot be undone; archiving a cohort and removing a
member can be undone from the message that follows.

**Security log.** Choose a topic or event, an outcome and dates. With *View users* you see names; otherwise account numbers.
From a person's panel on **Users**, **See in the security log** opens the log for that account.

## A shorter Dashboard (V102)

The first screen answers three questions: what do I do next, what is wrong, and how far am I.

- **Next up** and **Overall progress** are as before, with your current dream below them.
- **Needs attention** shows at most three lines, the most serious first: critical obstacles, blocked work, late tasks, then gaps in
  the plan. Press a line to go there. When nothing is wrong, one line says so.
- **Progress, Habits and growth** and **Plan quality** are three topics, each one line with its most important figure. Press one to
  open it. VMS remembers on this device which ones you opened, for each person.
- **One progress chart** is left, under **Progress**: steps and tasks done each week, for the last 12 weeks. Each line has its own
  shape as well as its own colour. Press a name to hide or show its line, or choose **View as table**.
- Figures that need a week plan first are one line, such as "3 figures start when you plan this week", with **Plan your week**.

## The Orbit theme (V102.2)

In **Settings → Appearance → Theme**, choose **Orbit** (navy and electric blue). You can also pick it under
**Interface style** and keep Light, Dark or System.

- Today starts with a banner. Tap a count (to do, late, done today, waiting) to jump to that group.
- Your reminders and Daily Log sit side by side on a wide screen, and one above the other on a phone.
- Orbit uses its own blue. Your accent and background are kept for the other styles.
- To go back, choose another theme. **Undo** brings Orbit back.

## The Liquid Glass — Premium theme (V102.3)

In **Settings → Appearance → Theme and mode**, choose **Liquid Glass — Premium**. You can also pick it under
**Interface style** and keep Light, Dark or System.

- Under **Interface style**, **Transparency** switches between **Glass** and **Solid**. Solid is easier to read.
- It stays solid while High contrast is on, or when your device asks for less transparency or more contrast.
- It uses its own blue. Your accent and background are kept for the other styles.
- To go back, choose another theme. **Undo** brings it back.

## Staying on the page (V121)

- In the drawer, tap a linked record (a goal, step, task, blocker, helper, partner or message) to see it in the same
  drawer. **Back to …** returns. **Close** (or Esc) closes the drawer and you are where you started.
- **+ Task**, **+ Step**, **+ Obstacle**, **+ Partner**, **+ Message** and **Edit** open a window over the drawer. Save or
  close the window, and the drawer is still there.
- In a form, a link such as **Add a step first** opens a second window. What you typed in the first one stays.
- The dream or vision area in the path at the top of the drawer opens its edit window, with **Open the map** or
  **View dreams** if you want to go there.
- **Full screen** still takes you to the record's own page.

## The Vision Map tree in columns (V122)

- **The card at the top** is your dream. Tap its title to open another dream. Change its status, priority and target date
  right there. **3 late** and **2 blocked** show only those rows. **Add goal** adds the next goal.
- **The columns** are Plan item, Priority, Due date, Status and Progress. They are the same for goals, steps and tasks.
- **Finish a task:** tap the circle in front of it. It becomes Completed, 100%. Tap again and it is Not started, 0%.
  **Undo** in the message brings back what it was.
- **Change a priority or a date:** tap it in the row and choose. The row says **Saved**.
- **Open a goal, step or task:** tap its title. To rename it, choose **Rename** in ⋮, or press Enter on the row.
- **Add below:** tap **+** on a goal or a step.
- **Hide or archive:** in ⋮. A hidden item shows a crossed eye; tap it to show the item again.
- **Work on several rows:** choose **Select** in **View**. The circles change to square boxes until you leave Select.
- **Move a row:** point at it and drag the dots at its left edge. On a phone use **Move up**, **Move down** and
  **Move to…** in ⋮.
- **See more rows:** choose **Compact** in **View**. It is kept for this tree on this device.
- **Keyboard:** ↑ ↓ move, → ← open and close, **Space** ticks a task, **Enter** renames, **N** adds, **/** finds.

## Buttons, status and priority (V123)

- A **status** shows as a colour, a sign and a word: In progress (blue circle), Blocked (rose, prohibited), Completed
  (green check), Waiting (amber clock).
- A **priority** shows bars: one for Low, two for Medium, three for High; Critical has a triangle.
- A button that deletes something for good is red text with a bin, and always asks first.
- In **Appearance**, the preview works: try a status and a priority, **Delete** with **Undo**, and **Focus mode**.
  Nothing in the preview is saved to your plan.

## Learning and growth pages (V107)

- **Archive** puts an entry away at once. Press **Undo** in the message, or **Show archived** and **Restore** later. This
  works in the Journal, the four logs, the Verse Library and Strengths & gaps.
- Text you typed but did not save is offered again in the same browser tab, until you sign out.
- From 10 entries on a log has a search and **Filters**. It shows the latest 30 entries first.
- One line on each private page says **who can read it now**. **Change who can read it** opens your Account settings.
- **Add to my plan** makes a task from a next try, a change you planned, this week's action or a first test. Change the words
  if you like, choose the step and save. The entry then shows the task; the task does not show the entry.
- In the Criticism Log, tick **I made this change** when you did it.
- **Chain Plans** opens the plan that matters now. Press another chain to open it. Tick **Done** when this week's action is
  done. In a new week, **Use again** copies last week's action.
- The page of a goal has the line **Setbacks and attempts** when you logged any for it. Only you see it.
- Each check says how strong a **barrier** is: weak, medium or strong. Start with the strong one.
- You can stop in the middle of a check and **go on** later in the same browser tab. **Start again** clears the answers.
- **Session Path** starts with **Where I am**: your next lesson, this week's action, what is still open, and a check you can
  take again. Press the button to open the lesson.
- Finish a lesson with its action step **or** its exercise. Then press **Next lesson**.
- Some lessons are done on another page. There, a bar at the top says what to do and leads **Back to the lesson**.
- Press **When do I use this?** at the top of a page to see when it helps, how long it takes and what comes after.

## Looking back and sharing (V110)

- **Weekly Review** and **Monthly Review** have one button for the time you look at. It says **Write**, **Continue** or **Open**
  the review of those days. **Write another** makes a second one.
- Text you did not save in a review is kept for the browser tab. Open the review again and take it back.
- In **Insights**, press the name under a lesson to open the review or obstacle it came from.
- **Past reviews**, **Insights** and **Reports** keep your search and filters. Come back and the list is as you left it.
- A saved report has the tab **Share and download**. Choose the language and the sections once; every file uses them.
- While a report is in progress you can take a **draft copy**. Links and your coach need a final report.
- Copy a new link before you press **Done**: it is shown only once. **Stop** asks first, and a stopped link never opens again.
- Someone who opens your report reads it in the language of the report and can change it at the top.
## Unfinished plans and the Assistant (V113)

- **Build my plan** lists your **Plans in progress**. A draft is kept for 90 days after its last change. In the last 14 days it
  says when it will be deleted; press **Keep it** for another 90 days.
- Choose any dream in **Dream to plan**. Your current dream does not change.
- **Discard draft** can be taken back with **Undo**, until you leave the page.
- **Start a dream** and the message box of the **Assistant** keep what you typed for the browser tab. Suggested changes stay
  while you look at another stage.
- The helper has one name, **Assistant**. It was called Dream Coach.
- When AI cannot help, a small line says why. **Allow AI** turns it on there. **Hide** takes the line away on this device; the
  switch is always in **Account**.
- AI is asked only when you press a button. **AI requests left** shows the smaller number of the draft and the day; press it to see
  both.
- When something fails, press **Try again**. After an AI error, nothing in your plan has changed.
- **Not now** on a Streamline suggestion hides it for 90 days. Press **Undo** to bring it back.


## Who can help: finding the right one (V109)

- The **board** of People and of Requests shows everything that matches, not one page of the list. With more than 200
  records it says so; use the filters to see the rest.
- The numbers under **Helps with** on **Resources** count resources only. When only people help with a category, the
  page says so and links to them.

## The page of a person (V109)

Open a person from the list to see where you stand with them.

- At the top: their stage, which you can change there (**Undo** takes it back), and the next thing to do. **Ask
  {name}** shows when you have not asked them yet about an obstacle; otherwise **Write a message**.
- **Now** lists the open obstacles they can help with, how far the help is, and what comes next.
- **What happened** shows messages, contacts and stage changes together, newest first. Choose **Messages** or
  **Contacts** to see one kind. Drafts stand above the list until you send them.
- **About** shows the details you filled in. **Integrity check** and **Linked work** open when you press them.
- An archived contact can be brought back with **Undo**. An archived person's page offers **Restore** only.

## Finding who can help (V109)

- **Helps with** in the list of People shows the first open obstacle a person is on and how far the help is. Press
  the obstacle to open it.
- **Filters** has **Helps with** (the kind of obstacle) and **Help** (where it stands).
- Adding someone you have already entered offers **Open** (or **Restore**) instead of a second person.
- Under **Ideal partner profiles**, **Add a person** starts with that step chosen.

## Stages and words (V109)

A person is at one of five stages: **Identified**, **Contacted**, **In talks**, **Agreed** or **Declined**. When you
choose a stage you may also say **Waiting for them** (under In talks), **Active now** or **Completed** (under Agreed).
You do not have to.

VMS says **person** and **resource**. A **partner** in an Excel file is a person in VMS, and keeps that name there and
in the connector for Claude.

## Your day and your week (V111)

**Your time zone.** VMS keeps one time zone for you. It decides which day it is on every page and when reminders are sent. The
first time, it comes from your browser. On a trip Today says that your device shows another time: press **Use … time** to let
your days follow it, or **Keep** to leave them. You can change it any time in **Settings → Account → Reminders → When**. No date
in your plan changes.

**What you planned for this week is on Today.** It stands first in **Coming up**, marked **Planned this week**. Use the menu of a
row for **Plan for this week** or **Take out of this week**. Planning for a week never changes a due date.

**See the coming days.** Under **This week** each coming day shows how much is due. Press it to see the items, about how many
hours they are, and to move some. In **Move some**, **Pick a day** shows the next seven days with their hours.

**Plan your week.** Open **Tasks → This week's plan**.

1. Press **Add to this week**, tick what you want to work on and press **Add**. Late work comes first; you can search or choose
   a dream.
2. Read the line at the top: "About 9 h planned · you have 6 h a week".
3. Use **Next week** or **Take out of this week** on a row until it fits. Work marked **By due date** is there because of its
   date; change the date to move it.
4. At the start of a week, take along what is not done with **Plan for this week**, or press **Leave them**.

**Go on where you stopped.** **Build my plan** lists your **Plans in progress**; **Continue** opens one where you left it. The Dream
Coach, Close the day and Plan my day offer back what you had written or picked in the same tab.

## Your language from the first page (V114)

- Press **English** or **ខ្មែរ** at the top of any page before you sign in. What you typed stays, except passwords and codes.
- After you sign in, VMS uses the language of your account on every device. To change it, press the switch before you sign in,
  or choose it in **Account**.
- Emails about your password and your account come in that language.
- **Admins:** in **Add user** choose the **Language of the email**. Not sure? Leave **English and Khmer**.
- **Forgot password?** keeps the address you typed. When a link in an email is too old, the page says so and gives you the way to
  a new one.
- When Vision Map cannot be reached, you stay signed in on your device. Wait, or press **Try again**.
- When you connect Claude and have to sign in or make an account first, VMS brings you back to **Allow Claude?** by itself. Wrong
  account? Press **Use another account** there. Answer within 10 minutes; after that, choose Connect again in Claude.
- **Use VMS in Claude** has examples to copy: press **Copy** and paste into Claude.

## Roadmap (V128)

**Vision Map → Roadmap** shows the path of one dream, from top to bottom. It draws the goals and steps you already
entered; nothing new has to be typed.

- **Dream** chooses which dream. On a dream's own page, the Roadmap tab opens that dream.
- Goals run down the middle in your order. The steps of each goal stand beside it. On a phone they are under it.
- Each box shows its status and progress. Press a box to open the record and change it.
- **Next** marks the first step you can do now: not finished, Blocked or Paused, and not waiting for another step.
- **Starts after** names the step another one waits for. A step on its backup path says so.
- Press **1 task** (or the number of tasks) to see a step's tasks. Press the number of steps to close a goal.
- Archived records are not shown. Tick **Show hidden** to see hidden ones.

The page is for reading. Add and order goals and steps on the Vision Map.

## Moving and following your plan (V115)

- **Move something to another place:** open ⋮ on a goal, step or task and choose **Move to…**. Type a few letters to find the
  place, and tap it. It goes to the end there. The same is in ⋮ on the page of the record.
- The message says where it stands now and what changed with it. **Undo** puts it back, **Show** takes you to its row.
- **Change the order:** drag the dots at the left edge of a row, or choose **Move up** and **Move down** in ⋮. Dragging never
  moves an item to another goal or step.
- **Go through a step or goal:** open a task and press **Next** or **Previous** at the top. "Task 2 of 4" says where you are.
- **Find it on the map:** **Show on the map** at the top of a goal, step or task takes you to its row. You can share that address.
- Text you typed in a field and did not save is still there when you come back: press **Restore what you typed**.
- **See where a percentage comes from:** press it. A window lists what it is the average of. Each goal, step or task counts the
  same, and one with nothing under it yet counts with its own number, so a new goal pulls the dream down until it has steps.
- **Type a percentage yourself:** press **Type my own** (the pencil in a row). It is then marked **Typed**; press that to see
  the worked-out number and to go back to it with **Use 45%**.



## Getting help from other people (V106)

- **Ask:** on a blocked task or step press **Get help**. Say what is blocking you if asked, choose a person (or
  **Someone new**), then **Copy message**, **Open in email** or **Share**. Send it yourself, then press **Mark as sent**.
  VMS sends nothing.
- **Language:** choose **English** or **ខ្មែរ** above the message.
- **When they answer:** press **They answered**, then **Will help**, **Not now** or **Cannot help**. **Undo** takes it back.
- **Follow up:** Today shows one line when a follow-up is due. **Write follow-up** saves nothing until you copy it, save it
  as a draft or mark it as sent.

## Changing VMS for everybody (V119)

For admins. These pages change what every person sees.

- **Before you leave:** when something is not saved, VMS asks. **Stay on this page** keeps every letter.
- **Saves at once** means a choice works as soon as you press it. **Waits for Save** means nothing changes until you save.
- **AI settings:** the first line says whether AI is on, and what it cost this month. The figures are on the tab **Reports**.
- **Security access:** change what you need, then press **Save changes** once. The window lists everything by section. If one
  part is refused, it says which; the others are saved.
- **Interface text:** press a line to open it. **No Khmer yet** lists the texts without Khmer. Keep the parts in braces, such as
  `{count}`. After a save, **Undo** takes it back.
- **Module content:** choose the language first. The button names what it saves, such as **Save the English text of module 3**.
  **Bring back the text from before** shows both texts and swaps them. Move modules by dragging, with the arrows, or by
  choosing a place, then press **Save order**. Saved progress is kept.

## For every person and device (V116)

### With the keyboard

- **Undo with one key:** press **u** to undo the newest change, also in an open window or drawer. While you type, `u` is only
  a letter.
- **Your place is kept:** after you archive a row or tick a task, you are on the next one. After **Undo** you are on the one
  that came back.
- **Change the order:** choose **Move up** or **Move down** in ⋮, or press **Alt + ↑** or **Alt + ↓** on a row or card. If the
  list is sorted by another column, choose **Sort by Order to change the order** in ⋮ first.
- **Turn off single letters:** press **?** and switch off **Single-letter keys**. This helps if you speak to your computer.
  **Ctrl/⌘ + K** still opens Search. The choice is kept on this device.

### With a screen reader

- Each message is read once: a confirmation when the reader is free, an error at once.
- The progress chart says its latest figures. **View as table** shows all of them.

### On a tablet, a phone or an enlarged page

- On a touch screen every button, tick box and value is large enough for a finger, also on a tablet held sideways.
- When you enlarge the page a lot, the bars and the buttons of a form move with the page, so the fields have room.
- Turn on **Reduce motion** on your device or in **Appearance**, and the page jumps instead of sliding.

## Finding your way (V117)

- **Search from any page:** press **Search** in the top bar, or Ctrl K (⌘ K on a Mac). Before you type, it shows the pages
  you opened last. They are kept in this tab only, and are gone when you log out.
- **Use your own words:** "calendar" finds the Timeline, "to do" finds Tasks, "password" finds Security. English and Khmer
  words both work, whatever language is on. If nothing fits, press **Show all pages**.
- **Do something from Search:** type "log out", "customise" or "blocked".
- **What waits for you:** a folded group of the menu still shows its links that have a number, such as **Obstacles 1**. They
  change when you go to another page. You can switch each number off.
- **Customise the menu:** press **Customise** at the end of the menu. **Pinned** puts your pins in order with the arrows,
  **Groups and links** hides or pins, and **Numbers** switches the numbers on and off. Your phone's menu shows the same.
- **Shortcuts:** `g` then `y` opens Today, `g` then `p` Who can help, `g` then `r` the Weekly Review. `n` on Today adds a task,
  and on Who can help a person or resource. Press `?` for the whole list.
- Your partners and Export are no longer in the top bar. Find them under **Who can help**, and **Import / Export** in the
  account menu, or with Search.

## When the connection is weak, and your reminders (V118)

- **Nothing is saved twice:** when you read "VMS could not be reached" or "No answer yet", press the button again. If the
  first save did arrive, you still have one record. If you changed the text in between, VMS says so, and **Open it** shows
  the record that was saved.
- **Still saving…** means that VMS has not answered for 5 seconds. Wait, or go on when **Try again** appears.
- **A yellow line at the top** says that VMS cannot be reached. It goes away by itself when VMS is back.
- **Did my reminder arrive?** The first line of **Reminders** in your account settings says when the last one was sent and
  where, or why it did not arrive. A device that stopped has **Turn on again**; press it on that device.
- **Pause:** press **Pause for a week** on that card, or **Fewer or no reminders** at the foot of a message. Everything you had
  on comes back by itself. **Start again now** ends the pause.
- **Evening message:** it does not come when you have closed your day or answered the reflection.

## Your next dream step (BRD 69)

Today opens with the **Next dream step** of your current dream: the first open step planned for this week. **Done** finishes it (**Undo** puts it back). **Choose another** keeps a different step for the rest of the day, here and in the Daily Log.

On the Assessment and on Chain Plans, each barrier shows how far it has moved since your first full check. Fewer points is better.

## Removing a date (V129)

An optional date that is filled in has a **×** (Clear) button beside it.

- In a create or edit window, press **×**, then **Save**. **Cancel** keeps the old date.
- In the record window, the date is removed at once. Press **Undo** to bring it back.

A task's **Due date** cannot be removed, only changed. A step may be saved without a **Target Date**.

## The Assistant's new chat (V132)

- **Open it** with the round button. It floats at the right; **Expand** makes it wider, and it stays wide on this device.
  On a phone it fills the screen. **Esc** closes it.
- **Work with my plan (MCP)** says On or Off. **Choose what it may do**, later **Permissions**, leads to your account settings.
- **Say "hi" on Today** and it sums up your day. Late, stuck, waiting and due items stand in cards, with the same steps and
  tasks as Today. "and 4 more" means that the list is shortened; the number at the top counts all of them.
- **Under a reply:** Helpful, Not helpful, **Copy** (clean text, without marks) and **Response context**, which shows what the
  reply was based on.
- **Enter** sends, **Shift + Enter** starts a new line. **Stop** ends a reply. If you scroll up while it writes, it stays where
  you read; **Jump to latest** takes you back.
- **All conversations** opens your saved ones in the same panel. The one you had open comes back until you close the browser
  tab or sign out.
- As before, your plan changes only after **Approve**, and you can undo each change for 7 days.

## My situation: what you have today (V134)

**My situation** is the first page of **My plan**. Write down what you have today, once, for all your dreams: your work, your
background, your skills, and your resources (time, tools, people, and what limits you).

- Nothing is required. Each part has its own **Save**, so you can fill in one part now and the rest later.
- **Hours a week for your plans** is the same number that Build my plan uses.
- A person can be picked from **Who can help**, or typed.
- **Your own fields** are for anything else, up to ten: "Driving licence: Yes, it helps", or "Money for tools: 200 USD".
- **Don't send to AI** keeps a part or a field away from AI. **Keep private from my coach** keeps it from your coach.
- Do not write ID or bank numbers, your salary or total savings, or anything about religion, health or family status.
- After 30 days the page asks "Is this still right?". Press **Yes, still right**, or change what is different.

### Resume and cover letter

Optional. **Upload** a Word (.docx) or PDF file of at most 5 MB. The file and one earlier version are kept, encrypted, and only
you can open them. **Delete** removes a file for good; the facts you took from it stay.

To save typing, press **Read it for me** on the file. A scan or a photo has no words to read, and some PDF files, mostly Khmer ones
from online resume builders, are broken inside. VMS then says so: upload the document as a Word file, or press **Paste the text**.

1. The page shows the exact text that would be sent. Emails, phone numbers and web addresses are already taken out. Remove your
   name, your street and anything else you do not want to send.
2. Press **Send to AI**. This counts as one AI request.
3. Each fact shows the words it came from. Correct it if needed, then press **Use this** or **Leave out**. Nothing is saved
   before you press **Use this**.

### Compare a dream with your situation

Press **Compare with my situation** on a dream or on **Strengths & gaps**. The first time, say if the dream is about work or study.

- **Work or study:** paste a job or course description if you have one, and press **Compare with AI**. Each line says **Have
  it**, **Partly** or **Not shown**, with the words you wrote. It says what is shown in what you wrote, not how good you are.
  Accept, edit or reject each line.
- **Any other dream:** your situation stands beside the dream, and you add strengths and gaps yourself.

**My top 3 gaps** are the ones you work on first. Each asks for a **next action** with a date, and for help: your own partners and
helpers that fit come first, with the reason. Or accept the gap and write why. A gap that holds up a step can be made an obstacle
on that step.

### Compare again after 12 weeks

Twelve weeks after your last snapshot, Strengths & gaps offers **Compare again**. When My situation now shows something that was a
gap, it asks if the gap is closed. **What changed** then lists new strengths, closed gaps, and gaps that are still open. After a
comparison VMS keeps a snapshot by itself.

### Share your situation with your coach

If you have a coach, **Share with my coach** is at the end of My situation. It is off until you turn it on.

1. Press **See what {your coach} will see**. This is exactly what they read: your facts, and your strengths and gaps.
2. Something should not be there? Tick **Keep private from my coach** on that part and save it.
3. Press **Share with {your coach}**. They can read it, not change it. **Stop sharing** works at once.

Your coach never sees your files, any amount of money, warnings about money, or a private part. A new coach sees nothing until you
share it with them.

### What a dream costs, and early warnings

- On a step, type the **Estimated cost**. Leave it empty when you do not know; type 0 when it is free. **Paid** asks what it really
  cost and when. **Undo the payment** takes it back. The cost is saved when you leave its field, also before **Save changes**.
- The cards below are on the **Plan checklist** (early warnings) and in the dream's own panel: on a computer, open the dream on the
  Vision Map and choose **View**, **Show dream panel**; on a phone, press **Dream details**.
- **Money for this dream** asks what you have left today for this dream, and what you add each month. Only you see it.
- **Early warnings** say what may go wrong, for example "Money runs short in February: short by $100". **Choose what to do** lets you
  move a step, change its cost, ask somebody for help, archive the step or make it an obstacle. Nothing changes until you press.
- **Hide until it changes** hides a warning. It comes back when its figures change. VMS sends no emails about warnings.

The count uses the start date of a step, or its target date when it has no start date. A step without a date is in the total only.

## The window of a goal, step, task or dream (V135)

- **Left:** the title, status and priority, buttons to add something, the description, what stands under it, and the activity.
  **Right:** owner, dates, progress and other details, in cards that fold. On a phone they stand below each other.
- **Change what you want, then press Save changes.** The foot of the window says **Unsaved changes** until you do. The message
  after it has **Undo** for 10 seconds. The status, the checklist and the add buttons work at once, as before.
- **Closing with changes** asks first. If you go to the next record, your changes wait in this browser tab.
- **The amber card** on a step says what is still needed and who could help. **Review gap** leads to the fields about it.
- **Notes:** on a task, write one under **Activity** and press **Add note**.
- **Comments (V138):** on a goal or step, write one under **Activity** and press **Add comment**. Only you see your comments;
  your coach does not. The **×** beside a comment removes it, and **Undo** brings it back.
  On a dream (V139), **Comments** stands under its fields; a comment there is saved at once, without **Save changes**.
- **More actions (…)** has **Read-only view**, **Open as a page**, **Copy details** and **Export as JSON**. **Expand** makes the
  window as wide as the screen.

## Bible settings (V140, administrators)

**Admin → Bible settings** holds the YouVersion app key: save or replace it, test it, or remove it, with no redeploy.
Only the last four characters are shown afterwards. After a test passes, turn on **Use YouVersion for Khmer**: the Daily Log then shows that version under ខ្មែរ.

## Titles on Dreams and Vision Areas (V141, V142)

Press the title of a dream or the name of a vision area to open its window, the same kind as for a goal. You stay on the
page, with the same filters and order. It works in the table, on the board and on a phone.

- **Change it.** Type in the fields, then press **Save changes**. The status is saved at once. Both offer **Undo**.
- **See what is under it.** A dream shows its goals, obstacles, partners, messages and comments; an area shows its dreams.
  Press one to open it in the same window, and **Back** to return.
- **Add** a goal, partner or message to a dream, or a dream to an area, with the buttons under the title.
- **To go to the map or the dreams**, press **Open the map** or **View dreams**. Ctrl+click (Cmd+click on a Mac) on the title
  in the list opens the same page in a new tab.
- **Archived items** open to read only. Press **Restore** to change them.

## The Tasks board and list (V144)

- **Switch** with **Board**, **List** and **This week's plan**.
- **On the board**, press **+** at the head of a column, or its empty area, to create a task with that status. **Blocked**
  still asks for the reason. Completed has no **+**.
- **A card** shows the code, priority, title, step, due date and progress. Change the status at its foot, press **View task** to
  open it, and **⋮** for the other actions. Drag works as before.
- **In the list**, open **Columns** and choose **Standard** or **Compact** rows; the choice is kept on this device. When every task on
  the page has the same area, dream and goal, they show once above the table.

## The planning pages look like Tasks (V145)

**Vision Areas**, **Dreams**, **Goals** and **Steps** work as the Tasks board and list do (Vision Areas have no **+**):

- **On the board**, press **+** at the head of a column to create one with that status. Completed has no **+**.
- **A card** shows the code, priority, title, what it belongs to, its target date and progress. Change the status at its
  foot; **View** opens it.
- **In the list**, a path shared by every row shows once above the table. Open **Columns** for **Standard** or **Compact**.

## The buttons above a list (V143)

Above the lists of Vision Areas, Dreams, Goals, Steps, Tasks, Obstacles, Resources and People, buttons show what needs you:
an icon, a word and how many there are.

- **Press a button** to see only those items. It gets a coloured edge and a filled number. **Press it again** to see all.
- **Press more than one** where they go together, such as **Without dreams** and **Active**: the list shows what matches both.
- The **first one** is the total. It is only a number, so pressing it does nothing.
- A button with 0 is left out. On a phone the buttons stand on one line; swipe to see the rest.

## The Serenity theme (V146)

Serenity puts a peaceful landscape behind the app and frosted panels over it. Open **Appearance**, then **Theme and
mode**, and choose **Serenity**.

- **Try it first.** The app shows it at once, but nothing is saved until you press **Save changes**. **Cancel** brings your
  old look back.
- **Scene and Scene lighting.** Choose one of eight landscapes and its light. **Auto** follows the time in your time zone.
  The light does not change light or dark mode; that is **Mode**.
- **Sliders** set how much shows through the panels and how soft, bright and colourful the landscape is. If text would be
  hard to read, the panels become a little more solid and a message says so.
- **Less movement.** Turn off **Clouds, water and leaves move slowly**. It is also off when **Reduce motion** is on here or on
  your device. The scene waits while you scroll, click or type, and stands still on a computer that is too slow for it.
- **On Today**, the picture button beside the date changes scene and light in one press and saves at once.
- **Your own picture.** A **Background image** takes the place of the scene. Remove it to see the scene again.
- **High contrast** has no scene and no see-through panels.

## Claude with every detail, and Streamline (V147)

If Claude is connected (see **Use VMS in Claude**), you can now also say:

- **"Show me everything about S-004."** Claude reads the whole item: description, resources, hours, backup path and more.
  Works for vision areas, helpers and partners too.
- **"Add a step with 3 hours that starts after S-004."** Claude can fill in every detail of the forms, and clear one again.
- **"Undo that."** An empty field becomes empty again, and a change of backup path is undone too.
- **"Streamline goal G-002."** Claude leads you through the review one stage at a time: what to question, cut, make
  simpler, speed up and automate. It can start with **Boil it down**, save several agreed changes at once, and take that
  batch back while you are still in the stage. The **Streamline** page shows the same review, so you can go on there.
- **"What is worth streamlining?"** Claude lists the app's suggestions. "Not now" hides one for 90 days.

Claude asks before each change. If it uses a detail the app does not have, nothing is saved and Claude is told, so it
cannot tell you about a change that did not happen. Cutting an item archives it; it can be brought back.

## Claude and your Plan checklist (V148)

If Claude is connected (see **Use VMS in Claude**), you can now also say:

- **"What does my plan for D-001 still need?"** Claude goes through the rows of the **Plan checklist**, names the goals
  without steps and the steps without a date, and says what to do next. When the core plan is ready, it names your first task.
- **"I don't need anyone's help for this dream."** Claude marks **People** as nothing needed for now, with your reason.
  "Undo that" takes it back. It works for **Resources needed** too.
- **"Cover my gap in statistics."** Claude shows who in your lists fits, and sets a partner, a task to hand over, a
  resource, a learning step, or your reason to accept the gap.
- **"Change the date of that milestone", "bring back the milestone I archived."**
- **"Are there early warnings?"** Claude reads those about your hours, top gaps and obstacles without a helper, and can hide
  one. Warnings about money and your situation are shown only in the app.
- **"Give me the plan as a PDF."** You get a link that works once.

Claude never ticks a row. A row is done when your plan has what it asks for. In claude.ai, the prompt **Finish my plan
checklist** leads you row by row and asks before each change.

## Build my plan with Claude (V149)

If Claude is connected (see **Use VMS in Claude**), you can work on the **Build my plan** draft by conversation:

- **"Build a plan for D-003 with me."** Claude adds goals, steps, tasks, risks and helpers to the draft, and changes or
  removes any of them. The **Build my plan** page shows the same draft.
- **"Check it", "give it dates", "add it to my plan".** Claude uses the app's own rules and tells you what will be
  created before it adds it. **"Take that back"** undoes the last add for 7 days.
- **Deleting a draft cannot be undone.** Claude asks first.
- You can also ask Claude to split a task, turn an obstacle into a "find help" step, ask someone for help, and put your
  vision areas in order.

Claude does not see or change money, your comments or **My situation**. A cost you typed in the draft stays there.

## Clear an obstacle with Claude (V151)

If Claude is connected (see **Use VMS in Claude**), you can now take an obstacle from stuck to solved by talking:

- **"What is in the way of D-002?"** Claude lists the obstacles on that dream and everything below it. You can also ask for
  "obstacles nobody was asked about", "where I wait for an answer" or "obstacles that need a step".
- **"What is still missing to solve it?"** Claude names it, for example the root cause, and can show what solved the same kind
  of obstacle before.
- **"Add this obstacle to T-004, with Dara and the handbook as helpers."** It is saved with its helpers in one go.
- **"That belongs to step S-007."** The obstacle moves there, with its goal and dream.
- **"Write to Dara for help."** Claude gives you the message to send. Once you have sent it, Dara is Asked. Then say what
  Dara answered, and the obstacle follows.
- **"Make a step of it"** or **"give me a task to call Dara"** puts the work in your plan.
- **"It is solved."** If this was the last obstacle of a Blocked task, the task goes on, and Claude says so. **"Undo that"**
  blocks it again.

For a conflict with a person, Claude can save your four yes or no answers. What you wrote about the conflict itself stays in
the app. Letting an expectation go cannot be undone. In claude.ai, the prompt **Clear an obstacle** leads you through it.

## Your monthly review with Claude (V152)

Choose the prompt **Monthly review**, or ask Claude to "do my monthly review". It reads what happened in the month,
asks you about each active dream and saves the review unfinished while you talk.

- Change one thing at a time: one dream's decision, one of your top three, one line.
- **Pause** sets the dream to Paused when the review is finished. "Undo" does not make the dream active again; ask
  Claude to do that.
- You can ask Claude to delete a review and bring it back. Deleting for good is only in the app.

## Your weekly review with Claude (V153)

If Claude is connected (see **Use VMS in Claude**), you can do the **Weekly review** by conversation. In claude.ai the
prompt **Weekly review** leads you through the five parts of the page.

- **"Do my weekly review with me."** Claude shows what you finished, what is stuck, late or waiting, and what you planned
  last week.
- **Save and change it.** Claude saves your answers, and asks first. The review stays unfinished until you say you are
  done, and it is the same review the **Reviews** page shows. **"Take that back"** undoes a save for 7 days.
- **Untick or add lines:** "do not count T-012", "also: I met my mentor".
- **Delete:** ask Claude to archive the review; you can restore it. Permanent delete stays in the app.
