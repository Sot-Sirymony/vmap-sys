# Changelog

System versions track BRD versions. Each release below implements one Business
Requirements Document in [`docs/`](.); the BRD is the source of truth for *what*
was required, this file records *what shipped and when*.

**Convention:** the system major version equals the BRD major version. A BRD
change is what opens a new version here — internal work that ships no BRD
requirement (refactors, tooling, UI polish) goes under *Unreleased* and does not
move the version.

**Where the version lives:** `frontend/package.json` (`4.0.0`) is the single
source of truth for the number shown in the UI — `vite.config.ts` reads it and
exposes it as `import.meta.env.VITE_APP_VERSION`, which the sidebar's account
menu shows (V77). `backend/pom.xml` (`4.0.0`) is kept in step by hand. The prerelease
marker was dropped when the last BRD v4.0.0 requirement shipped (2026-07-25).

---

## Unreleased — A faster front end, part 1 (BRD V158)

- A typed letter shows at once; the list follows. Only the rows that change are drawn again.
- Going back to Tasks, Steps, Goals or Obstacles shows what was there while it is read again.
- In Khmer, texts are fetched when a page needs them. Pages are no longer fetched ahead in Khmer.
- `npm run measure:speed` also records typing, page changes and a Khmer first visit.

Still to come: reading Tasks in pages from the server, reading a step's tasks when it is opened on the Vision Map,
a smaller Today answer, and the limits in CI.

## 159.0.0 — A leaner API (built in part; live measurement and UAT to do)

- **Less database work, same answers:** plan status (47 statements to 9) and Streamline candidates (57 to 10) no longer
  ask again for every goal; the growth month, "where I am" and Today ask for a little less. With the test plan and 25
  users at once, the server answered about 490 calls a second instead of 310 (on a development machine).
- **Measuring tools:** `npm run measure:api`, and `scripts/summarise-api-log.mjs` for the server log.
- **Not met:** Today's statement and size targets, and the growth figures' (BRD V159 section 9.1). The live server was
  not measured.
- No API change, no migration, no new library. Server limits unchanged.

## Unreleased — Every box can be ticked when Claude connects

- **Allow works with every box ticked:** with four or more boxes ticked, the consent page answered "scopes: size must be
  between 0 and 5", because the page also sends `plan.read` and `offline_access`. The limit is now 8, one for each
  permission.
- No migration.

---

## 157.0.0 — Serenity's frost on time

[BRD 157](BRD%20Sprint%202/BRD_VMS_v157.md). Checklist: [UAT_V157.md](UAT_V157.md). Serenity only; no server, data or rule changes.

- **On a first visit the panels are frosted when they appear**, about 1 second after opening the page and not 2.3, on a
  slowed test computer. The app writes the picture itself and no longer waits for the browser to be idle (FR-157-01).
- The panels look exactly as before. The page does the same amount of work.

---

## 156.0.0 — Serenity's remaining gaps

[BRD 156](BRD%20Sprint%202/BRD_VMS_v156.md). Checklist: [UAT_V156.md](UAT_V156.md). Serenity only; no server, data or rule changes.

- The panels' frosted pictures are short `blob:` addresses, no longer 175 KB of text on the page's root element, so a
  restyle of the page costs less and the pictures are packed without holding it up (FR-156-01 to FR-156-03).
- The gain is small. Gaps left open are listed in the BRD (section 2).

---

## 155.0.0 — A lighter Serenity

[BRD 155](BRD%20Sprint%202/BRD_VMS_v155.md). Checklist: [UAT_V155.md](UAT_V155.md). Serenity only; no server, data or rule changes.

- **Blur, Brightness and Saturation answer much sooner:** on a slow computer the page could not answer for 1.4 to 2.3
  seconds over eight steps, now 0.1 to 0.2 (FR-155-01, FR-155-02).
- **The panels' frosted picture is made once**, when the slider pauses, not at every step (FR-155-03).
- **Phones and tablets:** the address bar showing or hiding no longer makes Serenity redraw (FR-155-06).
- Standing still, Serenity looks as before.

---

## 154.0.0 — Less work for each save and each call

[BRD 154](BRD%20Sprint%202/BRD_VMS_v154.md). Checklist: [UAT_V154.md](UAT_V154.md). No screen, API, data or rule changes.

- **Saving stays fast as VMS grows:** the four lookups of follow-up actions made on each status change now use their
  indexes. With 200,000 obstacles one lookup went from 26 ms to 0.08 ms (FR-154-01).
- **Each read call:** the security settings are read once and not twice (FR-154-02). A change still counts from the next
  request.
- **Next dream step:** the dream's steps are read once and not twice (FR-154-05).
- No migration.

---

## 153.0.0 — The weekly review with Claude

[BRD 153](BRD%20Sprint%202/BRD_VMS_v153.md). Checklist: [UAT_V153.md](UAT_V153.md).

- **New kind `weekly_review`:** one call reads what the guided review shows: finished, stuck, late and waiting work,
  last week's plan and the saved review (FR-153-01 to FR-153-04).
- **Action `save`:** continues or starts the week's review and fills its text from the plan as the Reviews page does.
  Only what is sent changes, and `undo_change` takes it back (FR-153-05 to FR-153-11).
- The **Weekly review** prompt now walks the five parts of the page (FR-153-12, FR-153-13).

---

## 152.0.0 — Monthly review by conversation

[BRD 152](BRD%20Sprint%202/BRD_VMS_v152.md). Checklist: [UAT_V152.md](UAT_V152.md).

- **Read the month:** new kind `monthly_review`: the month's review, the dreams to decide on, what was completed, stuck,
  overdue, waiting and missing, and the vision check. It lists reviews by month, archived ones too (FR-152-01 to 07).
- **One detail at a time:** `update_review` adds, changes and removes single dream decisions, top items and text lines,
  and says when a dream was paused (FR-152-08 to FR-152-13).
- **Create and remove:** Claude is told when a month already has a review; archive and restore name reviews
  (FR-152-14 to FR-152-16).
- **Fixed:** `undo_change` refused a review edit that left dream decisions or top items ("changed in the app since")
  although nothing had changed.
- Still 59 tools. No database change and no change to the REST API.

---

## 151.0.0 — Claude works with obstacles from start to finish

[BRD 151](BRD%20Sprint%202/BRD_VMS_v151.md). Checklist: [UAT_V151.md](UAT_V151.md).

- **Found by place and state:** obstacles are listed by dream, goal, step or task, by their next step (find help, ask,
  waiting, follow up, write the answer, close), by "needs a step", and with the archived ones (FR-151-01 to FR-151-04).
- **One obstacle in full** says what is still missing to solve or accept it, its next step and helper, and what solved
  the same kind of obstacle before (FR-151-05 to FR-151-07). Written conflict notes still stay in the app.
- **Every detail on add and update:** status, up to 10 helpers, the four conflict answers, and a move to another step or
  task (FR-151-08 to FR-151-12). Before, Claude could not solve a PARTNER obstacle or correct its place.
- **Exact undo:** undoing a solved obstacle blocks its task again with the old reason, and a helper set to Asked can be
  undone (FR-151-13, FR-151-14).
- **Work on it:** the actions of V149 (ask for help, write down or take back the answer, make a step of it, let an
  expectation go) now answer the whole obstacle with its next step and refuse an archived one. New: add a task or step
  for a helper (FR-151-16 to FR-151-21).
- A new prompt, **Clear an obstacle** (FR-151-22).
- Still 59 tools. No database change and no change to the REST API.

---

## 150.0.0 — Claude works with My situation, costs and money

[BRD 150](BRD%20Sprint%202/BRD_VMS_v150.md). Checklist: [UAT_V150.md](UAT_V150.md).

- **A new permission, off until ticked:** **Read and change My situation and money**. It also needs AI turned on, and
  **Connected apps** can stop it at once (FR-150-01 to 03). Connect Claude again to get it.
- **My situation:** read it, and add, change and remove one row or own field at a time. What is marked **Don't send to
  AI** is never sent and stays as it was (FR-150-04 to 09).
- **Costs and money:** step cost and payment, the money for a dream, and the warnings about them (FR-150-10 to 13).
- No database change and no new tool name.

---

## 149.0.0 — Build my plan by conversation

[BRD 149](BRD%20Sprint%202/BRD_VMS_v149.md). Checklist: [UAT_V149.md](UAT_V149.md).

- **The Build my plan draft** can be read, added to, changed and reduced through the connector, item by item. Draft
  values Claude does not see, such as estimated costs, are kept (FR-149-01 to FR-149-07).
- **Check, date, add, undo:** the app's rules, date proposals, weekly load, **Add to my plan**, undo of the last add,
  hours a week, and a new prompt **Build my plan** (FR-149-08 to FR-149-14).
- **One-press actions:** split a task, make a "find help" step, drop an expectation, ask for help and record the answer,
  link a helper to a partner, take back "sent", reorder vision areas (FR-149-15 to FR-149-19).
- **Habit, restore, reports:** practice habit from an inner blocker, restore of setback, character and relationship
  entries (their lists now show archived entries when asked), report sections and series (FR-149-21 to FR-149-24).
- Money, comments and My situation stay out of the connector. The app's AI is never called.
- Still 59 tools. No database change and no change to the REST API.

---

## 148.0.0 — Claude works with the whole Plan checklist

[BRD 148](BRD%20Sprint%202/BRD_VMS_v148.md). Checklist: [UAT_V148.md](UAT_V148.md).

- **What is next, and how:** Claude reads each row of a dream's Plan checklist with the way to finish it, the next open
  row, every goal or step that is missing something (up to 50), an unfinished Build my plan draft, and the first task once
  the core plan is ready. The list of dreams has codes and starts with the one that needs work (FR-148-01 to FR-148-07).
- **"Nothing needed for now"** and its note can be set, changed and undone. Taking it back from a row that was not marked,
  or from a wrong row, is refused; before, Claude reported a change that did nothing (FR-148-08 to FR-148-11).
- **Milestones** can be changed, and archived ones listed and restored. Before, restoring one did not work
  (FR-148-12 to FR-148-14).
- **The Strengths row can be finished through Claude:** cover a gap, take the cover back, mark a top gap, give it a next
  action, or move it to the inner blockers (FR-148-15 to FR-148-20).
- **Early warnings** about hours, top gaps and missing helpers can be read, hidden and shown again. Those about money,
  costs and My situation stay in the app (FR-148-21, FR-148-22).
- **The plan PDF** as a one-time link, and a new prompt, **Finish my plan checklist** (FR-148-23 to FR-148-25).
- Still 59 tools. No database change and no change to the REST API.

---

## 147.0.1 — Two defects from the live test of V147

- **A list or object sent in the wrong form is refused**, in every connector tool, batch row and action, and nothing is
  saved. Before, it was left out while the rest was saved, for example a review's top three (FR-147-01). Null clears a
  review's top three, dream decisions and diligence answers.
- **Archive and restore name the record**, such as "verse Proverbs 21:5", where it said "verse null".
- Results of the live test: [UAT_V147.md](UAT_V147.md).

---

## 147.0.0 — Claude works with every detail, and a whole Streamline review

[BRD 147](BRD%20Sprint%202/BRD_VMS_v147.md). Checklist: [UAT_V147.md](UAT_V147.md).

- **Nothing is dropped in silence:** a field that a connector tool does not know is refused by name, with the allowed
  names, and nothing is saved. In a batch only that row is refused (FR-147-01, FR-147-02). Before, Claude could report a
  change that never happened.
- **Full reads:** `get_item` takes vision areas, helpers and partners too, and `get_item` and `get_record` show every
  detail Claude may read, from a fixed list per kind (FR-147-03 to FR-147-05). Conflict and criticism notes, a partner's
  warning signs and a dream's decision check stay in the app.
- **Full details on add and update** for vision areas, dreams, goals, steps, tasks, obstacles, partners, messages and
  reviews (FR-147-06 to FR-147-13).
- **Exact undo:** a field that was empty is empty again, and a step's backup path can be undone (FR-147-14, FR-147-15).
- **The whole Streamline review by conversation:** suggestions, the size check, Boil it down, the same answer for many
  items, merge, simplify, repeat, and a batch that is saved all or none, with its undo (FR-147-17 to FR-147-26).
  Cutting the last open item now needs the person's yes; before, Claude's cut was always taken as confirmed.
- A verse, a criticism entry and a contact log entry can be restored; a new prompt, **Streamline a goal or step**
  (FR-147-27 to FR-147-29).
- Still 59 tools. No database change and no change to the REST API.

---

## 146.0.0 — The Serenity theme

[BRD 146](BRD%20Sprint%202/BRD_VMS_v146.md). Checklist: [UAT_V146.md](UAT_V146.md).

- **Appearance** has one more theme card and interface style, **Serenity**. It is tried first: **Save changes** keeps it,
  **Cancel** brings the old look back (FR-146-01 to FR-146-08). Every other choice still saves itself.
- **Scenes and light:** eight landscapes drawn by the app, each at sunrise, morning, afternoon, sunset and night. **Auto**
  follows the clock of the person's time zone (FR-146-09 to FR-146-14).
- **Frosted panels** with sliders for transparency, blur, brightness and saturation. Where the picture would make text
  hard to read, panels become more solid by themselves, and Appearance says so (FR-146-15 to FR-146-22).
- **Pages:** Today opens on the landscape with a greeting, the time and the five counts; habits, boards, lists, maps,
  reports, windows and the Assistant have the same surfaces. Print is white, without scenery (FR-146-23 to FR-146-31).
- **Life:** slow clouds, petals, mist, stars, water and sunlight, which can be turned off; **Scene and light** on Today; an
  own **Background image** takes the scene's place (FR-146-32 to FR-146-35).
- Migration `V206` adds one column for the settings; `GET` and `PUT` of the appearance preferences have one more optional part.
- No change to business rules. Nobody's look changes until they choose Serenity.
- **Faster (NFR-146-06):** the scene behind the frosted panels is blurred once and not again for every frame, and the
  scenery is drawn 8 times a second (24 with petals). The look is the same. Measured without a graphics card at
  1,440 × 900 with 240 tasks: Today and Tasks scroll at 55 to 60 frames a second (before: 20), and the graphics work of a
  page that stands still fell from 99% to 12% of a processor core.
- **Faster on a slow computer (NFR-146-06):** measured with a processor slowed 4 times and 600 tasks at 1,440 × 900.
  - Serenity scrolls Tasks and the Vision Map at 60 frames a second (before: 10 to 25) and Today at 53 to 59 (before: 28 to 35);
    Liquid Glass — Premium scrolls Today at 56 to 60 (before: 32 to 38). No background is fixed to the window any more. In
    Serenity the soft colours in a panel now move with it.
  - In every style, **Create task** opens in 0.7 seconds (before: 1.5) and nine letters typed there take 1.6 seconds
    (before: 5.5). Each row asked the browser for its time zone to know if it is late; now the page asks once a second at most.
- **Serenity no longer keeps the computer busy (NFR-146-06):** the scenery is drawn 4 times a second (12 with petals), waits
  while somebody scrolls, clicks or types and for a second after, and stops on a computer that cannot keep up. A page's panel
  draws one picture instead of a colour over a picture. Measured without a graphics card at 1,920 × 1,080 on a sharp screen with
  600 tasks: a page nobody touches takes 12% of a processor core (before: 20; with petals 38, before: 70), and **Create task**
  opens in 0.12 seconds (before: 0.19). The look is the same.
- **Pages open faster:** measured with a processor slowed 4 times, 100 ms delay and 10 Mbit/s, with 600 tasks. Opened again, Today
  shows in 0.8 seconds (before: 1.7) and Tasks in 1.7 (before: 2.0); on a first visit or after a release, Today in 1.8 (before: 2.4)
  and Tasks in 2.1 (before: 2.5).
  - A page loads 20 to 40 script files instead of 150 to 230, and the menu and top bar arrive together with the app.
  - A long list on Today shows its first 10 rows with the page and the others right after.
  - The search window is made when somebody first searches.
- **Khmer opens faster:** the Khmer texts are no longer one file that everything waits for. The sign-in page waits for 8 KB of
  them, the first pages for about half, and the others follow once the page is open. Measured with a processor slowed 4 times,
  150 ms delay and 2 Mbit/s, nothing stored yet: sign-in 2.1 seconds (before: 3.1), Today 4.1 (before: 4.6), Tasks 4.4 (before: 4.8).
- **Long lists open faster:** a browser remembers how many pages of 200 a list had, and asks for all of them at once the next time.
  With 600 tasks, Tasks opened again shows 0.1 seconds sooner at 100 ms delay; the longer the delay, the more it saves.
- **Typing in Create task and Edit Task is faster:** a letter draws only the form and no longer the whole Tasks page. With a processor
  slowed 4 times and 600 tasks, a letter shows after 0.04 seconds (before: 0.16).
  The forms of Goals, Steps, Dreams and Vision Areas work the same way: 0.04 to 0.05 seconds (before: 0.09 to 0.15).
- **Going back to a list**, the table is where it was too, and not only the page: on Goals and the other lists with a long table.
- **Fewer questions when a page opens:** appearance, sidebar choices and counts, growth settings, and the status of AI, two-step sign-in
  and the behaviour check come in one answer, `GET /api/v1/page-start`, instead of seven. When it fails, each is asked by itself as before.

---

## 145.0.0 — The look of Tasks on the other planning pages

[BRD 145](BRD%20Sprint%202/BRD_VMS_v145.md). Checklist: [UAT_V145.md](UAT_V145.md).

- **Goals** has the columns, cards and table of Tasks, with **+** on each column but Completed, **View goal**, a shared
  path shown once above the table and **Standard / Compact** in **Columns** (FR-145-01 to FR-145-24).
- **Steps** too: **+** on the columns, **View step**, the shared path, and **Complex** and **Break this into tasks** kept on
  the card.
- **Dreams** too: the card shows the vision area, type, rank, goal count and progress; **+** keeps the decision check.
- **Vision Areas** too: the card shows the dream count, next target and progress, with **View vision area**. Its list
  gets a **Columns** menu with **Standard / Compact**. No **+** on these columns.
- The card's top row stays on one line, on Tasks too.
- No change to business rules, the API or the database.

---

## 144.0.0 — A new look for the Tasks board and list

[BRD 144](BRD%20Sprint%202/BRD_VMS_v144.md). Checklist: [UAT_V144.md](UAT_V144.md).

- **Board:** each column has its status icon, colour and count, a fold button and, except Completed, **+** to create a task
  with that status (FR-144-05 to FR-144-11). The form, its checks and the reason asked for Blocked are unchanged.
- **Card:** code and priority with **⋮** on top, then title, step, due date and progress; the status menu, a **View task**
  button and the owner's initials at the foot (FR-144-12 to FR-144-18).
- **List:** the head stays while the rows scroll (on windows at least 600px tall), the owner has initials, progress has its percent, each row has **View
  task**, a path shared by all rows on the page shows once above the table, and **Standard / Compact** in **Columns** sets the row height
  (FR-144-19 to FR-144-27).
- In the Modern style with its default colour and background, Tasks uses its own colours and Inter (D-144-2, D-144-3).
- No change to business rules, the API or the database.

---

## 143.0.0 — Filter buttons above the lists

[BRD 143](BRD%20Sprint%202/BRD_VMS_v143.md). Checklist: [UAT_V143.md](UAT_V143.md).

- The tags above the lists of Vision Areas, Dreams, Goals, Steps, Tasks, Obstacles, Resources and People are filter buttons
  with an icon, a label and the count in its own badge: "Without dreams 4" (FR-143-01, FR-143-14).
- A filter that is on has a tinted button, a coloured edge and a filled badge, and is announced as pressed (FR-143-04).
- The total is a count only and is not pressable (D-143-1).
- On a phone the buttons stand on one line that scrolls sideways (D-143-6 B).
- No change to what is counted, to what a press does, to addresses, the API or the database.

---

## 142.0.0 — Dreams and Vision Areas have the window of a goal

[BRD 142](BRD%20Sprint%202/BRD_VMS_v142.md). Checklist: [UAT_V142.md](UAT_V142.md).

- A title on **Dreams** or **Vision Areas** opens the record window that Goals, Steps and Tasks have, in place of the edit
  form of V141 (FR-142-01, FR-142-02). A dream lists its goals, obstacles, partners, messages and comments; an area its dreams.
- The status is saved at once, with **Undo**; the other fields wait for **Save changes** (D-142-2).
- An archived title opens to read, with **Restore** (D-142-1).
- `/dreams?open=5` and `/vision-areas?open=5` open the window; `/dreams/5` is still the map (FR-142-10).
- No change to the API or the database.
- The window of a dream, vision area, obstacle, helper, partner or message is downloaded only when it is opened, so Today, Tasks and the Vision Map load less than before.

---

## 141.0.0 — A title opens the edit window

[BRD 141](BRD%20Sprint%202/BRD_VMS_v141.md). Checklist: [UAT_V141.md](UAT_V141.md).

- On **Dreams** and **Vision Areas**, pressing a title opens its edit window on the same page, in the table, on phone cards and
  on the board (FR-141-01 to FR-141-03). Before, it opened the Vision Map or the area's dreams.
- The window has **Open the map** or **View dreams** (FR-141-12). Ctrl+click, Cmd+click or a middle click on a title opens
  the same page in a new tab (FR-141-06).
- The title of an archived dream or area is plain text (FR-141-05).
- No change to the API or the database.

---

## 140.0.0 — Khmer Bible from YouVersion

[BRD 140](BRD%20Sprint%202/BRD_VMS_v140.md). Checklist: [UAT_V140.md](UAT_V140.md).

- **Admin → Bible settings** saves, replaces, removes and tests the YouVersion app key without a redeploy (FR-140-01 to
  FR-140-07). The key is stored encrypted; saving and removing ask to verify and are written to the security log.
- Database: `V204__bible_settings.sql`. API: `/api/admin/bible-settings`. Optional server setting `YOUVERSION_APP_KEY`.
- **Daily Log (phase 2):** with **Use YouVersion for Khmer** on, ខ្មែរ shows Proverbs from YouVersion with its notice
  (FR-140-08 to FR-140-13). When it cannot be read, the stored text shows. Database: `V205__bible_use_for_khmer.sql`.
- **Fixed:** on the 30th and 31st, Today no longer downloads the Khmer chapter it does not show.

---

## 139.0.0 — Comments on dreams

[BRD 139](BRD%20Sprint%202/BRD_VMS_v139.md). Checklist: [UAT_V139.md](UAT_V139.md).

- **Comments** under the fields of a dream that is changed, as on goals and steps (FR-139-01 to FR-139-03). They are saved
  at once and only their writer sees them. The coach's comments on the dream stand among them.
- Database: `V203__plan_comments_on_dreams.sql` adds one column. API: `/api/plan-comments` takes `place=DREAM`.

---

## 138.0.0 — Comments on goals and steps

[BRD 138](BRD%20Sprint%202/BRD_VMS_v138.md). Checklist: [UAT_V138.md](UAT_V138.md).

- **Add comment** under Activity on a goal or step, as a task has its notes (FR-138-01, FR-138-02). Remove takes one
  press, and Undo brings the comment back (FR-138-03).
- Only their writer sees them: not a coach, a shared plan or the Claude connector (D-138-1).
- Database: `V202__plan_comments.sql` adds one table. API: `/api/plan-comments`; the data export gains `planComments`.

---

## 137.0.0 — Proverbs in English and Khmer (built; waits for the Khmer text)

[BRD 137](BRD%20Sprint%202/BRD_VMS_v137.md). Checklist: [UAT_V137.md](UAT_V137.md).

- **English / ខ្មែរ** above the Proverbs chapter of the Daily Log, also for the extra reading and the verse of the day
  (FR-137-01 to FR-137-10). The choice is kept on the device.
- **AI translation of all 31 chapters** (D-137-1 B; chapters 30 and 31 first, then 1 to 29), labelled as not a Bible
  version and not yet checked. A permitted published text replaces it; loading it is described in
  [KHMER_PROVERBS.md](KHMER_PROVERBS.md) (`PROVERBS_KM_FILE`).
- Database: `V200__proverbs_khmer.sql` adds two empty tables. API: the Daily Log gains optional fields only.

---

## 136.0.0 — Verse Library in Khmer (built; 50-verse review and UAT to do)

[BRD 136](BRD%20Sprint%202/BRD_VMS_v136.md). Checklist: [UAT_V136.md](UAT_V136.md).

- **Translate to Khmer** on a saved verse: an AI draft of the verse text, your own words and why it matters, with simpler,
  more formal or other wording and the explanation of a word (FR-136-01 to FR-136-09).
- **Keep** saves the Khmer beside the English, which never changes. Kept Khmer can be edited, searched and removed, and is
  part of the data export (FR-136-10 to FR-136-16).
- **The page:** pick a Proverbs verse when adding, readable dates, copy, sort and count (FR-136-17 to FR-136-22).
- Admins can switch **Verses in Khmer** off with the other page switches.
- **API:** only additions: three `/api/verses` paths, `/api/ai/verses/{verseId}/khmer`, and `source` and `translation` on a verse.
  The upgrade baseline `openapi.json` was recorded again.
- Database: `V201__verse_khmer.sql`.

---

## 135.0.0 — One window for every record (built; UAT to do)

[BRD 135](BRD%20Sprint%202/BRD_VMS_v135.md). Checklist: [UAT_V135.md](UAT_V135.md).

- **Dreams, goals, steps, tasks, obstacles, helpers, partners and messages open in one design:** a floating window with a top
  bar, the work at the left, details in cards at the right, and buttons that stay in view (FR-135-01 to FR-135-05, FR-135-15,
  FR-135-17).
- **Save changes** sends all changed fields together, with **Undo**. Before, each field saved itself. The status, the checklist
  and what stands under a record are still saved at once (FR-135-10 to FR-135-12).
- **Nothing is lost by accident:** Close, Cancel and Esc ask first; going to another record keeps the changes in this tab
  (FR-135-13, FR-135-14).
- New: an amber card for what a step needs, a progress slider, notes on tasks, a read-only view, Copy details and Export as
  JSON (FR-135-06 to FR-135-09).
- Every other dialog has a soft blur behind it and its title in a bar; dialog corners in Modern are 20px (FR-135-16).
- API: no change. No database change. Khmer texts are drafts: `km-review-v135.csv`.

## Unreleased — Swagger UI in production

- `render.yaml` sets `SWAGGER_ENABLED=true`, so Swagger UI and `/v3/api-docs` are public on the live backend.

## Unreleased — The words of a PDF resume

- **Read it for me** works on a PDF too, in English and Khmer (FR-134-13). In a test with 40 made-up resumes it refused four
  whose Khmer is broken inside, and found 330 of 336 English and 214 of 216 Khmer facts word for word in the others. A scan and
  a file made to be heavy are refused with the reason too, and the text can be pasted as before.
- New dependency, approved by the product owner: Apache PDFBox 3.0.8 (Apache License 2.0).

## 134.0.0 — My current situation, compared with a dream

[BRD 134](BRD%20Sprint%202/BRD_VMS_v134.md). Checklist: [UAT_V134.md](UAT_V134.md).

- **Phase 1, My situation:** a page, first in **My plan**, for what a person has today: work, background, skills, resources and
  up to ten fields of their own (FR-134-01 to FR-134-08). Nothing is required and each part saves by itself. The hours a week
  are the plan's own hours. Any part or field can be kept from AI, or from a coach. After 30 days it asks if it is still right.
- New: `GET /api/current-situation`, `PUT /parts/{part}`, `PUT /fields`, `POST /still-right`. The situation is in the data
  export and goes with the account. Migration V195.
- **Phase 2, resume and cover letter:** Word or PDF up to 5 MB, encrypted in the database, for the owner only; the present and
  one earlier version are kept (FR-134-09 to FR-134-12). **Read it for me** shows the exact text first, without emails, phone
  numbers and web addresses; AI proposes facts with the words they came from, and nothing is saved before **Use this**
  (FR-134-13 to FR-134-15).
- New: `/api/current-situation/files` and `POST /api/ai/current-situation/read`. Migration V196.
- **Phase 3, compare with a dream:** **Compare with my situation** on Strengths & gaps and on a dream. For a dream about work or
  study, AI lists what it asks for as **Have it**, **Partly** or **Not shown**, with the person's own words as evidence and no
  score; each line is accepted, changed or rejected (FR-134-16 to FR-134-20). Other dreams use the present form beside the
  situation. **My top 3 gaps** each ask for a next action with a date, and for help or a reason to accept the gap; own partners
  and helpers that fit come first, with the reason (FR-134-21 to FR-134-24). Migration V197.
- New: `POST /api/ai/dreams/{id}/compare`, `PUT /api/strengths-profiles/{id}/about-work`, and `top-gap`, `next-action` and
  `helper-matches` of `/api/self-assessment-items/{id}`.
- **Phase 4, step cost and early warnings:** a step has an **Estimated cost** (empty is "not known", 0 is free) and **Paid** with
  Undo; a dream has **Money for this dream** in one currency, USD or KHR; goals and dreams show the sums and say how many steps
  have no cost yet (FR-134-25 to FR-134-28). **Early warnings** on the dream and on the Plan checklist: money runs short, hours do
  not fit, costs missing, a top gap waits, an obstacle without a helper, an old situation. Each has its reason and one way to act,
  and can be hidden until its figures change (FR-134-29 to FR-134-31). No AI and no notifications. The Excel export has the costs
  in new last columns of **Steps**, and import reads them (FR-134-32). Amounts are kept apart from steps, so a coach, a shared
  plan, a report, the PDF and the connector cannot show them (BR-134-2, BR-134-3). Migration V198.
- New: `GET` and `PUT /api/dreams/{id}/money`, `/api/dreams/{id}/early-warnings`, `/api/steps/{id}/cost`, and `PUT` and
  `DELETE /api/steps/{id}/payment`.
- **Phase 5, repeat and share:** 12 weeks after a comparison, the dream offers a new one. It finds the gaps that are closed, asks
  before one becomes a strength, and **What changed** lists new strengths, closed gaps, gaps still open and new gaps (FR-134-33).
  **Share with my coach** on My situation is off until the person has seen exactly what the coach will read and turns it on. It
  covers their facts and their assessed strengths and gaps, read-only, for the present coach only, and stops at once
  (FR-134-34). Files, amounts, warnings about money and private parts are never in it (FR-134-35). It is listed in **Shared by me**.
  This is the one exception to BR-64 (D-134-4). Migration V199.
- New: `GET` and `PUT /api/current-situation/share`, `GET /api/coach/participants/{id}/situation`; `situationShared` on a coach's
  participant, `gapId` on a line of a comparison.
- Fixed: on the Vision Map a row in focus could stop behind the toolbar.
- Fixed: after a change of `SETTINGS_ENCRYPTION_KEY` the re-seal at start-up counted the stored secrets but did not save them,
  so removing the previous key would have made them unreadable. It saves them now, and the files too.

## 133.0.0 — Helper suggestions that fit the obstacle (built; UAT to do)

[BRD 133](BRD%20Sprint%202/BRD_VMS_v133.md). Checklist: [UAT_V133.md](UAT_V133.md).

- **"n helpers fit" is what Get help lists.** Before, the number counted every helper of the obstacle's category, while the
  list showed up to eight helpers of any category.
- **Suggestions look at the obstacle, not only its type:** helpers it names by code, then, for knowledge and skill gaps,
  helpers about the same words (FR-133-01 to FR-133-07). Each says why.
- **Get help keeps the best match first** and holds the other helpers under **Show other helpers**. **Rank with AI** and the
  Assistant now rank these matches.
- New read: `GET /api/obstacles/helper-fits`.

## 132.0.0 — A modern Assistant chat (built; test set with a Claude key and UAT to do)

[BRD 132](BRD%20Sprint%202/BRD_VMS_v132.md). Checklist: [UAT_V132.md](UAT_V132.md).

- **The Assistant and Today agree.** The day's records given to Claude hold steps as well as tasks, in the groups of Today,
  with the full number of each group (FR-132-19 to FR-132-22). Before, late steps were missing.
- **Formatted replies** instead of `**` marks: bold, lists, headings, and groups as cards with an icon and a number the app
  counts. Drawn as elements, never as HTML; earlier replies look the same (FR-132-13 to FR-132-18).
- **A floating panel**, 532 px or 745 px with Expand, full screen on a phone; the head and the message box stay in view
  (FR-132-01 to FR-132-07).
- **Welcome card and permission line**, question cards, one row of actions under a reply with **Response context**
  (FR-132-08 to FR-132-12, FR-132-23).
- **Message box:** grows to five lines, Stop in the place of Send, characters left, no sending in the middle of a composed
  word, **Jump to latest** instead of being pulled down (FR-132-24 to FR-132-29).
- **All conversations** inside the panel, and the open one is remembered for the tab (FR-132-30 to FR-132-32).
- API: no change. No database change. Khmer texts are drafts: `km-review-v132.csv`.

---

## 131.0.0 — Today as a dashboard (UAT and Khmer review to do)

[BRD 131](BRD%20Sprint%202/BRD_VMS_v131.md). No API or database change.

- **Layout.** A head, then two columns on a wide page (work on the left; Daily Log, Reminders, Check-in, Habits and This week on the right), one column on a narrow one, and Close the day across the bottom.
- **Head.** Five indicators, always shown; a press shows only that group, with **Show all groups**. The navy banner now also heads Today in the Modern style.
- **Look (Modern only).** Today's own blue, page colour, corners and Inter. A chosen accent, background, font or High contrast still wins.
- **Tasks.** Every group has an icon and a count and folds; the choice is kept on the device for the day. Priority has a flag, late is red.
- **Also.** Next dream step is highlighted; the Daily Log shows four step segments; the reminders are in a card headed Reminders, with Catch up and wellbeing alerts above both columns.
- **Removed.** The sticky one-line summary under the date: the indicators replace it, and they do not stay on screen while scrolling.

## 130.0.0 — Faster daily pages (built in part; live measurement and UAT to do)

[BRD 130](BRD%20Sprint%202/BRD_VMS_v130.md). Figures, how to take them, and what is not built: [SPEED_V130.md](SPEED_V130.md).

**Phase 1: measure**

- `npm run measure:speed` makes a large test plan and records load times, requests, data and database queries (FR-130-01). With `--site` it measures a running site with a test account, reading only.
- The server logs each API call with its time, by route pattern, and marks calls over one second (FR-130-03).
- The browser reports how long the first page of a visit took, for the daily pages only, to the VMS server log (FR-130-04, D-130-4). No person, address or plan text.
- API: new `POST /api/page-timings`. No database change.

**Phase 2: server**

- The dreams and goals lists use the same database queries for any number of rows; a test now fails when a main list grows (FR-130-05, FR-130-20).
- Growth figures: 87 queries to 25. Menu numbers: 16 (FR-130-06).
- Today asks for each item once and shows the first 20 done items, with **Show all** (FR-130-07, D-130-3). `GET /api/daily-plan` takes optional `compact` and `allDone`.
- New `GET /api/plan-names`: names and links for pickers and filters (FR-130-08).
- No new index: the query plans on the test data showed no need (FR-130-09).

**Phase 3: Redis cache**

- Kept for each person: Today, the growth figures, the menu numbers, and the pages of tasks, people and obstacles (FR-130-22 to 24). A repeated Today call runs 7 database queries, down from 37.
- A saved record clears the cache of the person it belongs to, whoever saves it (FR-130-25).
- Never kept: the day's mood note, the week's focus sentence, verses and named conflicts, which are read each time, and the coach's alert count. Reviews and gratitude entries are **no longer cached** (FR-130-26).
- The server logs cache hits, misses, errors, memory and dropped entries every 15 minutes, and warns at the first dropped entry (FR-130-27, D-130-6).
- Not built: moving the cache stamp into Redis (FR-130-29). It is required only before a second server instance runs.

**Phase 4: screens ask for less (part)**

- The Obstacles and Who can help pages fill their task pickers from task names, not from every task (FR-130-10).
- Today waits for the day before it checks whether you are new, so it no longer reads every dream, step and task, archived ones included, for somebody with a plan (FR-130-11).
- Long lists ask for their later pages side by side (FR-130-14).
- **Not built:** Vision Map loading tasks by open branch (FR-130-12) and server-side filtering on the Tasks page (FR-130-13).

**Phase 5: first visit (part)**

- The assistant's conversation and the menu editor are downloaded when first opened (FR-130-17). The files of a page are already asked for together (FR-130-16).
- **Not built:** the record drawer still loads with its pages (loading it later changed how a record opens), and the Khmer texts are still one file (FR-130-18).

**Phase 6: keep it fast**

- A browser test fails when Today, Vision Map or Tasks asks for more requests, data or app files than its limit (FR-130-19). Limits are raised only with the product owner's approval, written in BRD V130 (FR-130-21).
- A server test fails when a main list's queries grow with its rows (FR-130-20).

---

## 129.0.0 — Clear a date (built; UAT and Khmer review to do)

[BRD 129](BRD%20Sprint%202/BRD_VMS_v129.md). Some browsers' calendars offer no way to empty a date, so optional dates now have their own **Clear** button (×).

- **Task, step, goal and dream** windows: Clear on the start date, and on the target date of steps, goals and dreams. The record window saves at once and offers **Undo**.
- Also on a contact point's due date, a meeting task's due date and a message's follow-up date.
- A task's **Due date** stays required and has no Clear.
- The step window no longer requires a **Target Date**, as the server and the Steps table already allowed (D-129-2).
- A contact point's date that you set or cleared by hand is no longer filled again from the point's words.
- No API or database change.

---
## 69.0.1 — Dream conversion: the gaps closed (built; content review, Khmer review and UAT to do)

Finishes BRD 69 (in git history at commit `7176da6`). Most of the server side was built earlier; this adds the screens and the figures.

- **Today** opens with **Next dream step**: the same step as in the Daily Log, with **Done** (and Undo) and **Choose another**.
- **Barriers**: each shows how far it has moved since the first full check, on the Assessment and on Chain Plans.
- **Chain Plans**: each field has a prompt and an example. These are first drafts and **wait for the content advisor** (`docs/km-review-v69.csv`).
- **Requests**: **The next step (optional)**, shown in the message after what you ask for.
- **Weekly summary**: each barrier's score, this week's barrier actions, and criticism changes made. **Monthly summary**: engines used this month.
- **Criticism Log**: **Change date** for a change already made.
- **Growth metrics**: a **Dream conversion** section, with the 10-user floor.
- API: `GET /api/daily-log/next-dream-step` also returns `hasSteps`. No database migration.
- On a phone the card follows Focus, so Focus stays on the first screen (BRD 86, AC-86-05).
- On requests, **The next step** sits under **Make it stronger**, so the form still opens with few fields (BRD 99).
- Differences from the BRD's words: screens say **barrier** where it says chain (as V107), and an empty dream reads "has no steps yet" rather than "every step is done".

---
## Unreleased — BRD 112, paused dreams and the "come back" reminder

- The reminder sent after quiet days no longer names a step or a task of a paused dream (FR-112-30).

## 109.3.0 — People and resources who can help: one set of words and stages (built; Khmer review and UAT to do)

- The five stages **Identified, Contacted, In talks, Agreed and Declined** are used in the list, the phone card, the board, the filter, the form, the drawer and record pages. **Waiting for them**, **Active now** and **Completed** are optional finer choices under their stage, and are never overwritten without your choosing.
- An old address with `?status=` still shows the same people. The pages of Who can help now say **person** and **resource**.
- The numbers above People count a stage only when everybody is on the page, so a number is always the list it opens.
- API: `GET /api/partners` takes `stage=`. Names in the API, Excel files and the connector do not change. No database migration.

## Unreleased — BRD 112, nothing without a date

- "Steps with no date" is now **Items with no date**: dreams, goals and steps, with a suggested date and its reason,
  Save, Save all, Undo and "Not now". Finished items are left out, also from the count on Today.
- Date problems also finds starts that are too early. A late item is offered Tomorrow, Next Monday and Other date…;
  a button says when a fix would leave something else wrong.
- On a phone, items without a date get one in the Timeline list.
- A paused dream rests: its work is not on Today, not in reminders and not counted as late. The Timeline shows it muted.
  When it becomes active again, VMS offers once to move its open dates.
- The reminder's Move link also offers Next Monday.
- Left out: "Look at it again on" (FR-112-32), which needs a database column.

---

## 109.2.0 — People and resources who can help: finding who can help (built; Khmer review and UAT to do)

- The list and the phone card of People say what each person **helps with**: the first open obstacle, how far the help is, then "+2 more". People can be filtered by the help (To ask, Asked, Helping, Done, Not linked yet) over all pages.
- Adding a person who exists already offers **Open {name}**, or **Restore {name}** if archived. An ideal partner profile links to its step and offers **Add a person**.
- On a task, step or goal each obstacle now says who was asked. Each draft in "Which message should I send first?" opens that message.
- API: `GET /api/partners` takes `help=` and answers `openObstacles`; the helpers of an obstacle answer `askedOn`. No database migration.

## 109.1.0 — People and resources who can help: the page of a person (built; Khmer review and UAT to do)

- A person's page answers "where do we stand?": the stage and one next action at the top, then **Now** (each open obstacle they are on, how far the help is and what comes next), **What happened** (messages, contacts and stage changes as one list) and **About** them. The integrity check and the linked work are closed until opened.
- The stage can be changed on the page, with Undo. An archived contact can be brought back with Undo; an archived person's page offers only Restore.
- API: `POST /api/contact-logs/{id}/restore`; each action of `GET /api/stories/partner/{id}` now says its `obstacleId`. No database migration.

## 116.0.0 — For every person and device (built; Khmer review, real devices and UAT to do)

Implements [BRD 116.0.0](BRD%20Sprint%202/BRD_VMS_v116.md) phases 2 to 4 with option A of D-116-1 to D-116-5. No migration,
no API change, no new library.

**Phase 2, the defects:**

- **Messages and Undo work in an open window or drawer.** There is one place for messages, which no window hides. A screen
  reader hears each message once. The key **u** presses the newest **Undo**, except while you type. A message stays while
  the pointer or the focus is on it.
- **The keyboard keeps its place.** When the row that had the focus goes away, the focus goes to the next one, else the one
  before, else the heading. After Undo it is on the row that came back. This holds in lists, boards, on the map and on Today.
- **An enlarged page can be used.** In a window lower than 480 px the bars and the buttons of a form scroll with the page.
  With the keyboard of a phone open, they do so when fewer than 160 px are left for the fields.

**Phase 3, order without dragging:**

- **Move up** and **Move down** are in ⋮ on every screen, on the Tasks board within a column, and on the map. **Alt + ↑** and
  **Alt + ↓** do the same. The message says the new place ("Moved up. Now 2 of 5.") and has **Undo**.
- A list sorted by another column offers **Sort by Order to change the order** in the same menu.
- **Corrected:** Undo of Move up and Move down on a phone came with the message even when the order was not saved.

**Phase 4, touch and small mistakes:**

- **Finger sizes follow the finger.** Every device whose main pointer is a finger gets controls of 44 x 44 px on the pages
  in scope and in the drawer of a record. A test fails when a style sheet ties that size to the width of the screen alone.
- With less motion asked for, no page slides. The progress chart says its latest figures to a screen reader.
- **Single-letter keys** can be switched off in the list of shortcuts (**?**), for this device.

Not done: a round with real people and real devices (BO-116-5). Touch, enlarged pages and the keyboard were checked in
Chromium only; no real tablet, phone or screen reader was used.

## 117.0.0 — Finding one's way (built; Khmer review and UAT to do)

Implements [BRD 117](BRD%20Sprint%202/BRD_VMS_v117.md), all four phases, with the recommended choice (A) for D-117-1 to
D-117-6. Browser only: no migration, no change in the API, no new library.

- **Corrected:** the first press on **Dashboard** after a reload opened Today. A press now always opens the page it names.
  **Start on Today** works once after a sign-in, or when VMS is opened at its plain address.
- **Corrected:** on a phone the menu stayed open over the page found with Search.
- **Search** knows other words for each page, in English and Khmer, whatever language is on, and says which one fitted
  ("Timeline · calendar"). It also finds pages that are in no menu, and offers **Log out**, **Customise sidebar** and **Blocked
  tasks**. Before typing it shows the last 5 pages of this tab. **Show all pages** when more fit, or none does.
- **Menu numbers:** a folded group keeps its links that have a number, and a screen reader hears "Get unstuck, folded, 1
  blocking". The links change only with the page.
- **Top bar:** Search, Report an issue and Appearance. The partners and Export left it; they are under Who can help and
  Import / Export. The buttons are 44 × 44 px on a phone, and "Vision Map" in the Classic style is translated.
- **Shortcuts:** new `g` `y` (Today); `g` `r` opens the Weekly Review instead of the past reviews; `n` works on Today and Who can
  help. The help window uses the names of the pages.
- **Customise sidebar** has three folded parts that say their state, and pins move up and down.
- The page of a module is headed "Module 1", as in the top bar, with its title below. The page of a dream is called "Vision
  Map" in the top bar, as its heading.

## 118.0.0 — Staying informed (built; Khmer review and UAT to do)

Implements [BRD 118](BRD%20Sprint%202/BRD_VMS_v118.md) phases 2 to 4, with the recommended choice (A) for each of D-118-1 to
D-118-6. Migrations `V193` (saved requests) and `V194` (what became of a reminder, pause, stopped devices). No new library.

**Phase 2, clear words:**

- When VMS cannot be reached, every page says "VMS could not be reached. Check your internet connection and try again.",
  in English and Khmer, never the words of the browser. When a gateway answers, it says "VMS is not ready. Wait a minute
  and try again." and support gets the first 300 characters.
- **Corrected:** the report reminder led to a page that does not exist. `/reports` now opens the saved reports too, and a
  test checks every address in the reminders.
- A test keeps new code from showing the message of an error directly (`src/test/errorMessagePlaces.json` only gets shorter).

**Phase 3, saved once:**

- Pressing **Add** again after a lost answer makes no second record, for the fourteen kinds of FR-118-03. When the form was
  changed in between: "This was already saved at 10:05. Your later changes are not in it." with **Open it**.
- After 5 seconds: "Still saving…". After 30 seconds: "No answer yet." with **Try again**. AI, import and export keep their
  own limits.
- One line at the top says that VMS cannot be reached, also when the device has a network, and then "You are connected again."

**Phase 4, reminders:**

- The Reminders card says what became of the last reminder and why; it has a pause, a group for each message with its time
  beside it, and confirms every switch.
- A device that stops taking notifications stays in the list for 30 days, with **Turn on again**.
- Today says once a week at most that the reminders do not arrive.
- **Fewer or no reminders** in a message offers **only this kind**, **pause for a week** and **turn off all**, each with Undo.
- The evening message is not sent when the day is closed or the reflection is answered. It opens **Close the day**.

## 109.0.0 — People and resources who can help: the patch (built; Khmer review and UAT to do)

Implements WP1 of [BRD 109.0.0](BRD%20Sprint%202/BRD_VMS_v109.md), FR-109-01 to FR-109-06. No migration, no new library.

- **Boards** of People and Requests show every record that matches, up to 200, with a number on each column. Above 200
  a line says how many are shown.
- **Resources** counts resources only, so a number in **Helps with** may be **lower than before**: people and
  organizations are not lost, they are under People. A category without resources says so and leads to those people.
- Filter choices that could never match (the kinds Person and Organization, and Partner) are gone from Resources.
- **People** can be filtered by **Helps with**.

## 119.0.0 — Admin settings that save clearly (built; Khmer review and UAT to do)

Implements [BRD 119](BRD%20Sprint%202/BRD_VMS_v119.md) phases 2 to 4, with the recommended choice A for each of
D-119-1 to D-119-6. Migration `V192`. Only the pages where an admin changes VMS for everybody are touched.

- **Nothing typed is lost without a word.** AI settings, Security access, Interface text, Module content and the role windows
  ask before a link, the menu, search, Back, or closing the tab. The question never shows a key. The saved report uses the
  same question instead of the browser's own.
- **One way to save.** Each group says **Saves at once** or **Waits for Save**. AI settings and Security access have one bar
  of unsaved changes, always in view. The Security access window lists the changes by section and says which part was
  saved. The Claude connector's choice waits for that window too.
- **AI settings** has the tabs **Settings** and **Reports**. The first line says whether AI is on and what it cost.
- **Interface text** is one line for each text, one open at a time, with **Changed** and **No Khmer yet**, a check of the
  placeholders while typing, and **Undo**.
- **Module content**: text and language always belong together. A new order is a draft until **Save order**. The text from
  before the last save can be brought back, and a save on top of someone else's change is refused.

Not done by the build: the try-out with an admin and a Khmer editor (FR-119-34), and the safeguarding lead's word on the
place of the help lines (FR-119-21).

## 106.0.0 — Getting help from other people (built; Khmer review and UAT to do)

Implements [BRD 106](BRD%20Sprint%202/BRD_VMS_v106.md) phases 2 to 4, with the recommended choice for each of
D-106-1 to D-106-6. Migration `V191`. The patch (FR-106-15) shipped earlier.

- **They answered.** On a sent message, a person asked, a follow-up and the partner page: **Will help**, **Not now** (with a
  date) or **Cannot help** (a new help status), with Undo. Logging a contact asks whether it answered a request.
- **One request, one date.** A message and the person asked count once, with the date you chose. The default is 7 days.
  Today shows one line when a follow-up is due.
- **Get help** on a blocked task or step opens one short window: pick a person, then **Copy**, **Open in email**, **Share**,
  **Mark as sent** or **Save as draft**. The four steps are behind **Other ways to get help**.
- Messages can be written in **English or Khmer**. Unsaved text in both asking windows is kept for the tab.
- A list that could not be loaded says so, with **Try again**. Partner counts cover all matching records. Phone numbers
  are tap-to-call.

One difference from FR-106-25: step 3 of the four steps has Copy, Open in email and Share, while **sent** or **draft** is
still chosen on step 4, with the date.

## 115.0.0 — The plan as one map (being built)

## 115.0.0 — The plan as one map (built; Khmer review and UAT to do)

Implements [BRD 115.0.0](BRD%20Sprint%202/BRD_VMS_v115.md) with option A of D-115-1 to D-115-6. No migration, no new library.

**Phase 2, moving:**

- **Move to…** stands in ⋮ of every goal, step and task, on every screen, on the map and on the record. A goal goes to
  another dream. The list has a search field and shows this dream first; archived and completed places are not offered.
- The moved item goes to the **end** of its new parent. The message names the place, says what changed with it (a "starts
  after" link, a later date, a percentage that moved by 10 points or more), and has **Undo** and **Show**.
- **Dragging** changes the order only. A row that cannot take the item does not say it can, and letting go there says how to
  move it. A new order has **Undo**. While a filter or Find is on, a drag says why it is off.
- **Corrected:** dragging a row over one of another kind with the same number could move a third row nobody touched.
- The steps on the page of a goal stand in the order of the plan, with number and target date; tasks show their due date.
- **Change of behaviour in the API:** `PUT /api/tasks/{id}` with another `stepId`, and `PUT /api/goals/{id}` with another
  `dreamId`, put the item at the end of the new parent. Before, it kept its old place number. New calls:
  `POST /api/v1/plan-moves` and `/undo`. `move_item` of the Claude connector places at the end too.

**Phase 3, going through the plan:**

- A goal, step or task has **Previous** and **Next** among its brothers, with its place: "Task 2 of 4". In the drawer the next
  record takes the place of this one without reading the plan again; the focus goes to its title.
- **Show on the map** on every goal, step and task opens the map of its dream at that row and marks it. The address can be shared.
- Text typed in a field of a record and not saved is kept in the tab, and offered when the record is open again.
- The drawer of an obstacle links to the task or step it stands on, its goal and its dream.
- The obstacles of a task show once on its page, not twice.
- FR-115-14 is not built as written: a dream in the path opens its edit window, as decided later in V121 (D-121-4).

**Phase 4, percentages that explain themselves:**

- A worked-out percentage on the map, the record and the overview of dreams is a button: **How is this worked out?** Its
  window says the rule in one sentence, lists what counts with links, marks a goal or step with nothing under it (with **Add
  a step**), and says when archived items do not count. Where rounding matters, it shows the exact value.
- A typed percentage is marked **Typed** and shows both numbers, "Typed by you: 80%. Worked out from its steps: 45%.", with
  **Use 45%**. The buttons **Custom** and **Auto** are gone; the one to type a value is **Type my own**.
- In a row of the map **Use 45%** stands in the window behind **Typed**, as the column is too narrow for it.
- **Corrected:** with **Show archived** on, the overview counted archived goals in the percentage of a dream.

---

## 128.0.0 — A Roadmap tab on the Vision Map (built; Khmer review and UAT to do)

Implements [BRD 128.0.0](BRD%20Sprint%202/BRD_VMS_v128.md). No migration, API or new library.

- **Vision Map → Roadmap** draws one dream from top to bottom: its goals down the middle, the steps of each beside it.
- Each box shows its status and progress and opens its record. A step shows its tasks when opened.
- One step is marked **Next**: the first that is not finished, Blocked or Paused and is not waiting for another step.
- On a phone it is one column. New Khmer texts are in [km-review-v128.csv](km-review-v128.csv).

---

## 114.0.0 — Signing in, your language, and connecting Claude (built; Khmer review and UAT to do)

Implements [BRD 114.0.0](BRD%20Sprint%202/BRD_VMS_v114.md) with option A of D-114-1 to D-114-6. No migration, no new library.

**Phase 2: your language from the first page**

- **English** and **ខ្មែរ** stand on every page before sign-in and on Allow Claude. A press changes the page at once and keeps
  what is typed, except passwords and codes.
- A first visit opens in Khmer when the browser prefers Khmer to English. This guess is never saved.
- After sign-in the language of your account counts, on every device. A press on the switch since the last sign-out comes
  first and is saved. An account without a language gets the one in use.
- Messages of the server are in Khmer on these pages. A message without a Khmer text shows a Khmer sentence with the English
  below it. Without a connection every page says that Vision Map cannot be reached.
- The texts and dates after sign-in that stayed English are in Khmer: Report an issue, the guided forms, dream, step and task
  dialogs, the partner page, messages, the change times and others.
- **Emails.** Reset your password, the two-step code, the security notice and the account notices come in the language of the
  account. An admin chooses English, Khmer or both for an invitation; both at first.
- **Two checks in CI.** `oneLanguage.test.ts` reads every page for people who are not admins; `serverMessages.test.ts` compares
  the messages of the server with the Khmer texts.

**Phase 3: signing in, signing up and coming back**

- Create account, New password and Invitation show the **rules for a password** before typing. Both fields have the eye, and a
  difference shows at the second field.
- The **join code** says where to get one, or that it came with the link.
- A **reset link** is checked when it opens. An old one shows one message and **Send a new link**, without a form. New public
  call `POST /auth/reset-password/check`: it answers only "works" or not, does not use the link up, and allows 20 tries in 15
  minutes from one network.
- **Forgot password?** takes the typed address along and names the real time a link works.
- An old **invitation** says whom to ask. **Google** errors have one text for each cause and only ways that can work.
- The wanted page and **Remember me** stay through a cancel at Google, an ended two-step question and the other ways to sign in.
- When VMS cannot be reached, a signed-in person is told so instead of getting the sign-in form. It tries again by itself.
- With password sign-in off, Sign in names the ways that are really offered.

**Phase 4: connecting Claude**

- A **question from Claude** is not lost any more: every way to sign in leads to **Allow Claude?** while one waits in the tab,
  also after making an account. Sign in and Create account say "Sign in to connect Claude."
- It is used once: forgotten after an answer, when it is too old, and at sign-out. **Use another account** signs out and keeps it.
- **Allow Claude?** shows the email address of the account. A question older than 10 minutes says what to do, with **Go to
  Today** and **How to use VMS in Claude**. **Cancel** is now **Don't allow**; with the connector off, **Back to Claude**.
- **Use VMS in Claude** opens with the four steps and five examples. Four topics are folded, with every text of before. Each
  example has **Copy**; when copying is not possible, the text is marked. The page says since when Claude is connected, or that
  the connector is off, and offers **Try again** for a part that could not be loaded.

---

## 113.0.0 — Plan help that does not get lost (built; Khmer review and UAT to do)

Implements [BRD 113.0.0](BRD%20Sprint%202/BRD_VMS_v113.md), all phases, with option A of D-113-1 to D-113-5. Migration `V190`. No new
library.

- **Unfinished plans stay.** A draft in Build my plan is kept for 90 days after its last change, not 14. `V190` gives the
  drafts that are there now the same time. **Build my plan** lists the plans in progress with the day they are kept until. In
  the last 14 days it says when a draft will be deleted, with **Keep it**. **Discard draft** has **Undo**.
- **Any dream can be planned** from Build my plan. The links of the guided set-up open the right stage, and a finished set-up
  folds into one line.
- **What you type stays.** Start a dream offers your words again. The message to the Assistant and its suggested changes are
  there when you come back.
- **One reason, in the same words.** Every page says why AI cannot help: allow it, come back tomorrow, come back next month, or
  off. **Allow AI** works on the spot. The line can be hidden.
- **One name.** "Dream Coach", "Plan assistant", "Page assistant" and "Ask the coach" are now **Assistant**. The search still
  finds "Dream Coach". The guide is **Start a dream**. The consent text is unchanged.
- **Requests only on a press.** Streamline no longer asks AI by itself. Buttons say what they use, and one line says how many
  requests are left. **Suggest steps for all goals** shows how far it is, can be cancelled and stops at the first error.
- **A failure says so.** AI errors say that nothing in your plan changed, with **Try again**. Lists that could not load say so,
  and trying again does not reload the app. **Not now** in Streamline has **Undo**. Deleting a conversation asks in the app's
  own window, in your language.
- **API:** `POST …/drafts/{dreamId}/keep`, `POST …/drafts/{dreamId}/restore` and
  `POST /api/streamline-reviews/candidate-dismissals/undo` are new, and
  `GET /api/ai/plan/drafts` of V111 has `expiresAt`. Nothing was removed.
- Khmer drafts are in [km-review-v113.csv](km-review-v113.csv); the acceptance test is in [UAT_V113.md](UAT_V113.md).

---

## 111.0.0 — Your day and your week (built; Khmer review and UAT to do)

Implements [BRD 111.0.0](BRD%20Sprint%202/BRD_VMS_v111.md), all phases, with option A of D-111-1 to D-111-5. Migration
`V189` (one time zone for each person). No new table, no new library.

- **One day for each person.** The saved time zone decides which day it is on every page, in reminders, for repeating tasks,
  in the connector and in the coach's view. **Some numbers on the Dashboard, Goals, Steps and Tasks change with this
  release:** they counted late and due items by the server's day, and now count them by yours, as Today did. No date in a
  plan changes.
- **The zone is saved from the browser** at the first visit, and only then. On a trip Today says "Your device is on Tokyo
  time. Your days follow Phnom Penh." with **Use Tokyo time** and **Keep**. The zone is in the **When** part of Reminders,
  with the time there and a list with search. Saving another reminder setting no longer changes it.
- **Today shows the week.** What is planned for this week stands first in **Coming up**, marked **Planned this week**, and
  comes after late and due work in Plan my day. **Plan for this week** and **Take out of this week** are in each row's menu.
- **Coming days.** The week strip shows how much is due on each coming day; a press opens that day with its hours. **Move
  some** says how full Tomorrow and Next week are and has **Pick a day**. A day off is named, and too full is said in words.
- **This week's plan is planned on the page.** **Add to this week** takes several tasks and steps at once; a row has **Take
  out of this week** and **Next week**. Steps are rows. The top line compares the planned hours with your hours a week. What
  was planned last week and is not done is offered once. Every change has Undo.
- **Nothing half done is lost.** Build my plan lists **Plans in progress**. The Dream Coach's first page, every answer of Close
  the day and the picks of Plan my day are kept in the tab and offered again.

---

## 126.1.0 — The sidebar shrinks to icons (built; Khmer review and UAT to do)

Implements [BRD 126.1.0](BRD%20Sprint%202/BRD_VMS_v126.1.md). Migration `V188`.

- **Corrects 126.0.0.** The header button no longer removes the sidebar. It switches between the full sidebar and its
  icons (**Collapse to icons**, **Expand sidebar**), and `[` does the same.
- **Saved to your account.** Until you press it, the earlier choice on the device applies, then the screen's width.
- The separate button at the foot of the sidebar is gone.

---

## Unreleased — Spread the work is faster

**Spread the work** on a plan draft counts the working days of the same dates once instead of for every move, about four
times faster on a 100-item plan, with the same dates as before. Its speed test (NFR-76-01) keeps its limit of one second.

## Unreleased — The Blocked label is rose

The small **Blocked** label on the Vision Map tree and Timeline is rose, like a blocked bar and the Blocked status chip.
It was amber, the colour of Waiting. The **blocked** count above the Goals, Steps and Tasks lists is rose too.

## Unreleased — A completed step or goal opens again

**Unfinished work no longer hides under a completed step** (rule 11, the other way round). When an unfinished task is added
to a Completed step, moved into it, made by a repeat, or a done task under it is opened again, the step goes back to In
progress. Its goal does too when it had no other open step. A step or goal that was completed on purpose while other work
was open stays Completed, and so does what an imported workbook says is Completed. Undo puts the earlier status back.
**The same for goals:** an unfinished step that is added, moved in or opened again puts a Completed goal back to In progress.
No migration.

---

## 110.0.0 — Looking back and sharing (built; Khmer review and UAT to do)

Implements [BRD 110.0.0](BRD%20Sprint%202/BRD_VMS_v110.md), all phases, with option A of D-110-1 to D-110-6. No migration, no new
library. What V108 and V125 had already built (the check, the button and Undo of an import, the closing screen of a review)
stays as it is.

- **Links open what they name.** Start review on Today opens the weekly review. A lesson in Insights opens its own review or
  obstacle. When that is gone, the list says so.
- **Reviews.** The button of a summary names the week or month shown and writes, continues or opens its review, so that a week
  does not get two by chance. Next week and Next month stop at the present one. Unsaved text in a review is offered again.
  Save and finish later says where to go on.
- **Past reviews, Insights and Reports** have the search, filters and memory of every other list. A review is Finished,
  Unfinished or Archived.
- **A shared report** says why it does not open and offers **Try again**. It opens in the language of the report; the reader can
  choose English or Khmer. "Read only · this link works until …" stands at the top.
- **Share and download** is one tab of a saved report, in place of Export and Sharing: files, links, coach and history. The
  sections and the language chosen count for every file. A report in progress gives a draft copy.
- **Share links.** The window with a new link waits until it was copied, a failed copy is said, and Stop asks first.
- **Import / Export.** Errors stand in their own card with **Try again**; the page says what a file does not hold.
- **Dates and states in words** on these pages, days by the person's own calendar, and one solid button on each report tab.

**Different from the BRD:** review links open the reading page of V108, not the form. "Leave out" and "Add them again" of V108
take the place of FR-110-07 and FR-110-08. The API has one new optional parameter, `language` on a shared report. Choosing a
language loads the shared page again; the first opening in the report's language counts as one view.

---

## 127.0.0 — Light theme for new accounts (built; UAT to do)

Implements [BRD 127.0.0](BRD%20Sprint%202/BRD_VMS_v127.md). Migration `V187`.

- A new account starts in **Light**, also on a device set to dark. Before, it followed the device.
- The sign-in and register pages are Light in a browser with no saved choice.
- **Appearance → Reset** goes back to Light.
- Existing accounts keep their setting. **System** and **Dark** stay as choices.

---

## 107.0.0 — Learning and growth pages, one path (built; Khmer review and UAT to do)

Implements [BRD 107.0.0](BRD%20Sprint%202/BRD_VMS_v107.md), with option A of D-107-1 to D-107-6.

**Phase 2: safe entries and true words about privacy.** No migration.

- **Archive has Undo** in the four logs, the fear log, the Verse Library and Strengths & gaps, without a question first.
  Strengths still asks when a cover added something. The four logs and the verses have **Show archived** and **Restore**;
  an entry comes back as it was. The word is Archive on all these pages.
- **Editing keeps your place.** Edit opens the form with the focus on "Edit this entry"; Save and Cancel go back to the entry.
- **Unsaved text is kept** for the browser tab and offered again: the Journal, the four logs, Verses, Chain Plans, Passion
  Check and the exercises of the modules. Signing out removes it.
- **Errors stand beside the entry** and say what failed; the list stays. Work Style has **Try again**.
- **Long logs** get search and Filters from 10 entries on, and show the latest 30 with **Show more**. Typed words never
  stand in the address.
- **The Journal** shows the list first; **Write down a fear** opens the form. Its Criticism log button, and the weekly
  practice for "Avoiding criticism", lead to the Criticism Log.
- **Who can read this** is one line on each private page, made from your own settings: only you, your coach, the
  assistant, or connected apps by name. "Make a Clear Ask" says that a coach can read the pitch before it is saved.
  "Connect Claude" says when the Criticism Log is shared.

**Phase 3: from learning to the plan.** Migration `V185`: one optional column on four tables; no existing row changes.

- **Add to my plan** stands at a saved "Next try", "The change I will make", "This week's action" and "First test". The task
  form opens over the page with your words, a date in 7 days and the steps of the right goal or dream first. Nothing is
  saved until you save. Above the form stands who can read tasks.
- **The entry shows its task**, with its state and date, and says when the task is archived. The task says nothing about the
  entry: not to a coach, not in a shared plan, not in an export.
- **Criticism Log:** tick **I made this change**; the day stands beside it.
- **Chain Plans** opens one plan, your focus chain or the first in progress; the others are one line each. This week's action
  has the week's date and a tick **Done**; last week's can be used again; earlier weeks are folded below.
- **A goal** has one line, "Setbacks and attempts", that opens the log for that goal. Only you see it.

**Phase 4: kinder checks.** No migration. No statement, point, band or waiting time changed.

- **One reading.** Every check says how strong the barrier is: weak, medium or strong, beside its number. The quick check
  and the full check count in opposite directions, so the words now say the same thing. The ends of each scale are named.
- **Answers wait for you.** Close the page in the middle of a check and go on where you were, in the same browser tab.
  "7 of 18" stays in view, with a way to the first statement that is missing.
- **Two parts on Chain Assessment:** the quick check and the full check, each with what it is for and how long it takes.
  With a result, the form is behind **Take it again**.
- **One way on** after each check: the plan of the focus barrier, the weekly practice, Session Path, or Strengths & gaps.
- **One word, barrier,** for the six chains in the text of these pages. The names in the menu stay.
- A low result says that these checks are not a medical test, and where to find help.

**Phase 5: one path.** No migration.

- **Where I am** opens Session Path: the next lesson with the page's one solid button, this week's action, what is still
  open in your logs, and a check that you can take again. A line without content is left out. With AI on, **Why this one?**
  gives the reason. The lessons do not wait for it.
- **A lesson says how to finish it:** "Do one of these to finish: the action step or the exercise."
- **Next lesson** and **Back to all lessons** stand at a finished lesson.
- **A lesson done on another page** has one button. The other page shows what to do and **Back to the lesson**, and says
  Done when your plan shows it. "Your plan already shows this" in the list finishes the lesson with one press.
- **Exercise answers** have fields that grow with the text.
- **When do I use this?** is one closed line on each learning and growth page.

## 126.0.0 — Show or hide the sidebar (built; Khmer review and UAT to do)

Implements [BRD 126.0.0](BRD%20Sprint%202/BRD_VMS_v126.md), with option A of D-126-1 to D-126-5. Migration `V183`.

- **Hide the whole sidebar.** On a computer the button at the left of the header now hides the sidebar, or shows it
  again, and the page takes the full width. Its name says which: **Hide sidebar** or **Show sidebar**.
- **Saved to your account**, so it holds after a reload, a new sign-in and on your other computers.
- **The icon rail has moved** to its own button at the foot of the sidebar: **Collapse to icons** or **Expand sidebar**.
  That choice stays on the device, as before.
- **Keyboard:** `[` shows or hides the sidebar.
- **Phone:** no change.

## Unreleased — BRD 112, move together

Phase 3 of [BRD V112](BRD%20Sprint%202/BRD_VMS_v112.md). No migration.

- **One window "Move dates"** (FR-112-08 to FR-112-15), from a row on Today, Catch up, Date problems, the record window,
  the dream page and the Timeline row menu. It says what moves before anything is saved, names a date that does not fit
  with ways on, saves all or nothing, and offers one Undo that never overwrites a newer date. Finished items stay.
- **A whole dream can be moved**, also on a phone and a tablet.
- **Catch up starts with your goals** (FR-112-17 to FR-112-21): move a goal's late items together, sort them one by
  one, or skip. "Lots of late items?" on Today opens it (FR-112-16).
- **Claude's `shift_dates` follows the same rules**: finished items now keep their dates, and an earlier move saves
  children first.
- **A move of a late step counts as one delay**, and Undo takes it back (BR-112-6).

## Unreleased — BRD 112, Undo after a date

**A new date can be taken back** (FR-112-07): after a date is saved in the record window, or for a slipping step,
**Undo** is offered for 10 seconds, as on the Timeline. With this, phase 2 of BRD V112 is built.

## Unreleased — BRD 112, dates

- **A typed date is saved as typed** (FR-112-06, FR-112-07): the record window saves when the field is left or Enter is
  pressed, a calendar choice at once. Escape brings back the old date. A year before 2000 or after 2100 is not sent.
- **Undo after a move brings back all dates** (FR-112-05), also when a task was already due after its step.

## Unreleased — BRD 112, Catch up only

**Catch up counts only what was saved** (FR-112-01 to FR-112-03): Done and Move now wait for the server before the next
item. A refused change stays with its reason and **Try again**, and if it is then skipped the summary says
"not changed". The rest of BRD V112 is not built.

## 108.0.0 — Looking back, reporting and sharing (built; Khmer review and UAT to do)

Implements [BRD 108.0.0](BRD%20Sprint%202/BRD_VMS_v108.md), with option A of D-108-1 to D-108-7. Built in four parts.

### Phase 2: a review leads to the plan (FR-108-01 to FR-108-09)

- **Next actions are a list.** One line for each action, Enter for the next. **Make a task** on a line opens the small form
  that obstacles and partners use, with the end of next week as its date. The line then shows the task and its state, and
  the task says "From your weekly review of Dec 21 – 27, 2026". A line stays a note until you press it.
- **Undo stands on the line**, for two minutes, and what happened is said inside the dialog. A message of the app is
  outside a dialog, where a keyboard or a screen reader cannot reach it.
- **Late work can be dealt with in the review:** each late task is a link and has **New date** and **Done**, with Undo.
  A blocked item without an obstacle has **Name the obstacle**.
- **A finished review ends on what came out of it:** tasks made, late work dealt with, the top 3, and the lines that are
  still notes, once more with **Make a task**. Taken over from the V110 draft (FR-110-18), which is not built.
- **The next weekly review starts with last week's plan.** What is still open goes into the new week with one press.
- **Next week's focus** stands above "This week's top 3" on Today.
- **Migration V184:** a follow-up action can come from a review and keeps the line it was made from. Your coach sees that
  a task came from a review, never the line.
- **Contract:** only additions (`openapi.json`): `followUps` on a review, `previous` on a review period, `weekFocus` on
  the daily plan, `sourceText` and the time reviewed on a follow-up.

### Phase 3: sharing you can see and trust (FR-108-16 to FR-108-30, S-1, S-2)

- **Shared by me**, a new page in the account menu, lists every link to a plan or a report and every report your coach can
  open: for whom, since when, until when and how often it was opened. Each can be stopped there, after a question.
- **What they will see** shows the page of the reader before a link is made. It shares nothing and counts nothing.
- **The share form says what is visible**, and that readers always see the plan of the day. **Stop** asks first.
  Archiving a dream says how many of its links stop working. A link that was not copied says so.
- **The shared plan** has English and ខ្មែរ at the top and opens in the language of the reader's browser; a language picked
  in the app on that browser goes first. It says "Read only · as of … · this link works until …", has the year in every
  date, says how to answer, and has **Print or save as PDF**, which always prints the list.
- **"This link has ended or was stopped."** shows only when the server says so. No connection, too many openings and a
  server error each have their own words and **Try again**.
- **On a phone** names in the Timeline of a shared plan are no buttons any more, and the tasks of a shared report wait
  behind "Show all 18 tasks".
- **Contract:** only additions: `GET /shared-by-me`, `POST /plan-shares/preview`, `asOf` on a shared plan.

### Phase 4: past reviews you can find and read (FR-108-10 to FR-108-15)

- **Past reviews shows the time reviewed** ("Dec 21 – 27, 2026", "December 2026") and sorts by it. A review without a
  summary shows the first line it has and "2 of 3 done" for its top 3.
- **A finished review opens to read,** at an address of its own (`/reviews/12`), with only the answers given and links to
  the items it names. **Change this review** opens its form. An unfinished review opens in its form, as before.
- **Then and now** sets the plan of today beside the review: its top 3, the tasks made from it and, for a month, the
  decision on each dream.
- **Print** gives the review without menu and buttons.
- **"Looking for something else?"** leads from Past reviews to the page that answers the question.
- A task made from a review now links to that review.

### Phase 5: files that come back in once (FR-108-31 to FR-108-36)

- **Choosing a file only checks it.** The Import page says how many records will be added, how many rows are in your plan
  already and which rows will be skipped, and why. Nothing happens before **Add 46 records**. The import then gives the
  same numbers.
- **Rows that are already in your plan are left out** unless you choose **Add them again**. A row is there when its kind,
  title and place are the same. New rows below it go under the record you have.
- **Undo for 7 days.** The Import page lists the imports of the last 7 days. Undo moves what an import added to the archive.
  When you added something under it since, it says how much goes along and asks first.
- **Reasons for skipped rows are sentences** in English or Khmer, with sheet and row. A row that breaks a rule of the plan,
  such as a start date after the target date, is now skipped with its reason; before, it stopped the whole import.
- **The Reviews sheet of the export** has six new last columns: time reviewed, what moved, what is stuck, lessons, top 3
  with their state, next week's focus. Older files still import, also those from before steps had an owner.
- **Streamline dates** (S-3) follow the date style of the other pages since V102; nothing was left to correct.
- **Migration V186:** `excel_imports` keeps the ids an import added, never plan text, until the 7 days are over.
- **Taken over from the V110 draft:** the look before an import and its undo (FR-110-06 to FR-110-10). The rest of section
  6.6 stays with V110.
- **Contract:** `POST /excel/import/check`, `GET /excel/imports`, `POST /excel/imports/{id}/undo`; `existing` on
  `POST /excel/import`, which adds everything when it is left out, as before. The sentences in `validationErrors` changed.

## 125.0.0 — The Management Report as an executive dashboard (built; Khmer review and UAT to do)

Implements [BRD 125.0.0](BRD%20Sprint%202/BRD_VMS_v125.md), with option A of D-125-1 to D-125-8. No migration.

- **Right date.** "Due by" is the report's date plus 14 days in every time zone. East of UTC it was one day early.
- **At risk and Off track look different.** Goal health has its own colours: green, amber, red, blue for done and grey for
  done with open work, each with its icon and word, in the list, the table and the bars.
- **Goals without a target date** are named in the summary, because their progress cannot be checked against time. The
  owner gets a link; the Goals page has the filter **Open, no target date** for it.
- **A new Summary.** A summary card with a headline ("1 of 3 goals is off track") and the goals by health, five key
  numbers, what needs attention beside goal health, one card for the period, then the goals. On a phone what needs
  attention comes before the numbers. The headline is written once on the server, so the page and the files say the same.
- **Summary / Details** is a switch on the line that says what the report covers. **Charts** open under the period.
  **Health definitions** open in a window. Goal details can show one goal.
- **Prepare a report** is the page's only solid button. It opens **Review before sharing**: the report as a reader sees it,
  from the figures on the page. Nothing is saved before **Continue**. A report in progress with the same scope, period
  and filters is offered first.
- **Clean paper.** Printing the page or the review window gives the report on white, upright, with every goal and nothing
  to press. A print of the window says on each sheet that the figures are not fixed.
- **HTML.** A final report also downloads as one web page that opens without a connection. It holds no script, loads
  nothing from elsewhere, and follows the same privacy list as the PDF.
- **Fixed:** the download history shows a file right after it is downloaded, in every format.

## 124.0.0 — The Timeline as a planning calendar (built; Khmer review and UAT to do)

Implements [BRD 124.0.0](BRD%20Sprint%202/BRD_VMS_v124.md), with option A of D-124-1 to D-124-8. No migration, no API
change.

- **Moving a goal or step is complete.** Its start date now moves with its target date; before, only the target date
  moved. An empty date stays empty. **Shift + ← →** moves a goal or step whole, and asks about what is under it, as a
  drag does.
- **Undo tells the truth.** Everything that can be put back is put back; what cannot is named with the date it has now.
- **A new look.** The Timeline has the dream card of the Map, one row to find and filter, one row of calendar tools, a
  header with two levels, taller rows, and bars coloured by level with their progress as a darker part and a number.
- **Zooms show what they say:** Week, 2 weeks (new, and the first view), Month, Quarter, Year and Fit plan. The dates in
  view stand beside **Today** and follow the scrolling. Old links open on the nearest zoom.
- **Find, density, Fold levels** and the choices in Filters work as on the Map, and stay when changing between the two.
- **A bar out of view** has a button with its date that brings it into view.
- **All dreams** has a card with the totals; its title opens the list of dreams.
- **The step icon on the Map** is teal instead of lavender, as on the Timeline.
- **Complete a task on the Timeline** with its circle, as on the Map, with Undo and the suggestion for its step.
- **The Table can be changed.** Start, due date and status change in their cells, with "Saved", the reason of a refusal and
  Undo. It has the levels and the folding of the calendar.
- **Move dates** shows the new dates beside the bar, and the left end of a goal or step now changes its start date. It is
  off each time the page opens.
- **Set dates** opens a window where every item without a date gets one.
- **A start date after the due date** of a task is now refused on the Timeline, with the reason.
- **On a phone** each item in the list has the icon of its level, its status as a chip, and the circle that completes a
  task. Late stays first.
- **Print** shows the whole plan over the width of a page, with every row, the dates and the colours.
- **On a touch screen** the controls of the Timeline are at least 44 px high.
- **Fixed after release:** the shortcuts work while the circle of a task has the focus, so **/** opens Find right after a
  tick, on the Timeline and on the Map.
- Checked: all six styles in light and dark and High contrast without accessibility errors; with 500 tasks open, folding
  and changing the zoom show in under 0.1 seconds. Checklist: [UAT_V124.md](UAT_V124.md).

## 123.0.0 — One button and chip design (built; Khmer review and UAT to do)

Implements [BRD 123.0.0](BRD%20Sprint%202/BRD_VMS_v123.md). No migration, no API change.

- **Buttons** in every style: 10px corners, 41px (44px on a phone), semibold Inter, clearer focus and disabled states.
  Buttons that lead to a permanent delete are red text with a trash icon.
- **Status chips** have their own colour and icon; Waiting and Blocked are no longer the same amber. **Priority chips**
  show one, two or three bars, or a triangle.
- **The default blue** is now royal blue `#2855D9`. A chosen accent stays.
- **Appearance preview** works: choose, save, restore, delete with undo, and Focus mode.

## 122.0.0 — The Vision Map tree in columns (built; UAT to do)

Implements [BRD 122](BRD%20Sprint%202/BRD_VMS_v122.md), with option A of D-122-1 to D-122-8, all phases together. No
migration. One small, optional addition to the server.

- **One card for the dream.** It replaces the dream picker, the path and the dream row. The title opens the list of
  dreams. **Add goal** is the only solid button; New dream, Rename, Hide and Archive are in ⋮.
- **Columns.** Priority, due date, status and progress stand under each other for goals, steps and tasks. Icons, indents
  and thin lines show the level. In a narrow window the columns get narrower first, then go under the title.
- **Tick to complete.** The circle in front of a task makes it Completed with 100%; taking the tick away makes it Not
  started with 0%. A blocked task still asks what changed. **Space** does the same from the keyboard.
- **Change it where it stands.** Priority and date open in the row, with Saved, Try again and Undo.
- **A press on a title opens the record.** Rename is in ⋮, or press Enter on the row. A line says so once.
- **Find** also looks at the owner. **View** has Standard and Compact, for this tree only.
- **Calmer rows.** Progress is blue, and green when done. The eye moved into ⋮ as Hide; a hidden item keeps its crossed
  eye in the row. Select boxes show only in Select. A row is dragged by its handle.
- **Phone.** The layout of V85 with the new icons, circle and flag; the card is at most 200 px high.
- **Speed.** With 500 tasks open, a press shows its result in about a tenth of a second; before this it redrew every row.
- **Server.** `PATCH /tasks/{id}/status` takes an optional `progressPercent`. Without it the call works as before.
- **Different from the BRD:** the line under the page title is no longer shown on this page, so the first goal starts
  higher. On a phone the blocker count of the dream is behind **Dream details** (Blockers); goals keep theirs in the row.

## 121.0.0 — Stay on the page (built; UAT to do)

Implements [BRD 121.0.0](BRD%20Sprint%202/BRD_VMS_v121.md), with the recommended option of D-121-1 to D-121-5. No migration
and no server change.

- **One drawer.** A goal, step, task, blocker, helper, partner or message opens in the same drawer, from any of the
  others. **Back to …** returns to the record before; **Close** leaves them all.
- **Windows over the page.** Add, Edit, Write a message, Log contact and Add next action open in a window over the
  drawer or the list. A record added from the drawer is linked to the record it was added from.
- **A form inside a form.** A second window opens over the first, and what was typed stays. A step added from the
  blocker form is chosen there.
- **Lists.** Add goal, step, task, dream, partner from a row or a message keep the list, its filters and its place.
  After adding, **Show** opens the new record.
- **Full screen** is the one button in the drawer that still leaves the page.
- **Different from the BRD:** closing a window with typed text does not ask first (FR-121-23); the text is kept as a
  draft, as since V98. **Show** is not offered after adding a dream or a vision area, which have no drawer (FR-121-24).

## 120.0.0 — A page keeps its content while it reads again (built; UAT to do)

Implements [BRD 120](BRD%20Sprint%202/BRD_VMS_v120.md). No migration, no API change.

- **After a change** (add, edit, archive, restore, move), pages keep what they show. A thin line appears if reading again
  takes more than a second. Fixed on the Vision Map, the Timeline, Vision areas, Past reviews, Messages, Who can help and
  Issue reports.
- **What is working says so.** Saving buttons, confirm buttons, the import button, a row's menu and a board card show a
  spinner.
- **A renewed sign-in reloads nothing.** Pages left open no longer go back to their loading state.

## Unreleased — Move to Singapore, phase 1

- **Render:** an empty PostgreSQL 18 database in Singapore, `vision-mapping-db-sg`, is added to `render.yaml`. Nothing uses
  it yet; the live site still runs in Oregon. Steps, checks and the way back: [MOVE_TO_SINGAPORE.md](MOVE_TO_SINGAPORE.md).
- **Phase 2:** a second backend in Singapore, `vision-mapping-backend-sg`, on a practice copy of the data, without a cache.
  The site may talk to both backends (`Content-Security-Policy`), and still uses the one in Oregon.
- **Phase 3 (27 Dec 2026):** the site uses the backend in Singapore. A simple request took 0.11 to 0.13 s there, against 0.26 to
  0.29 s in Oregon. The Claude connector must be connected again, at `https://vision-mapping-backend-sg.onrender.com/mcp`.
- **Cache:** the free cache moved to Singapore too (`vision-mapping-cache-sg`).
- **Oregon is removed** from `render.yaml`, and the site no longer talks to the old address.

## 102.4.0 — Hidden dream cards on the Vision Map (built; UAT to do)

Implements [BRD 102.4.0](BRD%20Sprint%202/BRD_VMS_v102.4.md). No migration.

- **Vision Map, Cards.** "Hidden with vision area …" and **Show vision area …** are now at the bottom of the card. They
  no longer cover its title, and the menu stays in the top right corner.

## 102.3.0 — Liquid Glass — Premium theme (built; Khmer review and UAT to do)

- A new theme card and interface style, **Liquid Glass — Premium**: frosted cards over a soft gradient, a floating
  sidebar, a rounded header, Sapphire Blue and a glossy primary button, in light and dark.
- **Glass or Solid** in Appearance, saved to the account (migration `V182`). High contrast and the system's
  transparency and contrast settings always make it solid.
- Every other style, the existing Liquid Glass included, looks as before. No account is moved.
- Not measured: scrolling speed with 100 tasks on a mid-range phone (NFR-102.3-02).

## Records created at the same moment

- Creating several records at once (tasks, steps, goals, dreams, vision areas, partners, helpers, reports, issue
  reports and Streamline reviews) no longer fails with a server error. Each took "the highest code + 1", so two
  requests could take the same code. A person's new codes are now handed out one at a time.

## Browser tests in CI

- Every pull request to `main` now runs the browser tests, in four parts, with a real backend and database
  (`.github/workflows/e2e.yml`). A test that fails once is tried twice more. Screenshot comparisons are not made there.

## 102.2.0 — Orbit theme (built; Khmer review and UAT to do)

Implements [BRD 102.2.0](BRD%20Sprint%202/BRD_VMS_v102.2.md). No migration.

- **Settings, Appearance.** A new **Orbit** theme and interface style: navy and electric blue. Choosing it sets Light;
  choosing another theme goes back to Modern, with Undo. Nothing changes for anyone who does not choose it.
- **Today in Orbit.** A navy banner with the day's counts, then reminders and Daily Log side by side.
- **Sidebar in Orbit.** Compact rows and a dark current page.
- **Going back to an older server.** The older code cannot read `ORBIT`, so first run:

  ```sql
  UPDATE user_preferences SET interface_style = 'MODERN' WHERE interface_style = 'ORBIT';
  UPDATE user_preferences SET theme_preset = 'CUSTOM' WHERE theme_preset = 'ORBIT';
  ```

---

## Fixes found by the browser tests

- A reminder link now speaks the person's language in a browser set to English. The Khmer texts were not loaded
  there, so a Khmer reminder opened in English (FR-87-01).
- On a phone, the eye of a task, step or goal in the Vision Map tree stands at the right end of the status line, not
  on a line of its own (AC-85-01).
- In the Classic style on a phone, **Report an issue** is an icon; its words stood letter under letter.
- In Khmer, the spoken name of **Add a reason** in Streamline has a space after the words on the button, so it
  matches what is shown (WCAG 2.5.3).
- Tests that had fallen behind the pages are corrected: the Obstacles status column (V103), the dreams list opened
  from a Vision Area (V103), and the keyboard Undo, which did not wait for its message.
- Tests: the task card on a 360 px phone may be 190 px high, not 140 (AC-86-03), because of the eye (V102.1) and
  the date and priority buttons (FR-103-24). The Linux screenshots of the Dashboard are renewed; the macOS ones are
  not.

---

## 104.0.0 — Coach and admin pages (phases 2 to 4 built; Khmer review and UAT to do)

Implements [BRD 104.0.0](BRD%20Sprint%202/BRD_VMS_v104.md), building D-104-1 to D-104-6 on
option A (chosen by the product owner on 26 Dec 2026). No migration.

- **Coaching.** Open wellbeing alerts first, then **Needs you** (quiet for 7 days or a risk reason), then everyone else;
  one row each with the reasons in words and when the coach last wrote; search and filters; a part that cannot be loaded
  says so. An open alert is counted beside **Coaching** and named on Today without a person, and passes to a cohort's new
  coach.
- **Blocked coach.** Their open wellbeing alerts show to the administrators until they are unblocked or replaced.
- **A participant.** Reasons and the comment box at the top, **Previous** and **Next**, a **Comment** button on goals and
  steps, unsent text kept for that person.
- **Cohorts.** One line each; **New cohort** dialog with a coach chooser; **New join code**, **Archive** and **Remove** ask
  first and answer with a message; **Undo** for the last two. Blocking a coach names the cohorts left without one.
- **Lists and log.** Users, Two-step sign-in, the security log and Issue Reports share the list toolbar and are cards on a
  phone; search words for people stay out of the address. The log offers every kind of event by topic, dates, names for
  viewers with *View users*, and a link from a person's panel. These pages and the security alerts follow Khmer.
- **Also.** A reason may have 300 characters on the server, as in the dialog; no message promises an email that is not sent.

## 105.0.0 — One look, and settings that are easy to find

Implements [BRD 105.0.0](BRD%20Sprint%202/BRD_VMS_v105.md) on the recommended answers to
D-105-1 to D-105-7 (all option A, chosen by the product owner on 26 Dec 2026). Frontend only: no migration, no
new endpoint, no new library.

- **Phase 2, reading (FR-105-01 to FR-105-06).** Tile tints have their own values in dark mode, so the Energy budget and
  "Needs your attention" can be read. Archived rows and cards are muted text at full strength and say "Archived". No
  text is under 12 px (13 px in Khmer) and text fields are never under 16 px, also with Text size Small: captions and
  fields of people who chose Small are now larger. Khmer has a line height of 1.7, and 1.5 for titles, set in one place.
  New checks: `design/modeColours.v105.test.ts` and `e2e/readingV105.e2e.ts`.
- **Phase 3, one look (FR-105-07 to FR-105-17, FR-105-32).** Status and priority words are in sentence case. Coloured
  side stripes are gone: a line above or a "New" chip says the same. Information boxes and the selected-rows bar are
  neutral or blue, no longer turquoise, and the glow on the sign-in pages is removed. Each page has one solid button,
  now checked on every page of a signed-in person, and buttons that start a delete are outlined. On a computer the
  coach button is in the top bar; with a record panel open it stands in the other corner, and on a phone it waits until
  the panel closes. `DESIGN.md` records the decisions. New check: `e2e/oneLookV105.e2e.ts`.
- **Phase 4, settings (FR-105-18 to FR-105-31).** Appearance and Account show their topics with the present choice of
  each, and one topic is open at a time. The address names the topic, so `#reminders` and `#assistant` keep working; a
  computer opens the first topic and a phone shows the list. Appearance starts with Reading. Accent and Background show
  one row and **Show all**; **Reset to defaults** has **Undo**; on a phone a small preview stays in view. The Appearance
  menu of the top bar holds Mode, Text size, High contrast and **All appearance settings**. Search (Ctrl K) finds every
  topic. Typed text is not left without asking. Sign-in on Account leads to Security, and Security leads back. New check:
  `e2e/settingsV105.e2e.ts`.
- **Taller Khmer lines (NFR-105-05).** The Dashboard in Khmer on a 768 px tablet grew from within 3,956 px to 3,992 px;
  the check allows 4,020 px. The three summary figures now line up at the top.
- **Not done:** the Khmer review by a reader (`km-review-v105.csv`), a test with a screen reader, and the test with
  five people (FR-105-33, `UAT_V105.md`).

---

## 103.0.0 — Working directly in the lists and boards (all phases built; Khmer review and UAT to do)

Implements [BRD 103.0.0](BRD%20Sprint%202/BRD_VMS_v103.md) on the recommended option of
D-103-1 to D-103-8 (all option A, chosen by the product owner on 26 Dec 2026). No migration.

- **One bar for several records** on Tasks, Goals, Steps, Dreams, Obstacles and People: Status, Priority (Severity for
  obstacles), Date, Archive. A choice applies at once; the Apply buttons are gone. On Tasks the planned-week buttons are
  one **Week** menu.
- **Each record is saved on its own.** When some cannot be changed, VMS names them with the reason, keeps them selected
  and offers Try again, Undo and Close. A value changed elsewhere is never overwritten.
- **One Undo** brings back status, progress, completion date, the blocker reason and counts, and a step, goal or blocked
  task that changed with it.
- **Questions asked once:** what blocks the tasks, what changed, the root cause of obstacles, goals with open steps, and
  a confirmation from 20 records on. A single task moved to Blocked on the board now asks for the reason, and a single
  goal with open steps asks before it is completed.
- **Selection** drops what a filter or search hides, says how many are on other pages, and offers all results (up to 100).
  On People, which the server pages, only the page in view can be selected.
- **New calls** `POST /api/v1/record-changes` and `/undo`; the existing calls are unchanged.
- **Values in the row** (phase 3). Priority (Severity), the due or target date, and the status of dreams, obstacles and
  people are buttons in the tables, on board cards and on phone cards. The date offers Today, Tomorrow, Next Monday, A
  week later, a date field and, where allowed, No date. Completed records keep priority and date as text.
- A refused change stands under its row with **Try again** or the way out; a saved one says **Saved** and offers Undo.
  The row stays where it is, and the list no longer jumps down while it loads again.
- The status buttons, boards, phone sheet and the priority and date in the drawer save through the same calls.
- **Keys** (phase 4). On a focused row or card, `s`, `p` and `d` open the status, priority and date, and `u` presses the
  newest Undo. `j`, `k` and `x` keep working after a tick box was pressed; Shift and a second tick box select the rows
  between. The `?` list names them.
- **Selecting on a phone:** **Select** in the toolbar, a tick box on each card, the bar above the menu bar. **Done** or
  Back leaves it.
- **Columns** on Tasks, Goals, Steps and Dreams hides and shows columns; the title and the actions always show. The
  choice stays on the device.
- The message "All tasks done in 2 steps" after completing several tasks now has **See them** (FR-103-16).
- **Fixed from phase 3:** the words for a screen reader beside a value made narrow list pages scroll sideways; a board
  card's due date had grown taller; two wide tables had grown by a few pixels.
- **Smaller first screen:** the styles of the lists and the "Start on Today" redirect load on demand, which keeps the
  sign-in page under 350 KB.

---

## 102.1.0 — Show and hide: the eye icon (phases 2 and 3 built; Khmer review, screen reader and UAT to do)

Implements [BRD 102.1.0](BRD%20Sprint%202/BRD_VMS_v102.1.md) on the answers to D-102.1-1 to
D-102.1-5 (all option A). Migration V181 adds `hidden` to vision areas, dreams, goals, steps and tasks.

- **The eye.** Every record of the five levels can be hidden and shown with one press, with Undo. Hiding a parent hides
  what is under it; each record keeps its own setting. Nothing about the work changes, not even the time of the last change.
- **Show hidden** on the five lists, the boards, the Vision Map tree and the Timeline; lists say how many they leave out.
- **Left out** of Today, the Dashboard lists, Search, pickers, shared plan links, coach pages, reminders and AI
  suggestions. Progress, figures, reports, PDF, Excel and the account export still include hidden records.
- **Needs attention** counts blocked tasks and critical obstacles on hidden records, without naming them.
- **Claude** can hide and show with the new `set_visibility` tool, which asks first; records say `hidden` and `hidden_with`.
- **Differences from the BRD:** the web pages fetch every record and leave the hidden ones out themselves, rather than
  sending `includeHidden=false`; pickers do not offer a hidden parent, so there is no separate warning before a move under
  one (FR-102.1-12), and the message after saving says when a record is now out of view.

---

## 102.0.0 — Restore brings back what was archived; one truth; a shorter Dashboard (phases 2 to 4 built and verified; Khmer review and UAT to do)

Implements [BRD 102.0.0](BRD%20Sprint%202/BRD_VMS_v102.md) on the answers to D-102-1 to D-102-5 (all option A).

**Phase 2, archive and restore (WP1).** One migration, `V180`: two optional columns; no existing row changes. No new library.

- **Restore brings back all that was archived together (FR-102-01 to FR-102-03, FR-102-07, FR-102-26, FR-102-30):** vision areas,
  dreams, goals, steps, tasks, and the partner a step created. Status, progress, dates and order are as before; an active
  dream comes back active. What a person archived on its own stays archived.
- **The message says what came back, with Undo (FR-102-04 to FR-102-06, FR-102-27, FR-102-29):** "Restored: 1 goal, 2 steps,
  6 tasks." Restoring one task of a group offers **Restore all** for the rest. Every "Archived." has a complete Undo.
- **One press archives a single task (FR-102-09).** Records with others under them still ask, now also on the page of a record
  and in Catch up.
- **Older records (FR-102-08):** VMS asks whether to bring back what lies under them, and offers once what an earlier Restore
  left behind.
- **Delete permanently (FR-102-10)** names the record and all numbers, archived ones included, and stands apart from Restore.
- **Connector for Claude (FR-102-11):** `restore_item` gives the same numbers; for older records it asks instead of deciding
  (`include_below`). `undo_change` of an archive is complete.
- **Changed for scripts:** `POST /{resource}/{id}/restore` keeps its address and its empty 204, but brings back the whole group.
  New: `GET /{resource}/{id}/restore-impact`, `POST /archive/restore`, `POST /archive/undo-restore`. See `docs/API.md`.
- **Changed rule:** archiving or restoring no longer changes the status of what stands above. Before, archiving the last open
  task of a step marked the step, and sometimes its goal, as completed; Undo could then not bring back the plan as it was.
- Everything in one archive, undo or restore is saved, or nothing (NFR-102-01).

**Phase 3, one truth (WP2) and honest words (WP4).** No migration, no new library.

- **The Dashboard and the Management report use the same rules (FR-102-12, FR-102-13)** for late, blocked, at risk and off track.
  **"Blocked" may show a higher number than before:** it now also counts steps with an open critical obstacle on them or on one of
  their tasks. A press shows the blocked steps and tasks, each with what holds it up. Files of the report keep "Blocked tasks".
- **Nothing is called clear while something serious is open (FR-102-14):** "All clear" and "Your map holds together" never show
  with a goal off track or an open critical obstacle.
- **"What is this?" (FR-102-15)** gives the rule of each main figure in one sentence.
- **A wrong address says so (FR-102-22)**, inside the menu, with **Go to Today** and **Search**. Before, it opened the Dashboard
  without a word. A record that is missing or belongs to someone else keeps its text and gets a button to its list (FR-102-23).
- **"1 goal", "3 goals" (FR-102-24):** no text shows "goal(s)" any more, in the app, the report files, the emails and the logs.
- **One short date form (FR-102-25)** in lists and cards, with the year only when it is not the present one. A report and its
  files always show the year, because they are kept and read later.
- **With show and hide (V102.1):** hidden items count in every figure, as in the report, and are not named; "1 more in hidden
  items" says how many. A hidden critical obstacle also keeps "All clear" away.

**Phase 4, a shorter Dashboard (WP3).** Screens only: no migration, no change of the server, no new library.

- **The first screen (FR-102-16)** holds Next up, **Needs attention**, Overall progress and the current dream.
- **Needs attention (FR-102-17)** has at most three lines, the most serious first, each with one way on.
- **Three folded topics (FR-102-18):** Progress, Habits and growth, Plan quality. Each line shows its main figure; what a person
  opened stays open for them on that device. They take the place of the folds for phones of V89.
- **One progress chart (FR-102-19):** steps and tasks done each week, with a shape for each line. The chart "Progress trend" is
  gone; every other figure is still there.
- **Figures that cannot be measured yet are one line (FR-102-20),** and no heading appears twice (FR-102-21).
- **On a phone in Khmer** the labels Due, Late and Blocked stand on one line again with the taller Khmer lines of V105.

---

## 101.0.0 — Know where you are, and get to work sooner (phases 2 to 4 built; Khmer review, screen reader and UAT to do)

Implements [BRD 101.0.0](BRD%20Sprint%202/BRD_VMS_v101.md) on the answers to D-101-1 to D-101-5 (all option A). Frontend only: no migration, no new endpoint, no
new library.

- **Phase 2, names and keyboard (FR-101-01 to FR-101-07):** every page has its own name in the browser tab, the history and
  bookmarks: "Tasks | Vision Map". A dream, goal, step or task shows its title, cut after 60 letters. All names stand in one
  list, `config/pageNames.ts`; a test fails when a route has no name of its own (BR-101-2). Only those four pages may use a
  title, so partners, participants, journals, logs, reviews and reports never show one (BR-101-1).
- **Skip to the page** is the first stop of the keyboard on every page. After a change of page the focus goes to the main
  heading and the page starts at the top; going back returns to the same place. A filter, a search word, a tab inside a page
  and the dream picker never move the focus.
- **Two defects of the Daily Log (FR-101-13, FR-101-14):** a screen reader now reads the verse, not only "Verse 1", and the
  verses use the full width of their box, at 16 px with 12 px numbers.
- **Phase 3, Daily Log (FR-101-08 to FR-101-16):** the five steps stand in order, one open and the others one line each with
  their state and result. A saved step closes and the next opens with the focus on its heading, never while someone types.
  Reflect opens by itself from 5 p.m. or when the other four are done; Execute is passed over without a top 3. There is one
  blue button. The chapter has no scroll box; its buttons stay in view. What makes a day complete and the streak did not change.
- **Phase 4, the page of a dream (FR-101-17 to FR-101-22):** the plan starts 362 px from the top at 1,280 × 800 px (asked: at
  most 400). Search, Needs attention, Due this week, **Filters** and **View** stand in one row; what is on shows as a chip.
  The first visit to a dream with more than 15 tasks shows goals and steps, each step with its number of tasks and how many
  are late or blocked. Tree help is closed at first. Map and Timeline are offered once, as tabs; old links work. The
  "Management report" button beside the title is gone; its tab opens on the dream you are in.
- **Not reached:** the Daily Log on opening is 2,344 px high with Proverbs 24, more than the 1,200 px asked for: it shows the
  whole chapter without a scroll box (FR-101-13), and 34 verses of at least 44 px each are already 1,496 px. The other steps are shorter than 1,200 px.
- Tests: `config/pageNames.test.ts`, `components/layout/PageNavigation.test.tsx`, `components/daily-log/*.test.*`,
  `e2e/pageNamesV101.e2e.ts`, `e2e/dailyLogV101.e2e.ts`,
  `e2e/dreamPageV101.e2e.ts`;
  `docs/UAT_V101.md`, `docs/km-review-v101.csv`.

---

## 100.0.0 — An app people can rely on (all phases built and verified; Khmer review and UAT to do)

Implements [BRD 100.0.0](BRD%20Sprint%202/BRD_VMS_v100.md) on the answers to D-100-1 to D-100-5 (all option A). Frontend only: no migration, no new
endpoint, no new library.

- **Phase 2, never a blank page (FR-100-01 to FR-100-07):** a page whose file cannot be loaded, or that fails while it is drawn, shows a
  message in its own place with **Try again**; the menu, the top bar, Back and every other page keep working. Without a connection the
  page opens by itself when the connection is back. A chart, window or panel that fails shows the message only there. When everything
  fails, a simple page with **Reload** is left; it needs no other file. Failures of signed-in people reach the existing log of failed
  requests for Admins under `page-load`, `page-draw`, `part-draw` and `app-draw`, with the kind and place of the error, never its message.
- **Phase 2, new releases (FR-100-08 to FR-100-11):** each build has a name, in `index.html` and in the new file `/version.json`
  (never stored, see `render.yaml`). An open tab notices a new release from a missing file or from a small check when it is used
  again after 5 minutes. The next change of page then loads the new version. With a form open, text not saved or a save still
  running, nothing reloads; "A new version is ready" offers **Update**. VMS reloads by itself at most once for each page and build,
  written down before the reload, and not at all when the browser refuses to remember it.
- The page now loads inside the menu, so opening VMS by an address shows the menu first.
- Tests: `utils/release.test.ts`, `utils/unsavedWork.test.ts`, `utils/pageFailures.test.ts`, `PageErrorBoundary.test.tsx`,
  `ReleaseWatcher.test.tsx`, `e2e/neverBlankV100.e2e.ts`; `docs/UAT_V100.md`, `docs/km-review-v100.csv`.
- **Phase 3, quick to open (FR-100-12 to FR-100-17):** the Khmer texts (`i18n/km.ts`, unchanged in place and form) are a file of their
  own, loaded only for Khmer. `main.tsx` first gets the texts of the chosen language and only then the app (`start.tsx`), because column
  names and option lists are built while the app's files load; until then a sign without words shows. If the Khmer texts cannot be
  loaded, VMS opens in English and says so in Khmer with **Try again**; those few texts are in `i18n/essentialKhmer.ts`, and a test
  keeps them equal to `km.ts`. The charts are loaded only on pages with a chart, the menu only after sign-in. After sign-in Today,
  Tasks and Vision Map are fetched in advance when the connection is quiet, unless the device saves data. A page opened by its address
  shows the menu and its name while the session is still renewed.
- CI measures the sign-in page in Chrome and fails above 350 KB (`scripts/check-sign-in-size.mjs`; `--slow` also reports the time).
- Tests of phase 3: `startUp.test.ts`, `start.test.tsx`, `lazyPart.test.tsx`, `useKhmerMissing.test.tsx`, `useLoadAhead.test.ts`,
  `essentialKhmer.test.ts`, `e2e/quickToOpenV100.e2e.ts`.

| Measured in Chrome at 1.6 Mbit/s with 300 ms delay, on one computer, before → now | Target | Before | Now |
|---|---|---|---|
| Sign-in page, English, downloaded | 350 KB | 699 KB | 326 KB |
| Sign-in page, English, ready | 3 s | 4.3 s | 2.7 s |
| Sign-in page, Khmer, ready | not slower | 4.3 s | 3.7 s |
| Today, Tasks and Goals by address, files already there: menu | – | 1.5 to 2.3 s | 0.8 to 1.1 s |
| The same: title of the page | – | 1.6 to 2.6 s | 1.1 to 1.4 s |

- **Phase 4, done and undone (FR-100-18 to FR-100-24):** in the lists of tasks, steps and goals on a computer the status is a button
  with the choices of the phone's sheet (`StatusMenuButton`); Blocked on a task asks for the reason. After each change of status in
  the lists, on the boards, the Dashboard, Today, This week's plan, the page of a record and the Vision Map tree, the message has **Undo**
  until it is closed or the page changes (`useStatusUndo`).
- Undo (`utils/statusChange.ts`) reads the record again and compares what a person can change. If it is as the change left it, the
  status, progress and blocker reason go back through the present endpoints; if not, nothing changes and VMS says so. A step or goal that
  the last task had completed opens again. Undo of "I'm blocked" on Today also archives the obstacle that press had made.
- A changed row stays in its place, also under a filter or sorted by status, until the list is loaded again (`useCrudEntity.replace`).
- Known limit: undoing a change away from Completed sets the time of completion to now; the first one is not kept by the server.
- Tests of phase 4: `statusChange.test.ts`, `useStatusUndo.test.tsx`, `StatusMenuButton.test.tsx`, `listStatusV100.test.tsx`,
  `e2e/statusUndoV100.e2e.ts`.

---

## 99.0.0 — Shorter forms and the first minutes (built and verified; UAT and the test with new people to do)

Implements [BRD 99.0.0](BRD%20Sprint%202/BRD_VMS_v99.md) on the answers to D-99-1 to D-99-5 (all option A). No migration, no new
endpoint, no new library.

**Phase 2, forms**

- **Save in view (FR-99-01, FR-99-02):** Save, "Save & add another" and Cancel stand in a bar under the scrolling fields, with the error
  of a refused save above them. On a phone the window ends above the keyboard. All forms built on `CrudModalForm` have it; the other
  dialogs keep their buttons at the bottom edge (`.dialog-actions`), and `test/saveInView.test.ts` fails for a dialog that does not.
- **Few fields first (FR-99-03 to FR-99-06):** a dream starts with 6 fields; a goal, step and task with 5. The rest stand behind
  **More details**, which names them and is open when one of them is filled or refused. Progress and actual hours show only when a
  task is edited.
- **Hints (FR-99-07, FR-99-08):** Rank has one line and "What is this?". Each question that makes a dream clearer stands below its
  field and is ticked there; the "Make this dream clearer" box is gone.
- **Messages (FR-99-09):** smaller boxes that grow, and all helpers in one line. The AI helpers open from **More with AI**.
- **Calm help (FR-99-24, FR-99-25):** hints are grey; helper boxes have the surface colour and a thin line, without a side stripe.
- The fields moved to `components/forms/*FormFields.tsx`; nothing changed in what is saved.
- Tests: `components/forms/shortForms.test.tsx`, `test/saveInView.test.ts`, `i18n/khmerV99.test.ts`, `e2e/formsV99.e2e.ts`;
  `docs/UAT_V99.md`; Khmer drafts for review in `docs/km-review-v99.csv`.

| Form | Fields before | Now | Bottom of Save at 1280 × 800, before → now | On a phone (390 × 844) |
|---|---|---|---|---|
| Dream | 14 | 6 | 1,476 → 759 px | 1,995 → 835 px |
| Goal | 12 | 5 | 967 → 703 px | 1,306 → 835 px |
| Step | 12 | 5 | 869 → 684 px | 1,251 → 835 px |
| Task | 14 | 5 | 1,152 → 684 px | 1,584 → 835 px |
| Message | – | 5 | 1,111 → 759 px | 1,248 → 835 px |
| Obstacle | – | 5 | 665 → 717 px | 783 → 835 px |

**Phase 3, first minutes**

- **Welcome on Today (FR-99-12 to FR-99-15):** a person without a dream sees one block with three steps and one blue button, and no Daily
  Log, check-in, habits, week or "Close the day". After the dream the block is **Your first plan**: four lines with ticks, and a
  button to the first one that is open. It goes with the first task, or with **Hide**. A person who already has a task never sees it:
  Today asks for the dreams only until this browser knows that a task exists.
- **One start (FR-99-16, FR-99-17):** every "Create your first dream" and the empty Dreams, Vision Map, Timeline, Plan checklist and
  Build my plan pages open the guide; **Use the form instead** keeps the plain form. With AI off the guide shows the fields at once.
- **AI off, said once (FR-99-18, S-3):** one small line, only on a step where AI would help.
- **The 2-minute check (FR-99-19)** is offered on Build my plan, after the first dream.
- **Create is never off (FR-99-20 to FR-99-22):** without a dream, goal, step or vision area a short window says what is needed first and
  leads there; after saving it, the form that was wanted opens.
- **Empty lists (FR-99-23)** show the explanation and its button, without filters or views; "Show archived" stays below.
- **First weekly review (D-99-5, FR-99-13):** due seven days after the first dream, and never without one. One rule in
  `DailyPlanService`, for Today, the sidebar, the reminders and the Streamline nudge. A person whose first dream is older sees no change.
- **Small fixes (FR-99-26):** the assistant's round button has its own column beside Build my plan, so it never covers **Next**; the menu
  and the top bar name the guide and the builder **Build my plan**; "Captured" and "Reflected" have Khmer words. Also: Build my plan
  saves its draft one save at a time (two first saves at once were refused with "Not saved").
- Tests: `pages/TodayPage.v99.test.tsx`, `utils/planChain.test.ts`, page tests, `DailyExecutionFlowTests`, `ReminderV87FlowTests`,
  `e2e/firstMinutesV99.e2e.ts`.
- **Not done:** the test with five new people (FR-99-27). The script is `docs/UX_TEST_FIRST_MINUTES.md`; there are no results.

---

## 98.0.0 — Lists, search and unsaved text (built and verified; UAT and the test with five people to do)

Implements [BRD 98.0.0](BRD%20Sprint%202/BRD_VMS_v98.md) on the answers to D-98-1 to D-98-6 (all option A).

- **Phase 2, one toolbar on every list (FR-98-01 to FR-98-06):** search, **Filters** with the number in use, and the view are on
  one line. Each filter in use is a chip below it, such as "Status: In progress", with a button to remove it, and **Clear all**.
  At 1,280 x 800 the first record starts at 490 px on Tasks (was 881), 424 on Requests (723), 446 on Goals (633) and Steps
  (611), and 344 on Dreams and Vision Areas (550).
- **Phase 2, lists that are remembered (FR-98-07 to FR-98-12):** search, filters, sorting and page are in the page's address on
  Tasks, Goals, Steps, Dreams, Vision Areas, Obstacles, People, Resources and Requests. Back, Forward and a reload bring back
  the list and the place on the page. A filter that no longer exists is left out.
- "Today's top 3" on Tasks is one line; **Score today** opens the scores. "Get help" and "Follow-ups due" are in the page heading.
  The assistants below a list moved from above it.
- People can no longer be sorted by stage: the server never knew that sorting, and answered with an error.
- **Phase 3, unsaved text is kept (FR-98-13 to FR-98-18):** the create and edit forms of vision areas, dreams, goals, steps, tasks,
  obstacles, people, resources and messages, and the guided forms, keep what you typed after Escape, Cancel, X, a click outside or a
  reload. The form opens empty, or with the saved record, and offers **Restore what you typed** or **Discard**. The text belongs to
  one form and one record, stays in this browser tab, and goes when you save, discard, sign out or close the tab. Passwords, codes,
  settings and the private conflict note of an obstacle are never kept. New: `hooks/useFormDraft.ts`.
- **Phase 4, Search finds your records (FR-98-19 to FR-98-25):** Ctrl K finds vision areas, dreams, goals, steps, tasks, obstacles,
  people, resources and messages by a part of the title or code, next to pages and actions. At most 5 of each kind, with the record
  they belong to; **Show all in …** opens the list with the same search. If the search fails, pages and actions still work, with
  **Try again**. New endpoint `GET /api/v1/search` ([API.md](API.md#search-v98)): own records only, no archived ones, no private reflections,
  and the words are never logged. With 2,000 tasks on a local PostgreSQL an answer took 4 to 20 ms (NFR-98-01: 500).
- **Phase 4, phone (FR-98-26 to FR-98-29):** on Who can help and Requests the main button is **+** beside the title, and people,
  resources and messages are one card deep. At 390 px the first person starts at 413 px (was 681), the first resource at 361 (643) and
  the first message at 405 (797). The filters of the Timeline are behind **Filters**; its buttons "Management report" and "Back to
  the Vision Map" are gone, because the tabs lead there. Controls on these pages are at least 44 px high.
- **Phase 4, names and small things (FR-98-30):** the title, the top bar and the menu use one name: Requests (was Communication),
  Tasks (Tasks Board), Session Path (Modules), Strengths & gaps, Chain Assessment and Chain Plans. The note about the new order of the
  sidebar shows only to accounts from before V77. Tabs and switches are in sentence case (R2-004; the
  status chips are still to do). Links and buttons in tables take
  a press of at least 24 px.
- Tests: `SearchFlowTests`, `SearchServiceTest`, `NavFlowTests`; `e2e/listsV98`, `e2e/draftsV98`, `e2e/searchV98`, `e2e/phonePagesV98`;
  `docs/UAT_V98.md`. `docs/UX_TEST_V98.md` is ready but not run: it needs five people (FR-98-31). The Khmer texts are drafts
  (`docs/km-review-v98.csv`). No migration, no new library.

---

## 97.0.0 — Wider titles in the Obstacles table (built and verified; UAT to do)

Implements [BRD 97.0.0](BRD%20Sprint%202/BRD_VMS_v97.md) with option A of D-97-1 to D-97-4, the recommended options, built under
the go-ahead of 24 Dec 2026 to implement all phases. Frontend only: no migration, no new endpoint, no new library, no new text on
the screen.

- **Title column (FR-97-01 to FR-97-05):** at least 320 px and never cut, from the V96 style. Unlike V96 it shares the free space with
  the other columns, so Where and Next action get room too. At 1,280 px: 320 px instead of 104, a title of 219 characters takes 5
  lines instead of 23, and the tallest row is 158 px instead of 492. At 1,920 px the title has 719 px.
- **Action column (FR-97-06 to FR-97-11):** the next step on the first line, the help icon and the menu together below it; 141 px
  instead of 243, at most 160. A long helper name continues inside the button, whose corners stay clear of the text. A resolved
  obstacle shows its icons on the first line.
- At 1,280 px the table is 987 px wide (980 before), and 1,336 px with all ten columns (1,408 before).
- Unchanged (FR-97-12 to FR-97-14): the Board view, the phone cards, and all other tables.
- Tests: `pages/obstacleTitleColumn.test.tsx`, `e2e/obstacleTitleV97.e2e.ts`; `docs/UAT_V97.md`.

---

## 96.0.0 — Wider titles in the dream, goal and step tables (built and verified; UAT to do)

Implements [BRD 96.0.0](BRD%20Sprint%202/BRD_VMS_v96.md) on the answers to D-96-1 to D-96-5 (all option A). Frontend only: no migration, no new endpoint, no
new library, no new text on the screen.

- **Title column (FR-96-01 to FR-96-05):** at least 320 px and all the free space, on Dreams, Goals, Steps and the table view of the
  Vision Map. Titles are never cut; a long web address breaks inside its column. At 1,280 px a 207-character title on Goals takes
  5 lines instead of 20.
- **Room for it (FR-96-06 to FR-96-09):** 5 px beside each cell, one style rule shared with Vision Areas. At 1,280 px Dreams, Goals and
  Steps are not wider than before. Target dates stay on one line.
- **Signs and chips (FR-96-10 to FR-96-12):** a chip that does not fit goes to the next line and no longer narrows the title. On Goals a
  title with a moonshot or schedule sign starts beside the sign on every line, because a browser draws a button as one box.
- On a phone the Goals and Steps cards are unchanged. The Dreams card shows the same title cell as the table, so there too a chip
  now goes to the next line.
- Tests: `pages/titleColumn.test.tsx`, `e2e/titleColumnV96.e2e.ts`; `docs/UAT_V96.md`.

---

## 95.0.1 — Three corrections found while building V95

Frontend only: no migration, no new endpoint.

- **Overdue follows the person's own day.** It used the UTC day, so in Cambodia, between midnight and 07:00, a date could be
  red ("1 day overdue") while the overdue chip, filter and card did not count it yet. All pages use the same check.
- **"Due this week" on the Tasks board starts on the person's own day** too, so its list matches the number on its chip.
- **"Archived" is no longer a move on the Dreams board.** It changed only the word: the goals stayed active and there was no
  Restore. Only the **Archive** action archives, as on Vision Areas since V95. The column shows with **Show archived**, or
  while a dream has only the word "Archived", so that it can be moved out.

---

## 95.0.0 — The Vision Areas table, modelled on the Dreams table (built and verified; Khmer review and UAT to do)

Implements [BRD 95.0.0](BRD%20Sprint%202/BRD_VMS_v95.md) on the answers to D-95-1 to D-95-6 (all option A). Frontend only: no migration, no new endpoint, no
new library. The Dreams page is unchanged.

- **Phase 2, the table (FR-95-01 to FR-95-16):** the name opens the area's dreams, with the vision statement below it. New:
  goals under the number of dreams, **Progress** (the same average and rounding as the Dashboard) and **Next target**. An
  area without dreams offers **Add dream**. The numbers load beside the areas and again after every change; until they are
  known the table shows a placeholder or "—", never 0, with **Retry** when they cannot load.
- **Phase 3, chips and filters (FR-95-17 to FR-95-24):** summary chips that filter, **With overdue dreams** and **Without
  dreams**, filters kept in the address, search in the vision statement, and **Clear filters** when nothing matches.
- **Phase 4, phone, board and status (FR-95-25 to FR-95-31):** the short phone card with Move up and Move down; dreams,
  progress and next target on the board card. "Archived" is no longer a status to choose: only the **Archive** action
  archives. Areas that already have only the word "Archived" explain it in their form. A board move sends the status only,
  through the existing `PATCH /vision-areas/{id}/status`. `StatusBoard` has a new optional `canMove`.
- **Shared texts (FR-95-32, FR-95-33):** the board's "Drop … here", the table's "… selected", the default archive and delete
  questions and the "Saved." messages now go through the translation on every page. English is unchanged, except that the
  archive question of a vision area says "1 dream" or "3 dreams" instead of "dream(s)".
- **Phase 5:** Khmer drafts in `docs/km-review-v95.csv`, `docs/UAT_V95.md`, a user guide section, and
  `e2e/visionAreasV95.e2e.ts`.

---

## 94.0.0 — Errors shown in the dialog they belong to (built on mony69-agent-1; awaiting UAT and Khmer review)

Implements [BRD 94.0.0](BRD%20Sprint%202/BRD_VMS_v94.md) on the answers to D-94-1 to D-94-6
(all option A). No new library and no migration.

- **Phase 2, shared parts (FR-94-06 to FR-94-23, FR-94-31 to FR-94-33):** a refused save says in the form what is wrong:
  one message above the buttons, and one under each field that needs a change, with the first of them in focus. Sentences
  such as "Use at most 220 characters." replace the server's own words, in English and Khmer. The server adds `rule`, `min`
  and `max` to each entry of `errors`; this is an addition, so the upgrade baseline `openapi.json` is regenerated. While a
  request runs, the window cannot be closed and a second press sends nothing; after 30 seconds it can be closed again.
- **Phase 3, the nine main pages (A-1 to A-9):** the form keeps its error, the page keeps only the errors of loading its
  list, with **Retry**. A save that worked while the list could not be read again closes the form and reports the save.
- **Phase 4, questions (FR-94-24 to FR-94-30, B-1 to B-5):** archive and delete questions wait for the answer and show a
  refusal themselves. Bulk actions say "3 of 5 archived.", list what failed and why, and **Try again** repeats only those.
- **Phase 5, all other dialogs (A-10 to A-13, B-6 to B-17, C-1, group D):** reports, Streamline, habits, Today, strengths,
  connected apps, plan undo, issue reports and "What is blocking this task?" follow the same rule and one look. Also
  covered, though not in the BRD's list: archiving a step with its partner, "What changed?", moving the dream's date in
  Build my plan, moving a whole step or goal on the timeline, discarding a draft plan and deleting behaviour check data.
- **Phase 6:** the rule in DESIGN.md, `src/test/dialogErrorsList.test.ts` (a dialog that is not listed fails the check),
  `e2e/dialogErrorsV94.e2e.ts`, `docs/UAT_V94.md` and Khmer drafts in `docs/km-review-v94.csv`, which also lists the
  server messages that have no Khmer text.
- **Not changed:** questions the browser itself asks (`window.confirm`), and the phone sheets for moving a card.

---

## 93.0.0 — Passwordless email sign-in (phases 2 to 6 built and verified; phase 1 mail, phase 7 roll-out and UAT to do)

Implements [BRD 93.0.0](BRD%20Sprint%202/BRD_VMS_v93.md) on the answers to D-93-1 to D-93-9
(all option A); the differences are in the BRD's build note. No new library. Migration `V177`. **Both switches start
off, so nothing changes for anyone until an Admin turns email sign-in on.**

- **Phase 2, switches (FR-93-01 to FR-93-11):** a **Passwordless sign-in** section on Security access with the email
  card: **Email sign-in** (Admins) and **Let other users use it**, saved the V24 way. Turning one off cancels unused links
  and ends email sessions. It cannot be turned on without a mail server; **Send me a test email** checks it.
- **Phase 3, address check (FR-93-33 to FR-93-37):** VMS records when an address is first proven. The first email
  sign-in of an account with an unproven address, a password and no authenticator app asks the owner whether they made
  the password; **No, remove it** sets their own new password and ends every other session and remembered device.
- **Phase 4, sign in by email (FR-93-12 to FR-93-32):** a link (256-bit secret after `#`, SHA-256 stored) and an 8-digit
  code (keyed hash stored), once, for 10 minutes, in the person's language. The same answer for every address. The code
  works only in the browser that asked; the link signs in the browser where **Sign in** is pressed. An authenticator app
  is still asked for. Limits per address, per network and per account; a notice for a new browser; a daily clean-up.
- **Phase 5, admin view (FR-93-38 to FR-93-40):** email sign-in events in the security log, alerts for one network asking
  for many addresses and for repeated mail failures, **Turn all off**, and AN-M03 shown as "Partly in VMS".
- **Phase 6:** threat model, security notes, API and user guide sections, `docs/UAT_V93.md`, Khmer drafts in
  `docs/km-review-v93.csv`, and an end-to-end script `e2e/emailSignInV93.e2e.ts` (not run in the build).

---

## 92.0.0 — Behaviour check (built on mony69-agent-2; phases 1, 4 and 7 not done, awaiting UAT and Khmer review)

Implements phases 2, 3, 5 and 6 of [BRD 92.0.0](BRD%20Sprint%202/BRD_VMS_v92.md) on the
answers to D-92-1 to D-92-9 (the recommended option each time); the differences are in the BRD's build note. No new
library. Migration `V178` (first merged as `V176`; renumbered because V93's `V177` was deployed first and Flyway refuses a
lower number that arrives late). Both switches are off after the release, and each person's choice is off.

- **Phase 2, switches and consent (FR-92-01 to FR-92-19, FR-92-26):** two Admin switches and "Only record" / "Ask to
  verify" on **Security access**, each change with a reason and "Verify it's you". Each person agrees on **Settings →
  Security** after five plain points; pause, start again, or turn off and delete. Export and account deletion include
  the new data.
- **Phase 3, measure and learn (FR-92-20 to FR-92-32, NFR-92-05, NFR-92-09):** the page sends only summary numbers of
  each 100 key presses (never letters, keys or positions), at most once a minute; nothing in password, code or email
  fields. Profiles per script (Khmer, other) are sealed, learn only from trusted sessions, and are ready after 10 blocks
  on 3 days. Three unusual blocks in a row make one warning. A nightly job deletes blocks after 14 days and profiles 30
  days after the check is turned off for a person.
- **Phase 5, ask to verify (FR-92-33 to FR-92-38):** built, but "Only record" stays the default and the card marks "Ask
  to verify" as waiting for the 4-week test. While asked, the server answers `BEHAVIOUR_CHECK_REQUIRED`; the page keeps
  unsaved text and sends it again after the code. Five wrong codes end that one session and email the person.
- **Phase 6 (FR-92-39 to FR-92-41):** counts by week, withheld below 10 people; AN-F05 and AN-M17 are "Partly in VMS".
  Khmer drafts (`docs/km-review-v92.csv`), `e2e/behaviourCheckV92.e2e.ts` (not run here), `docs/UAT_V92.md` and the
  threat model.
- **OpenAPI baseline** regenerated: new `/api/v1/admin/security-access/behaviour-check` and
  `/api/v1/account/behaviour-check/*`, `behaviourCheck` in the account export. Nothing was removed.

---

## 91.0.0 — Biometric sign-in: fingerprint or face with passkeys (phases 2 to 6 built; real devices, roll-out, UAT and Khmer review to do)

Implements [BRD 91.0.0](BRD%20Sprint%202/BRD_VMS_v91.md) on the answers to D-91-1 to D-91-8
(each the recommended option). New library `spring-security-webauthn` (WebAuthn4J underneath). Migration `V175`. Both
switches start **Off**.

- **Phase 2, switches (FR-91-07 to FR-91-16):** *Biometric sign-in* and *Let other users use it* on Security access, with
  counts, "Verify it's you" and a reason. Off ends the sessions it covered. Cannot be turned on until `WEBAUTHN_RP_ID`
  and `WEBAUTHN_ORIGINS` are valid.
- **Phase 3, devices (FR-91-17 to FR-91-23):** add (fresh code), rename and remove devices under Settings → Security; up
  to 10; email notices; removing a device ends its sessions.
- **Phase 4, sign-in (FR-91-24 to FR-91-32):** a button (everyone) or an Admin link on Sign In; no email and no two-step
  code; copied devices refused; failed attempts never lock a password; one "Sign in faster next time?" offer.
- **Phase 5, "Verify it's you" (FR-91-33 to FR-91-35):** a saved device instead of a code, tied to one action and session;
  not for confirming a reminder address.
- **Phase 6, admin help and catalogue (FR-91-36 to FR-91-42):** device counts and **Remove** on Two-step sign-in; a reset
  removes devices too; the password notice counts devices; AN-F03 and AN-M03 partly, AN-M04 in VMS.

---

## 90.0.0 — Many changes at once: one table, saved in the background, tried again, never twice (built; awaiting UAT, a run with the real Claude and Khmer review)

Implements [BRD 90.0.0](BRD%20Sprint%202/BRD_VMS_v90.md) on option A of D-90-1 to D-90-7;
the differences are in the BRD's build note. No new library or service. Migration `V179`.

- **Phase 1, measured:** 24 batch cases with a stand-in for Claude. Before: 111 of 363 items saved (31%). After: 351 of
  363, which is every valid item, with one approval each.
- **Phase 2, the assistant's loop:** refusals always reach Claude, a step cut off at the length limit goes on in smaller
  calls, lookups run 4 at a time, and an overloaded AI service is tried again.
- **Phase 3, the batch engine:** each item is saved on its own, at most 3 at once, parents first. Only temporary errors are
  tried again, up to 5 times. A request id on every item means nothing is added twice, also after a restart.
- **Phase 4, in the app:** all changes of a message are one table to tick and approve once; live progress; **Retry failed**,
  **Fix with the assistant** and **Undo all**; one end message; a ring on the Assistant button; a list under Account → AI.
- **Phase 5, from Claude:** `start_plan_batch`, `get_plan_batch`, `retry_plan_batch` and `cancel_plan_batch`; `request_id` on
  every change; every error says if it is worth trying again, and when.
- **Phase 6, watching it:** weekly counts for the admin, withheld below 10 people.

---

## 89.0.0 — A Dashboard made for phones and tablets (built and verified; awaiting UAT and Khmer review)

Implements [BRD 89.0.0](BRD%20Sprint%202/BRD_VMS_v89.md) on option A for D-89-1 to D-89-6;
the differences are in the BRD's build note. Frontend only: no new field, endpoint, migration or library. From 900 px with
a mouse the Dashboard is as before, except the reminders line.

- **Phase 2, the work first (FR-89-01 to FR-89-11):** on a phone the greeting shares its row with **Filters** (a bottom
  sheet, a count and a chip) and **+**. **Start next task** is inside Next up, with at least three tasks on the first
  screen. The ticks are round in a 44 px target, and a task's title opens its record. One **Summary** card has the
  overall progress and Due, Late and Blocked on one row.
- **Phase 3, a shorter page (FR-89-12 to FR-89-16):** the Reminders card is one line that opens Account settings at the
  reminders. Growth, Energy, Gratitude, Your objectives and Streamline fold behind their one-line answers.
- **Phase 4, sections and tablets (FR-89-17 to FR-89-26):** Growth sits in a card, its chart has chips for a legend and
  **View as table**; long area names take two lines. From 600 to 899 px there are two columns, and every touch screen has
  44 px controls.
- **Phase 5:** `e2e/dashboardPhoneV89.e2e.ts`, `docs/UAT_V89.md` and the Khmer drafts (`docs/km-review-v89.csv`).
- **Measured at 360 × 740:** the page went from 6,172 to 2,491 px, its header from 349 to 64 px, and controls under 44 px
  from 17 to 0.

---

## 88.0.0 — A wider, calmer Tasks board (built and verified; awaiting UAT and Khmer review)

Implements [BRD 88.0.0](BRD%20Sprint%202/BRD_VMS_v88.md) on the answers to D-88-1 to D-88-5
(all option A); the measurements and differences are in the BRD's build note. Frontend only: no API change, no migration,
no new library. The phone board (under 600 px) is as in V86.

- **Phase 2, wider columns, full titles (FR-88-01 to FR-88-05):** on all eight boards an open column is at least 260 px
  and a title shows in full. A long step name no longer pushes the card's content past its edge, which was what cut the
  titles.
- **Phase 3, calmer cards (FR-88-06 to FR-88-11):** status and ⋮ on one line; step and due date on one line with the
  full Goal › Step path in a tooltip; **Get help** and **Break it down** side by side. A blocked card is 31% to 44%
  shorter in Modern. The card is now `components/tasks/TaskBoardCard.tsx`.
- **Phase 4, fold and reach (FR-88-12 to FR-88-21):** a column folds into a 44 px strip with its name and count and still
  takes a dropped card; the choice is kept per board on the device. On Tasks, Completed and Paused start folded. A soft
  edge and a round button show where more columns are. A card moved from its status menu is scrolled to and highlighted.
- **Phase 5, a shorter Completed column (FR-88-22 to FR-88-25):** the 20 most recently completed tasks, then **Show all**.
- Khmer drafts (`docs/km-review-v88.csv`), `e2e/taskBoardV88.e2e.ts` and `docs/UAT_V88.md`.
- **Fixed afterwards, on a phone:** a long step name no longer pushes the title, progress, buttons and menu past the
  card's edge (all boards).

---

## 87.0.0 — Reminders you can use: your language, one message, one press, and on your phone (built and verified; awaiting UAT and Khmer review)

Implements [BRD 87.0.0](BRD%20Sprint%202/BRD_VMS_v87.md) on the answers to D-87-1 to D-87-7
(all option A); the differences are in the BRD's build note. No new library. Migrations `V169` to `V173`.

- **Phase 2, right words, right link (FR-87-01 to FR-87-09):** reminders are in the person's language (Khmer or
  English), as text and HTML. The three morning emails are one, with the late work first and at most 5 items. Every
  link comes from `FRONTEND_URL`. A failed send is tried again, and two servers still send one message.
- **Phase 3, act from the message (FR-87-10 to FR-87-16):** **Done**, **Move to tomorrow** and **Turn off these
  reminders** open a small page that needs one press and no sign-in, with Undo for 10 minutes. Links work once, for 48
  hours (turn off: 60 days); only their hashes are stored.
- **Phase 4, a kinder return (FR-87-25 to FR-87-29):** after 3 quiet days the daily reminders rest; a short message
  comes on days 3, 7 and 14, then nothing until the person is back.
- **Phase 5, on the phone (FR-87-17 to FR-87-24):** notifications on a device, off until the person turns them on, with
  counts only unless they choose task names. **Send a test** answers for each place.
- **Phase 6 (FR-87-30 to FR-87-33):** the card has three groups, What, When and Where, and **See an example**. Growth
  metrics has a Reminders table by week and channel, withheld below 10 people and kept for 90 days. Khmer drafts
  (`docs/km-review-v87.csv`), `e2e/remindersV87.e2e.ts`, `docs/UAT_V87.md` and the threat model.
- **OpenAPI baseline** regenerated: new `/api/reminders/*` and `/api/v1/public/reminder-links/*`, new fields on
  `/api/account/reminders`, its test answer and `/api/admin/growth-metrics`. Nothing was removed; a few automatic `operationId`
  numbers moved.
- **To switch on:** `MAIL_HOST` and its login for email; `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` for notifications
  (made once with `scripts/make-notification-keys.mjs`). Without them the app works and the card says what is missing.

---

## 86.0.0 — Today, Tasks, Steps, Goals, Obstacles and Build my plan made for phones (built and verified; awaiting UAT and Khmer review)

Implements [BRD 86.0.0](BRD%20Sprint%202/BRD_VMS_v86.md) on the answers to D-86-1 to D-86-5
(all option A); the differences are in the BRD's build note. Wider than 600 px the six pages are as in V85.

- **Phase 2, one phone card (FR-86-01 to FR-86-06):** on a phone Tasks, Steps, Goals and Obstacles show one card: the
  title on the full width with a 44 px ⋮, the V85 status chip and sheet (a task's progress and Blocked reason
  included), the progress, and one line with the date first and the path after it. ⋮ has **Move up** and **Move
  down** with Undo; the drag handle is 44 px wide.
- **Phase 3, work first (FR-86-07 to FR-86-11, FR-86-19):** the list pages open with the title and a 44 px **+** for
  Create, one sideways-scrolling line of count chips, search and Filters on one row, and short notices. Today's top 3
  is on Today only. The first card starts on the first screen. The assistant button sits in the page header on
  phones, so it covers nothing.
- **Phase 4, Today (FR-86-12 to FR-86-15):** Focus comes right after the summary line; the weekly review and Daily Log
  fold into one line "2 reminders" under it. A row is the tick, the title and one line in words; the dream shows once
  over its rows. Get help, Break into smaller tasks, Unblock and Follow up are in the row's sheet.
- **Phase 5, Build my plan and 44 px everywhere (FR-86-16 to FR-86-18, FR-86-20):** 44 px stage dots, the breadcrumb
  folded to **‹ All dreams**, the AI-off note one line with **Why?**. Every button, field, select and clickable chip in
  the main area of the six pages is at least 44 px: 190 smaller controls at 360 × 740 before, none after.
- **Phase 6:** `e2e/phonePagesV86.e2e.ts` (320, 360 and 390 px, 18 checks), phone unit tests for each page and the
  Today row, Khmer drafts for every new string (`docs/km-review-v86.csv`) and the user guide. No backend change.

## 85.0.0 — The Vision Map Tree made for phones (built and verified; awaiting UAT and Khmer review)

Implements [BRD 85.0.0](BRD%20Sprint%202/BRD_VMS_v85.md) on the answers to D-85-1 to D-85-5
(all option A); the differences are in the BRD's build note. Wider than 600 px the Tree is as in V84.

- **Phase 2, readable rows (FR-85-01 to FR-85-06, FR-85-21, FR-85-22):** on a phone a row is the title on the full
  width (up to 3 lines, never split inside a word), then the status and the progress bar, then the markers; indents
  are 10 px a level. Help no longer opens by itself on a touch screen and is no longer part of the sticky toolbar.
- **Phase 3, the tree first (FR-85-07 to FR-85-10):** a compact page header; the Dream panel is behind
  **Dream details** (a bottom sheet); Priority, Status and Show archived moved into the tree's **Filters** menu.
- **Phase 4, made for thumbs (FR-85-11 to FR-85-18):** the status is a chip that opens a sheet with large status
  buttons and, for a task, 0 to 100% progress buttons; **Blocked** asks for the reason first. **Move up**,
  **Move down** (with Undo) and **Move to…** in ⋮. A tap on a title opens the record. Every control is at least
  44 × 44 px.
- **Phase 5, deep levels and the drawer (FR-85-19, FR-85-20, FR-85-23 to FR-85-26):** **Show only this goal** (or
  step) with **Back to the whole dream**; a filtered tree says **N shown · Clear**. The record drawer below 1200 px no
  longer draws its parts over each other, and on a phone Details starts folded.
- **Phase 6:** `e2e/phoneTreeV85.e2e.ts` (320, 360 and 390 px), `VisionMapTree.v85.test.tsx`, Khmer drafts for every
  new string (`docs/km-review-v85.csv`) and the user guide. No backend change.
## 76.0.0 — Clearer steps, tasks, dates and check in Build my plan (all five phases built; awaiting UAT and Khmer review)

Implements [BRD 76.0.0](BRD%20Sprint%202/BRD_VMS_v76.md) (FR-76-01 to FR-76-55, without FR-76-42).

- **Gaps on steps:** each step asks "Does this step have everything it needs?" A gap has a kind, a note, whether it
  could stop the step, and up to 10 helpers: own partners, Helper library entries, or new ones. A dialog, or a bottom
  sheet on a phone. A folded summary lists every gap; it replaces "Helpers and risks for this dream".
- **Add plan:** each gap becomes an obstacle on its step with its helpers To ask; new books, courses and tools become
  Helpers, new people become partners To contact. Undo archives them.
- **Steps:** why each step was suggested, Starts after any step (a loop is a Must fix), and a check that the steps reach
  the goal.
- **AI:** Suggest helpers on a gap and Find gaps in these steps; each suggested gap waits for approval.
- **One map** from the kind of gap to who helps, in the browser and on the server; "No helper yet" is advice, not a warning.
- **Tasks (Phase 2):** one step at a time, the ones that need tasks first; any step can be broken into tasks, a saved one
  too (it becomes complex on Add plan and simple again on Undo). One task per line, or a pasted list. Owner, date, hours
  and priority are chips with small pickers; there is no status field.
- **Can't start yet:** says what keeps a task from starting. On Add plan the task is Blocked with that reason and an Open
  obstacle with its helpers.
- **Task hints:** hours against the step's estimate, "This might be two tasks", a date after the step's date, why the AI
  suggested a task, and whether the tasks finish the step.
- **Task order:** a new task always goes after the last one in its step. The record drawer and the Tasks board, when it
  shows one step, use the step's own order, and dragging there changes that order.
- **When (Phase 3):** one dated list of the dream, goals, steps and tasks, each problem on its row with its fix. Suggest
  dates and Fix all come from the server's rules, show every change first and can be undone.
- **Your weeks:** hours a week and working days, one setting for the account (also in Account settings and on Today). A weekly
  chart with a table; hours are spread from start to due date. Spread the work, Give me more time, or keep it as it is.
- **Reviews:** where each shows, its next date, Last day of the month, and whether reminder emails are on.
- **Today** shows the weekly review on the day the user chose; the 7-day rule stays for users without a weekly rhythm.
- **Check and add (Phase 4):** what will be created and what changes, from the server. One Before you add list: Needs
  fixing, Your call, Ideas, by place in the plan. It replaces Must fix, Worth a look and the Check my draft panel. The AI
  review runs only when asked and never blocks.
- **Your call per item:** the server now refuses an add with an item the user has not kept or fixed. The older list of rule
  codes is read for one more release.
- **Undo for 7 days**, on the Plan added screen, the dream's page and Build my plan, while nothing added has changed. A
  dream made by the Dream Coach can go with its plan or stay.
- **Phone (Phase 5):** Back, Next and Add plan stay above the bottom navigation, also when its Khmer labels need two lines.
  The changed steps were checked at 360 px in every style, light and dark, English and Khmer.
- Older drafts open with their risks and resources as gaps, and Blocked tasks as Can't start yet. Migrations V167 (working days) and V168 (undo record). `draftModel.ts` is split by subject.

## 84.0.0 — The assistant for everyone (built and verified; awaiting UAT and Khmer review)

Implements [BRD 84.0.0](BRD%20Sprint%202/BRD_VMS_v84.md) on the answers to D-84-1 to D-84-8
(all option A); the differences are in the BRD's build note. With **Assistant tools** off, every page is as in V83.

- **Phase 2, measuring the assistant (FR-84-01 to FR-84-06):** a test set of 56 fixed cases (44 English, 12 Khmer)
  in `backend/src/test/resources/assistant-eval/`. `AssistantEvalSetTests` checks it in every build; the paid run
  `AssistantEvalRunTests` runs only with `ASSISTANT_EVAL_ANTHROPIC_KEY` and scores lookups, the change, the approval,
  record text and the reply. Runs are stored (`assistant_eval_runs`) and shown on the **Assistant accuracy** card,
  with warnings on the tools switch.
- **Phase 3, cards that last (FR-84-07 to FR-84-11):** waiting, done and answered cards come back with the
  conversation; **Approve all (N)** for 2 or 3 related changes of one reply, with one continued reply.
- **Phase 4, Review my week with the assistant (FR-84-12 to FR-84-18):** on the Weekly Review, the assistant looks
  up the week, asks each question and fills in the form with the new `fill_form` tool; follow-ups come as cards; a
  review counts as one request for up to 12 turns. The V9 draft shows only while the tools are off.
- **Phase 5, one Assistant and the roll-out (FR-84-19 to FR-84-28):** the page assistant's pages and the Plan page
  hand their page, item and form to the one Assistant; Get help's rules check the cards on Obstacles and
  Communication. Admins give the tools to everyone or to chosen cohorts; the metrics add the undo rate and use by
  mode and by cohort. Migration `V166`.
- **Phase 6:** Khmer drafts for every new string (`docs/km-review-v84.csv`), end-to-end tests with axe, API.md, the
  user guide and `docs/UAT_V84.md`.
- **Fix after the merge:** "create a vision area named ABC" got "I can't create it in the app". With more than 20 tools,
  `add_vision_area` and the other add tools waited behind the tool search, and nothing told Claude to search. The
  common changes (`add_vision_area`, `add_dream`, `add_goal`, `add_step`, `add_task`, `update_task`) now load at once,
  the instructions say to search before saying no, and the test set has 3 more cases (53 in all).
- **Second fix:** "please help create new Vision Name: ABC please" still got coaching questions. The coaching rule "ask
  one clarifying question before you draft anything big" came first, and "vision" read as a dream. The Assistant's
  instructions now say a clear request to add, change, archive or restore gets its card at once, and that "a vision"
  means a vision area; the coaching rule says such a request is not a draft. The test set has 56 cases.
- **Work with my plan (MCP) switch:** at the top of the chat, a switch turns the Assistant's tools on or off for the
  person. Off, the message goes to the coach without tools (`useTools: false` on the chat request), and a request
  for a change gets one line pointing to the switch. The choice is kept on the device; the weekly review has no
  switch. No database change.
- **Admins get the Assistant tools:** on their own plan, whenever the tools are on, even when only some cohorts
  get them. Coaches still keep the Dream Coach without tools.

## 83.0.0 — The assistant uses the MCP tools (built and verified; awaiting UAT and Khmer review)

Implements [BRD 83.0.0](BRD%20Sprint%202/BRD_VMS_v83.md) on the answers to D-83-1 to D-83-8
(all option A). Off until an admin turns on **Assistant tools**; with it off, the chat is the V82 chat.

- **Phase 2, the tool loop (FR-83-01 to FR-83-07):** the Dream Coach chat can call the same tools as the MCP server
  (`McpToolService`), inside VMS, as the signed-in person and within their permissions. Reads run at once; a tool
  that changes something never runs on its own. At most 8 tool calls and 2 approval pauses per message, and at
  most 3 single changes (more go through one preview table). Tool definitions are sent in a fixed order with
  prompt caching; past 20 tools the rarely used ones load through tool search. Migration `V165` adds
  `assistant_permissions`, `assistant_tool_calls`, `connector_changes.conversation_id` and `message_id`, and
  `ai_settings.assistant_tools_on` and `assistant_tool_groups`.
- **Phase 3, approval and undo (FR-83-08 to FR-83-14):** each change is a card with the item and each field's
  old and new value; **Approve** makes it, **Not this** (with an optional reason) does not. More than 3 changes show
  one table with **Apply all** and **Not now**. A card does nothing after 30 minutes. Changes are logged as
  "VMS assistant" in Connected apps and can be undone for 7 days; a previewed batch undoes as one.
- **Phase 4, the chat and the permissions (FR-83-15 to FR-83-24):** the launcher and title read "Assistant"; a
  quiet status line while it looks something up ("Looking up late tasks…"), folded into "Looked up 3 things"
  afterwards; item codes link to their pages; **Stop** ends a request; "It did the wrong thing" after a thumbs down.
  Account → **What the assistant may do** has six boxes (See my plan and Add and change items ticked to start); a
  refused tool says which box would allow it.
- **Phase 5, admin (FR-83-25 to FR-83-29):** Admin → AI settings → **Assistant tools** (on/off and six tool groups)
  and **Assistant use** (messages, messages with tools, lookups per message, approved, declined, expired, undone,
  approval rate; a group used by fewer than 5 people is hidden). One message counts once toward the daily limit;
  the continued reply after an approval does not count again. The tool log is kept 90 days.
- **Phase 6:** Khmer drafts for every new string (`docs/km-review-v83.csv`, 104 rows), `AssistantToolsFlowTests`
  (14, including every write tool waiting for approval and a record that says "archive everything"),
  `ClaudeToolSessionTest` against a local stand-in for the Claude API, frontend tests for the cards, the
  permissions and the admin cards, and the UAT script [UAT_V83.md](UAT_V83.md).
- Coaches and admins get no tools (D-83-8). Outside MCP servers are not part of V83 (D-83-6).

## 82.0.0 — First principles in the Streamline review (built and verified; awaiting UAT and Khmer review)

Implements [BRD 82.0.0](BRD%20Sprint%202/BRD_VMS_v82.md) on the answers to D-82-1 to D-82-8
(all option A).

- **Phase 2, rules and data (FR-82-01 to FR-82-09):** migration `V162` adds the Boil it down stage to
  `streamline_reviews` (`ground_state`, `ground_reason`, `real_goal`, `usual_cost`, `cost_unit`) and the
  `streamline_beliefs`, `streamline_parts` and `streamline_options` tables. The stage comes before stage 1:
  while it is pending, stage 1 and later are locked. It is done with a real goal, at least 3 beliefs (each
  Checked, Inherited or Not sure) and at least one new answer; parts and the usual cost are optional and give
  the total, the gap and the share. A new answer can be tested small: a task on the review's step, or on a
  chosen step of the goal, or a new step on the goal. Answers are archived, never deleted (at most 30
  beliefs, 12 parts, 5 new answers). Starting a review without `boilItDown: true` skips the stage with
  "Small problem: went straight to Question.", so older clients work as before; a review started before V82
  has `ground: null` and no Boil it down. A review with any Boil it down answer can no longer be cancelled.
  New endpoints under `/api/v1/streamline-reviews/{id}`: `/ground`, `/ground/complete`, `/ground/not-needed`,
  `/beliefs`, `/parts`, `/options`. Another user gets **404**, logged as a security event.
- **Phase 3, the screens (FR-82-10 to FR-82-14):** a size check (`StreamlineSizeCheck`) marks a goal or step Big
  (more than 10 open items or 40 open hours), New (started in the last 30 days, nothing finished) or Stuck (blocked,
  more than 14 days late, or tasks taking twice as long), else Small, with the reasons in words. The start screen,
  the rule cards and the AI picks show it; a Big, New or Stuck problem starts with Boil it down, a Small one can
  still choose it. Boil it down is one panel in four parts: the real goal, your beliefs (one line each, Enter adds,
  five question prompts, a mark per belief, limits with where they come from), what it is made of (the gap in
  words) and new answers with Test it small. Drafts are kept in the browser until saved.
- **Phase 4, what it feeds (FR-82-19 to FR-82-23):** migration `V163` adds `streamline_items.from_ground`. Finishing or
  skipping Boil it down marks each item linked to an Inherited or Not sure belief as Not sure in stage 1, with the
  belief as its reason, labelled "From Boil it down". The later stages show your real limits; the finished review
  has an On one page summary to copy or print. Results count new answers tried and tests finished; the admin
  report counts Boil it down use (hidden under 5 users). The Excel export gains two Streamline columns and a
  Streamline Beliefs sheet.
- **Phase 5, AI (FR-82-15 to FR-82-18):** migration `V164` lets suggestions use stage 0. AI suggests beliefs to check
  (always added as Not sure) and parts (never a cost); names of people who set limits are replaced by "a person"
  before anything goes to the model.
- **Phase 6, checks:** Khmer first drafts for every new string (`khmerV82.test.ts`, `docs/km-review-v82.csv`), the
  Streamline e2e walks Boil it down from start to the one-page summary, and the axe style matrix covers it. The
  sidebar and bottom bar now give their due counts as hidden link text instead of an `aria-label`, so the visible
  name matches what a screen reader hears (axe label-content-name-mismatch).
- Backend 1551 tests (3 skipped); frontend 265 files, 2601 tests; Streamline e2e 14 tests pass.

## 81.0.0 — Weekly and monthly review made short (built and verified; awaiting UAT and Khmer review)

Implements [BRD 81.0.0](BRD%20Sprint%202/BRD_VMS_v81.md), phases 2 to 6, on the answers to
D-81-1 to D-81-6 (all option A).

- **Phase 2, rules and data:** migration `V161` adds `reviews.draft` and the `review_top_items` and
  `review_dream_decisions` tables. A review needs only its type: the date defaults to now in the user's time zone and
  a weekly review to its week (FR-81-01). `GET /api/reviews/period` reads a weekly or monthly period from the plan:
  work completed in it, work stuck or overdue today and requests waiting for a reply, each with the line saved when it
  is ticked (FR-81-02, FR-81-04). A review links up to three open tasks or steps as the top three (FR-81-03). A
  monthly review records Keep, Revise or Pause per dream, and Pause sets the dream to Paused once, when the review is
  finished (FR-81-05). A weekly or monthly review can be saved as a draft, one per type and period; a draft does not
  clear a due review, reset the weekly review prompt or count in Growth metrics (FR-81-06). The diligence checkup
  stays all ten or none on every path (FR-81-07). Flow tests: `ReviewV81FlowTests`.
- **Phase 3, guided weekly review:** Write this week's review, a due weekly review or editing a weekly review opens
  one dialog with the week's figures folded at the top (FR-81-08) and five short sections: What moved, the week's
  completed work ticked plus "Anything else that moved?" (FR-81-09); What is stuck, blocked and overdue work and
  requests waiting for a reply, each with its next step as a link (FR-81-10); What I learned (FR-81-11); Next week's
  top 3, chosen from open tasks and steps, overdue and due soon first, with a search, and next week's focus on Sunday
  (FR-81-12); and Go deeper (optional), with the diligence checkup, gratitude, the top verse on Sunday and inner
  blockers folded, and Finish review as the only solid button (FR-81-13). Each section shows "2 of 5", Back and Next;
  closing or Esc with unsaved answers asks first, and Save and finish later keeps one draft for the week, shown as
  Unfinished in the list (FR-81-14). Draft with AI still fills the sections (FR-81-15), and the weekly guide
  questions are now the section titles (FR-81-16). An error keeps every answer. New components in
  `frontend/src/components/reviews/`; Khmer first drafts in `docs/km-review-v81.csv` (90 strings with phase 4, 100 with phase 5).
- **Phase 4, guided monthly review:** Write this month's review, a due monthly review or editing a monthly review
  opens one dialog with the month's figures folded at the top (FR-81-17) and four sections. Your dreams shows each
  active dream with its progress and Keep, Revise or Pause and a note; Pause asks first and sets the dream to Paused
  when the review is finished, and Add a new dream opens the dream guide over the review (FR-81-18). What is missing
  lists important gaps with no way to cover them and open obstacles with no helper, from a new `missing` list on the
  monthly period, each with a link, and "What else is missing?" (FR-81-19). Streamline picks one open goal or step
  (FR-81-20). Go deeper has the diligence checkup and gratitude (FR-81-21). After finishing, the review offers to
  revise each dream marked Revise and to start the chosen Streamline review (D-81-4). Decisions are saved as links and
  as summary lines; text the monthly review does not ask about is kept as written. Drafts work as for the week.
- **Links from a guided review** (weekly and monthly) now open in a new tab, so unsaved answers are not lost.
- **Phase 5, Today and past reviews:** the daily plan returns `weekTopItems`, the top three chosen in last week's
  finished weekly review, and Today shows them inside Your day as "This week's top 3", one line each with its status
  in words (FR-81-22). The Weekly and Monthly Review pages show the summary, the reviews due of that type and the last
  three reviews, one line each, with **Past reviews** (FR-81-23). `/reviews/history` holds the table, filters,
  archive and restore for every type; `/reviews` without a type opens it, and `?type=WEEKLY` and `?type=MONTHLY` keep
  their pages (FR-81-24). Any weekly or monthly review opens in its guided review (FR-81-25); the old form now writes
  only daily and quarterly reviews. `ReviewsPage.tsx` is split into the review pages, the past reviews page and shared
  pieces in `components/reviews/` (NFR-81-07).
- **Phase 6, verify (after merging V80):** What is stuck says each obstacle's V80 next step (Find help, Ask {name},
  Follow up with {name}, Waiting on {name}, Close) from new `nextStep` and `nextStepHelperName` on the period.
  Unfinished reviews are left out of the Excel export (NFR-81-06). The header says Monthly Review on the monthly page.
  An unfinished review's Continue button is named "Continue the review of {date}". New checks: `ReviewV81VerifyTests`
  (AC-81-08, the 1,000-task timing of NFR-81-05, the export), a keyboard-only weekly review test (NFR-81-04) and
  `e2e/reviews.e2e.ts`, the weekly and monthly reviews in a real browser with axe and one solid button per section.
  The BRD's build note maps each acceptance criterion to its test and holds a short UAT script.
- **Not yet:** UAT and the Khmer review (`docs/km-review-v81.csv`, 101 strings). Open question 2 (the top three in the
  Claude connector's `get_today`) is not answered, so the connector is unchanged.

## 80.0.0 — Get unstuck made easy (built; awaiting UAT and Khmer review)

Implements [BRD 80.0.0](BRD%20Sprint%202/BRD_VMS_v80.md), phases 2 to 6, on the
answers to D-80-1 to D-80-5. Differences are in the BRD's build note.

- **Phase 2, rules and data:** a new obstacle needs only a title and its step; the type is guessed from the title,
  severity is Medium and status Open. Every obstacle read carries `nextStep` (Find help, Ask, Waiting, Follow up,
  Close) and `nextStepHelperId`. A person or organization helper finds a partner with the same name before adding one
  (`partnerMatched` in the answer); a helper carries `lastAskedOn`. New `POST /api/v1/obstacles/{id}/ask-for-help`
  saves a request linked to the obstacle and helper, as a draft or as sent with a follow-up 7 days ahead. No
  migration. The OpenAPI baseline records the changes; the MCP catalogue is unchanged.
- **Phase 3, Obstacles:** one quick-add line (What is blocking you?, the step, Add), then "Added. Looks like a
  {kind} blocker, {severity}." with Change and Find help. Each open obstacle shows its one next step in words. A
  Close dialog asks Solved (the real cause, and the four questions for a conflict with a person) or Accept (three
  other ways forward). The form says Real cause, Other ways forward, Order to tackle and Questions for a conflict with
  a person; Status is under More details.
- **Phase 4, Who can help:** one page with People (partners, with where their help stands) and Resources, and one
  Add with a Person or Resource switch; a person needs only a name and is not added twice. `/partners` and `/helpers`
  open its sections. The sidebar's Get unstuck group has three links: Obstacles, Who can help, Requests.
- **Phase 5, Ask for help:** from the row, pick the person (or type a name), edit three short parts or the message,
  then Copy message or Mark as sent. Follow up uses the same dialog with a short follow-up draft.
- **Khmer:** 61 first drafts, for review in [km-review-v80.csv](km-review-v80.csv).

## 79.0.0 — Strengths and gaps made easy (built; awaiting UAT and Khmer review)

Implements [BRD 79.0.0](BRD%20Sprint%202/BRD_VMS_v79.md), phases 2 and 3, on the
answers to D-79-1 to D-79-4.

- **Phase 2, rules and data:** migration `V160` makes `self_assessment_items.evidence` optional. A new item needs only
  its kind and one line; the example is optional (a blank one is stored as none) and relevance is HIGH when not sent.
  The profile returns `missingExamples` (items that matter a lot without an example); the profile is complete only
  when every important gap has a plan and every important item has an example. The plan checklist's Strengths and
  gaps row says "{n} important item(s) still without a real example." and its numbers include `missingExamples`.
  The OpenAPI baseline records both changes; the MCP catalogue is unchanged.
- **Phase 3, page:** one quick-add line (Strength or Gap, Enter adds, the box keeps focus) with Add as the only solid
  button; a summary line ("3 strengths · 2 gaps · 1 gap needs a plan · 1 needs an example" or Complete); sections What
  I bring, What I lack (gap rule under the heading, Cover it), Recorded only (folded, with its count) and Gaps by goal
  (folded, with its count; `?view=goals` opens it). Rows say "No example yet" with Add an example; Edit opens a
  dialog with one "Matters a lot to this dream" tick and someone else's view folded. Work Style suggestions add in one
  click. The dream picker shows only with more than one dream; the info box is gone. "Save this profile" is now the
  outlined "Save a snapshot to compare later" with a line on what it does. Covering a gap uses plain names (Ask
  someone to help, Hand it off or automate, Get a resource, Learn it myself, Accept it); a partner needs only a name;
  Learn starts on the first goal and 30 days ahead.
- **Khmer:** 59 first drafts, for review in [km-review-v79.csv](km-review-v79.csv).

## 78.0.0 — Calmer pages: today's work first, one action, fewer colours (built; awaiting the usability tests, UAT and Khmer review)

Implements [BRD 78.0.0](BRD%20Sprint%202/BRD_VMS_v78.md), FR-78-01 to FR-78-12. Most of it
was built alongside V79 and V80; the last parts were finished on 22 Dec 2026. FR-78-13 and FR-78-14 need
real participants and are not done.

- **Dashboard:** one greeting, Next up first, sections instead of stacked cards, targets in words.
- **Obstacles:** the intro strip is gone; the counts, Get help and Follow-ups due sit in the heading, and search,
  filters and view share one row. The list starts under 300 px down (it was about 545 px).
- **One notice area (`PageNotices`)** on Strengths and Gaps, Assessment and Build my plan, as on Obstacles. Errors
  stay next to the action that caused them.
- **One solid button per page:** Export in the top bar, Sign commitment, Take the full check, Log it and Save email
  are outline buttons now.
- **Status:** three state colours plus neutral and blue; Steps has a Target column that says "overdue" in words; no
  row is coloured.
- **Coach button:** the page and plan assistants' buttons now keep room at the page foot too.
- **Accessibility fixes:** the "Add a backup path" chip's contrast, the spoken name of "Help with this", an invalid
  `aria-controls` on the dream page, and 10 px of sideways scroll there on phones.
- **Checks:** `e2e/primaryActionV78.e2e.ts` covers AC-78-01 to 03, 05 and 06.

## 77.1.0 — Icons, logo and type sizes (built; awaiting UAT and Khmer review)

Implements [BRD 77.1.0](BRD%20Sprint%202/BRD_VMS_v77.1.md), phases 1 to 3, on the proposed
answers to D-77.1-1 to D-77.1-10. Differences are in the BRD's build note. The map of icons and sizes is in
[uxui-icons.md](uxui-icons.md).

- **Phase 1, logo and fonts:** the brand VM mark is the one logo, in the sidebar and rail too; the V77 blue disc is
  gone. Home-screen icons (`apple-touch-icon.png`, 192, 512 and maskable 512 px) and `manifest.webmanifest`
  ("Vision Map", theme `#0F6CBD`, no offline mode). **Nunito Sans** is the default font: migration `V159` sets the
  column default and moves accounts still on "System default" to Nunito Sans; the sidebar now follows the page font.
  The type scale is seven tokens (28 / 20 / 16 / 16 / 14 / 13 / 12 px); Modern body goes from 14.4 to 16 px, Tracker
  keeps 14 px. Khmer captions are 13 px, Khmer titles have line height 1.5, and Khmer is never uppercase.
- **Phase 2, icons:** the V77 sidebar drawings moved to `components/common/concept-icons.tsx` and replace the lucide
  stand-ins for dream, goal, step, vision area, task, obstacle, helper, partner and coach on pages, wizards, cards and
  assistants. Every icon size is one of `ICON_SIZE` (14 / 16 / 18 / 20, 40 for empty states) across 112 files.
- **Phase 3, sweep and checks:** every literal `fontSize` in components and every off-scale `font-size` in
  `global.css` uses a token; uppercase and letter-spaced labels are gone (18 CSS rules, 5 components).
  `no-hardcoded-style.test.ts` now fails on a literal font size, a font size outside the tokens in `global.css`, a
  token under 12 px, a numeric icon size, or a lucide import of a replaced concept icon.

## 77.0.0 — Sidebar UX (built; awaiting UAT and Khmer review)

Implements [BRD 77.0.0](BRD%20Sprint%202/BRD_VMS_v77.md), phases 1 to 3, on the proposed
answers to D-77-1 to D-77-10 (Option A). Differences are in the BRD's build note.

- **Phase 1, structure and look:** Home (Today, Tasks, Dashboard, Ask the coach), **My plan**, **Get unstuck**,
  **Look back**, then **Wisdom**, **Super-achiever** and **Dream conversion** with their full names as tooltips, then
  Coaching and Admin. More tools is gone. "Tasks (diligence)" is **Tasks**, "Dream & Goals" is **Dreams**, "Gaps &
  Partners" is **Strengths & gaps**. My plan starts open for a new user. Headings are sentence case on one line; the
  current page has the primary tint in every style (Classic keeps its bar); search shows in every style; the sidebar
  is 232 px; Ask the coach is a quiet row; the account card shows name and email, and the version moved into its
  menu. A one-time note explains the new order.
- **Phase 2, customise and rail:** **Customise sidebar** (end of the list, account menu, Appearance settings) hides
  groups or links, pins up to 5 links to the top of Home, turns signals off, and resets with Undo. Saved to the
  account (`sidebar_preferences`, migration `V158`), so phone and desktop match. Today, the current page and Admin
  cannot be hidden. Search marks hidden pages "Hidden from sidebar". The collapsed rail shows Home as icons and one
  icon per group, which opens its links in a flyout; the rail's state is remembered on the device.
- **Phase 3, signals and phone:** `GET /api/v1/nav/attention` counts Today's due and late items, obstacles blocking
  work, follow-ups due, and whether the weekly and monthly reviews are due. The sidebar shows them as quiet numbers
  (9+ above 9) or "Due", read out with the link name; the rail shows a dot. The phone bar reads Today, Tasks, Map,
  Dashboard, More, with Today's count.
- **API:** `GET` and `PUT /api/v1/nav/preferences`, `GET /api/v1/nav/attention`.
- **Tests:** `NavFlowTests` (4), nav-items (9), AppLayout (sidebar, Customise, signals, rail flyout, rail memory),
  BottomNav, CommandPalette, Khmer V77.

## 75.0.0 — Spring Boot 4 (built; awaiting deploy, UAT and sign-off)

Implements [BRD 75.0.0](BRD%20Sprint%202/BRD_VMS_v75.md), phases 0 to 6, on the proposed
answers to Q-75-01 to Q-75-05. A platform upgrade: no screen, API path, request, MCP tool or rule changes. No
migration. Decisions D-75-04 to D-75-08 are in the BRD's build note.

- **Phase 0, baseline:** `UpgradeBaselineFlowTests` records and compares the OpenAPI document, the MCP answers
  (`initialize`, 54 tools, prompts, resources), the exported workbook's sheets, columns, dropdowns, highlight rules
  and frozen headers, and the plan PDF's page count (`backend/src/test/resources/upgrade-baseline/`). Boot 3.5
  measures: 1,505 tests, line 94.25%, branch 76.16%, local start-up 16.5–17.0 s, 418 MB resident.
- **Phase 1:** tests already used `@MockitoBean`; new check that Flyway applied every migration on start.
- **Phase 2, Spring Boot 4.2.1** (Spring Framework 7.1, Spring Security 7.2, Spring Data 2026.1, Hibernate ORM 7.4,
  Tomcat 11, Flyway 12): starters `webmvc`, `aspectj`, `flyway`, `webmvc-test`, `security-test`; springdoc 3.3.0;
  GreenMail 2.1.18; JaCoCo 0.8.16. The seven hand-pinned overrides (Spring Framework, Security, Data, Tomcat, Netty,
  Jackson, PostgreSQL driver) are gone. Moved packages updated; Google's signing keys fetched by Nimbus with the same
  timeout instead of the removed `RestTemplate`; `SecurityConfig`, Hibernate mappings and `application.yml` needed
  no change.
- **Phase 3, Jackson 3** (`tools.jackson`) in all main and test code, with `spring.jackson.use-jackson2-defaults` so
  the JSON is unchanged. Main code reads JSON values with explicit defaults (`asString("")`, `asInt(0)`, …), which
  keep Jackson 2's lenient answers where Jackson 3 would throw (an object where text was expected, text where a
  number was expected). JSON errors keep their old handling in the SSE stream and the report snapshot. Redis cache
  values use `JacksonJsonRedisSerializer`. `anthropic-java` and `jjwt-jackson` keep their own Jackson 2.21.9.
- **Phase 4:** JSpecify (`@NullMarked`, `@Nullable`) replaces Spring's null annotations in 207 files; the build has
  no warnings under `-Xlint:all` with `failOnWarning`.
- **Phase 5:** CVE-2026-47884 and CVE-2026-47890 removed from `.trivyignore.yaml` (now empty); `SECURITY.md`
  (supported line, no overrides), `THREAT_MODEL.md` (new section 9, framework and dependencies), `README.md` stack.
  Fallback renewal for Q-75-05 written, not applied: [V75_FALLBACK_CVE_RENEWAL.md](V75_FALLBACK_CVE_RENEWAL.md).
- **Phase 6, differences found** (FR-75-26), all explained:
  - error bodies for status 413 have `"title": "Content Too Large"` (was "Payload Too Large"; Spring 7 uses the
    RFC 9110 name); the message people see is unchanged;
  - `"type": "about:blank"` stays in every error body: Spring 7 leaves it out, so `Problems` sets it;
  - a JSON `null` read as text is now empty instead of the word "null", and a whole number too large for an `int`
    reads as 0 instead of a wrapped-around number;
  - the OpenAPI document has the same 567 operations and schemas, with 47 more exact details (validation hints,
    nullable optional parameters, no false `application/json` on file downloads);
  - the MCP server reports version 75.0.0.
- Tests adjusted for Jackson 3 only where they relied on Jackson 2 turning `null` into "null" or on
  `findValuesAsText`; `EffectiveJavaRulesTest` accepts JSpecify's `Outer.@Nullable Inner`.
- **Fix after the first deploy (20 Dec 2026):** the backend went down on Render (502; nobody could sign in). Boot 4
  needs about 155 MB of class metadata, more than the 144 MB `MaxMetaspaceSize` tuned for Boot 3.5, so it threw
  `OutOfMemoryError: Metaspace`. `backend/Dockerfile` now gives metaspace 200 MB, the heap 36% (about 184 MB, about
  125 MB live) and the code cache 48 MB; locally 70 mixed requests (sign-in, lists, Excel, PDF, PowerPoint) all
  answered 200 at 470 MB resident.
- UAT: [UAT_V75.md](UAT_V75.md). No Khmer text changed.

---

## 74.0.0 — Claude connector gaps: bigger previews, checks, calendar and email, resources and prompts, share links, and the three growth systems (built; awaiting UAT, the Khmer review and sign-off)

Implements [BRD 74.0.0](BRD%20Sprint%202/BRD_VMS_v74.md), phases 0 to 7, on the proposed
answers to Q-74-01 to Q-74-12. No migration. Still 54 tools (D-74-01); the MCP server reports version 74.0.0.

- **Phase 1, catalogue reach:** `find_items` searches every visible kind; `vision_area` and `progress_note` are
  readable as kinds; `issue_report` (at most 5 a day, marked as sent from Claude), `today_preferences` (read only) and
  `plan_share` (list and revoke; create needs `sharing`).
- **Phase 2, bigger previews** (FR-74-09 to 11): `preview_plan_changes` takes up to 200 rows, new dreams
  (`add_dream_to`), parents named by an earlier row's `ref` (`new:<ref>`), rows of bulk kinds (`add_record`:
  milestone, habit, follow-up, synergy link, inner blocker, verse) and skips items whose title is already under the
  same parent. One undo takes the whole batch back.
- **Phase 3, checks:** `get_insight` views `check_item` (Dream Coach and plan rules, with questions to ask),
  `support_match` and `priorities`.
- **Phase 4, outside the app:** `calendar` view and `export_file` `calendar` (.ics, stable UIDs), `export_file`
  `account` (needs `reflections`), `email_ready` on drafted messages, message templates (pitch, request), partner
  `brings` / `i_offer`, and `changes_since` (a date or the last visit).
- **Phase 5, MCP:** resources (`vms://method`, coaching and review questions, support types, message template, five
  growth guides), templates (`vms://plan/{dream}`, `vms://today`, `vms://week`), `completion/complete` for codes,
  `structuredContent` with an `outputSchema` on seven read tools, and twelve new prompts.
- **Phase 6, permissions:** new unticked scopes `sharing` (needs `plan.write`) and `criticism` (needs `reflections`)
  on the consent page, **Stop creating share links** and **Stop sharing the criticism log** in Connected apps
  (`DELETE /api/v1/connector/grants/{id}/sharing` and `/criticism`), and the help page's coverage table gains
  resources, prompts and one section per growth system.
- **Phase 7, growth systems:** kinds `daily_plan_parts`, `top_three` (rate), `verse`, `monthly_check`,
  `profile_assessment`, `chain_full_check` (with the not-therapy note and help lines), `chain_plan`, `passion_check`,
  `goal_gap` (now plan data, D-74-04) and `criticism_entry` (who said it is never sent); views `daily_routine`,
  `growth_settings` and `time_check`; `update_step` backup paths; `get_today` lists the next dream step.
- Fixed while building: `changes_since` failed for a person with no time zone set.
- Tests: `ClaudeConnectorV74FlowTests`, access sweep cases for the two new endpoints, Khmer test `khmerV74.test.ts`.
  Khmer drafts for review in [km-review-v74.csv](km-review-v74.csv). UAT: [UAT_V74.md](UAT_V74.md).

## 73.0.0 — Claude can use all of VMS: a record catalogue, Today and Close the day, guided work, private reflections and one-time downloads (built; awaiting UAT, the Khmer review and sign-off)

Implements [BRD 73.0.0](BRD%20Sprint%202/BRD_VMS_v73.md), phases 1 to 7, on the proposed
answers to Q-73-01 to Q-73-07. Migration `V157__connector_downloads.sql` adds the `connector_downloads` table.

- **Phase 1, catalogue** (FR-73-01 to 09): a record catalogue built from code (`McpCatalog` and one contributor per
  area) and the tools `describe_kinds`, `list_records`, `get_record`, `add_record`, `update_record` and `run_action`.
  Field types, allowed values and "required" come from each request's own validation. Catalogue writes are recorded
  in `connector_changes` and can be undone for 7 days unless the catalogue says otherwise.
- **Phase 2, the day** (FR-73-10 to 16): `set_today` (the whole ordered Focus), Catch up, `close_day`, week plan,
  reviews due, review rhythm, follow-ups (snooze, wake, answer), task checklists, repeat rules, contact logs,
  blocked work with no obstacle (`mark_blocked`), milestones, habits, synergy links, plan status, inner blockers and
  their check-in, strengths, ideal partners.
- **Phase 3, insight** (FR-73-17, 18): `get_insight` with 17 views, and five MCP prompts (`plan_my_day`,
  `close_my_day`, `weekly_review`, `monthly_review`, `plan_12_months`).
- **Phase 4, guided work** (FR-73-19 to 22): Streamline reviews, self-assessment, the six-chain assessment, saved
  reports (commentary, finalise, copy) and learning modules.
- **Phase 5, private reflections** (FR-73-23 to 28): a new scope `reflections`, a fourth unticked box on the consent
  page, eight reflection kinds that also need AI consent, and **Stop sharing reflections** in Connected apps.
- **Phase 6, files** (FR-73-29 to 31): `export_file` for the plan workbook or a saved report (PDF or Excel) through a
  one-time, 10-minute download link (`GET /api/v1/connector/downloads/{token}`).
- **Phase 7** (FR-73-32 to 35): consent page grouped into *Your plan* and *Private reflections*; the help page shows
  the coverage table from `GET /api/v1/connector/coverage` (never-reachable parts with their reasons) and new
  prompts; Khmer drafts in `docs/km-review-v73.csv`; [UAT_V73.md](UAT_V73.md).

Decisions taken while building: **D-73-04** undo of an added record with no archive uses the app's own removal;
**D-73-05** one `set_today` with the full ordered list replaces `remove_from_today` and `reorder_today`;
**D-73-06** Catch up is the `catch_up` view of `get_insight`, so the tool list stays at 54 (NFR-73-02).

## 72.1.0 — Claude can change everything: edits, start dates, a 12-month timeline, archive and undo (built; awaiting UAT, the Khmer review and sign-off)

Implements [BRD 72.1.0](BRD%20Sprint%202/BRD_VMS_v72.1.md), all phases (1a, 1b, 2, 3, 4),
on the proposed answers to Q-72.1-01 to Q-72.1-07. Migration `V156__plan_start_dates_and_connector_undo.sql` adds
`start_date` to dreams, goals and steps; before and after values, a batch id and `undone_at` to `connector_changes`;
and the `connector_previews` table.

- **Start dates** (FR-72.1-34 to 37): dreams, goals and steps have an optional start date in the API, the forms
  (Dreams, Goals, Steps, the dream edit dialog, the Timeline's add form), the record details and the Excel
  workbook. A start after the target date is refused. The Timeline draws bars from the start date when set.
- **Phase 1, edit** (MCP tools): `add_vision_area`, `update_vision_area`, `add_dream` (asks the clarity questions
  when parts are missing), `update_dream` (also making it the current dream), `update_goal` (`confirm_override`
  for Completed), `update_step`, a wider `update_task`, `set_progress`, `reorder` and `move_item`. Each update
  changes only the fields sent and answers the before and after values.
- **Phase 2, timeline**: `preview_plan_changes` (up to 100 changes; a dry run in a rolled-back transaction lists
  what would be refused and parent-child date warnings), `apply_plan_changes` (all or nothing; refused when the
  preview expired after 30 minutes, was applied, or an item changed since), `shift_dates` and `list_date_problems`.
- **Phase 3, records**: `update_obstacle`, `add_helper`, `update_helper`, `link_helper`, `add_partner`,
  `update_partner`, `draft_message`, `update_message`, `mark_message_sent`, `add_review`, `update_review`,
  `add_progress_note`.
- **Phase 4, archive and undo**: a new scope `plan.archive`, only with `plan.write`, a third unticked box on the
  consent page. `archive_item` shows what else is affected and needs confirmation (20 an hour); `restore_item`.
  `undo_change` and `list_my_changes` in Claude, and **Undo** in Account → Connected apps
  (`POST /api/v1/connector/changes/{id}/undo`): 7 days, refused after a later change, a batch as a whole. Changes
  older than 90 days and old previews are deleted each night.
- **Help page**: what Claude can now do, Undo, and prompts to try, including a 12-month timeline.
- **Under the hood**: the tool list is split into providers (`McpCoreTools`, `McpPlanEditTools`,
  `McpTimelineTools`, `McpRecordTools`, `McpArchiveTools`) under one registry. Every connector write clears the
  person's cached reads at once (`UserCacheEvictor.evictNow`), so reads in the same call and after a rolled-back
  preview are fresh. Decision D-72.1-04: undoing an "added" change needs only `plan.write`.
- **Tests**: `ClaudeConnectorEditFlowTests` (8 flows), `McpRecordMergeTest`, an access sweep entry for the undo
  endpoint; frontend tests for the consent page, Connected apps Undo, the help page, timeline start dates and Khmer
  entries (`khmerV72_1.test.ts`). UAT: [UAT_V72_1.md](UAT_V72_1.md). Khmer review: [km-review-v72-1.csv](km-review-v72-1.csv).

## 72.0.0 — Use VMS in Claude: a custom connector with Sign in with VMS (built; awaiting UAT, the Khmer review and sign-off)

Implements [BRD 72.0.0](BRD%20Sprint%202/BRD_VMS_v72.md), FR-72-01 to FR-72-21, on the
proposed answers to Q-72-02 to Q-72-05. Q-72-01 took the fallback: the OAuth endpoints and the MCP endpoint are
written by hand on Spring Security, because sign-in lives in the React app. Migration `V155__claude_connector.sql`
adds new tables only. VMS makes no AI call for this feature (NFR-72-06).

- **Sign in with VMS** (FR-72-01 to 09):
  - OAuth 2.1 with PKCE `S256` at `/oauth/authorize`, `/oauth/token`, `/oauth/register` (RFC 7591) and
    `/oauth/revoke` (RFC 7009).
  - Metadata at `/.well-known/oauth-authorization-server` (RFC 8414) and `/.well-known/oauth-protected-resource`
    (RFC 9728).
  - Claude registers itself, limited to Claude's redirect addresses.
  - The browser goes to the new `/connect` page. The user signs in the usual way (Google and two-step sign-in
    included) and chooses Allow or Cancel. "Add and change items in my plan" is unticked by default.
  - Access tokens last 15 minutes and work only at `/mcp`. Refresh tokens rotate on every use; a refresh token or
    code used twice ends the connection.
  - Tokens, codes and secrets are kept only as SHA-256 hashes.
  - Disconnect, a password change or reset, an account block and turning on two-step sign-in end every connection.
  - Admins choose Off, Pilot (admins and a pilot list) or Everyone, and can make fixed clients for Team and Enterprise
    owners. The migration starts in Pilot.
- **MCP server** (FR-72-10 to 14): stateless JSON-RPC over HTTP POST at `/mcp` (protocol 2025-06-18).
  - Eight read tools: `get_today`, `list_dreams`, `get_plan`, `find_items`, `list_blocked`, `list_late`, `get_item`
    and `list_helpers_and_partners`.
  - Answers are short: codes, titles, status, dates, progress and a VMS link, at most 50 items.
  - Obstacles never include their conflict or criticism fields, and no private log is read (BR-72-04).
- **Write tools** (FR-72-15 to 19), only with "Add and change items in my plan": `add_goal`, `add_step` (at most 20),
  `add_task`, `update_task` (Blocked needs a reason), `update_step_status`, `add_obstacle` and `add_to_today`.
  - They run through the same services and rules as the app.
  - Nothing deletes or archives.
  - Each change is kept as "via Claude" and listed under Account → Connected apps.
- **Pages**:
  - `/connect`, the consent page.
  - `/connect/claude`, "Use VMS in Claude".
  - Account → Connected apps.
  - Settings → Security access → Claude connector.
  - Khmer drafts are in `km.ts` and `docs/km-review-v72.csv`.
- **Security log** (FR-72-21): connected, disconnected, token reused, client registered, settings changed, and each
  tool call by tool name only.
- **Rate limits** (NFR-72-03):
  - 60 tool calls a minute and 2,000 a day per user.
  - 20 authorize calls and 20 registrations an hour per network.
  - 300 token requests per 15 minutes per app.
- **Setting:** `CONNECTOR_ISSUER`, the backend's public address (added to `render.yaml`).
- **Tests:**
  - `ClaudeConnectorFlowTests`: the whole OAuth path, PKCE, refresh rotation and reuse, revoke, disconnect, password
    change, pilot and Off, every tool, other users' data and private fields, protocol errors.
  - `ConnectPage.test.tsx`, `ConnectedAppsCard.test.tsx` and `khmerV72.test.ts`.
- UAT: [`UAT_V72.md`](UAT_V72.md).

## 71.0.0 — One daily flow, Catch up, the same stuck actions everywhere, safer forms (built; awaiting UAT, the Khmer review and sign-off)

Implements [BRD 71.0.0](BRD%20Sprint%202/BRD_VMS_v71.md), FR-71-01 to FR-71-23. It uses
the proposed answers to Q-71-01 to Q-71-05. No migration, no new endpoint and no AI call (BR-71-04).

- **One daily flow** (FR-71-01 to 05):
  - Today's Daily Log card now does steps 1 and 2: Read (with Mark as read) and Capture a verse. It saves to the same
    records as the Daily Log page.
  - Daily Log is a new Customise Today block. It is still hidden with the wisdom features.
  - Close the day is one sheet in three parts: the daily review, the Daily Log reflection and an optional gratitude
    note (Q-71-05). Each part saves on its own and shows its own state. A part that fails keeps its text and offers
    Try again for that part only.
- **From plan to action** (FR-71-06 to 08): **Put my first task on Today** is the main button on Plan added and on the
  Plan checklist's ready message (Q-71-04). It adds the plan's first open task (earliest due date, then plan order) to
  Focus and opens Today with that task highlighted. When Focus is full, Today asks which item to replace.
- **Catch up** (FR-71-09 to 13): a notice appears at 5 late items, or after 3 days without plan activity with at least
  1 late item (Q-71-02). It sorts the late items one at a time (Done, Do today, Move, Archive, Skip), then shows a
  summary. Not now hides it until tomorrow, on this device (Q-71-03). While it shows, Plan my day becomes a secondary
  button.
- **Stuck actions** (FR-71-14 to 17): on Today, the Tasks board, the Vision Map tree and the record details drawer, a
  blocked task offers Get help, then Break into smaller tasks (a blocked step offers Get help). Get help opens with
  the task or step already chosen.
  - The labels come from one term list, `utils/terms.ts`.
  - `terms.test.ts` fails if one of those screens writes them out by hand.
- **Safer forms** (FR-71-18 to 23):
  - The Dream, Obstacle and Message forms, the Daily Log reflection and Close the day keep unsaved text in
    `sessionStorage`. After a reload they offer Restore what you typed. Drafts are cleared on save, on Discard and on
    sign-out.
  - On a phone, Catch up and Close the day fill the screen with their buttons in a bar at the bottom, and the record
    drawer has a bottom bar. All are at least 44 px tall.
  - A new `SaveState` shows Saving…, Saved or Not saved with Try again.
  - `khmerV71.test.ts` fails when a V71 component uses text with no Khmer entry.
- **Backend:**
  - `GET /api/daily-plan` returns `daysSinceActivity`.
  - Today preferences accept the `DAILY_LOG` block.
  - New accounts have Start on Today on (Q-71-01).
- **Docs:** [`UAT_V71.md`](UAT_V71.md), [`km-review-v71.csv`](km-review-v71.csv), the User Guide's "Today, V71" section.

## 66.0.0 — Personal growth system: fill the gaps, keep everything (built; awaiting UAT, the content review, the Khmer review and sign-off)

Implements [BRD 66.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases (Must, Should, Could), on decision D-66-1: keep every
existing feature and fill only the gaps against the combined personal growth BRD. Migrations `V124` to `V139` are
additive only (BR-66-1); `V139` stores the evening reminder's last-sent day for GS-FR-34. Session action steps and the
18 chain statements are original placeholder wording, pending the content review (Q-66-1, R-66-3).

- **Shared core** (GS-FR-01 to 17): the current dream (one per user; others keep their status), a goal life area and
  "0 of 0 steps", step backup path / switch sign / path in use / planned week with the "Add a backup path" flag; the
  **Daily Log** (Proverbs chapter by date in the user's time zone, WEB text; verse of the day; one action; the top
  dream step suggested from this week's plan; minutes; evening Yes / Partly / No and a lesson; complete days and the
  streak); top-3 scores and **task diligence %**; the fourth-task dialog.
- **Mentoring tools** (GS-FR-18 to 23): **Profile Assessment** (10 × 1–5, Achiever / Pursuer / Drifter, 90-day
  retake), a module **action step** that completes it and unlocks the next, **gaps by goal** with Source needed,
  partner **stages** and the *In talks* status, what they bring, request fields (their loss, my proof, result), and
  **Setbacks & Attempts**.
- **Dream conversion** (GS-FR-24 to 27): the **full chain check** (18 × 1–10, focus chain, 30-day retake; the quick
  check is unchanged), **Chain Plans** with linked inner blockers, **Criticism Log**, **Passion Check**.
- **Wisdom tools** (GS-FR-28, 29): **Verse Library**, **Character Log**, **Relationship Log** (four-step checklist).
- **Reviews and account** (GS-FR-30 to 35): generated weekly summary (engines 0–5, flags, Sunday-only top verse and
  next week's focus), monthly summary, dashboard growth panel with an 8-week chart, guided setup in Build my plan,
  CSV zip and PDF of all records plus the new Excel sheets, morning / evening / Sunday reminders (off by default), and
  the regrouped sidebar (Dashboard, Weekly Review, Monthly Review; four collapsible groups).
- Private logs are owner only; coaches and the AI never read them (GS-NFR-03). Account export and deletion include
  every new table (GS-NFR-07).
- Checks: backend `mvn verify` passes (line 95.0 %, branch 77.3 %); frontend 227 files, 2,179 tests pass; the build
  passes. Docs: `UAT_V66.md`, API, user guide, `km-review-v66.csv` (321 Khmer first drafts).

---

## 58.0.0 — Build my plan, step 3: goals that add up to the dream (built; awaiting the usability tests, UAT, the Khmer review and sign-off)

Implements [BRD 58.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases, with the proposed answers Q-58-2 (rename in the
interface only), Q-58-3 (goal order kept, Should), Q-58-4, Q-58-5 and Q-58-6. **No migration**: the goal order uses the
existing `goals.sort_order` instead of a new `sequence_number` (the method's "delete" step: one order field, already
used by the vision map). Rule levels, AI rules and D-23-3 are unchanged.

- **Goals in view of the dream** (FR-58-01 to 05, 15): a sticky dream strip ("Done when", "By"), the goal count with
  the more-than-five line, "How you'll know it's done" (also on the Goals page, the record drawer and the plan
  assistant), hints and examples, the BRD 56 measure rule on each goal (a hint), a date after the dream's fixed in
  place with Use {date} or Move the dream, and no static prompts; without AI one line and Add a goal focuses Goal.
- **Suggestions you understand** (FR-58-06 to 10, 16, 17): the AI's `reason` is kept in the draft and shown as "Why
  this goal"; description under More; a Stretch chip and a line per Suggest button; **Keep / Kept** as a labelled
  toggle; **Change suggestions** with six explained choices and the count that will change; placeholder cards with
  Cancel (a late answer is ignored); the rating folded and asked once after acting; the question says what its
  answer is for.
- **Goals that add up** (FR-58-11 to 14, 19): numbered goals with Move up / Move down, the order written to
  `sort_order` on add (after the dream's other goals) and used by the plan status; the coverage check (Yes / Not yet,
  a note sent with later goal suggestions, Suggest a goal for this); remove with Undo for 10 seconds, restoring steps
  and place; existing goals with measure, date, status, step count and Add steps; the dream strip as one line on a
  phone.
- Draft JSON: goal `reason`, `goalsCover`, `coverageNote`. Docs: `UAT_V58.md`, `UX_TEST_PLAN_STEP3.md`, user guide,
  API, `km-review-v58.csv`.

---

## 57.0.0 — Build my plan, step 2: Inner blockers (built; awaiting the usability tests, UAT, the Khmer review and sign-off)

Implements [BRD 57.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases, with the proposed answers Q-57-2 (seven steps),
Q-57-3 (one check record), Q-57-5 (a chain blocker is for this dream) and Q-57-6 (a new low chain opens the full
step). **Amends BRD 53** (D-57-1): FR-53-01's stage list gains Inner blockers as step 2, and FR-53-07's panel at the
end of Your dream is withdrawn. No migration, no new endpoint; AI rules, R-05, D-34-11 and D-34-12 are unchanged.

- **A step of its own** (FR-57-01, FR-57-17): Your dream, Inner blockers, Goals, Steps, Tasks, When, Check and add.
  `PlanStages` keeps INNER (it used to fold into DREAM); `?stage=INNER` and old drafts at INNER open step 2. The
  stepper marks it Done (Looked), **Skipped** or To do. The draft gains `innerLookedOn`.
- **Check in place** (FR-57-02 to 06, FR-57-15): the intro, a privacy line before any question, the six statements
  with 1 to 5 each, and **See my result**, saved through the same check endpoint as the Assessment page. Kind display
  titles (e.g. "Holding back in case it fails"), "You rated '{statement}' {score} of 5.", Your other results, and
  "Nothing stands out right now. Good." A failed load or save shows Try again and keeps the ratings.
- **One blocker, one practice** (FR-57-07 to 11): practice templates that name the dream; **This is me** (saved for
  this dream, Edit, Undo) and **Not really**; **Add my own** as a short form (`InnerBlockerForm compact`); **Make it a
  daily habit** with Undo; **For this dream ({n})** and Manage all inner blockers in a new tab.
- **Finish and return** (FR-57-12 to 14, FR-57-16): **Continue to goals** and **Skip for now** in the sticky bottom bar,
  no AI button on this step; the fast path "You looked at this on {date}. Nothing changed?" is decided once when the
  step opens; the Assessment page opened with `?from=build&dreamId=` shows **Back to your plan** after a save; 44 px
  choices on a phone.
- Docs: `UAT_V57.md`, `UX_TEST_PLAN_STEP2.md`, user guide, API, `km-review-v57.csv` (FR-57-18, 19).

---

## 56.0.0 — Build my plan, stage 1: a dream clear enough to plan (built; awaiting the usability tests, UAT, the Khmer review and sign-off)

Implements [BRD 56.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases, with the proposed answers to the open questions: Q-56-2
(Plan anyway counts as Done, labelled "Done (planned anyway)"), Q-56-3 (Use as {part} on for empty and unclear parts),
Q-56-4 (about 20 vague and test words per language), Q-56-5 (Khmer: four Khmer letters count as one word, until the
Khmer reviewer sets it), Q-56-6 (the Dream statement row shows the unclear parts) and Q-56-8 (the server rejects a
restatement with a number the user never gave). R-02's dream items stay Should; AI rules, consent, allowance and D-23-3
are unchanged (BR-56-02, BR-56-04). No migration.

- **One check, two places** (FR-56-03, FR-56-04, FR-56-17): `DreamClarity` checks the four parts by plain rules (no
  AI): What you want (3+ words, not only general words), Why it matters (8+ words), What success looks like (a number,
  a date or a test word), When (after today); empty is Missing. New `GET /dreams/{id}/clarity`. R-02 uses the same
  check and gains `DREAM_VAGUE_TITLE`, `DREAM_SHORT_WHY`, `DREAM_SUCCESS_NOT_MEASURABLE` and `DREAM_DATE_PASSED`
  (Should), each with its hint as the fix; Show me opens that part. The Plan checklist's Dream statement row adds
  `numbers.unclearParts` as its detail.
- **Dream card** (FR-56-01, 02, 05, 06): the area, type and priority line with small menus; five parts edited in
  place, saved when the field is left or on Enter, with Saved and Undo for 10 seconds and Try again on failure; Next,
  Back or a stage click saves a changed field first; one hint and one example per unclear part, linked to the field;
  "{n} of 4 parts clear", announced. The separate edit form, the link to the dream page and the static questions are
  gone (BR-56-05, 06).
- **Questions that fill the dream** (FR-56-07 to 10, 12): Help me make it clearer (up to 3, uses the AI allowance)
  sends the unclear parts, most important first; each question shows under its part, and Use as {part} fills it with
  Undo. The clarify answer can now target `TITLE`, and `clarified-field` saves it. Your notes for the plan (folded)
  edit and remove the kept answers. Without AI, or when the draft's AI requests are used up, each unclear part offers
  the method's question in place. That's enough questions replaces Stop asking and never says "clear enough".
- **A clear finish** (FR-56-11, 13 to 16, 18): Say it in one sentence (`POST /ai/plan/dreams/{id}/restate`) from the
  user's words only, changed only on Use as my dream title; one end line (Next, or Keep improving and Plan anyway,
  kept in the draft as `dreamPlannedAnyway`); Looks good, plan it for a dream already clear; date help ("In 6
  months", "That date has passed.", the short-term hint); the stage mark comes from the same check, also when the
  Dream Coach starts at Goals; on a phone the chips wrap and Plan anyway stays next to Next.
- **Docs** (FR-56-19, 20): `UAT_V56.md`, `UX_TEST_PLAN_STAGE1.md`, the user guide (Build my plan, Your dream), API
  (clarity, clarify parts, restate), `km-review-v56.csv`.
- **Tests:** `DreamClarityTest`, `DreamClarityFlowTests`, `PlanRuleServiceTest` (vague dream), `PlanBuilderV56.test.tsx`;
  `PlanBuilderPhase3`, `PlanBuilderV31Step2` and `PlanBuilderPage` tests moved to the new card.

## 55.0.0 — Today, part two: plan the day, see what is in motion, and keep going (built; awaiting the usability tests, UAT, the Khmer review and sign-off)

Implements [BRD 55.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases, with the proposed answers to the open questions: Q-55-2
(Focus is optional), Q-55-3 (hours a week ÷ 5 working days), Q-55-4 (the week starts on Monday), Q-55-5 (Stuck and
Waiting look 7 days ahead) and Q-55-6 (Start on Today off by default). Status rules, progress, what counts as due, AI
and coach rules and D-23-3 are unchanged (BR-55-02); Focus never changes an item (BR-55-04).

- **Data** (FR-55-14): migration `V123__today_focus_and_preferences.sql` adds `daily_focus` (user, date, kind, item,
  position 0–2; one row per item and day) and, on `app_users`, `today_hidden_blocks` and `start_on_today` (default
  false). Covered by account deletion and the access sweep.
- **API** (FR-55-14): `GET /daily-plan` adds `groups` (Focus, Stuck, Waiting, In progress, Coming up; each item once,
  first match wins), `load`, `week`, `focusPlanned`, `yesterdayFocus` and per-item `details` (hours, start date,
  blocker reason, helpers and asked, obstacle, next action, earliest follow-up and its message, the dream's why, the
  step). `late` and `dueToday` no longer hold Focus, Stuck or Waiting items; `items` is unchanged. New:
  `PUT /daily-plan/{date}/focus` (up to three of the user's own items, else 400 or 404) and
  `GET`/`PUT /today-preferences`.
- **In motion** (FR-55-01 to 05): Stuck (reason, "2 helpers · 1 asked", Get help, Unblock with Undo), Waiting on
  others (next action, "Follow up {date}", Follow up, Still waiting → Move), In progress (folded, start date and %),
  Coming up (folded, Start early with Undo). The summary adds "· {n} stuck" and "· {n} waiting"; Focus items count as
  to do or late.
- **Plan the day** (FR-55-06 to 09): the "Plan your day · 1 minute" invitation with Not today; Plan my day in three
  parts (glance, Pick up to 3 with yesterday's unfinished Focus ticked first, Does it fit?) and Start my day; the
  Focus group with "{n} of {m} done", Change and "Focus done. Anything else is a bonus."; the day's load with Move
  some and Set hours a week; Add to today (title, step with recent steps first, hours, Add to my focus).
- **Make it yours** (FR-55-10 to 13, 15): the why line on Focus rows; This week (Monday to Sunday, done per day and
  closed days, a past day opens its list, no streaks or red); Customise Today (⋯ in the header) with five blocks
  and Start on Today, stored on the server; `/` opens Today once per sign-in when Start on Today is on. On a phone,
  Plan my day is full screen with Next, and Add to today is a bottom sheet with the step search on top.
- **Tests**: `TodayInMotionFlowTests` (groups, details, load, week; focus order, limit, 404, yesterday's focus;
  preferences), the access sweep, `TodayPage.v55.test.tsx`, `StartOnToday.test.tsx`, `todayModel.v55.test.ts`.
- **Docs**: [UAT_V55.md](UAT_V55.md), [UX_TEST_TODAY_2.md](UX_TEST_TODAY_2.md), the user guide (Today, part two),
  [API.md](API.md) and [km-review-v55.csv](km-review-v55.csv) (71 new Khmer strings, drafts awaiting review).

## 54.0.0 — Plan checklist: see what your plan has, what it still needs, and fix it in one tap (built; awaiting the usability tests, UAT, the Khmer review and sign-off)

Implements [BRD 54.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases, with the product owner's answer to Q-54-3 ("Nothing
needed for now" on Resources needed counts towards complete plans, FR-75) and the proposed answers to Q-54-2 (extras
after the core), Q-54-4 (inner blockers as a count), Q-54-5 (no health group) and Q-54-6 (open on the dream that
needs work). What makes the core rows done, `planReady`, inner blocker privacy and D-23-3 are unchanged (BR-54-02).

- **Data** (FR-54-09): migration `V123__plan_checklist_nothing_needed.sql` adds `plan_nothing_needed` (one choice per
  dream and row, with an optional note and the date). An obstacle or partner added later makes the row done and
  clears the choice. Covered by account deletion and the access sweep.
- **API** (FR-54-10, FR-54-02, FR-54-14): plan status rows carry `group`, `state`, `numbers`, `missing` (up to 10 goals
  or steps by name) and the choice. The status also has core and extra counts and `reachedGoals`. `label` and
  `detail` stay one release; DATES is labelled "Dates". New: `GET /plan-status` (the switcher's core counts in one
  request), `PUT`/`DELETE /plan-status/{dreamId}/nothing-needed`, `POST /milestones/{id}/restore`.
- **Page** (FR-54-01 to 08, 11, 12): a header line (switcher, Build my plan with "Draft saved", ⋯ Download PDF).
  "Core plan {n} of 4" with a bar and "Make it stronger {n} of 4". Core plan and Make it stronger groups. Each row has
  a state word, a detail written in the user's language and its own action (Do this next on the first open core row,
  See them on done rows). Show what is missing names the items, opens the record drawer and offers Fix in Build my
  plan (stage and goal). One Ask the assistant button follows the row. Skeleton rows while loading; errors where they
  happen.
- **Progress** (FR-54-13 to 16): "Your core plan is ready." with Go to Today and See the timeline, celebrated once per
  dream. Milestone dates in the user's language, ⋯ → Remove with Undo, and a "Goal reached" suggestion. The PDF is
  named `{dream title}_plan_{date}.pdf`, keeping Khmer letters.
- **Links**: Build my plan opens the goal named by `?goalId=`; the vision map folds to `?fold=goalsOnly|downToSteps`.
- **Docs** (FR-54-18, 19): `UAT_V54.md`, `UX_TEST_PLAN_CHECKLIST.md`, the user guide, API.md and `km-review-v54.csv`
  (46 Khmer drafts).

## 53.0.0 — Build my plan: from dream to a plan you trust (built; awaiting the usability tests, UAT, the Khmer review and sign-off)

Implements [BRD 53.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases, with the proposed answers to Q-53-2 (inner blockers
as a panel on Your dream), Q-53-3 (Approve all only after the last suggestion, with a confirm), Q-53-5 (step date
optional until When) and Q-53-6 (Undo only right after adding). For Q-53-4, the existing plan tree is kept on Check and
add, folded under "See the whole plan"; it is not a new view. Later drafts BRD 57 (D-57-1) and BRD 61 (D-61-1) would
amend the stage list; V53 is built as written. No plan rule, save-gate rule, AI rule, privacy rule or D-23-3 changed.

- **Stages** (FR-53-01 to 06): six stages, Your dream, Goals, Steps, Tasks, When, and Check and add. Old drafts and
  links map in: CLARIFY and INNER → Your dream, HELPERS → Steps, DATES and SCHEDULE → When. There is a stepper with
  marks (Done, To do, or the count to fix) and numbered dots on a phone, and a progress line with the save state.
  **Things to fix** merges the device field checks with the server rule check and has **Show me** to the field.
  Problems show only once their stage is reached.
- **Goals, steps, tasks** (FR-53-07 to 13): suggestions wait with Approve / Edit / Remove and fold once approved.
  **Approve all** has a confirm. Steps and Tasks show one goal at a time with a goal switcher. The short step form
  has **More details**, and helpers and risks can be added under a step. Saved items are folded.
- **When** (FR-53-14, 15): the undated list, a deterministic **Suggest dates** (no AI), date conflicts, the week load
  and the review rhythm on one stage.
- **Saving** (FR-53-17, 18): "Saving… / Saved {time} / Not saved. Try again". A leave guard for browser Back and closing
  the tab. A pending save is flushed when leaving the page. Discard moved to the ⋯ menu and names what it removes.
- **Finish** (FR-53-16, 19): Check and add with summary, Must fix, Worth a look (Accept, Accept all), Advice. Then
  **Plan added** with counts, Undo and next steps (vision map, plan checklist, write to new contacts, Build more).
- **API** (FR-53-20): the draft `stage` takes the six names and still accepts the old ones (`PlanStages`). A server bug
  that refused INNER, DATES and SCHEDULE is fixed. Suggested steps and tasks carry `approved`, which R-07 counts as
  confirmed.
- **Docs** (FR-53-22, 23): `UAT_V53.md`, `UX_TEST_PLAN_BUILDER.md`, the user guide, API.md and `km-review-v53.csv`
  (76 Khmer drafts).

## 52.0.0 — Today: a calm, quick daily page (built; awaiting the usability tests, UAT, the Khmer review and sign-off)

Implements [BRD 52.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases, with the proposed answers to Q-52-2
(Dashboard stays the home page), Q-52-3 (no Focus list; BRD 55), Q-52-4 (Hide for today on the device only) and
Q-52-7 (Close the day in the header from 17:00, no setting). No due rule, status rule, progress formula, AI rule, coach
rule or D-23-3 changed (BR-52-02).

- **Data** (FR-52-22, FR-52-14): migration `V121__today_ux.sql` adds `vision_steps.completed_at` (set when a step
  becomes Completed, cleared when it leaves; not backfilled, R-05) and makes `attitude_checkins.score` optional so a
  note saves on its own. Coach risk signals and AI context skip or say "no score".
- **API** (FR-52-22): `GET /daily-plan` adds `late`, `dueToday`, `doneToday`, `nextDue`, `dailyReviewId`, item
  `progressPercent`, habit `lastSevenDays` and an optional `tz` (the browser's time zone, for Done today). `items`
  stays for the reminder email and older clients.
- **Page order** (FR-52-01 to 05, 12, 16, 20): day summary (sticky on a phone), one Notices block (coach comment,
  weekly review, steps that keep slipping, undated steps; three shown, Hide for today), Your day in Late / Due today /
  Done today, rows with a 44 px tick, the title opening the record drawer, owner only when not you, calm late wording
  ("3 days late", "Late since …"), an empty day with the next due item and Start it early, and a Move dates hint past
  five late items.
- **Acting on a row** (FR-52-06 to 11, 13 to 15): optimistic tick with Undo (10 s, restores status and progress), one
  request per row, errors under the row with Try again, only the changed row updates; ⋯ menu (bottom sheet on a
  phone) with Start, Move to tomorrow / next week / a date (with Undo), I'm blocked (seven kinds, reason required,
  then Get help opens with the kind chosen) and Open details; Help me choose (AI on) in a panel whose picks open the
  drawer; Also today joins follow-ups and Streamline reminders with Done; Check-in words (Low, Flat, Steady, Good,
  Great); habits with a week of dots and Archive behind ⋯ with confirm and Undo.
- **Finishing the day** (FR-52-17 to 19, 21): It is a new day (on return after midnight), Close the day drafted from
  the day (no AI) saved as a Daily review with Edit, and a Tomorrow panel with Move on each row.
- **Docs**: `UAT_V52.md`, `UX_TEST_TODAY.md`, user guide (Today), API (daily plan), `km-review-v52.csv` (65 strings).
- **Tests**: `TodayUxFlowTests`, `TodayUxEntityRulesTest`, `TodayPage.test.tsx` (18 cases); the API contract test
  pins TZ to UTC; e2e Today flows updated.

## 51.0.0 — Saved reports: write, finalise, share and look back with ease (built; awaiting the usability tests, UAT, the Khmer review and sign-off)

Implements [BRD 51.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases, with the proposed answers to Q-51-2 (automatic series
plus **Move to series**), Q-51-3 (the trend uses final reports only), Q-51-4 (file names keep any script) and Q-51-6
(goal notes also offer goals with a new blocker on the goal). No figure, freeze, verification, share-link or coach
rule changed (BR-51-02).

- **Series** (FR-51-01, R-01): migration `V120__report_series.sql` adds `management_reports.series_id`, filled with one
  series per scope. **New report from this** joins its source's series; any other report joins the series on the same
  scope, or starts one. A series is always named after one of its own reports, so ids never clash when a report leaves.
  `GET /reports/saved/series` and `PUT /reports/saved/{id}/series`.
- **Trend** (FR-51-04, NFR-51-03): `GET /reports/saved/series/{seriesId}/trend` reads each final report's frozen figures
  (overall progress, on track / at risk / off track, overdue, blocked); unverified points are marked. A chart with a
  text summary and Show as table, plus a table by period.
- **Reports list** (FR-51-02, FR-51-03): series cards, then **All reports** with five columns (name, period, state,
  shared, last changed) and more under **Columns**; filters by state, scope and Shared. Report responses carry
  `sharing` (open links, their views, coach).
- **Report page** (FR-51-05 to FR-51-07): state line, one main action (**Continue preparing** / **Share or download**)
  and a ⋯ menu (Rename, New report from this, Move to series, Archive/Restore, Delete report in progress); rename in a
  dialog; changing the scope asks before it drops a comparison. The report tabs follow the header.
- **Writing** (FR-51-08 to FR-51-12): a **Commentary** tab; one column in reading order with a prompt per section and a
  count near 2,000 characters; goal notes only for goals off track, at risk, new or changed, or with a new blocker,
  plus **Add a note for another goal**; one **Suggest text** menu (from your plan / with AI) and **Replace with a
  suggestion** (`commentary-draft?every=true`); "Saved hh:mm" or "Not saved." with **Try again**; leaving with unsaved
  words asks first.
- **Finalise check** (FR-51-13): commentary, comparison (when the series has a final report) and preview, each with a
  link; **Finalise anyway** freezes as before.
- **Who can see this** (FR-51-14, FR-51-15): a **Sharing** tab with one sentence on who can see the report, links,
  coach, downloads and their history; the once-only rule is said before a link is made; a report in progress offers
  **Finalise**.
- **Files and messages** (FR-51-16 to FR-51-19): file names keep letters, marks and digits of any script (RM-FR-38
  changed), sent as `filename*=UTF-8''…`; download history in the user's language with the time; a plain verification
  message with **New report from this**; archive and delete say what happens to the series.
- **Phone** (FR-51-20): series cards one per row, one main action and ⋯, Who can see this full screen.
- Docs: `UAT_V51.md`, `UX_TEST_SAVED_REPORTS.md`, the User Guide (Reports), API (series, trend, sharing),
  `km-review-v51.csv` (95 Khmer drafts).

---

## 50.0.0 — Management Report: from "how is my plan?" to a report someone can read (built; awaiting the usability tests, UAT, the Khmer review and sign-off)

Implements [BRD 50.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases, with the proposed answers to Q-50-2, Q-50-3, Q-50-4 and
Q-50-6. No figure, health rule, freeze rule, verification or sharing rule changed; no migration.

- **Executive summary on screen** (FR-50-02): `executiveSummary` on the report responses (live, saved, shared, coach),
  in the reader's language, from the same server code the deck and PDF use (`ExecutiveSummary`). It is never stored in
  a snapshot, so existing final reports still verify.
- **Briefing order** (FR-50-03, FR-50-16): In short → your words → What changed (or "Compare with your last final
  report…" with the chooser) → Needs attention and Goal health → key numbers → This period → Charts → goal table. The
  shared and coach views and the PDF follow the same order.
- **Health in words** (FR-50-04): "1 at risk · 1 off track"; **What do these mean?** explains each health.
- **Charts once** (FR-50-05): Progress by goal and Open tasks by priority are drawn once, under **Charts**, closed by
  default and remembered in this browser (Q-50-6).
- **Dates** (FR-50-06): goal table target dates use the user's date format.
- **Scope line** (FR-50-01): "Reporting on … · … · as of …" with **Change**; extra filters behind **More filters** and
  shown as removable chips.
- **Reports tab and plain states** (FR-50-07, FR-50-08): Saved reports → **Reports**; in progress first with
  **Continue**, then final; Draft shown as **In progress** (stored value unchanged), "figures fixed on {date}",
  **Finalise and fix the figures**; a 30-day note about the rename.
- **Prepare a report** (FR-50-09, FR-50-12): replaces Save as report; makes a report in progress from the current view
  with last time's sections and language and opens a four-step panel (What it covers, Your words, Check, Send); Send
  before Finalise asks to finalise, then downloads.
- **Preview as reader** (FR-50-10): `GET /reports/saved/{id}/preview` shows the reviewer's view with the chosen sections;
  no link is made.
- **One export place** (FR-50-11): the live report has no Export tab; a line points to Prepare a report.
- **Reminder that helps** (FR-50-13): **Prepare this month's report** everywhere (copy of the latest final report, or
  the first report), plus **Not this time** until the next period.
- **Drawer links** (FR-50-14): Needs attention tasks, steps and goals open in the record drawer.
- **Phone** (FR-50-15): tiles two per row, goal table as cards, the four steps full screen.
- Split: `ReportSummary.tsx` into the briefing order and `ReportSummaryParts.tsx`; new `ReportScopeLine`,
  `PrepareReportPanel`, `ReportPreviewDialog`, `utils/prepareReport.ts`.
- Docs: `UAT_V50.md`, `UX_TEST_REPORT.md`, the User Guide (Management Report and Reports), API (executive summary,
  preview), `km-review-v50.csv` (78 Khmer drafts).

---

## 49.0.0 — Vision Map Timeline: see when, spot what's late, fix dates easily (built; awaiting the usability tests, UAT, the Khmer review and sign-off)

Implements [BRD 49.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases, with the proposed answers to Q-49-2, Q-49-3, Q-49-4
and Q-49-6. No business rule or date rule changed; no migration and no backend change.

- **One home:** the Map tab's dream list offers Cards and Table only; a stored Timeline choice falls back to Cards
  with a one-time note and **Open the Timeline**. A dream's **View full timeline** is now **See with other dreams**.
- **Calm toolbar:** ‹ Today ›, Zoom (adds **This month** and **Fit plan**), Calendar / Table, the Tree's quick filters
  (Needs attention, Due this week, Hide completed; Nothing matches with Clear filters), Date problems, Move dates, Fold
  and ⋯ View options (marks, busy band, legend, keys, print). New dream is the Timeline tab's page action.
- **Bars explain themselves:** a tooltip on hover and focus, and the same sentences as the bar's accessible
  description ("End date worked out from its last task", "Runs 4 day(s) past its goal", "2 day(s) late"). Red means
  late only, always with "Late"; the today line is the accent colour with its label.
- **Undated banner** above the chart, with a date field per goal or step saved in place.
- **Date problems:** late items, items ending after their parent, steps out of order; fixes Move to, Extend {parent}
  to and Open; grouped, 20 per group then Show more. Read-only on a shared plan.
- **Move dates mode** with a status bar and Done, kept for the session. Steps and goals can be dragged whole; a confirm
  offers Move all / Move only / Cancel; all or nothing (put back if one is refused), with one Undo.
- **Readable messages:** "Moved {title} to Fri, Dec 20." in the user's language.
- **Drawer:** on the Timeline tab, goals, steps and tasks open in the record drawer; the open rows moved to `rows=`
  (old `open=` row links still work).
- **Remembered view:** per dream in this browser (zoom, quick filters, Calendar / Table, open rows, marks); This month
  first for a dream, Month for the Timeline tab.
- **Phone agenda:** Late, This week, Next week, Later, Undated; dates in words; Show earlier.
- **Keys:** T, + / -, M, F, listed in View options → Keys.
- **Split:** `VisionMapTimeline.tsx` (1,368 lines) into `timeline/` (view, toolbar, row, legend, scale, text, Date
  problems, undated banner, drag and label-width hooks); none over 800 lines. A missing `.sr-only` style was added.
- Docs: `UAT_V49.md`, `UX_TEST_TIMELINE.md`, the User Guide (Timeline), `km-review-v49.csv` (86 Khmer drafts).

---

## 48.0.0 — Getting unstuck: Obstacles, Helpers, Partners and Communication (built; awaiting the usability tests, UAT, the Khmer review and sign-off)

Implements [BRD 48.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases. No business rule changed. Migration
`V119__getting_unstuck_ux.sql` (message `sent_on` and `reply_to_message_id`, helper link `asked_on`,
`follow_up_snoozes`; linked helpers take their partner's name).

- **Story drawer:** an obstacle, helper, partner or message opens on the right with a status line ("You asked Lina on
  9 Dec. Follow up on Fri 13 Dec."), then its helpers, partners, messages, contacts and actions, each a link; Edit
  opens the full form; `?open=&openKind=` in the address. New `GET …/{id}/story` for all four.
- **Short forms:** obstacle (title, kind, where, severity, status; More details; Conflict opens on Resolved); partner
  (7 fields; More about them); message (To, What you are asking for, Why it would help them, with the subject and
  message written from them; Make it stronger with examples, remembered per user). **Get help** is the main button on
  Obstacles; Create obstacle is now **Add without help**.
- **Sending:** Copy message, Open in email (when there is an email and the link is short enough) and **I sent it**
  (Sent, follow-up in 3 days, helper Asked, partner Contacted) with Undo, inline in the drawer and in the toast.
  Change notes say which message and partner moved after a task or a logged contact.
- **Follow-ups due:** a Communication tab listing overdue follow-ups, helpers asked 7+ days ago and Waiting partners
  with no next action; Write follow-up (linked draft), Log contact, Snooze (3 days, 7 days, a date; Undo). The count
  is in the journey header on the four pages and on the Dashboard.
- **One person, one name:** a helper linked to a partner shows the partner's name; Link to a partner on unlinked
  people helpers (`POST /helpers/{id}/partner`).
- **Tables:** at most 6 default columns; a Columns chooser on Helpers; empty states with the next action; cards on
  phones.
- **Plain words:** no requirement codes in user text (a test scans every `tr()` string and the Khmer drafts);
  `ObstaclesPage.tsx` split to 572 lines.
- Docs: `UAT_V48.md`, `UX_TEST_GETTING_UNSTUCK.md`, the User Guide, `API.md`, `km-review-v48.csv` (125 Khmer drafts).

---

## 47.0.0 — Vision Map Tree: a calmer, faster Tree (built; awaiting the usability tests, UAT, the Khmer review and sign-off)

Implements [BRD 47.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases, with the proposed answers to Q-47-2, Q-47-3, Q-47-5 and
Q-47-6. No business rule changed; no migration and no backend change.

- **Toolbar:** sticky; Find in plan (title or code, with match count, Enter / Shift+Enter, Esc restores the folds);
  quick filters Needs attention, Due this week, Hide completed, combined with the page filters; Nothing matches with
  Clear filters; Fold menu (Expand all, Collapse all, Goals only, Down to steps); Select; ? help with the keys and the
  progress legend, open on the first visit only.
- **Rows:** dream summary line (late, blocked, due this week) whose parts show just those; Late and Blocked markers on
  tasks, counts on steps and goals; tick boxes only in Select mode, on hover and on focus (Q-47-2); Saved, or the
  reason and Try again, on the row that changed.
- **Adding:** + Add goal / step / task at the end of each branch and N on a row; paste a list to add many in order;
  the last owner is remembered per dream; a task with no date takes its parents' date or asks for one.
- **Editing:** Edit on a goal, step or task opens its record details drawer (BRD 41) at `?open=&openKind=`, and focus
  returns to the row on close; the drawer gains the goal's rank, moonshot and date scheduling, the step's owner and
  kind of gap, and the task's rank and energy, plus Break into smaller tasks and the What changed prompt when a task
  leaves Blocked. The dream keeps its own form.
- **Layout:** Dream panel beside the Tree at 1200 px and wider (Q-47-5), hidden per dream; phone layout below 600 px
  with one-line rows and the toolbar under Filters and ⋯. Folds, quick filters and Select are remembered per dream.
  New keys: / and Ctrl/⌘+F, \*, -, S, N.
- **Code:** `VisionMapTree.tsx` split into `tree/` (model, mutations, toolbar, selection bar, add rows, row parts,
  drag) so no file is over 800 lines (NFR-47-06); `usePlanRecordDrawer`, `planFields`.
- **Tests:** `treeModel.test.ts`, `VisionMapTree.v47.test.tsx`, `RecordDetail.planFields.test.tsx`,
  `treeWording.test.ts` (no untranslated text in the Tree), updated Tree, flow and Dream page tests.
- **Docs:** [UX_TEST_TREE.md](UX_TEST_TREE.md) (five-user test, both rounds), [UAT_V47.md](UAT_V47.md), user guide,
  `km-review-v47.csv`.
- **Still to do:** round 1 of the usability test on a 46.0.0 build (the baseline); round 2 on this build; UAT; Khmer
  review; named product owner (Q-47-1) and KPI targets (Q-47-4).

## 46.0.0 — Streamline: an easier, faster, clearer review (built; awaiting the usability tests, UAT, the Khmer review and sign-off)

Implements [BRD 46.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases, with the proposed answers to Q-46-2, Q-46-3, Q-46-5 and
Q-46-6. No stage rule changed (BR-46-02).

- **Data (V118):** review status CANCELLED; `streamline_reviews.refused_completions`.
- **Backend:** `GET /api/v1/streamline-reviews/preview` (counts, hours, minutes, open review); `POST …/{id}/cancel`
  (untouched reviews only); the start refusal names the open review (`STREAMLINE_REVIEW_OPEN`, `openReviewId`); one
  server rule for what is left in each stage, giving each stage `handled`, `total`, `required` and `left`, and used by
  stage completion; refused completions counted (not rolled back); Myself saves the user's full name as owner (item,
  bulk and AI batch); cancelled reviews left out of lists, coach lists, the export and the report's started and
  abandoned counts; report `cancelled`, `medianDaysToFinish`, `refusedPerCompleted` (hidden under 5 users).
- **Frontend:** start preview for every start (menus, suggestion cards, AI picks, nudge, monthly link); Continue cards
  and Past reviews; Choose a goal or step; Cancel this review / Stop this review; stage progress and Show what's left;
  refused Done keeps the stage, filters to what is left, puts the reason by the button and focuses the first item;
  compact stage 1 row; save status with row errors and Try again; AI panel and tips collapsed; Skip this stage
  (stage 4 offers it with a suggested reason when nothing can be measured); finish screen; link back to the goal or
  step; phone stage header below 600 px; plain words (FR-46-15). Report card shows the new counts.
- **Tests:** `StreamlineUxFlowTests`, `StreamlineRulesV46Test`, `StreamlineReviewPageV46.test.tsx`, updated list,
  review, stage, report and API contract tests; `e2e/streamline.e2e.ts` follows the preview and adds a 360 px check.
- **Docs:** [UX_TEST_STREAMLINE.md](UX_TEST_STREAMLINE.md) (five-user test, both rounds), V46 cases in
  [UAT_STREAMLINE.md](UAT_STREAMLINE.md), user guide, API, `km-review-v46.csv`.
- **Still to do:** round 1 of the usability test must be run on a 45.0.0 build (the baseline, BR-46-03); round 2 on
  this build; UAT; Khmer review; named product owner (Q-46-1) and KPI targets (Q-46-4).

## 45.0.0 — Streamline: prove the impact, follow the method more closely (built; awaiting UAT, the Khmer review and sign-off)

Implements [BRD 45.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), with the proposed answers to Q-45-2, Q-45-3, Q-45-5 and Q-45-6.

- **Data (V117):** review `origin` and `origin_rule`; item `owner_unnamed`; `streamline_review_results` (90-day
  snapshot per completed review); permission `VIEW_STREAMLINE_REPORT` (ADMIN).
- **Backend:** origin recorded on start; `StreamlineResults` and the daily `StreamlineResultJob`;
  `GET /api/v1/streamline-results`, `GET /api/v1/coach/participants/{id}/streamline-results`,
  `GET /api/v1/admin/streamline-report` (counts only, groups under 5 users hidden); `ownerUnnamed` on item and bulk
  updates and in batch undo; summary `addBackHint` (fewer than 1 in 10 brought back) replaces `nothingBroughtBack`;
  **removed** `POST /api/task-repeat-rules` (repeat rules come only from stage 5). Excel: Started From, Owner Unnamed,
  Result at 90 Days.
- **Frontend:** every Streamline entry point passes its origin; **Your Streamline results** card (also on the coach's
  participant page); **Streamline report** card for permission holders; stage 1 "Person's name", "This is a role, not
  a person" and the **Unnamed owner** marker; Unnamed items listed with Not sure in stage 2; AI draft cards warn
  "Name needed"; the add-back hint reworded with counts.
- **Docs:** BRD 45 build notes, [`UAT_STREAMLINE.md`](UAT_STREAMLINE.md) (one script for V27, V30, V32 and V45),
  `km-review-v45.csv`, user guide, API.

## 44.0.0 — Convert to next action: checklists, undo, contact log, close the loop (built; awaiting deploy, UAT and the Khmer review)

**44.0.1:** the six remaining gaps closed: **Actions (n)** history on obstacles, partners and messages; dashboard
Insights rows with Convert, Create follow-up and Log contact; the `follow_up_events` audit trail (V116) of conversions,
undos and resolve answers; **From** in the task edit form; due dates read from agreed points; **Next actions** on the
coach's participant page.

Implements [BRD 44.0.0](BRD%20Sprint%202/BRD_VMS_v70.md): the gap check of the product owner's V44 draft and every Partial or
Missing item.

- **Data (V115):** `task_checklist_items`, `contact_logs`, `contact_points`, `partners.last_contact_on`,
  `follow_up_actions.previous_status`; follow-up source `CONTACT_POINT`.
- **Backend:** `TaskChecklistService` (`/api/v1/tasks/{id}/checklist`, `/api/v1/tasks/checklist-counts`);
  `FollowUpRequest.checklist` ("Task with steps"); `FollowUpUndoService` (`DELETE /api/v1/follow-ups/{id}`);
  `ContactLogService` (`/api/v1/contact-logs`); resolving an obstacle releases its Blocked task when no other open
  obstacle remains; dashboard counts of obstacles and partners with no next action.
- **Frontend:** rule-based suggestions by obstacle type and partner stage; **Task with steps**; Undo flag; Checklist in
  the record detail and "2/3" on board cards; "No next action" flags, filter, dashboard caption and links; Log contact
  and the contact timeline on the partner page; the "Is it resolved?" prompt (Yes with root cause / Not yet / Add next
  action) and the "Log how the contact went?" prompt; "From obstacle: …" in Next up.
- **Docs:** BRD 44.0.1, `UAT_V44.md`, `km-review-v44.csv` (76 drafts), user guide, API.

## 43.0.0 — 100 popular fonts in Appearance (built; awaiting deploy, UAT and the Khmer review)

Implements [BRD 43.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all four phases.

- **Catalogue:** `design/fontCatalog.ts` lists 100 open-licensed Google Fonts in five categories (45 sans serif,
  20 serif, 15 display, 10 handwriting, 10 monospace); 93 new `@fontsource` / `@fontsource-variable` packages.
  `fontLoaders.ts` holds one lazy loader per font (variable package, or the Latin 400 to 700 files only).
- **Readability:** Display and Handwriting fonts style headings only (`--font-heading`, MUI h1 to h4); body text keeps
  the system stack (or Tracker's Inter). Every stack ends with Noto Sans Khmer and the system faces.
- **Picker:** search, category chips, the selected font first, arrow-key movement, and previews that load only when
  a card scrolls into view (Appearance no longer loads every font up front). The quick menu keeps the original eight
  plus the current font and a "More fonts…" link.
- **Backend:** `FontFamily` enum gains the 93 values; no migration (longest name 18 characters, column VARCHAR(20)).
- **Docs:** `UAT_V43.md`, `km-review-v43.csv` (14 drafts), user guide.

## 42.0.0 — Follow-up actions (built; awaiting deploy, UAT and the Khmer review)

Implements [BRD 42.0.2](BRD%20Sprint%202/BRD_VMS_v70.md), all five phases.

- **Data:** V114 adds the current-action columns to `obstacles` and the `follow_up_actions` table (every action ever
  made, with its source), and copies every existing helper, partner and message action into it. Account deletion
  erases the new table.
- **Backend:** `FollowUpService`, `FollowUpRecorder` (at most 10 per source), `GET` and `POST /api/v1/follow-ups`;
  `PlanActionService.createForObstacle` (default place from the obstacle's step; Open → In Progress);
  `PlanActionSync` follows obstacles too (In progress → In Progress; Completed resolves nothing). Helper, partner and
  message actions allow the next one once the current one is done (one open at a time). `ObstacleResponse.action`.
  Excel Tasks and Steps sheets gain a read-only Source column.
- **Frontend:** obstacles get **Add next action as a task / step** and a Next action column; Add task / Add step come
  back on helpers, partners and messages once their action is done; message actions default to the follow-up date;
  Get help step 4 adds "Add a follow-up task on {date}" (ticked); **Created from** in the record detail; source icons
  on Tasks board cards and list rows; a **Follow-ups only** filter on Tasks; **Follow-ups due** on Today; a flag
  asking whether the obstacle is resolved when its action is completed.
- **Docs:** `UAT_V42.md`, `km-review-v42.csv` (19 drafts), user guide, API.

## 41.0.0 — Tracker interface style and record detail (built; awaiting deploy, UAT and the Khmer review)

Implements [BRD 41.0.1](BRD%20Sprint%202/BRD_VMS_v70.md), all seven phases.

- **Tracker style:** a fourth interface style (`tracker`, wire value `TRACKER`). Tokens in `design/tokens.ts`
  (`styleTokens.tracker`, `trackerNeutrals`, `trackerLozenges`, `TRACKER_SANS_STACK`, `TRACKER_MONO_STACK`); the
  `--style-*`, `--lz-*` and Tracker neutral blocks in global.css are generated from them. Surface-contrast elevation,
  3px lozenges, 8px cards, 4px controls and buttons, subtle grey secondary buttons, sunken board columns and table
  heads, breadcrumbs and a 2px navigation bar. Tracker's neutrals apply only with the Neutral tone and without High
  contrast. Inter-first font stack with System default (TF-01 to TF-08); 14px / 20px body; smoothing in Tracker only.
- **All styles:** selection is the accent tint and keyboard focus a separate 2px ring (D-41-8); new state tokens
  (`--style-selected-*`, `--style-hover-bg`, `--style-pressed-bg`, `--style-focus-ring-offset`) fill every style.
  `theme.ts` no longer checks the style by name for heading tracking, focus offset or the dialog scrim.
- **Components:** `Lozenge`, `RecordCode`, `OwnerInitials`; `StatusBadge` draws a lozenge when the style asks for it;
  Tasks board cards follow §4.3 (title, step and due date, then code, priority and owner); bold lozenge column heads in
  Tracker; the Appearance picker shows four styles with the Tracker density and font hints.
- **Record detail (§5.1):** `RecordDetail` for tasks, steps and goals, as a drawer (`?open=<id>`) from the Tasks,
  Goals and Steps pages and as a page at `/tasks/:id`, `/steps/:id`, `/goals/:id`. Click-to-edit text fields, a status
  button that runs rules 6, 8 and 11, the Details panel, child records, activity tabs, obstacles, partners and
  messages, created and updated dates. Backend: `GET /api/v1/tasks/{id}/activity`.
- **Flags and banners (§5.3):** toasts are flags (bottom-left, close button, 6 seconds, persistent with an action, a
  status icon); a `BannerProvider` with one system banner at a time, first used for the offline notice.
- **Keyboard (§5.4):** `j` / `k`, `Enter` / `o`, `x` on tables and the Tasks board; listed in Shortcut help.
- **Data:** V113 documents the `TRACKER` value on `app_users.interface_style` (comment only).
- **Docs:** `UAT_V41.md`, `km-review-v41.csv` (65 drafts), user guide, API.

## 40.0.0 — Get help assistant: accurate AI suggestions in every step (built; awaiting deploy, UAT, the evaluation run and the Khmer review)

Implements [BRD 40.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases.

- **Backend:** `GetHelpAssistantService` and `POST /api/v1/ai/get-help` with modes `DESCRIBE`, `MATCH`,
  `REQUEST_MESSAGE`, `REQUEST_TASK`, `FOLLOW_UP` and the rule-only `CHECK`; `POST /api/v1/ai/get-help/outcomes`;
  `GET /api/admin/ai/get-help-accuracy`. Feature key `GET_HELP_AI`, page switch `GET_HELP`. V112 adds
  `get_help_ai_events` (counts only, anonymised on account deletion).
- **Accuracy:** `GetHelpRules` (GA-R-01 to GA-R-10) checks every answer: own ids only, valid values, dates in range,
  no invented names, numbers, dates or links (asked once more, then flagged), one sized request, benefit and outcome,
  respectful tone and length, greeting by name with no email or phone, and a complete request at the end. Vague input
  gets questions; crisis wording gets the safety reply; wrong-language answers are asked once more; 4 calls per mode,
  per obstacle, per day.
- **Frontend:** the Get help dialog gets **Suggest**, **Rank with AI**, **Ideas for a new helper**, **Suggest a
  message** (replacing Draft with AI), **Suggest a task**, **Suggest a date** and **Check my request**, each as a card
  with Use, Edit and Dismiss. With AI off nothing changes. Admin AI page: **Get help assistant accuracy** card and a
  **Get help assistant** page switch.
- **Evaluation:** `get-help-eval` (60 cases: 40 English, 20 Khmer), `GetHelpEvalSetTests` in CI and
  `GetHelpEvalRunTests` for the release targets (needs `GET_HELP_EVAL_ANTHROPIC_KEY`; not run yet).
- Khmer strings added; review file `docs/km-review-v40.csv`.

## 39.0.0 — Get help: one guided flow from obstacle to follow-up (built; awaiting deploy, UAT and the Khmer review)

Implements [BRD 39.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases. Frontend only: no migration, endpoint or permission
change; it uses the existing obstacle, helper, partner and message APIs.

- New **Get help** dialog (`components/obstacles/GetHelpDialog.tsx`) in four steps: what is blocking you (title, type
  with a plain hint, step and optional task, severity); who or what can help (Match my helpers, then partners without a
  helper, or a new helper in one line; saving creates or updates the obstacle with the helpers at To ask, at most 10);
  ask for help (a message from the template, editable, Draft with AI when AI is on; or a task to use a resource via the
  V38.9 helper action; one helper at a time, each can be skipped); when will you follow up (default today + 3 days,
  Draft or Sent). Sent marks the helper Asked and moves a To contact partner to Contacted (Q-39-4). A summary links
  every record; closing part-way keeps what was saved and says so in a toast.
- Opened from the Obstacles header (**Get help**, now the primary button), from an open obstacle's actions (starts at
  step 2), and from a Blocked task's card and actions on the Tasks page (filled from the task).
- `partnerApi.updatePartnerStatus` (PATCH `/partners/{id}/status`, already on the server) and
  `utils/obstacleRequest.ts` (a saved obstacle as a full update request).
- Tests: `GetHelpDialog.test.tsx` (10), entry points in `ObstaclesPage.test.tsx` and `TasksBoardPage.test.tsx`.
- Docs: user guide "When you're stuck: Get help (V39)"; its Helpers page paragraph now describes the V38 filter card.
- Khmer entries for every new string (review pending).

## 38.1.0 — One Helpers page (built; awaiting deploy and the Khmer review)

Implements [BRD 38.1.0](BRD%20Sprint%202/BRD_VMS_v70.md), both phases. Frontend only: no migration, API or permission change.

- The sidebar's Helpers group of nine category links is gone. One **Helpers** link sits in Do, after Obstacles; a
  participant sees 21 links instead of 29.
- `/helpers` shows every helper. A filter row, **All** and the nine categories with their counts (from
  `/api/v1/helpers/summary`), narrows the list and is kept in the address as `?category=`. Under All each card shows its
  category. **Add helper** starts in the chosen category.
- The V38.0 addresses `/helpers/{category}` open the page with that category chosen.
- Docs: `UAT_V38.md` rows OHC-05 and OHC-06, user guide "The Helpers page", BRD 38 Q-38-1 answered,
  `km-review-v38.1.csv` (2 drafts).

---

## 38.0.0 — Obstacle helpers (built; awaiting deploy, UAT and the Khmer review)

Implements [BRD 38.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all five phases. An obstacle connects to up to ten helpers, people or
resources, each in one of nine categories that match the obstacle types. The single Required Partner is replaced.

**Backend.**
- Migration `V105__obstacle_helpers.sql`: `helpers` and `obstacle_helpers` tables. Every existing required partner becomes
  a person helper linked to that partner, and every obstacle–partner pairing becomes a link (Asked if the partner was
  already contacted). `obstacles.required_partner_id` is kept, unused, until a later BRD drops it.
- `/api/v1/helpers`: list (by category, paged), summary per category, get with linked obstacles, create (optionally also
  as a new partner), update, archive, restore, delete permanently.
- Obstacle requests and responses carry `helpers` (help status and note per helper) instead of `requiredPartnerId`.
  Leaving `helpers` out keeps the links; at most 10; a helper once; an archived helper can't be newly added.
- `/api/v1/obstacles/helper-matches` (Match my helpers). The AI Plan Builder puts a risk's partner on the obstacle as a
  helper. The page assistant is told how many helpers an obstacle has, never their names.
- One list of "Who could help" labels (`HelperCategories`) for reports and AI help; Partner and System now have labels.
- Coaches see a participant's helpers with counts, read-only. Helpers are in the account export and deleted with the
  account. Excel export and import have Helpers and Obstacle Helpers sheets, with dropdowns.

**Frontend.**
- The obstacle form's Required Partner becomes a **Helpers** picker (`ObstacleHelperPicker`): the obstacle's own category
  first, other helpers still allowed, a status and note per helper, **Add a new helper** inline, **Write a message** for a
  helper who is a partner.
- **Match my helpers** replaces Match my partners, and offers fitting partners who are not helpers yet.
- A **Helpers** sidebar group after Do with nine category pages (`HelpersPage` at `/helpers/{category}`).
- The obstacle list has a Helpers column and "Who could help" for every type; the board cards show both.
- The coach's participant page has a Helpers card. 63 Khmer drafts.

**Docs.** `UAT_V38.md`, `km-review-v38.csv`, user guide section "Getting help with obstacles (V38)", CLAUDE.md data model.

---

## 37.0.0 — A shorter sidebar (built; awaiting deploy, UAT and the Khmer review)

Implements [BRD 37.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases. Navigation only: no route, API, permission or data
change. The product owner reviewed a clickable mock before the BRD.

**Frontend.**
- The sidebar has five groups by activity, Home, Plan, Do, Review and Know yourself, then Admin (shown only with a
  permission). A participant sees 20 links instead of 29.
- Group headings fold. The current page's group is always open; the others are remembered on that device.
  The collapsed icon rail still shows every icon.
- Timeline, Management Report and Saved reports are tabs on the Vision Map (`VisionMapTabs`), on all four pages and
  a saved report. The tab bar is left off printed pages.
- The account menu at the foot of the sidebar holds Account, Security, Appearance, Import / Export and Issue Reports,
  then Log out.
- **Ask the coach** at the top of the sidebar opens the Dream Coach. The floating launcher is unchanged (Q-37-4).
- The header title and the command palette read one list of every destination, so moved pages are still found.
- 5 Khmer drafts (`docs/km-review-v37.csv`).

**Docs.** `UAT_V37.md` and the user guide section "Finding your way (V37)".

---

## 36.0.0 — Gaps and inner blockers, kept apart (built; awaiting deploy, UAT and the Khmer review)

Implements [BRD 36.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases. No migration. The product owner reviewed a clickable
mock before the BRD.

**Backend.**
- `POST /api/v1/self-assessment-items/{id}/move-to-inner-blocker`: a not archived six-chain weakness becomes an inner
  blocker and is archived, in one transaction. Cover records are kept; the ten-active limit applies (409 leaves the
  item as it was).

**Frontend.**
- Strengths and Gaps no longer suggests weaknesses from the six-chain check. Work Style suggestions stay. When the
  check has a score of 2 or lower, one line says to add it as an inner blocker.
- **Move to inner blockers** on six-chain weaknesses opens the inner blocker form filled in (description, evidence as
  How it shows up, the matching chain, the dream); the practice is left for the participant to write.
- The rule "A gap is something someone or something can cover. An inner blocker is something you change by
  practising." on Strengths and Gaps and on My inner blockers, each linking to the other.
- 15 Khmer drafts (`docs/km-review-v36.csv`).

**Docs.** `UAT_V36.md`, the user guide section and the API line.

**Follow-up.** The links to inner blockers from Strengths and Gaps open the Assessment page scrolled to My inner
blockers (`/assessment#my-inner-blockers`), as D-36-2 asks.

---

## 35.0.0 — Plan checklist and Build my plan, joined up (built; awaiting deploy, UAT and the Khmer review)

Implements [BRD 35.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all three phases. No migration.

**Backend.**
- `GET /api/plan-status/{dreamId}` gains the `INNER` stage after `STRENGTHS`: done when an active, not archived inner
  blocker is linked to the dream or to all dreams. A count only; never part of `planReady` or the complete plans count.

**Frontend.**
- The sidebar Plan page is now **Plan checklist** (route `/plan` unchanged), with the line "Build my plan builds it.
  The plan checklist checks it." here and on the builder's Clarify stage.
- Plan checklist: **Build my plan** / **Continue Build my plan** with the draft's saved date.
- **Do this next** opens Build my plan at the matching stage (`?stage=`), with an "or open the … page" link to the
  older page. Strengths and gaps still opens the Strengths page.
- Build my plan accepts `?stage=` (`CLARIFY`, `INNER`, `GOALS`, `STEPS`, `DATES`) without changing the draft.
- **See your plan checklist** after Save my plan; a **Plan checklist** link beside Build my plan on the dream page.
- 12 Khmer drafts (`docs/km-review-v35.csv`).

**Docs.** `UAT_V35.md`, the user guide section and the plan status API line.

---

## 34.0.0 — My inner blockers (built; awaiting deploy, UAT and the Khmer review)

Implements [BRD 34.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), all five phases. Migration **V104**.

**Backend.**
- New `inner_blockers` and `inner_blocker_checkins` tables, with `InnerBlocker`, `InnerBlockerCheckin`,
  `InnerBlockerService` and `InnerBlockerCheckinService`.
- `/api/v1/inner-blockers`: paged list (status, archived, dream plus all dreams, habit streak by `date`), add, edit,
  status (resolve or reopen), archive with `stopHabit`, restore, and make it a daily habit. At most 10 active (409).
- `/api/v1/reviews/{reviewId}/inner-blocker-checkins`: the weekly "Did the practice help?" answers (weekly reviews
  only). A blocker shows its last four answers and `practiceNotHelping` after two No answers in a row.
- The coach participant detail gains `innerBlockers` (only when journals are shared). The account export gains
  `innerBlockers` and `innerBlockerCheckins`. Account deletion removes both tables.
- No AI service reads inner blockers. A test checks this.

**Frontend.**
- A shared `InnerBlockerForm`, `InnerBlockerCard` and `InnerBlockerList` (`components/inner-blockers`).
- Build my plan → Inner blockers: **Add as my blocker** on each named chain, and **Your inner blockers** with
  **Add your own blocker**, linked to the dream.
- Assessment page: **My inner blockers**, with Active / No longer holds me back / Archived filters.
- **Make it a daily habit**, and the "Also stop the habit?" choice on resolve or archive.
- Reviews page: a **My inner blockers** check-in on weekly reviews.
- Check and add: "Inner blockers for this dream: n". Coach participant page: read-only blockers under Journals.
- 59 Khmer drafts (`docs/km-review-v34.csv`).

**Docs.** `UAT_V34.md`, the API, data model and user guide sections for V34.

---

## 33.0.0 — One standard for every REST controller (phases 1 to 4 of 6 built)

### Phase 4: account, sign-in, admin and coaching on /api/v1

**Backend.**
- Every controller now answers on `/api/v1/...`, except `/api/health`. The old paths are forwarded.
- "Verify it's you" codes are read once per request. Handlers are marked `@RequiresStepUp`, and services call
  `requireFromRequest`; the 23 header parameters are gone.
- Every admin and coach handler carries `@PreAuthorize` with the exact permission.
- The sign-in, cohort join and admin user actions moved into services.
- The admin user list and security log have a nested page; the failed request log is a page.
- A path id of 0 or below is refused with 400 before any lookup, where it was a 404.

**Frontend.** The Users page, the role editor and the security log read the nested page.

### Phase 3: AI, Streamline, reports, sharing and files on /api/v1

**Backend.**
- The AI, Streamline, report, sharing, Excel and learning module controllers answer on `/api/v1/...`. Their old paths
  are forwarded.
- Three controllers that served several roots are split, with the same URLs.
- The Dream Coach stream's error handling moved to `StreamingResponder`. An AI failure part way through is still sent
  as an `error` event.
- File downloads declare their type.
- The report rate limits and choices moved to `ReportActionsService`; the Excel import limit and the shared plan limit
  moved into their services.
- Saved reports are paged.
- The coach AI summaries and crisis alerts carry `@PreAuthorize`.

**Frontend.** The Reports page reads every page of saved reports, so nothing changes on screen.

### Phase 2: plan core, rhythm and journals on /api/v1

**Backend.**
- The 32 plan core, rhythm and journal controllers answer on `/api/v1/...`. Their old `/api/...` paths are forwarded,
  with `Deprecation: true`.
- Every handler answers a `ResponseEntity`: 201 with `Location` on a create, 204 when there is no body. Path ids must
  be positive. Every endpoint is documented in OpenAPI.
- Five controllers that served several roots are split, with the same URLs.
- Paged with `PagedResponse`, with checked sorts and at most 200 to a page: tasks, progress logs, reviews, obstacles,
  fear entries, gratitude entries, attitude check-ins, a task's history, partners and communication messages.
- `has-linked-partner` answers `{ "linked": true|false }`.

**Frontend.** Screens that need a whole list read every page with `fetchAllPages`, so nothing changes on screen.
Attitude check-ins read the newest 30, as before. The `Page` type has `page` (was `number`) and `sort`.

### Phase 1: foundation

No path, status code or screen changes yet. Every controller still answers on `/api/...`.

**Backend.**
- `ApiPaths.V1` (`/api/v1`). `LegacyApiPathFilter` runs before Spring Security and forwards an old `/api/...`
  path to `/api/v1/...` once a version 1 endpoint exists for it, with `Deprecation: true` and, when
  `API_LEGACY_SUNSET` is set, `Sunset`.
- Every error is now an RFC 9457 problem (`application/problem+json`) with `reference`, plus `code`, `triesLeft`,
  `action` and `errors` when they apply. For version 1 it still carries `message`, `error` and `path`.
  `ErrorResponse` is gone.
- `PagedResponse<T>`, `Pageables.whitelist` (an unknown sort answers 400), and `max-page-size` 200.
- `ApiResponses.created` (201 with `Location`).
- `@EnableMethodSecurity` with `Authorities` constants.
- `StepUpContext`, its interceptor and `@RequiresStepUp`.
- OpenAPI: common problem answers on every operation, no token on public paths, and the `X-Step-Up` header on
  marked endpoints.
- `ControllerRulesTest` enforces the standard with ratchet lists. `docs/CONTROLLER_AUDIT_V33.md` lists all 416
  endpoints.

**Frontend.** Errors read `detail` first, then `message`.

---

## 32.0.0 — Streamline AI: faster, easier, more automatic (built; awaiting deploy, UAT and the Khmer review)

### Phase 5: coach check and documents

A coach's read-only review shows none of the V32 controls, and every V32 review endpoint answers 404 to a coach.
`docs/UAT_V32.md`, the user guide section "Faster Streamline AI (V32)" and `docs/km-review-v32.csv` are complete.

### Phase 4: reminders, the cycle-time rule, the weekly nudge, saved dismissals

**Backend.** Migration **V102**. "Remind me" items keep how often they remind (`remindCadence`, `remindDay` on the
item update; weekly on Monday by default). Due reminders appear in the daily plan (`streamlineReminders`) and in the
reminder email. A new candidate rule, `CYCLE_TIME_DOUBLED`, flags a step whose median cycle time over the last 90 days
is at least twice the 90 days before (3+ tasks with a start time in each window). While the weekly review is due, one
Streamline nudge a week (the same goal or step at most once in 30 days) shows on the Dashboard (`streamline.nudge`) and
in the reminder email. It can be switched off with `streamlineNudges` in the reminder settings.
`POST`/`GET /api/streamline-reviews/candidate-dismissals` save dismissals for 90 days, per rule, and the candidate list
leaves them out.

**Frontend.** Stage 5 shows how often and on which day for "Remind me", with a "Reminds you every Monday" chip. The
Today page has a Reminders card. The Dashboard's Streamline card shows "This week's suggestion". Account settings has
the weekly Streamline suggestion switch. "Not now" is saved on the server, and old browser dismissals move there once.

### Phase 3: Draft all stages

**Backend.** Migration **V101** adds `streamline_suggestion_sets.drafted_at_stage`.
`POST /api/streamline-reviews/{id}/draft-all` asks the AI once (`STREAMLINE_DRAFT_ALL`) for the current stage and
every later stage not yet finished, checks each stage's drafts like a single stage's, and saves them as that stage's
suggestions. It needs at least US$0.50 left in the month's AI budget. `GET …/drafts` lists the saved drafts, marking
stages not yet reached as previews, and says whether Draft all stages can run. Fix to phase 1: the fingerprint covers
all the review's items, so a delete no longer drops the stage's other saved cards.

**Frontend.** **Draft all stages** next to Suggest again (not on stage 5), disabled with the reason when the budget
has no room. **Drafts for later stages** shows each later stage's drafts read-only until the user reaches it. Cards
drafted before the earlier stages were finished say so.

### Phase 2: batch apply and undo

**Backend.** Migration **V100** adds `streamline_apply_batches` and `streamline_apply_batch_entries`.
`POST /api/streamline-reviews/{id}/apply-batch` applies up to 50 actions (UPDATE, DELETE, MERGE, SIMPLIFY, REPEAT)
one after another through the normal review actions, each in its own transaction, recording what it is about to
change. It stops at the first failure. `POST …/batches/{batchId}/undo` reverses a batch in reverse order while its
stage is current and for 24 hours, leaving alone any item changed since. `GET …/batches` lists the stage's latest
batches.

**Frontend.** Apply selected and Apply all send one batch, then offer **Undo**. A **Recent changes** list on the stage
shows each batch with Undo while it is possible. Several lever suggestions for one item add up instead of
overwriting each other.

### Phase 1: saved suggestions and the Streamline model

**Backend.** Migration **V99** adds `streamline_suggestion_sets` and `ai_settings.streamline_model`. The last checked
suggestions for each review and stage are saved with a fingerprint of the stage and the review's active items.
`GET /api/streamline-reviews/{id}/stages/{stage}/suggestions` returns them (with `savedAt`) while they still fit, or
`204`; it uses no AI. Cards already acted on, or whose item is gone, are left out one by one.
`POST …/suggestions/dismiss` removes a dismissed card. Saved sets are deleted when the review is completed or
abandoned, and with the account. `PUT /api/admin/ai-settings` takes `streamlineModel` (left out keeps it, blank
clears it). When it is set, it is used for `STREAMLINE_SUGGEST` and `STREAMLINE_PICK`.

**Frontend.** The suggestions panel shows saved cards at once with "Suggested on <date>". Auto-suggest asks the AI
only when nothing saved still fits. Saved cards stay usable without AI, with the reason new ones are missing.
Dismissing a card also removes it from the saved set. The AI settings page has **Model for Streamline suggestions**.
Khmer drafts are in `km-review-v32.csv`.

## 31.0.0 — Dream Coach: v2 step 1, owner roles, coach indicator, language retry (built; awaiting deploy, UAT and the Khmer review)

**Backend.** Migration **V98** adds `ai_settings.owner_roles`; `PUT /api/admin/ai-settings` takes `ownerRoles` (left out
keeps it, blank removes it). The owner check (`OwnerRoleCheck`) accepts these roles as whole words; names and titles
are still removed. `GET /api/coach/participants/{id}` adds `guidePlans` (dream id, finished at). Plan-building AI
answers in the wrong language are retried once with a firmer instruction.

**Frontend.** AI settings: "Extra owner roles". Coach participant page: "Planned with the Dream Coach on …" beside each
dream planned with the guide. 3 more Khmer drafts.

## 31.0.0 — Dream Coach: v1 step 3, schedule, review rhythm and plan tree (built; awaiting deploy, UAT and the Khmer review)

**Backend.** Migration **V97** `dream_review_rhythms` (one per dream: daily, weekly day, monthly day 1–28, quarterly;
removed with the account). `GET`/`PUT /api/dreams/{id}/review-rhythm` (204 when none) and `GET /api/reviews/due`: a
review is due from the start of its period until one of that kind is written for the dream; archived dreams make
nothing due. The draft's `reviewRhythm` is saved by Save my plan. The daily reminder adds `A weekly review of "…" is
due.` lines. Plan-building AI features get the Dream Coach rules in their system prompt.

**Frontend.** New stage **Schedule and review** between Dates and Check and add: hours a week and Spread the dates
(moved here), a month-by-month count of new work, and the review rhythm (starts from the saved one or the suggestion
for the plan's length; "Use the suggested rhythm"). Check and add opens with the plan tree: dream, goals, steps with
gap, helper and risk, tasks with owner and status, and the rhythm. The Reviews page shows "Reviews due" with "Start
this review". 23 more Khmer drafts.

The shared answer envelope of BRD §4.1 is not built (Q-31-7), so DCM-08 is still unmeasured.

## 31.0.0 — Dream Coach: v1 step 2, inner blockers, merged helpers and a Dates stage (built; awaiting deploy, UAT and the Khmer review)

**Backend.** The draft gains `innerBlockers` (READY or SKIPPED). Rule R-05 adds a SHOULD line `INNER_SKIPPED` when the
stage was skipped or not visited. Date conflicts carry a second fix, `altFixAction` / `altFixValue`:
`MOVE_PARENT_DATE` when the parent goal or step is new in the draft, `MOVE_DREAM_DATE` when the dream's date follows
its goals (never for a fixed deadline). Helper and risk fixes now point to Steps. No migration.

**Frontend.** Build my plan's stages: Clarify, **Inner blockers**, Goals, **Steps, gaps and helpers**, Tasks,
**Dates**, Check and add. Inner blockers shows the two chains that hold the participant back most, from their latest
check, with the program's practice, and offers the 2-minute check when there is no recent one; "I'm ready to plan" or
"Skip for now". The helpers and risks panel sits under the steps. Dates lists every date conflict with "Bring it
forward" and, when possible, "Move the parent" or "Move the dream". Clarify can edit the dream in place. The live rule
check is shared by Dates and Check and add (`useRuleCheck`), and re-runs when the dream's date changes. 25 more Khmer
drafts.

## 31.0.0 — Dream Coach: v1 step 1, start without a saved dream (built; awaiting deploy, UAT and the Khmer review)

**Backend.** `POST /api/ai/plan/vision-statement` (`COACH_AREA`) words a vision statement from the participant's own
sentence; `POST /api/ai/plan/dream-intake` (`COACH_DREAM`) asks up to three questions about a dream that is not saved
yet, then restates it from the participant's words. The target date is only the participant's own date answer. Both
save nothing and need AI consent. The draft gains `coachCreated`. No migration.

**Frontend.** New page `/plan/new`, the Dream Coach: stage 1 picks or creates the vision area (starter areas when there
are none) and confirms its vision statement, with "Word it for me"; stage 2 takes the dream in the participant's own
words, asks the coach's questions in place, and shows the restatement to edit. "This is right" saves the area if
needed and the dream as an Idea, then opens Build my plan at the goals. Everything works without AI. Entry points:
"Plan a new dream with the Dream Coach" on the Dreams page and "Plan a dream in this area" on each vision area. Undo
after Save my plan also archives the dream the coach saved. 28 more Khmer drafts in `km-review-v31.csv`.

D-31-2 amended by the product owner on 25 Nov 2026: the dream is saved when the participant confirms it at stage 2.

## 31.0.0 — Dream Coach accuracy check, MVP (built; awaiting deploy, UAT and the Khmer review)

BRD [BRD 31.0.0](BRD%20Sprint%202/BRD_VMS_v70.md) (31.0.0, draft). The MVP phase only: the accuracy check on the existing
Build my plan guide. Phases v1 (the ten-stage Dream Coach) and v2 are not built. Migration **V96**.

**Backend.** `PlanRuleService` holds the rules R-01 to R-08 in one place (D-31-3); the draft check and Save my plan both
use it. Every issue now carries `rule` and `level` (MUST, SHOULD or INFO). New checks: goal not in its dream, step not
under its goal, missing goal measure or date, goal after its dream, more than 5 new goals, task priority, Blocked task
without a reason, risk not on a step, gap without a kind, Knowledge/Skill/Money gap without a helper, AI goal not
approved, AI steps and tasks kept unchanged, and the dream's own fields (SHOULD, since the dream was saved before).
`POST /api/ai/plan/drafts/{dreamId}/add` re-runs the rules and refuses any MUST fail (DC-FR-56); an optional
`acceptedShould` body is counted. `draft-check?rulesOnly=true` runs the rules without Claude. AI step, task and
plan-fix owners pass `AiOwnerRule`: blank stays Me, a role is kept, a name or title such as "Dr." is removed (R-07);
prompts add a no-guessing line and ask for owners in English. Draft fields: goal `approved`, step `gapKind`, task
`status` and `blockerReason`, all saved. `plan_check_events` and `ai_owner_strips` hold counts only (anonymised on
account deletion); `GET /api/admin/ai/plan-accuracy` reports DCM-01, 02, 03, 06 and 07.

**Frontend.** Check and add shows the rules as a pass/fail list that re-runs a second after each change, without AI.
MUST lines block **Save my plan** (renamed from Add plan); each rule with SHOULD lines needs "I understand". Check my
draft now shows only what the AI review found. Goals: an approve tick on AI goals, success criteria marked required.
Steps: Kind of gap with the helper type from the fixed map. Tasks: status, and a required reason when Blocked. An
owner the server removed stays empty. AI settings: a Plan accuracy card. 88 Khmer drafts in
[`km-review-v31.csv`](km-review-v31.csv).

**Clarified during build** (recorded in the BRD): SHOULD fails are counted, not enforced on the server; "I
understand" is one tick per rule, not per line; INFO is a third level for advice (missing resources, AI review);
GAP_NO_KIND is SHOULD, since AI steps often list resources; R-08 is met by the server re-running the rules at save,
plus the browser waiting for a check of the latest draft; DCM-04 and DCM-05 are guaranteed by the save gate; DCM-08 waits
for v1; the inner-blocker part of R-05 waits for stage 3 in v1.

---

## 30.0.0 — A stronger AI assistant for Streamline (built; awaiting deploy, UAT and the Khmer review)

BRD [BRD 30.0.0](BRD%20Sprint%202/BRD_VMS_v70.md) (30.0.0, draft; the seven improvements chosen by the product owner on
24 Nov 2026; Q-30-1 to Q-30-3 open). No migration.

**Backend.** `POST /api/streamline-reviews/ai-candidates` (`STREAMLINE_PICK`): AI ranks up to 5 of the user's open goals
and steps without an open review, read from counts only; any other key is dropped. The rule cards
(`GET /candidates`) are now ranked by need and their order is stable. Stage suggestions gain stage 1 **ANSWER**
drafts (source, owner as a role, why, verdict; checked per BR-30-3) and **SIMPLIFY** `newTitle` / `newDescription`
(kept only when different). `POST /{id}/summary-advice` (`STREAMLINE_ADVICE`): 2 to 4 points on a completed review,
with item codes checked against the review. The page assistant gains page `STREAMLINE` (the open review, chat only,
ownership checked; page switch lists allow 7 pages). Tests: `StreamlineAiFlowTests` (7) and two more
`StreamlineAiServiceTest` cases.

**Frontend.** Streamline page: an **AI picks** card above the (now ranked) rule cards, with Start review. Review page:
suggestions load by themselves once per review and stage in the session (**Suggest again** asks again); tick boxes
with **Apply selected (n)** and **Apply all**, one at a time, stopping at the first failure; editable **Draft answer**
cards in stage 1 and an editable **New title** on Simplify cards; **Get AI advice** on a completed review's summary;
the page assistant's **Ask** button (not for coaches). "Streamline" added to the admin and cohort page switches. Khmer
drafts in `km.ts` and `km-review-v30.csv`. Tests: `StreamlineAiPicks`, five more suggestions-panel tests, two
review-page tests and the page mapping; the API contract snapshot gains both endpoints.

**Pending.** `UAT_V30.md`, the Khmer review, the user guide section.

---

## 29.0.0 — Archive one or several items at once from the Vision Map tree (built; awaiting deploy, UAT and the Khmer review)

BRD [BRD 29.0.0](BRD%20Sprint%202/BRD_VMS_v70.md) (29.0.1, draft). 29.0.0 first added an archive reason text box; the
product owner clarified the same day that tick boxes on the tree were wanted, not a reason (D-29-9), so 29.0.1 removes
the text box and makes the tick boxes always visible.

**Backend** (from 29.0.0, kept for compatibility). Migration `V95__archive_reason.sql`: `archive_reason VARCHAR(1000)`
on `dreams`, `goals`, `vision_steps` and `task_items`. `POST /api/{dreams,goals,steps,tasks}/{id}/archive` takes an
optional `{ reason }` (steps also `removePartner`); the old `DELETE` is unchanged. The cascade copies a reason only to
items it newly archives; restore clears it. Responses carry `archiveReason`. Tests: `ArchiveReasonFlowTests` (6).

**Frontend** (29.0.1). The Vision Map tree shows a tick box on every row that is not archived: the dream, goals, steps
and tasks. Ticking one shows "{n} selected", **Archive selected (n)** and **Clear**; one plain confirmation archives
them all. Rows under a ticked row are skipped and archived by the cascade, and a ticked dream covers everything
(`topLevelSelection`). A partial failure reports how many were archived. Archived rows with a saved reason show
"Archived: {reason}". Archive confirmations elsewhere (row menus, timeline, list pages) are back to the plain dialog.
Khmer drafts in `km.ts` and `km-review-v29.csv`. Tests: `selectionArchive` and five `VisionMapTree` flow tests.

**Pending.** `UAT_V29.md`, the Khmer review, the user guide section.

---

## 28.0.0 — Blocker analysis in the Vision Map plan assistant (built; awaiting deploy, UAT and the Khmer review)

BRD [BRD 28.0.0](BRD%20Sprint%202/BRD_VMS_v70.md) (28.0.1, draft; Q-28-1 to Q-28-6 await the product owner). Built at the
product owner's request before the BRD was written; the BRD records the built behaviour.

**Backend.** No migration. `BlockerAnalysisService` and `POST /api/ai/plan/dreams/{id}/blocker-analysis` find a
dream's Blocked and Waiting tasks and steps and its steps with a gap that needs a helper (the BL-FR-22 rule, reused),
then work out days stuck (from the V94 status history), times blocked, later steps held up, goal date at risk, what is
missing (open obstacle, then gap kind) and whether a helper is linked, and rank them by impact (at most 15). With AI
(consent, limits, session limit) the top 8 get a root cause, a first move and a helper role, plus a shared pattern;
answers for keys outside the list are dropped. New AI feature `BLOCKER_ANALYSIS` in the plan features (rating,
metrics). **Define blocking (28.0.1):** `POST /api/blocks` (`BlockMarkingService`, no AI) marks an open task or step
Blocked with its reason through the normal rules (status history, blocked count, roll-up), gives a step without a gap
kind the chosen type, and records an open obstacle on the item, reusing one already open (BR-28-9). The analysis
response gains `candidates`, possibly blocked work: overdue 3+ days with no change for 7+ days, in progress 21+ days
under 50%, step resources that say something is missing, steps that keep slipping, plus up to 5 AI items (only open
items of the dream are kept); at most 10, never marked automatically. Tests: `BlockerAnalysisFlowTests` (9).

**Frontend.** "Analyse blockers" in the Vision Map plan assistant (works without AI) and the `BlockerAnalysisResult`
panel: summary chips, pattern, ranked cards with facts, missing type and who can help, AI suggestions, and actions
(break down, record or open obstacle, find a helper, edit). **Define blocking:** a task picker ("Whole step" or a task)
and **Mark as blocked** in the assistant, the `MarkBlockedDialog` (what is missing, why, severity, who can help), and a
**Possibly blocked** section with Mark as blocked (pre-filled) and Not blocked (this view only); after marking, the map
reloads and the analysis re-runs. Khmer drafts in `km.ts` and `km-review-v28.csv`. Tests:
`BlockerAnalysisResult.test.tsx` (6) and two more `AiPlanAssistant` tests; the API contract snapshot gains both endpoints.

**Pending.** `UAT_V28.md`, the Khmer review, the user guide section, and the product owner's answers to Q-28-1 to
Q-28-6.

---

## 27.0.0 — Streamline review: question, delete, simplify, speed up, automate (all phases built; awaiting deploy, UAT and the Khmer review)

BRD [BRD 27.0.0](BRD%20Sprint%202/BRD_VMS_v70.md) (27.0.3, all open questions answered). Built as working frontend and
backend at the product owner's request, not as a phase 1 prototype.

**Backend.** Migration `V94__streamline_review.sql`: `streamline_reviews`, `streamline_items`, `task_status_changes`,
`task_repeat_rules`, and `task_items.started_at` / `repeat_rule_id` (unique with `due_date`, so a rule never makes two
tasks for one date). Every task status path (create, edit, the status PATCH and board, split, progress logs) writes
the status history and stamps the first move to In progress. `StreamlineReviewService` runs the five stages in order
(D-27-3, hard lock with "Not needed (reason)"), bulk stage 1 answers (Q-27-2), delete that archives at once with
restore counted as "brought back" (D-27-4, Q-27-3; a step's tasks follow it), merge, the BR-27-8 confirmation, simplify,
targets, repeat rules (Q-27-4: daily, weekly, monthly; an hourly job, safe to run twice; archiving the step stops it),
the summary as counts (Q-27-7) and suggestion candidates (§6.2). `StreamlineAiService` (SR-FR-14, required per Q-27-6)
suggests per stage under the usual consent, daily limit and monthly cap, sends no names of people, and checks every
suggestion against the review. Coaches read reviews read-only (D-27-10). The dashboard response gains `streamline`;
the Excel export gains a Streamline sheet and Started / Cycle Days columns on Tasks. Account deletion removes the new
tables. Tests: `StreamlineReviewFlowTests` (10), `CycleTimeCalculatorTest`, `StreamlineAiServiceTest`; the access
sweep now covers every Streamline endpoint.

**Frontend.** `/streamline` (reviews and suggestion cards, dismissible for 30 days), `/streamline/new` (started from
the new Streamline action on goals and steps), `/streamline/:id` (the stepper, five stage panels, AI suggestions
with Apply, Undo after each delete, the summary), the coach's read-only view, a Streamline item in the sidebar, the
dashboard Streamline card, and the monthly review question. Khmer drafts in [`km-review-v27.csv`](km-review-v27.csv).
The Goals and Steps pages show a summary chip for the latest completed review ("Streamlined 12 Nov: −5 steps"); the
Vision Map's goal and step menus offer Streamline too; the Streamline page lists repeating tasks with how often, next
due, and Stop / Restart.
Tests: `StreamlineReviewPage.test.tsx` (9), `streamlineParts.test.tsx` (5), a Vision Map menu test, and
`e2e/streamline.e2e.ts` (a full review in a real browser, then axe on the Streamline pages in all three interface
styles, light and dark, English and Khmer, and Khmer at 360px with no sideways scrolling). Backend:
`StreamlineReviewFlowTests` (12) includes task merging and SR-NFR-03 (a review of 50 steps and 500 tasks loads in
under 1.5 s).

**Not built, or built differently from the BRD:**
- §6.2 "a step whose median cycle time doubled" is not a suggestion yet: it needs weeks of the new status history.
- Stage 5 candidates come from repeated task titles; habits are not linked.
- "Remind me" records the choice and points to the existing email reminders; there are no per-task reminders.
- Suggestion cards are dismissed per browser, not per account.

---

## 26.0.0 — Interface styles: Modern, Classic, Liquid Glass (all 7 phases built; awaiting deploy, UAT, snapshot approval and the Khmer review)

BRD [BRD 26.0.0](BRD%20Sprint%202/BRD_VMS_v70.md). One style token layer replaces the four ways styles were applied
(D-26-1). Open questions Q-26-2 to Q-26-4 are built as proposed (KPI cards stay solid; Classic does not change
Density, with a hint; internal id `liquidGlass` renamed `glass`, wire value `LIQUID_GLASS` unchanged).

**Phase 1 (preview):** [`design/v26-interface-styles-preview.html`](design/v26-interface-styles-preview.html): the
Dashboard, a tasks table with a menu, and a dialog in all three styles, light and dark, over the plain canvas or a dark
or bright image, with a toggle that simulates the glass fallbacks. Its token CSS is generated from `tokens.ts`.

**Phase 2 (tokens):** `design/tokens.ts` adds `styleTokens[style][mode]` (shape, elevation, surfaces, layout density,
motion, chart tokens) and `styleCssVariables()`. global.css carries six generated `--style-*` blocks, switched by
`data-style="modern | classic | glass"`, which is now always set. `--radius-*`, `--shadow-*` and `--motion-*` are
aliases of the style tokens. Glass is 0.88 (light) / 0.85 (dark) opaque, 0.74 only over the plain canvas, and falls
back to solid under High contrast, `prefers-contrast: more`, `prefers-reduced-transparency: reduce` and without
`backdrop-filter` (D-26-5, D-26-6). `style-tokens.test.ts` checks CSS sync, the contrast floors over black and white,
and every fallback.

**Phase 3 (theme and components):** `createAppTheme({ mode, style, accent, font, density, highContrast, tone })`
replaces `buildTheme` and `styleShape`; MUI overrides read the `--style-*` variables, so the CSS fallbacks reach MUI.
New `design/surface.ts` (`surface('card' | 'floating' | 'dense' | 'inset')`) and `hooks/useInterfaceStyle.ts`
(style, tokens, `glassActive`, fallback reason). The V25 cards, 24 numeric radii, the literal shadows and the seven
own-surface files now use tokens. Header and Sidebar decide anatomy from the `header` / `navShape` tokens, not the
style name. `no-hardcoded-style.test.ts` fails on literal radii, shadows, blur, surface and border colours in
components and pages (ISC-04).

**Phase 4 (glass placement):** glass only on the sidebar, sticky header, bottom nav, menus, popovers, dialogs (30%
scrim; solid inputs inside), the chart tooltip and the Dashboard's Overall progress hero card. Kanban columns, metric
cards, empty states and the auth card are no longer glass. Charts read the grid dash and bar radius tokens; per-style
motion and press scale, zeroed under reduced motion.

**Phase 6 (picker):** Appearance → Interface style is a three-card radio group with live thumbnails drawn from each
style's real tokens, arrow-key movement, the Classic density hint, and a note when Liquid Glass falls back to solid.
Khmer drafts in [`km-review-v26.csv`](km-review-v26.csv).

**Phase 5 (default unified, Q-26-1 answered "keep CLASSIC"):** migration `V93__interface_style_default.sql`
makes MODERN the column default and adds `interface_style_source` (`DEFAULT` / `CHOSEN`). No stored style changes:
accounts on CLASSIC keep it as `DEFAULT`; MODERN and LIQUID_GLASS accounts are marked `CHOSEN`. `AppUser` and the
response's null fallback default to MODERN. `PUT /api/preferences/appearance` marks the style `CHOSEN` only when it
changes (the app sends the whole appearance on every save), and the response adds `interfaceStyleSource`. The app's
per-browser Classic-to-Modern switch and its `vms-style-rebaseline` flag are removed, so a chosen Classic holds on
every browser. With no migrated accounts there is no one-time notice. (Local database after V93: 69 CLASSIC/DEFAULT,
3 MODERN/CHOSEN, 2 LIQUID_GLASS/CHOSEN.)

**Follow-ups to the BRD (after the first push):** tooltips and toasts are floating layers (raised solid, glass in
Liquid Glass); the header sits on the canvas at the top and takes the floating material once content scrolls under
it (Classic stays solid); the sidebar is sunken in Modern (`--style-sidebar-bg`); heatmap cells use
`--style-heat-radius` (3 / 1 / 4px); Classic's tighter layout reaches the page gutter, section gaps, metric and list
cards and MUI `CardContent` padding.

**Phase 7 (verification):** `frontend/e2e/interface-styles.e2e.ts` (37 checks): snapshots of Dashboard, Tasks,
Vision Map and a dialog × 3 styles × light/dark × English/Khmer, plus Khmer at 360px (54 baselines); axe on all of
them, on violet and teal accents, and on Liquid Glass over a dark and a bright background image; at most 4 blurred
layers and none inside a scrolling container; glass solid under `prefers-contrast: more` and High contrast; Classic
and Modern header anatomy; main-thread work per scrolled frame at 4× CPU throttle (about 1 ms). The axe matrix found
two accessibility faults, now fixed for every style: unselected toggle buttons were 4.49:1 on the canvas (now the
secondary text colour), and the sidebar search button's spoken name did not match its visible text (WCAG 2.5.3; it
now reads "Search", translated, with `aria-keyshortcuts`). The shared e2e seed was fixed (obstacles must sit on a
step since V17), and account cleanup no longer fails a run when deletion needs a step-up code. `UAT_V26.md` and the
user guide's Interface style section (now covering Liquid Glass) are added.

---

## 25.0.0 — Dashboard appearance redesign (all 6 phases built; awaiting deploy, UAT and the Khmer review)

BRD [BRD 25.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), from the product owner's design brief of 23 Nov 2026. Visual direction
"Calm Fluent" (D-25-1); the Dashboard becomes Today → Health → Insights (D-25-2). No data, permission or API change.

**Phase 1 (design preview, no app change):** [`design/v25-dashboard-preview.html`](design/v25-dashboard-preview.html),
a static preview with sample data in light and dark, English and Khmer, with first-run, loading, error and coach
states, for design sign-off (DAC-09).

**Phase 2 (tokens and colour fixes, app-wide):** `frontend/src/design/tokens.ts` is the one token source (D-25-6).
`theme.ts` maps every status to a meaning family and reads its fill from the tokens, with a separate dark-mode set
(`statusColorsDark`), so `statusColor()` is now mode-aware. The default accent becomes Fluent 2 brand-80 (`#0F6CBD` /
`#4FA3F0`), and the neutrals move to the V25 canvas, card and text values. Motion is 150 / 200 / 250 ms on
`cubic-bezier(0.2, 0, 0, 1)`. `global.css` follows, adds the V25 variables (`--st-*`, `--chart-*`, `--heat-*`,
`--surface-*`, `--divider`, `--border-strong`, `--text-tertiary`), and aliases `--canvas`, `--surface` and
`--text-*` to the variables tones override.

Colour fixes (D-25-4):
- *Open* obstacles and issues are berry, no longer the *Blocked* orange.
- *Waiting* is indigo.
- Blocked/Completed and Moving/Waiting are split by lightness. Every pair of work statuses now clears ΔE 10 under
  protan and deutan simulation; V24's Waiting and In progress were about 1–2 apart.
- *Paused* has its own slate.
- *High* priority moves to `#C2410A` so it never reads as Blocked.

Khmer: Noto Sans Khmer is self-hosted (`@fontsource-variable/noto-sans-khmer`) and declared for the Khmer Unicode
range only, so it downloads only when Khmer is on screen. Khmer text gets a taller line height and no letter-spacing
(D-25-9).

`design/tokens.test.ts` enforces contrast, colourblind separation and that `global.css` matches the tokens. The full
frontend suite passes (162 files, 1344 tests); the build passes.

**Phase 3 (components, not yet on a page):** the V25 building blocks.
- `StatusChip` shows every status as colour + icon + label.
- `KpiCard`: big tabular number that counts up, an optional delta, and "All clear" at zero.
- `ChartCard`: card shell with a "View as table" toggle and its own loading, empty and error states.
- `ProgressRing` and `StackedStatusBar`. Completed sits last in the bar, Paused is striped, and the counts are listed
  under the bar.
- `RankedProgressList`: lowest first, with target ticks and "Show all".
- `NextUpList`: overdue → today → priority → due date, with relative due labels, quick complete and a read-only coach
  mode.
- `ZoneHeader`, and `chartTheme.tsx`, the shared Recharts styling, read from the CSS variables.

Motion respects both the device setting and Appearance → Reduce motion. A test keeps hex colours out of the new
files. 165 test files, 1389 tests pass; the build passes.

**Phase 4 (the redesigned Dashboard):** the page now reads Today → Plan health → Insights.
- **Today:** a greeting, then *Next up* (overdue first, then due today, then by priority, with blocker reasons and a
  done checkbox). Beside it, the overall progress ring with its change over 12 weeks and the portfolio counts. Below,
  three linked figures: Due in the period, Overdue and Blocked, showing "All clear" at zero.
- **Plan health:** vision areas ranked lowest first, goals and tasks as stacked status bars, and dreams by area.
- **Insights:** the attention panel, the restyled 12-week trend, and Obstacles / Partners / Reviews tabs. The review
  heatmap uses the V25 blue scale and shows a review streak. The energy, gratitude, progress-metric and reminder
  cards stay.
- Every chart has "View as table".
- The vision-area and period filters, the drill-down links and the getting-started steps are unchanged.

API: `GET /api/dashboard` adds `nextUpTasks`; existing fields are unchanged. Khmer drafts are added for the new text.
Frontend: 165 files, 1398 tests pass. Backend: 1095 tests pass. Both builds pass.

**Phase 5 (motion and phone layout):**
- **Goal celebration.** When more goals are complete than at your last visit, the progress card plays a short confetti
  burst and a toast says "A goal is complete. One step closer to your dream." It plays once, never on a first visit
  or in an area-scoped view, and never confetti under reduced motion.
- **Loading.** Skeletons keep the final layout, with "Still loading…" after 10 seconds.
- **Motion.** The zones fade in once (200 ms, staggered), and buttons give press feedback.
- **Phones.** The Insights tabs move above the trend, and the trend and status cards open from "Show …" buttons.

Frontend: 166 files, 1409 tests pass; the build passes.

**Phase 6 (documents):**
- [`UAT_V25.md`](UAT_V25.md), with acceptance checks DAC-01 to DAC-10 and feature checks DAF-01 to DAF-11.
- [`km-review-v25.csv`](km-review-v25.csv), 52 Khmer drafts for review.
- A Dashboard section in [`USER_GUIDE.md`](USER_GUIDE.md), including what each status colour and icon means.
- The dashboard fields in [`API.md`](API.md), including `nextUpTasks`.

**Cleanup:**
- Removed the V24 dashboard components the redesign no longer uses: `DashboardSummary`, `CategoryBreakdownChart`,
  `VisionAreaProgressChart`, `PartnerPipelineChart`, and `categoryKeys.ts`.
- Removed the theme palettes only those used (the pie palette, green heatmap ramp, blue chart ramp and partner
  pipeline colours), with their tests. Charts now use the V25 tokens.
- `DashboardCard` stays, because the report summary uses it.
- Frontend: 165 files, 1382 tests pass; the build passes.

Still open: the area target ticks (Q-25-2), which need a server calculation.

---

## 24.0.0 — Security access: sign-in methods (all 5 phases built; awaiting deploy, UAT and the Khmer review)

BRD [BRD 24.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), from the 24.0.0.0 prototype
(a prototype BRD, now only in git history, commit
`a545f3d`). Product owner answers on 23 Nov 2026: only real methods get switches (Q-01), Admin only (Q-02), signed out
at the next request (Q-03), "two-step for everyone" with 14 days to set up (Q-04).

**Phase 1 (storage, no visible change):** migration `V92__security_access.sql` adds the one-row `security_settings`
table (password and Google sign-in on, two-step for privileged roles) and `auth_sessions.sign_in_method`; every way of
opening a session records its method. `GET /api/auth/sign-in-methods` (public) and `GET /api/admin/security-access`
(settings and per-method counts, Admins left out).

**Phase 2 (enforcement):** with a method off, non-Admins are refused at password sign-in (only after the right
password), sign-up, invitation acceptance, Google sign-in, sign-up and linking, and again at the Google code exchange
and the two-step code. `PUT /api/admin/security-access` (Admin only, reason, fresh code `ADMIN_SECURITY_ACCESS`)
refuses both off, password off without Google, and any change that strands an account; switching off ends the
sessions opened with that method; `SECURITY_ACCESS_CHANGED` is logged and alerted.

**Phase 3 (two-step for everyone):** `TwoFactorRequirementService.requiredFor` (privileged role, or scope
`EVERYONE`) replaces the privileged-only test for set-up dates, the between-requests set-up check, turning two-step
sign-in off and the admin report. *Everyone* gives accounts without it 14 days; new accounts get their date at
creation; switching back clears participants' dates and never turns two-step sign-in off.

**Phase 4 (frontend):** the Security access page works against the server: two switches with counts, the two-step
choice, a save summary with reason and code, read-only for *View security log*, and the 57-item catalogue as a
collapsed reference with *In VMS* marks. Sign In, Sign Up and the invitation page offer only the methods that are on,
with "Admin? Sign in with a password"; the Google button follows the setting; the two-step set-up prompt asks
participants who have a date. Menu items can name several permissions.

**Phase 5 (documents):** [`UAT_V24.md`](UAT_V24.md) (SAC-01 to SAC-14), [`km-review-v24.csv`](km-review-v24.csv) (72
drafts), `USER_GUIDE.md`, `THREAT_MODEL.md` section 7, `ASVS_L2_CHECK.md` (two rows; Met is now 73), `API.md`.

Tests: backend 1094, frontend 1302, all passing.

## 23.0.0 — User, role and permission management (all 7 phases built; awaiting deploy, UAT and the Khmer review)

BRD [BRD 23.0.0](BRD%20Sprint%202/BRD_VMS_v70.md). Product owner answers on 22 Nov 2026: custom roles with editable
permissions (Q-01), no separate user-manager role (Q-02), block before delete (Q-03), no reason in the block notice
(Q-04), Add user stops without mail (Q-05), bulk import later (Q-06), `ADMIN_BOOTSTRAP_EMAIL` for the first admin
(Q-07), `CLAUDE.md` rule 14 sentence (Q-08).

**Phase 1 (permissions under the hood, no visible change):** migration `V89__roles_and_permissions.sql` adds `roles`
and `role_permissions`, with Participant, Coach and Admin given exactly today's access, and a foreign key from
`app_users.role`. `Permission` (the catalogue) and `PermissionService` replace the role-name checks (`Roles`, removed)
in every service; `/api/admin/**` and `/api/coach/**` now check permissions; the sign-in answer carries
`permissions`, and the frontend shows menus and buttons by permission (falling back to the role for sessions saved
before V23). One permission was added to the catalogue during build: *Handle support* (issue-report triage and the
failed request log, which the BRD's list had missed). Safety alerts with no coach go to accounts with *Manage
cohorts*; the admin step-up warning shows to anyone with *Manage cohorts*, *Manage AI settings* or *View security log*.
`ADMIN_BOOTSTRAP_EMAIL` makes the first admin once (UM-FR-41). The two-step requirement still follows the built-in
roles until custom roles arrive (phase 4).

**Phase 2 (Users list and detail, backend):** migration `V90__user_management.sql` adds who created the account, the
last role change and block, and `last_sign_in_at` (set whenever a session opens). `GET /api/admin/users` (needs *View
users*) searches by name or email, filters by role, status, cohort and two-step state, sorts by joined, name or last
sign-in, and returns counts for all accounts; `GET /api/admin/users/{id}` adds who created the account, the last role
change and block, record counts and the last 20 security events. Answers hold no plan text (tested with a planted
value) and their types are guarded against secret or plan fields. The case-insensitive search indexes in the BRD were
left out: H2 cannot build them and the list does not need them at this size. The pages come in phase 6.

**Phase 3 (role change, block, unblock, backend):** `PUT /api/admin/users/{id}/role`, `POST …/block` and `POST
…/unblock` need *Manage users*, a reason and a fresh code (new step-up action `ADMIN_USER_BLOCK`). Safeguards: no
action on one's own account; no escalation (the actor must hold every permission of the target's role and of the role
given, so only Admins act on Admins or give the Admin role); the last active admin cannot be demoted or blocked;
demoting a coach of active cohorts needs a new coach, or none, for each, saved together. Blocking ends every session,
pauses the person's plan and report share links (reminders already skipped blocked accounts), and signing in with the
right password now answers 403 "This account is blocked. Contact your program admin." (a wrong password still gets the
usual answer). New events `USER_BLOCKED`, `USER_UNBLOCKED`; notices to the person for a role change, block and unblock
(no reason, no admin browser); alerts for an Admin blocked and more than 5 blocks by one person in an hour; the "Admin
role granted" alert no longer fires on a demotion from Admin; rate limit 30 changes per person per 10 minutes.

**Phase 4 (custom roles, backend):** `GET /api/admin/permissions`, and `GET/POST/PUT/DELETE /api/admin/roles`.
Admins create roles with chosen permissions and change Coach's permissions; Admin and Participant are locked
(Q-09); there is no limit on the number of roles (Q-10). Needed permissions are added together, *Manage roles* is
refused, names are unique regardless of case, and a role is deleted only after its holders move. Removing *Coach
cohorts* asks for a new coach for each active cohort. A role becoming privileged starts the two-step requirement for
its holders (and clears it when it stops being privileged); holders are emailed. Events `ROLE_CREATED`,
`ROLE_UPDATED` (with the permissions added and removed), `ROLE_DELETED`; alerts for sensitive permissions. Under the
hood, `AppUser.role` became a role key so accounts can hold custom roles; every "is not a participant" check (two-step
sign-in, the admin two-step report, the start-up job) now asks whether the role is privileged. Naming someone a
cohort coach no longer overwrites a custom role (it refuses if their role cannot coach). Found and fixed during build:
the permission cache could keep a role's old permissions if read while the change was being saved; it is now
cleared again after the change commits.

**Phase 5 (Add user, edit, resend, reset, delete, backend):** migration `V91__user_invitations.sql`. `POST
/api/admin/users` (*Manage users*) creates an account with no usable password and emails a 7-day single-use
invitation (only its SHA-256 is stored; the email goes out after the change is saved); a privileged role needs a fresh
`ADMIN_ROLE_CHANGE` code and starts the two-step requirement; an email that already has an account is refused; without
mail outside a local run, nothing is created (Q-05). The person opens `/invitation`, chooses a password
(`POST /api/auth/invitation/check` and `/accept`, public, 20 per 15 minutes per network, 410 for a used, replaced or
expired link) and is signed in, or signs in with Google on the same address (UM-FR-26). `PATCH /api/admin/users/{id}`
changes name and cohort (logged as `USER_UPDATED` with field names only); `POST …/invitation` replaces the link;
`POST …/password-reset` sends the normal reset email without showing the link. `DELETE /api/admin/users/{id}` (*Delete
users*) works only on a blocked account (Q-03), needs the email typed exactly, a reason and a fresh `ADMIN_USER_DELETE`
code, emails the person first, then uses the self-deletion erase routine in the same transaction; the log keeps the id,
the viewer and the reason, never the name or email. Events `USER_CREATED_BY_ADMIN`, `USER_UPDATED`,
`USER_DELETED_BY_ADMIN`, `INVITATION_SENT`, `INVITATION_ACCEPTED`; an Admin deleted raises an alert, and deletions
count with blocks towards the "more than 5 in an hour" alert. The account detail adds `invitationPending`,
`invitationExpiresAt` and `coachedCohorts` (id and name) for the dialogs. New settings `INVITATION_URL`, `INVITATION_TTL_DAYS`.

**Phase 6 (the pages):** **Users** (`/settings/users`, *View users*): search, filters by role, status, two-step state
and cohort, sort, counts, 10/25/50/100 rows per page, and a detail panel with only the actions the viewer may take
(edit, change role with a new coach for each coached cohort, block, unblock, resend invitation, send password reset
email, reset two-step sign-in, delete permanently once blocked, with the email typed). **Add user** sends the
invitation. **Roles** (`/settings/roles`, *Manage roles*): every role and what it allows; create, edit (with what
changes and how many people it affects, needed permissions added together, *Manage roles* never offered, a new coach
for each cohort when *Coach cohorts* is removed) and delete (holders moved first). **Invitation page** (`/invitation`):
greets the person, sets their password and signs them in, or explains a used or expired link. Also: the Account page
shows your role and its permissions (UM-FR-45); Cohorts show "coach blocked"; Google sign-in on a blocked account now
says "This account is blocked. Contact your program admin." (new reason `blocked`). Khmer drafts for every new string,
for review. Backend: cohorts answer `coachBlocked`; the account detail's `coachedCohorts` carry id and name.

**Phase 7 (documents):** [`UAT_V23.md`](UAT_V23.md) (UMC-01 to UMC-19, each with its automated test),
[`km-review-v23.csv`](km-review-v23.csv) (133 Khmer drafts), `USER_GUIDE.md` (your role, accepting an invitation, Users
and Roles for admins), `THREAT_MODEL.md` section 6, `ASVS_L2_CHECK.md` V8 rows, and business rule 14 in `CLAUDE.md`
gains the D-23-3 sentence (Q-08). A test was added for abuse case 19 (more than 5 blocks in an hour raise an alert),
which had no automated check.

## 21.0.0 — Two-factor sign-in (live 22 Nov 2026; awaiting UAT, sign-off of F-02 to F-04 and Q-09, and the Khmer review)

BRD [BRD 21.0.0](BRD%20Sprint%202/BRD_VMS_v70.md). Product owner answers on 22 Nov 2026: coaches must use 2FA too
(Q-01), a QR code library may be added (Q-02), participants may use an email code (Q-03), and admins may reset
another person's 2FA (Q-05).

**Live on production 22 Nov 2026** (`48098fa`; frontend by manual deploy after the SonarCloud S4790 HMAC-SHA1
finding was accepted in SonarCloud, RFC 6238 requires it).

**ASVS F-05 fixed after release:** a session not used for 14 days (`SESSION_IDLE_DAYS`) now ends at its next
refresh, with reason `IDLE_TIMEOUT`, even inside the 30-day "remember me" limit.

**ASVS F-04 (counts) fixed after release:** sign-in lockouts and all rate limits are kept in Redis when it is
configured (production), so a restart or deploy no longer clears them; keys are hashed, and the limiters fall back
to in-memory counts while Redis does not answer. Internal TLS stays an accepted-risk candidate.

**BRD 10 close-out, step 1 (SEC-04-02):** passwords are hashed with BCrypt at cost 12 (`BCRYPT_COST`; production
refuses to start below 12). Hashes made at the old cost 10 are replaced at the person's next successful sign-in, from
the password they typed, so nobody has to change their password.

**BRD 10 close-out, step 2 (SEC-04-06):** pre-import Excel snapshots are deleted daily after 30 days
(`EXCEL_BACKUP_RETENTION_DAYS`), are readable by the server's user only, and get a random part in their name so two
imports in the same second no longer overwrite each other. The import answer now gives only the file name instead of
the server's full path, and the Import page says how long the copy is kept.

**BRD 10 close-out, step 3 (SEC-09-04):** AI spending alerts. Every 15 minutes `AiBudgetWatch` checks the month's
spend against the budget (warnings at 80% and 100%, once each per month) and the last hour against the week's average
(at least $1 and 5 times the average). Each warning is an `AI_BUDGET_WARNING` security event, raised once even across
restarts, and goes to the server log and the alert email like the other alerts.

**BRD 10 close-out, step 4 (SAC-06, SAC-17):** a weekly OWASP ZAP baseline scan of the production frontend and API
(`.github/workflows/zap-baseline.yml`, also run on demand). It is passive and fails on a Medium or High finding that is
not accepted, with a reason, in `.zap/rules.tsv`. The action and the ZAP image are pinned; no GitHub issues are
created.

**BRD 10 close-out, step 5:**
- SEC-04-04: secrets can be rotated without losing data. `SETTINGS_ENCRYPTION_KEY_PREVIOUS` keeps the Claude key and
  every authenticator secret readable while `SecretResealJob` re-seals them at start-up; `TWO_FACTOR_SECRET_PREVIOUS`
  keeps recovery codes working. Before this, rotating the encryption key would have broken everyone's authenticator
  app. The incident plan is corrected and `SECURITY.md` has a rotation table.
- SEC-05-08: each Claude request carries a random check value that Claude is told never to repeat; a reply containing
  it (the instructions being repeated) is withheld as a refusal, and streaming stops before it is shown.
- SEC-02-08: a hardening checklist per environment in `SECURITY.md`.

**First ZAP baseline scan (22 Nov 2026):** the API has no Medium or High findings. The frontend's two Medium CSP
findings (style-src `'unsafe-inline'` for MUI, and `img-src https:` for pasted dream pictures) were accepted by the
product owner and are listed by name in `.zap/accepted.tsv`, so any new CSP finding still fails the scan. Findings now
show as annotations on the run page.

### Phase 1 — data and core (2026-11-22)
- **Data.** Migration `V87__two_factor_sign_in.sql`: `two_factor_settings`, `two_factor_recovery_codes`,
  `sign_in_challenges`, `trusted_devices`, and `app_users.two_factor_due_at`. Deleting an account removes them.
- **Authenticator codes (TF-FR-02, TF-FR-13).** `TotpCodes`: RFC 6238 (HMAC-SHA1, 6 digits, 30 seconds) on the JDK,
  one step of drift either side, no reuse of an accepted step, Base32 keys and `otpauth://` addresses. Tested with the
  RFC's Appendix B vectors.
- **Recovery codes and tokens (TF-FR-04, TF-NFR-01).** `TwoFactorCodes`: ten `ABCDE-FGHJK` codes, 256-bit tokens,
  keyed hashes apart from V20's; authenticator secrets sealed with `SecretCipher` (`TotpSecretVault`).
- **Settings.** `TWO_FACTOR_ENABLED`, `TWO_FACTOR_SECRET`, `TWO_FACTOR_CHALLENGE_MINUTES`,
  `TWO_FACTOR_TRUSTED_DEVICE_DAYS`, `TWO_FACTOR_GRACE_DAYS`; a daily clean-up at 03:55.
- Signing in does not change yet (phase 2).

### Phase 2 — the second step at sign-in (2026-11-22)
- **Challenge (TF-FR-10, TF-FR-11, TF-FR-18).** With 2FA on, `POST /api/auth/login`, Google `exchange` and `link`
  answer `{ "status": "TWO_FACTOR_REQUIRED", "challengeToken", … }` instead of a session (5 minutes, used once).
- **Verify (TF-FR-13 to TF-FR-17).** `POST /api/auth/two-factor/verify` takes an authenticator code (one step of drift,
  never twice), an email code or a recovery code (once each). Five wrong codes end the challenge, and each counts as a
  failed sign-in; the count resets only after the full sign-in.
- **Email method (TF-FR-14, TF-FR-38).** The code is emailed; `POST /api/auth/two-factor/resend` once a minute;
  without mail the answer says so and a recovery code is needed.
- **Trusted devices (TF-FR-21 to TF-FR-26).** "Remember this device" returns a `deviceToken`; later sign-ins with it
  skip the second step for 30 days; at most 10 per account; password change and reset remove them.
- **Audit.** 13 new security events; alerts for many failed codes and for a recovery code used on an admin account;
  an email notice when a recovery code is used.

### Phase 3 — setup and the second-step page (2026-11-22)
- **Setup (TF-FR-01 to TF-FR-09).** `GET /api/account/two-factor`; `POST …/totp` and `…/totp/confirm` (a pending
  authenticator until its first code, migration `V88__two_factor_pending_setup.sql`); `POST …/email` (participants);
  `POST …/recovery-codes`; `POST …/disable` (not for an admin or coach past their date). Each change needs a fresh
  "Verify it's you" code (`TWO_FACTOR_SETTINGS`) and sends a notice. Both methods get ten recovery codes.
- **Trusted devices (TF-FR-23).** Listed on the Security page; `DELETE /api/account/trusted-devices/{id}` and
  `DELETE /api/account/trusted-devices`.
- **Frontend.** `/sign-in/two-factor` after password, Google sign-in and linking; the Security page panel with a QR
  code (`qrcode` 1.5.4, approved in Q-02) and the key as text; recovery codes shown once with Download and Copy;
  remembered devices. 65 Khmer entries.

### Phase 4 — admins and coaches, admin reset (2026-11-22)
- **Required for admins and coaches (TF-FR-32 to TF-FR-37).** A set-up-by date 14 days ahead at start-up and when
  someone is made a coach; before it, "Set up now / Skip for now (N days left)"; from it, every API call except setup
  answers `403 TWO_FACTOR_SETUP_REQUIRED` and the app opens the Security page.
- **Admin page (TF-FR-28 to TF-FR-30, TF-FR-36).** **Settings → Two-step sign-in** lists admins, coaches and anyone
  with it on; **Reset** needs a reason and the admin's own fresh code, ends the person's sessions, emails them, raises
  an alert and gives an admin or coach 3 days. Never for the admin's own account.
- **"Verify it's you" with an authenticator (TF-FR-40).** A current app code works instead of the emailed one.
- **Export (TF-FR-41).** A `twoFactor` section with status, method, codes left and devices; never a secret or code.
- **Alerts.** An admin reset, and an admin or coach turning it off, raise an alert at once.
- **Docs.** `API.md`, `DATA_MODEL.md`, `USER_GUIDE.md`, `SECURITY.md`, README, `UAT_V21.md`, `km-review-v21.csv`.

### Phase 5 — threat model and ASVS Level 2 check (2026-11-22)
- **Threat model (TF-FR-43, SEC-06-01).** `docs/THREAT_MODEL.md`: trust boundaries, threats, abuse cases and
  residual risks for sign-in and recovery, coach access, share links, Excel import and Claude.
- **ASVS 5.0 Level 2 (TF-FR-44).** `docs/ASVS_L2_CHECK.md`: 82 control areas across V1–V17; 70 met; findings F-01
  to F-08.
- **Fixed (TF-FR-45).** F-06: at most 5 sign-in code emails per account per hour. F-08: `STEP_UP_SECRET` and
  `TWO_FACTOR_SECRET` generated in `render.yaml` instead of falling back to `JWT_SECRET`.
- **Abuse cases (TF-FR-46, SEC-06-04).** Every BRD's acceptance criteria include at least one; rule in `SECURITY.md`.
- Closes BRD 10 Phase 7 except the items above that wait for the product owner.

---

## 14.0.0 — Sign in with Google (live on production since 22 Nov 2026)

BRD [BRD 14.0.0](BRD%20Sprint%202/BRD_VMS_v70.md), resumed 2026-11-21.

### Phase 1 — setup and data (2026-11-21)
- **Settings and switch (GA-FR-01, 02, 04).** `GOOGLE_CLIENT_ID`,
  `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` and `FRONTEND_URL`. Without the
  client ID and secret the feature is off: `GET /api/auth/oauth/google/status`
  answers `{ "enabled": false }` and `authorize-url` answers 503. The secret is
  never logged or returned.
- **Data (GA-FR-28 to 31).** Migration `V85__google_sign_in.sql`:
  `external_identities`, `oauth_login_attempts`, `oauth_handoffs`; expired
  attempts and codes are deleted daily at 03:50. "Delete my account" removes
  Google links.
- **Library (D-14-1).** `spring-security-oauth2-jose` added for Phase 2.

### Phase 2 — start and Google's answer (2026-11-21)
- **Start (GA-FR-05 to 08).** `authorize-url` records a 10-minute, single-use
  attempt (state stored as a SHA-256, PKCE verifier sealed, nonce) and returns
  Google's address with `openid email profile`, S256 and `prompt=select_account`.
  `from` keeps only in-app paths; anything else becomes `/`.
- **Google's answer (GA-FR-09 to 13).** `GET /api/auth/oauth/google/callback`
  uses the state once, exchanges the code with the client secret and PKCE
  verifier (5-second timeout, fails closed), and verifies the ID token:
  RS256 signature against Google's key set (re-fetched on an unknown key ID),
  issuer, audience, expiry with 2 minutes' leeway, nonce and `email_verified`.
  Every outcome is a 302 to `{FRONTEND_URL}/oauth/google/callback#result=error&reason=…`
  (`cancelled`, `expired`, `verification`, `google`, `unavailable`), with
  `Referrer-Policy: no-referrer` and `Cache-Control: no-store`.
- **Tests.** A local Google stub (`GoogleStubServer`) signs test ID tokens; no
  test calls Google.

### Phase 3 — the three outcomes and linking (2026-11-21)
- **Outcomes (GA-FR-14 to 19).** A known Google `sub` signs in (a changed Gmail
  address is recorded, the account email stays). An email that already has an
  account gets `#result=link&code=…` and nothing is linked yet (GA-SEC-06). A
  new email creates a USER account with a random, unknown password hash
  (GA-FR-25) and records `REGISTERED` "google". Disabled accounts end on
  `reason=unavailable`. Fragments carry `from` for the page to open afterwards.
- **Codes (GA-FR-19, 20, GA-SEC-07).** Sign-in codes last 60 seconds and link
  codes 10 minutes; each works once and only its SHA-256 is kept.
  `POST /api/auth/oauth/google/exchange` returns the normal sign-in answer, or 400.
- **Linking (GA-FR-23, 24).** `POST /api/auth/oauth/google/link` checks the
  password with the sign-in lock: a wrong password is a failed sign-in, 400,
  and the code stays usable; 429 when locked.
- **Data (D-14-3).** Migration `V86__app_users_password_set.sql` adds
  `app_users.password_set`: false for accounts created with Google, set to
  true by a password reset.
- **Security log (GA-FR-33).** `GOOGLE_SIGN_IN_SUCCEEDED`, `GOOGLE_SIGN_IN_FAILED`
  (reason code only) and `GOOGLE_LINKED`, also in the admin log's filter.

### Phase 4 — frontend (2026-11-21)
- **Callback page (GA-FR-21).** New `/oauth/google/callback` reads the fragment,
  clears it from the address bar at once, and then signs in (session stored
  where "remember me" chose), opens the linking screen, or opens the error
  screen with a message for the reason. The code is used once, even under
  React's development double effects.
- **Button (GA-FR-03, 22, D-14-4).** The Google button and its divider show
  only when `GET …/status` says Google sign-in is on. Sign In passes "remember
  me" and the page to return to; Sign Up remembers the session. The fragment
  now also carries `remember`.
- **First password (GA-FR-26, D-14-3).** An account created with Google sets a
  password on the Security page with only the email code; no current password
  is asked. `POST /api/auth/change-password` accepts a missing
  `currentPassword` for such accounts only.
- **Account page (GA-FR-27).** New `GET /api/account/sign-in-methods`; a
  "Sign-in methods" card shows "Google: connected as …" and whether a password
  is set. It stays hidden for accounts that never used Google.
- **Khmer (GA-NFR-05).** 21 new entries, including the server's Google messages.

### Phase 5 — hardening and docs (2026-11-21)
- **Delete and export (GA-FR-32, D-14-3).** An account created with Google is
  deleted with the fresh email code alone (the Account page hides the password
  box); accounts with a password still need it. The data export gains a
  `linkedAccounts` section (provider, email, link date; never Google's `sub`).
  Deleting an account removes its Google link and open codes.
- **Rate limits (GA-SEC-09).** `authorize-url`, `callback`, `exchange` and
  `link`: 60 per network per 15 minutes (`RATE_LIMIT_GOOGLE_SIGN_IN_*`). Over
  the limit the callback still redirects, with `reason=too-many`.
- **Alerts (GA-FR-34).** Failed exchanges are logged as `GOOGLE_SIGN_IN_FAILED`
  "exchange"; 50 failed Google sign-ins from one network in 15 minutes raise a
  `SECURITY ALERT`.
- **Headers (GA-SEC-10).** Tested: the callback keeps CSP, HSTS and nosniff and
  adds `Referrer-Policy: no-referrer`.
- **Render (GA-SEC-12).** `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` as
  dashboard-only secrets; `GOOGLE_REDIRECT_URI` and `FRONTEND_URL` set.
- **Docs.** README, `docs/API.md`, `docs/SECURITY.md`, `docs/USER_GUIDE.md`.

### Phase 6 — rollout preparation (2026-11-21)
- **Mail required (D-14-5).** Google sign-in is on only when its settings are
  present and "Verify it's you" codes can be emailed; otherwise the button is
  hidden, the endpoints answer 503 and a start-up warning says why.
- Production switch-on (Google Cloud client, Render secrets, published consent
  screen, live check) is done by the project owner; see BRD 14 Appendix A.

---

## Unreleased — no BRD change

**Requests: a draft set to Sent does what "I sent it" does** (26 Dec 2026): moving a draft to **Sent** on the board, or
choosing Sent when writing or editing it, now also fills in the follow-up date, moves the helper to Asked and the partner to Contacted,
and offers Undo. A follow-up date that is still to come is kept. This completes the patch of BRD V106 (FR-106-15).

**Two fixes: Undo on Today, and the Requests board** (25 Dec 2026): Undo of **I'm blocked** archives the obstacle only when
that press made it; an obstacle that was already there stays. Moving a message on the board keeps its obstacle and helper.
Links lost by earlier moves are not restored.

**Tests without surprise timers** (23 Dec 2026): in the `test` profile, the timers for reminders, repeating tasks and AI budget
alerts are off. The reminder timer could go off during a test run, at each quarter hour, and make an unrelated test fail.
Production timers are the same as before.

**Lists fit a phone** (23 Dec 2026): "Rows per page" and the page arrows under a list take two lines when one is too narrow.
Before, they made Partners and the Management Report up to 15 px wider than a 390 px screen. The browser test for the coach button
(AC-78-06) now knows that on a phone the button sits in the page header (FR-86-19).

**Vision map: the Dream panel is hidden at first** (23 Dec 2026): on a wide screen the Tree has the full width until
**Show dream panel** is pressed; the panel then stays open for that dream in this browser. This changes the default of
FR-47-19 for everyone, also for dreams where the panel was open before. **Show assistant** opens the panel when it is hidden.

**Streamline: Done waits for your answers to save** (23 Dec 2026): **Done, next stage** pressed while an answer, a
delete or a combine is still saving now waits for it and then moves on. Before, the server could say something was
missing when it was not. If a save fails, the review stays on the stage and shows the failure.

**Browser tests and accessibility (2026-12-23).** The 14 browser tests that failed on `main` pass again.

- **App:** the Check-in scores, the days of This week and the Khmer Find help button have names that match the words on
  them; a long dialog with nothing to focus scrolls from the keyboard; links in the teal, purple and orange accents are
  one step darker where they would fall under 4.5:1 on the page background.
- **Tests:** the test account opens on the Dashboard, so checks of `/` see the Dashboard and not Today. Tests follow the
  current module action step, assessment barriers, Plan page menu, folded Done today and sidebar rows. The style tests
  no longer set a clock ahead of the real one, which signed them out before 10:00.

**Claude can set a task's energy** (21 Dec 2026, product owner's request): the connector's `update_task` and the task
rows of `preview_plan_changes` take `energy` (`CHARGE`, `NEUTRAL` or `DRAIN`); so does `add_task`, and every task
Claude reads (`get_item`, `get_today`, `get_plan`, …) shows its energy, empty reading as Neutral. Before, a plan brought in through
Claude could only write the energy into the description, so the dashboard's Energy budget counted every task as
Neutral. Changes made this way can be undone like any other connector change.

**The Vision Map's plan assistant is shown only when asked** (20 Dec 2026, product owner's request): on one dream's
map, the Plan assistant no longer sits beside the tree all the time. A **Show assistant / Hide assistant** button in
the toolbar (next to Tree and Timeline) turns it on and off; it starts hidden and the choice is kept in this browser.
Turning it on reopens a closed dream panel. The other dream panel cards are unchanged.

**A step's target date is optional** (28 Nov 2026, product owner's request; changes FR-64): `POST`/`PUT /api/steps`
accept a step with no target date. In the Vision Map tree's quick add, a step left without a date still takes its
goal's date, or the dream's; when neither has one, **Add** now works and the step is saved without a date ("No date
chosen: you can add one later"). Undated steps were already handled everywhere else (daily plan count, plan status,
reports). Tasks still need a due date (business rule 5).

**Fix: the Dream Coach shows "AI help is temporarily unavailable" instead of a server error** (28 Nov 2026): a
Claude reply the SDK could not read, or a stream that ended before the whole message, escaped the chat calls as a 500
("Something went wrong on our side"). Both now give the AI message and log the real cause.

**Excel export: a dropdown on every fixed-list column** (28 Nov 2026): the exported workbook works as a template.
Priority, Status, Type, Severity, Complex, Energy, Support Type and Offer Type, 21 columns across 9 sheets, offer a
list for the first 1,000 rows, read from the app's enums so they match what the import accepts. A typed value not on
the list is refused. Before, only four columns had one (`ExportDropdowns`).

**Excel import: link a row to its parent by Code** (28 Nov 2026): a row on the Dreams, Goals, Steps, Tasks or
Obstacles sheet may name its parent by the parent's ID or by its Code (`G-002`, `S-002`, any case). Rows typed by hand
have no ID, so before this every child of such a row was skipped with "Goal ID must be a number".

**Fix: Excel downloads no longer fail with error 500** (28 Nov 2026): the plan export and the Management Report
workbook sized their columns with POI's `autoSizeColumn`, which asks the operating system for a font. The Alpine
production image has no system fonts, so the call failed. Columns are now sized by counting characters
(`SheetColumns`), which needs no fonts and gives the same widths on every machine. A test keeps `autoSizeColumn` out.

**Vision Map tree: a step's target date can be left empty** (28 Nov 2026, product owner's request): in the tree's
quick add, a step added without a date takes its goal's target date, or the dream's when the goal has none, shown under
the row before adding, and can be changed later. Every step is still saved with a target date (V8), so nothing else
changes. If neither the goal nor the dream has a date, the tree still asks for one.

**Vision Map tree: a task's due date can be left empty** (28 Nov 2026, product owner's request): in the tree's quick
add, a task added without a date is due on its step's target date, shown under the row before adding ("No date chosen:
due with the step on …"), and can be changed later. Business rule 5 still holds, because every task is saved with a due
date. If the step has no target date, the tree still asks for one. Other task forms are unchanged.

**Build my plan session limit is now an AI setting** (PB-NFR-03 follow-up): admins set "AI requests per Build my plan
session" (1 to 100, default 15, migration V103) on the AI settings page instead of the fixed 15. The guide, the draft's
counter and the "used its N AI requests" message all use the setting; raising it lets a session that ran out carry on.

**Management Report Summary tab, per the Optimize Report-management prototype** (`docs/Optimize Repot-management/summary.html`):
a Summary header with scope and generated date; six tiles with sub-lines and "View … →" links; Progress by goal and Open
tasks by priority as bar lists with Show as table; Goal health (reasons and a health pill) beside Needs attention (with
Open task / Resolve / Open step / Open goal links). The period figures and What changed stay below; the other three charts
and the full goal table moved under **More detail**. The due-in-14-days tile shows "Due by {date}" instead of the
prototype's on-track / at-risk split, which the report does not calculate. Fixes found on the way: hidden report charts are
now `inert` (Recharts left a focusable layer inside a screen-reader-hidden area), and the visually hidden labels in the
report and dashboard used `width: 1` (100% in MUI), which could cause sideways scrolling on phones. The report page joins
the e2e accessibility sweep (desktop, dark, phone).

Work on `main` after the last BRD v2.0.0 feature commit. None of this changes a
requirement; it is internal quality and UX work.

### Fixed
- **The Vermilion and Violet accents could not be saved.** FR-43 added them to
  `theme.ts` and to the swatch row but not to the backend's `AccentColor` enum,
  so `PUT /preferences/appearance` rejected either with a 400. The accent applied
  locally and the user was told only that it "could not be saved to your
  account" — with no indication that the accent itself was the reason. Both
  values are now in the enum and in `StoredAccent`.

  The class of bug matters more than the instance: each side was internally
  consistent, so nothing failed. `context/accent-wire.test.ts` now reads the Java
  enums and compares them against the frontend registries — accents, tones,
  fonts, presets, and interface styles — because that is the only place the two
  lists are ever seen together.

### Changed
- Clean Code refactor, Phases 0–2n (`375f8a26`…`e1ffef44`) — the God service was
  decomposed into per-entity services (`TaskItemService`, `GoalService`,
  `DreamService`, `VisionAreaService`, `DashboardService`, and others), with
  `EntityLookup`, `ProgressCalculator`, `ArchiveCascade`, and
  `PermanentDeleteCascade` extracted as collaborators. Behaviour unchanged;
  characterization tests added first (`375f8a26`). Plan:
  [CleanCode-Refactor-Plan.md](CleanCode-Refactor-Plan.md).
- Injectable `Clock` and a shared Excel schema (`02ab4dc1`).

### Added
- Sorting, selection, pagination, and search on all list pages (`619aaa70`).
- Permanent delete for archived records (`af9ecbfa`).
- **Interface style** (FR-48) — a ninth appearance setting, stored per account
  via `V20__user_interface_style.sql`. `CLASSIC` is the Fluent treatment that
  shipped before it and remains the default, so no existing user is redesigned;
  `MODERN` applies larger radii, soft diffused shadows, an accent-derived card
  wash, pill navigation, a sidebar search affordance wired to the existing ⌘K
  palette, and a greeting header with a partner stack in place of breadcrumbs.

  It is a separate axis rather than more theme presets because it decides *shape*
  and never colour — which is what lets it compose with all twelve accents, six
  tones, and high contrast without adding a single colour pair to validate.
  `styles/interface-style.test.ts` asserts that invariant in both directions
  (the TypeScript tokens and the `:root[data-style="modern"]` CSS block), and
  also that the two channels cannot drift apart, the same way
  `palette-vars.test.ts` guards the `--palette-*` variables.

---

## [20.0.0] — Phases 1 to 4 built

Implements [BRD 20.0.0](BRD%20Sprint%202/BRD_VMS_v70.md) ("Verify it's you"). Migration
`V84__step_up_challenges.sql`.

### Added in phase 4
- **Admin actions (SV-FR-06 to SV-FR-08).** Saving or removing the AI key, making someone a coach (a role change) and
  changing a cohort's coach need a fresh code for the admin every time. The cohort form asks for whichever code the
  server names; other cohort edits need none.
- **Mail warning (SV-FR-34).** `GET /api/admin/step-up` and a warning on the Cohorts, AI settings and Security log pages
  while codes are on but no mail server can send them.
- Docs: `UAT_V20.md`, `SECURITY.md`, `DATA_MODEL.md`, `USER_GUIDE.md`, `API.md`.

### Added in phase 3
- **Confirm a new reminder address (SV-FR-04, SV-FR-05).** Saving a different reminder address needs the account check
  (a code to the account email, or the verified window) and then a code sent to the new address, so reminders and the
  test email only ever go to an address the person controls. Clearing it needs only the account check; other reminder
  settings need no code. The page asks for both codes in turn and saves once.
- **Change notices (SV-FR-28 to SV-FR-31).** After a password change, a data download, a reminder address change or an
  account deletion, a short email goes to the account email (and, for a reminder address, to the old address): what
  changed, when in the person's time zone, from which browser, and "If this was not you, change your password now".
  Sent only after the change is saved, never for one that failed; no code and no link.
- The `STEP_UP_REQUIRED` answer names the code it wants (`action`).

### Added in phase 2
- **Protected actions (SV-FR-01 to SV-FR-03).** Changing the password, downloading all your data and deleting the
  account now need an emailed code (`X-Step-Up` header), checked before the password. Password change and download
  share the 10-minute verified window; deleting always needs its own code from the last 5 minutes.
- **Verify it's you dialog (SV-FR-20 to SV-FR-27).** One dialog for every protected action: the masked address and
  minutes left, a code box that phones can fill from the email and that submits at six digits, a resend countdown,
  clear messages for wrong, ended and unsent codes, and a "no mail on this server" path that goes on with the password
  checks. When the server asks for a code, the page opens the dialog and repeats the action once afterwards, keeping
  what was typed. Each protected action says "We'll email you a code to confirm it's you."
- **Delete confirmation word (SV-FR-35).** `DELETE` in any case, with spaces around it, enables the button; another
  word shows "Type DELETE to enable the button."
- Khmer drafts in `docs/km-review-v20.csv`.

### Changed in phase 2
- Error answers carry `code` and `triesLeft` to the frontend (`ApiError`), including for file downloads.
- The shared `Input` passes `inputMode` to the real input element.

### Added in phase 1
- **Email codes (SV-FR-10 to SV-FR-18).** `POST /api/account/step-up` sends a six-digit code by email for one action
  (in English or Khmer); `POST /api/account/step-up/{id}/verify` checks it. A code works for 10 minutes and once, stops
  after 5 wrong tries, is tied to the person, the session and the action, and only its HMAC is stored. A new code can be
  asked for after 60 seconds, at most 5 an hour and 20 a day.
- **Verified window (SV-FR-16).** A code for a settings action (change password, download my data, change reminder email)
  covers the others in the same session for 10 minutes. Deleting the account and admin actions always need their own
  code. A password change or reset closes every window.
- **Stolen-session signal (SV-FR-19).** Ten wrong codes within an hour end the person's other sessions and send a
  security notice.
- **No mail (SV-FR-32, SV-FR-33).** Without a mail server the code is written to the log on a local or test run only;
  in production no code is sent and the action keeps its password checks (D-20-4). A failed send keeps nothing.
- **Security log.** `STEP_UP_CODE_SENT`, `STEP_UP_VERIFIED`, `STEP_UP_FAILED`, `STEP_UP_LOCKED` and
  `STEP_UP_SKIPPED_NO_MAIL`, never with the code; the admin log filter lists them.
- New optional settings: `STEP_UP_ENABLED` (default true) and `STEP_UP_SECRET` (the code HMAC key; defaults to
  `JWT_SECRET`).

---

## [19.0.0] — Phases 1 to 5 built

Implements [BRD 19.0.0](BRD%20Sprint%202/BRD_VMS_v70.md) (Report Management). Migrations `V79__obstacle_resolved_at.sql`,
`V80__management_reports.sql`, `V81__report_exports_and_shares.sql`, `V82__report_reminders.sql` and
`V83__report_coach_shares.sql`.

### Added in phase 5
- **Draft with AI (RM-FR-29).** Next to **Suggest a draft**, a draft report's commentary has **Draft with AI**, shown
  only while AI can run for the participant. Claude reads only the facts the rule-based draft is built from (period,
  each goal's progress, health and reasons, and the rule-based notes), under the V15 rules: consent, the daily limit
  and the monthly cap. Like the rule-based draft it fills only empty sections, marked **Suggested**, and saves
  nothing. Logged as `REPORT_DRAFT`.
- **Report reminder (RM-FR-49).** The reminder card (Dashboard and Account) gains **Remind me to prepare a report**:
  weekly on a chosen weekday, or monthly on the last working day. When it falls, a notice shows on the Dashboard
  (with **Open Reports**) and on the Reports page (with **New report from this** for the latest final report) for a
  week, until a report is finalised; and, when mail is set up, the reminder job emails the participant that day, even
  with daily reminders off. `REMINDERS_REPORTS_URL` adds a link to the Reports page in that email.

- **Share with my coach (RM-FR-50, D-19-3 approved 21 Nov 2026).** A participant in an active cohort can share a final
  report with their coach from the report page, choosing the sections the coach sees. The coach finds it under
  **Shared reports** on the participant's page and reads it read-only, the same view as a share link. **Stop
  sharing**, archiving the report, or leaving the cohort removes access at once. `CLAUDE.md` Core Business Rule 14 now
  includes these reports.

### Changed in phase 5
- The shared report view is now one component used by the public share link and the coach view.
- Archiving a report that is shared with the coach asks first and says the coach will lose it.

### Not built
- **Native PowerPoint charts (RM-FR-45)** were not built: Q-05's draft answer is no, so the deck keeps drawn shapes.

### Added in phase 4
- **PDF (RM-FR-42).** **Export to PDF** on the live report and on saved reports: A4 landscape, with the cover,
  commentary, headline and period figures (and their changes), goal health with reasons and progress bars, What
  changed, blockers, overdue work, next actions and the support needed; only the chosen sections; page numbers and
  "Final · frozen …" or "DRAFT · …" in every footer. Khmer prints.
- **Share links (RM-FR-46 to RM-FR-48, RM-FR-51).** A final report can be shared by a read-only link lasting 7, 30 or
  90 days. Before making it, the participant sees exactly which sections the reviewer will see and when it ends; the
  link is shown once. Each link shows its views and can be stopped at once; archiving a report stops them all.
- **Shared page (RM-FR-47).** Reviewers open the report without an account: the frozen figures, the sections shared
  and a PDF download, with no links into the plan. The page is kept out of search engines and sends no referrer. A
  link that ended says only "This report is no longer shared".
- **Download history (RM-FR-25).** A saved report lists its Excel, PowerPoint and PDF downloads under the Export tab.
- **Audit and limits (RM-FR-52, RM-NFR-07).** Making and stopping links is in the security log; views are logged
  with no visitor details. 20 links a day per account and 60 views a minute per link.

### Changed in phase 4
- The deck's lists (blockers, overdue, next actions, support, What changed) now come from one shared class that the
  PDF uses too, so both always say the same thing. No visible change to the deck.

### Added in phase 3
- **Compare and What changed (RM-FR-32 to RM-FR-37).** A report is compared with an earlier final report on the same
  scope: by default a draft uses the latest one, and both drafts and the live report can pick one. Each headline tile
  shows its change ("+12", with "up 12 points" for screen readers); the goal health table gains a Change column ("At
  risk → On track · +12 points · Target 10 Jan → 24 Jan"); a **What changed** card lists, most important first, goals
  that got worse, dates moved later, new Critical and High blockers, blockers closed, goals that got better and tasks
  completed, and the goals no longer in the report with why. Items are matched by id, so a renamed item is still the
  same item. Finalise freezes the comparison with the figures.
- **Files (RM-FR-39 to RM-FR-41, RM-FR-43, RM-FR-44).** Excel gains a Commentary sheet and a Changes sheet; the deck
  gains a Highlights slide, a What changed slide and the participant's own words on the support slide, with goal
  notes in the speaker notes. Draft files are marked **DRAFT**. The Export tab chooses which sections go in the files
  (remembered per saved report) and the file language.
- **Suggest a draft** now lists goals that moved to On track since the compared report.

### Fixed in phase 3
- On a saved draft, choosing a report to compare with no longer resets itself because an empty area was read as a
  change of scope.

### Added in phase 2
- **Filters (RM-FR-10 to RM-FR-12).** Priority, owner, goal health and "Include completed goals" below the scope and
  period, kept in the URL, listed in the files' as-of line, with **Reset filters**.
- **Details tab (RM-FR-13 to RM-FR-15).** The Excel Report sheet's rows on screen with search, sorting, Overdue /
  Blocked / Due soon quick filters and 50 rows a page, made by the same server code as the Excel file.
- **Saved reports (RM-FR-16 to RM-FR-24).** **Save as report** keeps a report as a Draft with live figures;
  **Finalise** freezes its figures in a checksummed snapshot; a final report can only be renamed or archived;
  **New report from this** starts the next period with the commentary carried over. A **Saved reports** page lists
  them. Files downloaded from a final report come from its snapshot.
- **Commentary (RM-FR-26 to RM-FR-31).** Highlights, Risks and issues, Decisions and support needed (or "Nothing needed
  this period"), Focus for next period and a note per goal, saved as you type, with a rule-based **Suggest a draft**.

### Added in phase 1
- **Reporting period (RM-FR-06 to RM-FR-09).** The Management Report has a period picker (this or last week, month or
  quarter, or custom dates up to 366 days), kept in the URL. A "This period" card shows tasks completed, progress
  gained, blockers opened and closed, and tasks that became overdue; for a past period it says status figures are as
  of today. The as-of line on the page and in both files names the period.
- **Health reasons (RM-FR-01).** Every goal's health says why ("Target date passed 3 day(s) ago", "Critical blocker:
  No budget"): under the label in the goal health table, in a **Why** column in the Excel Summary sheet, and under each
  goal on the deck's progress slide.
- **Done – open work (RM-FR-02).** A Completed goal with open tasks gets its own health and a "Reopen or finish" item in
  Needs attention, linking to its tasks.
- Obstacles record when they were closed (`resolved_at`), so blockers closed in a period can be counted.

### Changed in phase 1
- The report model holds plain values copied from the plan, never entities, so private fields cannot reach a file and
  a later phase can store it as a snapshot (RM-NFR-02). No visible change from this alone.
- BRD 18.0.0's open questions Q-01 to Q-06 are recorded as answered with their draft answers (RM-FR-03).

---

## [18.0.0] — All 4 phases built; awaiting UAT, sign-off of Q-01 to Q-06 and the Khmer review

Implements phase 1 of [BRD 18.0.0](BRD%20Sprint%202/BRD_VMS_v70.md): a **Management Report** under the Vision Map. No migration.

### Fixed
- SonarQube quality gate on `5abebcf` (reliability rating C on new code): `ManagementReportService.ReportFile` holds a
  `byte[]`, so a record's generated `equals`, `hashCode` and `toString` compared and printed the array's identity
  (rule java:S6218). They now use its contents, and `toString` shows only the size.

### Added in phase 4
- **Progress over the last 12 weeks (MR-FR-14).** A line chart on the Summary tab of average task progress per week,
  rebuilt from the progress log for the tasks in scope (the same measure as the dashboard trend), with a text summary
  and a table view.
- **Docs and review.** A Management Report section in the user guide and README, a UAT checklist
  ([UAT_V18.md](UAT_V18.md)) and the completed Khmer review file ([km-review-v18.csv](km-review-v18.csv)), including
  every fixed word inside the exported files.

### Added in phase 3
- **Export to PowerPoint (MR-FR-23 to MR-FR-31).** The Export tab downloads `Management_Report_{scope}_{date}.pptx`, a
  16:9 deck: title, executive summary (overall progress, goals by health, three rule-based sentences), progress by
  goal (drawn bars with health labels), priorities and deadlines (a table and what is due in 14 days), blockers and
  management issues (where, why, who could help), overdue items, next actions (one per goal) and, when there is
  something to ask for, decisions and support needed. Long lists stop at 6 to 8 items with "and N more (see the Excel
  report)". Every slide has a real title, a slide number and speaker notes; all text stays editable. Optional deck
  title and "Put my name on the title slide". English or Khmer.
- New endpoint `GET /api/reports/management.pptx`, sharing the report download limit.

### Added in phase 2
- **Export to Excel (MR-FR-15 to MR-FR-22).** The Export tab downloads `Management_Report_{scope}_{date}.xlsx` for the
  chosen scope, in English or Khmer. Three sheets: **Summary** (headline figures, goal health, tasks by status, open
  tasks by priority, the goal health table), **Report** (one row per task under its goal and step, with exactly the
  columns Goals, Steps, Tasks, Blockers / Management Issues, Progress (%), Priority, Due Date and Next Action, and a
  Dream column first when more than one dream is in scope) and **Blockers** (every open blocker and Blocked task, with
  who could help). Frozen header, filter, wrapped text, Completed rows green, blocked rows orange, overdue dates red,
  High and Critical highlighted; landscape, one page wide, header repeated, page numbers. Nothing is written to disk.
- New endpoint `GET /api/reports/management.xlsx`, limited to 30 downloads per account per 10 minutes
  (`RATE_LIMIT_REPORT_EXPORT`, `RATE_LIMIT_REPORT_EXPORT_WINDOW`).

### Added in phase 1
- **Report page (MR-FR-01 to MR-FR-06).** `/vision-map/report`, in the sidebar after Timeline and linked from the
  Vision Map and Timeline headers (with the dream already chosen from a dream's map). Summary and Export tabs, and a
  scope picker (all dreams, one vision area, one dream), all kept in the URL. Every view states its scope and date.
- **Summary tab (MR-FR-07 to MR-FR-13).** Headline tiles (overall progress, goals by health, overdue, blocked, open
  blockers, due in 14 days), charts of progress by goal, tasks by status, open tasks by priority (on track and overdue)
  and blocked items by kind, a goal health table (Off track, At risk, On track, Done, each with an icon and a label)
  and a "Needs attention" list. Every chart has a text summary and a "Show as table" view.
- **One report model.** `GET /api/reports/management` builds the report from the participant's own unarchived plan
  with a fixed number of queries. The rules (overdue, blocked items, goal health, next action) live in
  `service/report/ReportRules.java`, so the Excel report and deck in phases 2 and 3 use the same figures.
- The Export tab shows the two downloads, disabled until phases 2 and 3.

---

## [17.0.0] — All 5 phases built; awaiting UAT, sign-off of D-17-1 to D-17-3 and Q-01, and the Khmer review

Implements phases 1 and 2 of [BRD 17.0.0](BRD%20Sprint%202/BRD_VMS_v70.md): blockers sit on a step or a task, not on a dream or goal,
and dreams and goals describe only the outcome. Migrations: `V75__obstacle_anchor_consistency.sql` (phase 1), `V76__step_gap_kind_and_origin.sql` (phase 3), `V77__task_block_count.sql` (phase 4), `V78__chain_priorities_persistence.sql` (phase 5). `CLAUDE.md`
updated for decisions D-17-1 and D-17-2.

### Added in phase 5
- **The six chains (BL-FR-30 to BL-FR-32).** The chain check asks settling, fear of failure, avoiding criticism,
  misplaced priorities, giving up too soon and unclear vision. Not knowing how and lack of resources are step gaps now.
  Past takes keep their scores, shown as "No longer measured (moved to step gaps)"; the trend compares only shared
  chains. Migration `V78__chain_priorities_persistence.sql`.
- **Before the first dream (BL-FR-33).** With no dreams and no chain check, the Dreams page and the dream guide offer
  "Take the 2-minute check" or "Skip for now" (hidden for 30 days). Never required.
- **Fear journal link (BL-FR-34).** A fear or criticism score of 1 or 2 offers "Write it down in the fear journal".
- **Practices (BL-FR-35).** Priorities: one A-rank task first each day. Persistence: one small daily habit. Both on
  the Today page.

### Added in phase 4
- **Break into smaller tasks (BL-FR-24 to BL-FR-26).** A Blocked task, or one In Progress past its due date, offers
  **Break into smaller tasks** on the Tasks board (row menu, card, form) and the Vision Map. Two to five rows, due
  dates spread up to the task's date, a "Could you start this in the next 15 minutes?" tick box, and a choice to keep
  the original as a checklist parent (default) or replace it (archived). New endpoint `POST /api/tasks/{id}/split`.
- **What changed? (BL-FR-27).** Moving a task out of Blocked asks one optional line, saved to its progress log.
- **Repeated blocks (BL-FR-28).** The third block suggests breaking it down or adding an obstacle on the task.
  Migration `V77__task_block_count.sql`.
- **Suggest smaller tasks (BL-FR-29).** With AI on, Claude fills the rows; nothing is saved until the participant saves.

### Added in phase 3
- **Gap question and kind (BL-FR-17, BL-FR-18).** The step form's Resources field now asks "What is missing, and who or
  what could supply it?", with an optional **Kind of gap** that shows the suggested helper type. Migration
  `V76__step_gap_kind_and_origin.sql` (additive).
- **Turn this gap into a step (BL-FR-19, BL-FR-20).** From a step with gap text (Steps page and Vision Map) or from any
  open, non-exempt obstacle (Obstacles page), a pre-filled "Find a {helper} for {gap}" step is added before the work
  that needs it, optionally with a To Contact partner. An obstacle moves onto the new step and to In Progress.
- **Link back (BL-FR-21).** A "find help" step shows "Created to cover a gap in S-012"; archiving it asks whether to
  archive the partner it created too.
- **Plan check (BL-FR-22).** New `GAP_NEEDS_HELP` issue: "Step S-014 is missing a skill. Who could help?"
- **FR-82 reuse (BL-FR-23).** Strengths and Gaps' learning step is created by the same logic.

### Added in phase 2
- **Outcome-only coaching (BL-FR-11 to BL-FR-13).** The dream and goal forms (Dreams page, Goals page and the Vision Map)
  say "describe the outcome; gaps come in the steps". A soft, dismissible note appears when the text names a limit
  ("can't afford", "if I have time"). The phrase list is in `frontend/src/utils/limitPhrases.ts`, English only.
- **Goal coaching question (BL-FR-14).** "What can block this goal?" is now "Which steps will need something you don't
  have yet?" in the plan assistant help and `CLAUDE.md`.
- **Blocker counts (BL-FR-15, BL-FR-16).** Dream and goal rows on the Vision Map, and a Blockers column on the Goals
  table, show "2 blockers · 1 blocked task", linking to the Obstacles page filtered by dream or goal (new `goalId`
  filter). No add-obstacle action at these levels; the obstacle form offers "Add a step first" when there are no steps.
- **Risks on steps (BL-FR-37, BL-FR-38, BL-FR-39).** Build my plan's risk card offers the plan's steps or "A new step for
  this risk, in: {goal}" (saved as a step "Deal with: {risk}"), never "The whole dream"; Add refuses a risk without one.
  The plan assistant only proposes and saves risks on a step. AI-suggested risks keep a step key only. The Dream Coach
  system prompt states the outcome-only and placement rules.

### Changed in phase 2
- The phase 1 bridge is gone: the AI Plan Builder and plan assistant now create obstacles through the same placement
  rule as the Obstacles page. Only the Excel import still saves unplaced obstacles (from older workbooks).

### Added in phase 1

- **Placement rule (BL-FR-01, BL-FR-02, BL-FR-04).** A new obstacle needs a step or task; its goal and dream are worked
  out from it. Partner conflicts with worksheet answers may stay off the steps.
- **Moves follow (BL-FR-08).** Moving a task, step or goal re-derives the goal and dream of the obstacles on it.
- **"Not on a step yet" (BL-FR-03, BL-FR-05, BL-FR-06, BL-FR-07, BL-FR-09).** One **Where is this blocker?** picker on
  the Obstacles page, a **Placed on** column, a count chip and banner, a **Move to a step** row action, and a dashboard
  attention item. Older dream-level obstacles are kept as they are until moved.
- **Which obstacle first (BL-FR-10).** Placed obstacles rank ahead of unplaced ones on a tie.
- **Excel (BL-FR-40, BL-FR-41).** Export adds **Placed on** with "Not placed" highlighted. Import now reads the
  Obstacles sheet and reports dream-only rows as "Imported, needs a step (N)" in a new `warnings` list.

### Changed
- `/api/obstacles/priority`: an obstacle on a task or step now holds up only that task or the tasks under that step.
  Before, its derived dream would have counted every Blocked task in the dream.

### Decisions taken during phase 1
- Resolved and Accepted obstacles are not counted as "Not on a step yet" (they need no action).
- Excel import skips Resolved and Accepted obstacle rows with a reason, because the sheet holds no root cause or
  alternatives, which the app requires for those statuses.

---

## [15.0.0] — All 6 phases built; awaiting UAT, the live quality-test run and the Khmer review

Implements [BRD 15.0.0](BRD%20Sprint%202/BRD_VMS_v70.md): a page assistant and helpers on the Modules, module, Assessment,
Obstacles, Communication and Work Style pages. Two migrations: `V73__ai_use_work_style.sql` and
`V74__ai_page_switches.sql`.

### Added
- **Phase 1, page assistant (AH-FR-01 to AH-FR-12).** One side panel on the six routes, with **Help** and
  **Help with this** buttons, program help and rule checks that work without AI, a chat that sees the unsaved form,
  and change cards that only fill the form. Section B of the BRD decides what each page sends to Claude.
  `POST /api/ai/pages/assistant/check` and `/proposals`; chat through `/api/ai/chat` with `assistantPage`.
  The Dream Coach steps aside on these pages. Admin **Page assistant quality** card with per-feature metrics and the
  AHBO-01, 03 and 04 baselines (`GET /api/ai/pages/metrics`).
- **Phase 2, Obstacles (AH-FR-31 to AH-FR-39, AH-FR-41, AH-FR-42).** Classify, root cause in place, solutions, next
  task, partner matching, blocked tasks without an obstacle, which first, solved before.
- **Phase 3, Communication (AH-FR-43 to AH-FR-50, AH-FR-52 to AH-FR-54, AH-FR-61 to AH-FR-67).** Field guide, fill from
  a sentence, check, tone, rebuild, objections, follow-up list and draft, meeting prep, thank-you, which first, practise
  this ask, earlier messages as context.
- **Phase 4, Modules (AH-FR-13 to AH-FR-22).** Which module next (rule and AI), journey summary, answers in place,
  refine with kept rows, explain, check before saving, modules done elsewhere.
- **Phase 5, Assessment and Work Style (AH-FR-23 to AH-FR-30, AH-FR-59, AH-FR-60, AH-FR-68 to AH-FR-77, AH-FR-79).**
  Statement explanations, richer explanation, practise this chain, 4-week retake reminder, what changed; what my result
  means, put my style to work, balance my partners, estimate a partner's style, working with a partner, adapt to this
  partner, and the **Let AI helpers use my work style** switch (off by default).
- **Phase 6 (AH-FR-40, AH-FR-51, AH-FR-57, AH-FR-58, AH-NFR-08 to AH-NFR-12).** Conflict and criticism help (private
  note only when ticked; crisis wording gets the safety response), read a reply (never stored), per-page and per-cohort
  switches, program help editable through the interface text, the Khmer review export (`docs/km-review-v15.csv`, 447
  strings) and the quality test set (`page-assistant-eval/cases.json`, 44 cases, with a live run gated on
  `PAGE_EVAL_ANTHROPIC_KEY`).

### Fixed
- A page assistant proposal for an obstacle or message with linked plan items failed: linked records load lazily and
  the proposal view was read outside a transaction. Found while building Phase 2; regression test added.

### Still to do
- UAT, a live run of the quality test set with the pilot model, and the Khmer review of the 447 drafts.
- Lead-coach approval of the fixed practices per barrier and per work style (AH-FR-72).
- The open questions in the BRD, in particular the $6 share of the monthly cap (measure first) and the default of the
  work-style switch.
- AH-FR-78 (keep the previous work-style result) stays a later improvement.

## [11.0.0] — All 8 phases built; awaiting UAT, the live sample run and the Khmer review

Implements [BRD 11.0.0](BRD%20Sprint%202/BRD_VMS_v70.md): AI plan builder improvements.

### Phase 1 — measure and fix the base (2026-11-06)

- **Ratings on plan suggestions (PB-FR-34).** Vision area, dream, goal, step and
  plan check answers carry a `requestId` and show thumbs up or down.
- **Outcome counts (PB-FR-35).** Each answer records how many items it
  suggested, how many were added as they were, and how many after editing.
  Counts only (migration V63).
- **Admin metrics (PB-FR-36).** *Plan builder quality* card on AI settings:
  acceptance, edits, ratings and cost per feature for the last 7, 30 or 90 days.
- **Dates checked on the server (PB-FR-15).** A suggested goal after its
  dream's date, or step after its goal's date, comes back without a date
  instead of being shown as if it fit.
- **All-or-nothing add with undo (PB-FR-31, PB-FR-32).** Goals and steps from
  the plan assistant are saved in one request; if one fails, none is saved.
  *Undo* archives what was just added.
- Vision areas and dreams from the start assistant are still added one at a
  time through the normal endpoints; only their counts are reported.

### Phase 2 — Build my plan guide and drafts (2026-11-06)

- **Build my plan (PB-FR-01, PB-FR-02, PB-FR-04).** A button on each dream opens
  `/dreams/:id/build`: six stages (Clarify, Goals, Steps, Tasks, Helpers and
  risks, Check and add) on one screen. Any stage can be skipped or revisited;
  the stepper shows new items per stage, and Check and add lists what blocks
  adding and what is worth a look.
- **Starts from the existing plan (PB-FR-03).** Existing goals and steps are
  shown and never changed; new steps can go under existing goals and new tasks
  under existing complex steps.
- **Works without AI (PB-FR-05).** Each stage has the program's own questions
  and manual add buttons; AI suggestion buttons appear only when AI is available.
  Steps can be suggested for a goal that is still only in the draft.
- **Drafts on the server (PB-FR-30, PB-FR-33, PB-NFR-09).** Saved as you work,
  resumed on any device, private to the owner, never plan data, removed after
  14 days (daily job), on add, on discard, with the dream and with the account
  (migration V64).
- **All-or-nothing add (PB-FR-31).** Goals, steps and tasks from the draft are
  saved in one transaction with the normal create rules; a problem names the
  item and nothing is saved. Undo now covers tasks.
- The existing plan assistant card stays on the dream page (PB-FR-07).
- Not yet: answering clarifying questions in place (Phase 3), AI task and
  helper/risk suggestions (Phases 4 and 5); the Helpers and risks stage shows
  the program's questions and links to Partners and Obstacles for now.

### Phase 3 — clarify and refine (2026-11-06)

- **Clarify the dream (PB-FR-08, PB-FR-10).** In the Clarify stage the plan
  builder asks up to three questions, one at a time, answered in place. A
  ticked answer is saved into the dream (why it matters, success, target date);
  nothing is saved otherwise.
- **Answers are used (PB-FR-09).** Answers are kept in the draft and sent with
  every later goal and step suggestion. A question asked while suggesting goals
  or steps is answered in place; **Suggest anyway** skips it (PB-FR-11).
- **Refine (PB-FR-19 to PB-FR-21).** Fewer, More, Smaller, Bolder, Earlier or
  Later, with an optional note, replace the suggestions the participant has not
  edited or locked, in place. **Another option** swaps one suggestion.
- The participant's answers, notes and kept items go to Claude inside the data
  block only, never in the instructions (AI-NFR-13); a test checks this.
- AI answers now update the draft from its latest state, so edits made while
  waiting are not lost.

### Phase 4 — richer steps and the task builder (2026-11-06)

- **Steps have effort and order (PB-FR-12).** Steps store estimated hours and
  the step of the same goal they start after (migration V65), through the normal
  step API too. Step suggestions now carry priority, complexity, effort and
  order; a suggested date before the step it waits for is left for the
  participant to pick (PB-FR-15).
- **Steps for all goals (PB-FR-13).** One button suggests steps for every goal
  in the guide that has none yet.
- **Task builder (PB-FR-14).** Suggest 2 to 8 tasks for a complex step, saved or
  only in the draft, each with owner, due date (within the step's date),
  priority and hours. Tasks can be refined, locked and swapped, and are counted
  in the plan builder metrics.
- The one-off plan assistant card keeps the suggested priority, complexity and
  effort when adding steps.
- Not yet: the regular step form and the Excel workbook do not show effort or
  order.

### Phase 5 — helpers and risks (2026-11-06)

- **Helpers (PB-FR-23).** The plan builder names the kinds of helpers a plan
  needs. The participant's own partners are matched on the server by support
  type and role, so partner names and contact details never go to Claude. A
  helper links a matching partner (only where that partner has no goal or step
  link yet, so nothing is overwritten) or becomes a new "To contact" partner.
- **Risks (PB-FR-24, PB-FR-25).** Up to five likely obstacles, each with type,
  severity, a first way to handle it, and the kind of helper that fits it from
  the CLAUDE.md guide. Added as Open obstacles, with the helper as the required
  partner.
- **Fears only when asked (PB-FR-26).** The fear journal is read only when the
  participant ticks it for that request, and only fears of this dream or of no
  dream; such risks are labelled.
- **Outreach (PB-FR-27).** After adding, a message draft for each new contact to
  copy and send.
- **Resources (PB-FR-40).** Approved resources first, others marked "check
  before use". The approved-resource rules now live in one place
  (`AiResourceIdeas`), shared with resource ideas.
- Undo also archives the partners and obstacles the add created; links given to
  existing partners stay.

### Phase 6 — check, fix, capacity and quality (2026-11-06)

- **Check my draft (PB-FR-28).** The plan check runs on the draft before it is
  saved: built-in checks (owner, date, past dates, after the goal, before the
  step it waits for, task after its step, resources, complex without tasks,
  goals without steps) always, and Claude's vague, timing and gap issues when AI
  is on. Checking saves nothing.
- **Fixes (PB-FR-29).** One click for clear fixes (make it mine, use the parent's
  date, go to Steps or Tasks). **Fix with AI** proposes a clearer title, a new
  date or the missing step, applied only if the participant chooses.
- **Hours a week (PB-FR-16).** The participant's hours are remembered (migration
  V66). Weeks where saved and new work pass them are flagged; **Spread the
  dates** moves new work a week at a time, only into weeks with room and never
  past its step's or goal's date.
- **Plan model (PB-FR-39).** Admins can set a separate model for plan building;
  other AI features keep the main model.
- **Sample set (PB-NFR-08).** 20 fixed sample dreams (10 English, 5 Khmer, 5
  vague) with a check that the set stays complete, and an opt-in run against the
  real API that checks dates and Khmer answers and reports cost
  (`PlanBuilderEvalRunTests`, see README). Not yet run with a live key.
- **Khmer review (PB-NFR-06).** `frontend/scripts/export-km-review.mjs` exports
  the 221 V11 Khmer drafts to `docs/km-review-v11.csv` for the reviewer (D-4).
  Not yet reviewed.

### Phase 7 — plan assistant (2026-11-07)

- **Plan assistant panel (PB-FR-41 to PB-FR-44).** On the Plan page and in Build
  my plan, beside the page on wide screens and full screen on smaller ones.
  **Help with this section** on each Plan page stage, Milestones and each builder
  stage. Shows what it is helping with, follows the builder stage unless the
  topic is kept, and offers three quick questions per section.
- **Section-only help (PB-FR-45, PB-NFR-12).** Chat answers see only the
  section's items and its plan check; never partner names or contacts.
- **Change cards (PB-FR-46 to PB-FR-48).** Small changes checked on the server
  against the section, the date limits and the owner rule; applied to the draft,
  or saved to the plan through the normal rules, only by choice. Rated and
  counted as `PLAN_ASSISTANT`.
- **Without AI (PB-FR-49).** The program's help, guiding questions and the
  rule-based check still show.
- **One assistant on screen (PB-FR-50).** The Dream Coach button steps aside on
  these pages; conversations are tagged with dream and section (migration V67).
- 125 more Khmer drafts in `docs/km-review-v11.csv`.

### Phase 8 — closing the gaps (2026-11-07)

- **Session limit (PB-NFR-03).** A Build my plan session (its draft) uses at
  most 15 AI requests. Past that, AI requests about that dream answer 429, the
  plan checks fall back to their rules, and the guide says why and carries on
  as a form. The guide shows how many requests are used. Crisis messages are
  never held back (migration V68).
- **Requests and cost per finished plan (PB-FR-36).** Every AI request in a
  session carries the session's key (migration V69), so each plan added from
  the guide records its exact requests and cost. The admin card shows finished
  plans with averages, and per feature the requests and cost per finished plan.
- **Arrange before adding (PB-FR-22).** Move up, Move down, Merge with the next
  one and Split into two on new goals, steps and tasks.
- **Continue into the guide (PB-FR-06).** After adding dreams, the dream
  assistant links to Build my plan for each.
- 15 more Khmer drafts.

## [10.0.0] — In progress (phases 1 to 6 built; phase 7 in part)

Implements [BRD 10.0.0](BRD%20Sprint%202/BRD_VMS_v70.md): security hardening to the OWASP Top 10:2025.
No new user features.

### Phase 1: urgent fixes

- **Fixed** a disabled account could still sign in and use the API: `UserStatus.DISABLED`
  was stored but never checked (SEC-01-05). `AppUserPrincipal.isEnabled()` now reflects
  the status, so sign-in fails with the usual "Invalid email or password.", and
  `JwtService.isValid` refuses a token issued before the account was disabled.
- **Added** sign-in attempt limits (SEC-07-01, SEC-07-02, `LoginAttemptLimiter`): 5 wrong
  passwords for one email within 15 minutes lock that email for 15 minutes; 50 failures
  from one network lock that network for the window. Unknown emails are counted the same
  way, so the lock does not reveal who is registered. The answer is 429 with a
  `Retry-After` header. A successful sign-in clears the count; a completed password reset
  lifts the lock. All four numbers are environment variables.
- **Added** security headers on every API response (SEC-02-01, SEC-02-02): a CSP that
  allows nothing to load (`default-src 'none'; frame-ancestors 'none'`), HSTS on every
  response (Render ends TLS at its proxy, so Spring's HTTPS-only default never sent it),
  `Referrer-Policy` and `Permissions-Policy`. `X-Frame-Options` and `nosniff` were already
  sent by Spring's defaults.
- **Added** security headers for the frontend in `render.yaml`: CSP (scripts, fonts and
  styles only from the site; images from any https URL for dream pictures; API calls only
  to the backend), HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`,
  `Permissions-Policy`. Checked in headless Chrome against a local build: 0 CSP violations
  across the sign-in pages and 21 signed-in pages.
- **Added** an explicit upload limit of 10 MB (SEC-02-07). A larger file now gets 413 with
  a clear message instead of a 500.
- **Changed** `SETTINGS_ENCRYPTION_KEY` is required outside local/test (SEC-04-03, SEC-02-03):
  at least 32 characters and different from `JWT_SECRET`, or the backend refuses to start.
  `render.yaml` generates it. Values sealed before V10 with the JWT-derived key still
  decrypt, so the saved Claude key keeps working; it is re-sealed with the new key the next
  time an admin saves it.
- **Changed** the client-IP helper moved from `AuthController` to `util/ClientIp` so sign-in
  and password reset share it.
- **Added** `SecurityHardeningFlowTests` (9), `LoginAttemptLimiterTest` (9), and new cases in
  `SecretCipherTest` and `PasswordResetServiceTest`. Backend suite: 361 tests, all passing.

**Deploy note:** pushing this with the Render Blueprint creates `SETTINGS_ENCRYPTION_KEY`
automatically. A backend deployed without the Blueprint must have it set first, or it will
not start.

**Not yet done from SEC-07-02:** registration still answers "Email is already registered.",
which tells a caller an email has an account. Fixing it properly needs email verification
(see the BRD's open questions).

### Phase 2: access control

- **Added** role rules by path in `SecurityConfig` (SEC-01-03): `/api/admin/**` is for ADMIN only
  and `/api/coach/**` for COACH or ADMIN, checked before any controller or body validation. A
  plain user now gets 403 on all 38 in every case; before, 16 of them answered 400
  because the body was validated before the service's role check (none was ever open).
- **Changed** the nine copies of `requireAdmin()`/`requireCoach()` in services now call one
  rule, `security/Roles`, kept as a second layer behind the path rules.
- **Changed** the five AI plan and resource endpoints check that the dream, goal, step or
  vision area is the caller's before checking whether AI is available (SEC-01-02), so
  another user's record answers 404 whatever the AI state. Before, they answered 503 first
  (ownership was still checked when AI was on).
- **Added** `AccessControlSweepTests` (SEC-01-08, SAC-04), which reads every route from
  Spring's own route table: all 233 must answer 401 without a token (except the 7 public
  ones); all 38 admin and coach routes must answer 403 to a plain user; and the 106 routes that
  take a record ID must answer 404 when user B uses user A's record, with A's records unchanged
  afterwards. IDs inside request bodies (parent dream, goal, step, task, partner) are checked
  the same way. A new endpoint is covered automatically; one with an unknown kind of ID fails
  the test until it is added. Planting an ownership bug on goals made the sweep fail on the goal endpoints and on the
  body check, as it should.
- **Added** two guards in the same test: every write route under `/api/coach` must be on a
  short list of coach actions that change no participant data (SEC-01-04), and no request
  body may carry a field such as `userId`, `role`, `archived` or `createdAt` (SEC-01-06).
  All 57 request bodies passed.
- **Added** `CoachingFlowTests` case: a coach cannot read or change a participant's records
  through the participant's own endpoints (404), only through the coach workspace.
- **Added** `utils/safeUrl.ts` in the frontend (SEC-01-10): resource links and dream images
  are shown only when they are http or https addresses; anything else, such as
  `javascript:`, shows as plain text. The server already limited both fields;
  `LinkFieldValidationTest` now proves it.

### Phase 3: sessions

- **Added** server-side sessions (SEC-07-03, migration `V61__auth_sessions.sql`). Every sign-in
  opens one; the access token names it (claim `sid`), and every request checks that the
  session is still open and belongs to the same active user, in one query that replaced the
  old user lookup. Ending a session stops its tokens at once.
- **Changed** access tokens last 30 minutes instead of 24 hours (SEC-07-04). A refresh token
  (random 256 bits, stored on the server only as a SHA-256) renews them through the new public
  `POST /api/auth/refresh`, and is replaced on every use. A replaced token used again within
  30 seconds is two tabs racing (409, retry); later it means the token was copied, and the
  session ends. "Remember me" sessions last 30 days, others 12 hours.
- **Added** `POST /api/auth/logout`, which ends the session on the server. A password change
  ends every other session (the one making the change stays); a password reset ends all.
  Account deletion removes the sessions; ended sessions are deleted daily after 7 days.
- **Changed** access tokens are stricter (SEC-07-09): HS256 with the app key only (so
  `alg: none` is refused), issuer `vision-mapping`, and an expiry, subject and session are
  required.
- **Changed** the frontend keeps the access token in memory only (SEC-07-05); browser storage
  holds just the refresh token and the user's name. Each page load renews the session first
  (protected pages wait for it); the token is renewed a minute before it runs out; a 401 is
  answered by renewing once and retrying, including for downloads and the Dream Coach stream.
  Tabs take turns renewing (Web Locks) and read the newest token, so they never spend the same
  one. Signing out in one tab signs out the others. Being offline never signs anyone out.
- **Note:** sessions saved by earlier versions hold a 24-hour access token the server no longer
  accepts, so everyone signs in once after this deploy.
- **Why not an HttpOnly cookie:** the frontend and API are on separate `onrender.com`
  subdomains. That domain is on the Public Suffix List, so browsers treat them as different
  sites and would block the cookie as third-party. Revisit with a custom domain.
- **Added** `SessionFlowTests` (15), new cases in the password tests, and rewritten frontend
  auth tests (`AuthContext.test.tsx`, `AuthContext.expiry.test.tsx`, `ProtectedRoute.test.tsx`).
  Backend: 393 tests pass; frontend: 443. Checked in headless Chrome against a local build with
  2-minute tokens: sign-in, reload, two tabs at once, background renewal, logout in one tab
  ending both, refresh token refused after logout, no CSP violations.

### Phase 4: injection and data integrity

- **Added** formula-injection protection on Excel export (SEC-05-04). Values were already
  written as text; one that starts with `=`, `+`, `-`, `@`, tab or carriage return now also
  gets Excel's quote-prefix style, so it stays text even after someone edits the cell. Nothing
  visible changes, and an import reads the same value back.
- **Changed** Excel import refuses, before the backup snapshot and before anything is saved
  (SEC-05-05, SEC-08-02): files not named `.xlsx`; macro-enabled workbooks, even when renamed
  to `.xlsx`; files that are not workbooks (a clear message instead of a 500); more than 30
  sheets or 5,000 rows in a sheet. POI's zip-bomb checks are set explicitly (a part may not
  inflate more than 100 times or past 50 MB). Error messages no longer include internal
  exception text.
- **Changed** a formula cell is imported as the value it last showed, never as its text and
  never evaluated (SEC-05-05).
- **Changed** each imported row is checked with the same rules as the form before it is saved
  (SEC-08-01). A row that fails, such as a 161-character vision area name, is skipped with the
  reason ("name: size must be between ...") and the other rows still import, instead of the
  database refusing it later.
- **Changed** every text, list and map field in a request body now has a maximum size
  (SEC-05-09). 13 had none: passwords, the sign-in email, the reset token, status and language
  fields, the AI model, the reorder lists and module field labels. A new guard in
  `AccessControlSweepTests` fails the build for any new field without one.
- **Changed** records sent to Claude go through one helper, `AiContextBuilder.asParticipantData`,
  which wraps them in the data block and neutralises every angle bracket inside it
  (SEC-05-07). Before, each field was neutralised by `clip()`, but a value that skipped it could
  have closed the block. Claude's output still never saves or sends anything by itself.
- **Added** `ExcelSecurityFlowTests` (8), `ParticipantDataBlockTest` (2), and
  `security-sinks.test.ts`, which fails if the frontend ever uses `dangerouslySetInnerHTML`,
  `innerHTML`, `eval` or similar (SEC-05-02, SEC-05-03; none is used). Backend: 404 tests
  pass; frontend: 444.
- **Checked, no change needed:** SQL is parameterised everywhere; the only SQL built from strings
  uses table names from a fixed list in code (SEC-05-01). Emails are plain text with fixed
  subjects and recipients from the database (SEC-05-06). JSON never accepts type names from a
  request (SEC-08-05).
- **Not done:** SEC-05-08 (checking Claude's replies for leaked instructions or other users'
  data) is a Should and is left for later. Claude is only ever given the caller's own records,
  so another user's data cannot appear in a reply.

### Phase 5: logging and alerting

- **Added** a security event log (SEC-09-01 to SEC-09-03, migration `V62__security_events.sql`):
  sign-ins (success, failure, lock), registration, logout, password change and reset, refresh
  token reuse, invalid tokens, refused requests (403, another user's record, rate limits), role
  changes, coach views of a participant, share links created, opened (and refused) and stopped,
  Excel import and export, account export and deletion. Each row has the time, account number,
  network, target and outcome; never a password, token, key, email address or user text (a failed
  sign-in keeps a SHA-256 of the email). Events are saved in their own transaction, so a refused
  sign-in is recorded even though its request rolls back.
- **Added** an audit trail of admin changes (SEC-08-06) through one annotation, `@SecurityAudit`:
  AI settings, the Claude key, approved resources, module content and order, interface text,
  cohorts and members, and issue triage record who did what to which record, and whether it
  worked.
- **Added** the log is append-only: its repository has no update or delete except the daily job
  that removes rows older than 365 days. Rows stay when an account is deleted (they hold only the
  account number).
- **Added** alerts (SEC-09-04): 10 failed sign-ins for one email or 50 from one network within 15
  minutes, 20 refused requests by one user, a reused refresh token, the admin role granted, and
  the Claude key changed or removed. Each goes to the log as a `SECURITY ALERT` line, at most once
  an hour, and is emailed to `SECURITY_ALERT_EMAIL` when that is set (new in `render.yaml` as a
  dashboard value).
- **Added** Settings → Security log for admins (SEC-09-05): filter by event, outcome and account,
  with the recent alerts on top. Read-only; there is no endpoint that changes the log.
- **Fixed** with no mail server configured, the password reset email wrote the live reset link to
  the log in every environment, so anyone reading production logs could take over that account
  (SEC-09-07). The link is now printed only on a local or test run. Reminder and reset mail logs
  mask email addresses (`mo***@gmail.com`).
- **Added** `docs/SECURITY.md`: how to report a vulnerability, the controls in place, the log and
  alerts, and the incident response plan with exact steps to disable an account, end all sessions
  and rotate each secret (SEC-09-06).
- **Added** `SecurityLogFlowTests` (11) and `SecurityLogPage.test.tsx` (2). Backend: 415 tests pass;
  frontend: 446.
- **Not done:** an AI budget-spike alert (SEC-09-04 lists it); the V9 80% budget warning still
  applies.

### Phase 7, part A: error handling, rate limits and passwords

- **Added** a 12-character `reference` to every error response (SEC-10-02). A 500 or 503
  logs its real cause under the same reference; the client sees only a safe message, and
  the frontend shows the reference for server faults so the user can report it.
- **Fixed** a failed session check (database down or timing out) let the exception escape
  the token filter. It is now refused with 503 before any endpoint runs, public ones
  included (SEC-10-01, SAC-14). Database failures elsewhere answer 503 instead of 500.
- **Added** timeouts for the mail server (10 s) and the database (connection 5 s, query
  30 s); Claude (60 s) and Redis (0.5 s) already had them (SEC-10-04).
- **Added** `RequestRateLimiter` (SEC-06-02): registration per network, join codes per
  account and per network, share link openings per network and Excel imports per account,
  each answering 429 with `Retry-After`. The AI daily limit now sends `Retry-After` too.
  Join codes already met SEC-06-03 (about 40 bits, replaceable, dead when archived).
- **Added** `PasswordPolicy` (SEC-07-06): common and breached passwords, the account's own
  email and the app's name are refused at registration, password change and reset.
  Tests now use an uncommon password instead of `Password123`.
- Checked, no change needed: cache keys always name the user and fail without one
  (SEC-10-05, now with a unit test); imports, cascades and account deletion already run in
  one transaction (SEC-10-03); failed Claude calls return only a generic message.
- Tests: `ErrorHandlingFlowTests`, `RateLimitFlowTests`, `RequestRateLimiterTest`,
  `PasswordPolicyTest`, `UserScopedKeyGeneratorTest` (SEC-10-06).
- Not yet done in Phase 7: two-factor sign-in (SEC-07-07), the threat model (SEC-06-01),
  abuse cases in acceptance criteria (SEC-06-04) and the final ASVS Level 2 check.

### Phase 6: supply chain

- **Added** `.github/workflows/ci.yml`, the repository's first CI (SEC-03-01, SEC-03-04): on every
  push and pull request to `main`, and weekly, it runs the backend tests, the frontend build and
  tests (installed with `npm ci`), and a security scan. The scan builds the backend image and
  checks it with Trivy (OS packages and Java libraries), checks the frontend lock file including
  build tools, and runs `npm audit` on production packages; any High or Critical issue with a
  fix fails the build. On `main` it saves CycloneDX software bills of materials for 90 days.
  Actions are pinned to commit SHAs and Trivy to version and digest; `actionlint` passes.
- **Added** `.github/dependabot.yml`: weekly, grouped update pull requests for Maven, npm, Docker
  images and GitHub Actions (SEC-03-03).
- **Changed** Render deploys only after the CI checks pass (`autoDeployTrigger: checksPass`), and
  the frontend builds with `npm ci` instead of `npm install` (SEC-08-03, SEC-03-02).
- **Changed** the backend image pins both base images to version and digest
  (`maven:3.9.16-eclipse-temurin-17`, `eclipse-temurin:17.0.21_9-jre-alpine`) and runs as a
  non-root `app` user (SEC-03-05, SEC-02-06).
- **Added** `backend/maven-settings.xml`, used by the Dockerfile and CI: every Maven request goes
  to Maven Central. Before, some libraries' POMs made Maven also try a Gradle repository, an
  Amazon S3 bucket and GitHub Packages.
- **Fixed** frontend build-tool advisories by updating the lock file within the existing version
  ranges (`browserslist`, `nanoid`, `source-map-js`, `vite` 7.x, `baseline-browser-mapping`).
  Production packages had none. Two Critical `tinypool` advisories in the Vitest test runner
  remain, accepted in `.trivyignore.yaml` until 7 Dec 2026: the fix needs Vitest 4, which npm
  10.9.2 cannot install here (an npm peer-resolution bug).
- **Added** the supply-chain section of `docs/SECURITY.md`: update deadlines (Critical 7 days,
  High 30 days), the checklist for adding a dependency, and the GitHub settings the owner must
  turn on (branch protection with required checks, two-factor authentication, Dependabot alerts).
- IMAGE_SCAN_RESULT

## [9.0.0] — All 9 phases built; awaiting UAT

Implements [BRD 9.0.0](BRD%20Sprint%202/BRD_VMS_v70.md): Claude AI integration, which first brings
back coaches and cohorts (decisions D-1, D-6 to D-8).

### Phase 1: cohorts and coaches

- **Added** the COACH role, cohorts with join codes (migration `V52__cohorts_and_coaching.sql`),
  and joining at registration (`/register?code=...`) or from Account settings.
- **Added** Cohorts page for admins: create, name the coach, start date, new join code,
  members by email, archive.
- **Added** Coaching page for coaches: their cohorts' participants, quietest first, with
  the six objectives and an at-risk flag after 7 days with no activity. A read-only
  participant view shows the plan; journals only when the participant shares them.
- **Added** coach comments on a participant's plan, shown on the participant's Today page.
- **Changed** `CLAUDE.md` rule 14 now names the coach exception. Every coach request is
  checked on the server; anyone outside the coach's active cohorts answers 404.
- **Added** `CoachingFlowTests` (7) and `e2e/coaching.e2e.ts`, which runs only when
  `PGPASSWORD` is set because it promotes a test account to admin.

### Phase 2: partner view and coach pitch rating

- **Added** share links (v0.1 FR-10): on a dream's page, a participant makes a read-only
  link for a partner or mentor, optionally naming the partner and what they are asking
  for. Links end after 30, 90 or 365 days and can be stopped at any time; the owner sees
  how often each was opened. Migration `V53__plan_shares_and_pitch_rating.sql`.
- **Added** the public page `/shared/{token}`: one dream's goals and steps, progress and
  the ask, with no sign-in. Journals, tasks, step owners and other dreams are never shown.
  Only a SHA-256 of the token is stored, so the link is shown once.
- **Added** coach rating of a pitch (v0.1 FR-11): the coach's participant view shows the
  module 11 pitch with a 1 to 5 rating and feedback; the participant sees it on the
  module page. Changing the pitch clears the rating so it always matches.
- **Added** `PlanShareFlowTests` (4), a pitch test in `CoachingFlowTests`, and
  `SharedPlanPage.test.tsx` (2). Khmer drafts for every new string.

### Phase 3 groundwork: AI settings

- **Added** Settings → AI settings for admins (AI-FR-24): enter, replace or remove the
  Claude API key without a restart, choose the model, set the monthly budget ($20 by
  default, D-3) and turn AI on. The key is stored AES-GCM encrypted (migration
  `V54__ai_settings.sql`); only its last four characters are shown. **Test connection**
  looks up the model through the Models API, so it costs nothing.
- **Added** the `anthropic-java` SDK and the optional `SETTINGS_ENCRYPTION_KEY` and
  `ANTHROPIC_API_KEY` environment variables (a saved key takes priority).
- **Added** `AiSettingsFlowTests` (4), `SecretCipherTest` (3), `AiSettingsPage.test.tsx` (2).

### Phase 3: AI foundation

- **Added** AI consent (AI-NFR-03): one switch in Account settings, also offered on the
  Dream Coach page. Every give and withdraw is recorded. Without it, no AI runs.
- **Added** the Dream Coach page (`/dream-coach`): conversations kept until deleted
  (AI-FR-25), replies labelled "AI suggestion" (AI-FR-05), thumbs up/down (AI-FR-06),
  answers in English or Khmer (AI-NFR-16). Plan and module context come in Phase 4.
- **Added** one backend path to Claude (`ClaudeClient`, official Java SDK, low effort,
  server-side refusal fallback on Opus and Sonnet) with coaching guidelines that decline
  financial, legal, medical and therapy advice and forbid invented facts (AI-NFR-08, -10,
  -11, -13).
- **Added** spend control (AI-NFR-15): the monthly budget pauses AI when reached, a
  warning at 80%, and a per-person daily message limit. Spend is shown on AI settings.
- **Added** the fallback (AI-NFR-02): when AI is off, over budget or unreachable, the
  API answers 503 "AI help is temporarily unavailable", nothing is saved, and the rest
  of the app is unaffected.
- **Added** crisis handling (AI-NFR-09, D-5): crisis words in English or Khmer get a
  caring reply with the help lines (editable on AI settings) without calling Claude, and
  Claude can flag one itself. The coach sees a wellbeing alert on the Coaching page (who
  and when, never the text); with no coach, administrators see it.
- **Added** the usage log (AI-NFR-14): time, feature, model, tokens, cost, outcome and
  rating, no text. Deleting an account deletes the chat history and consent record and
  removes the user from log rows, which still count toward the month's spend.
- **Added** migration `V55__ai_foundation.sql`, `DreamCoachFlowTests` (6) and
  `DreamCoachPage.test.tsx` (4).

### Phase 4: Dream Coach

- **Added** the Dream Coach on every screen (AI-FR-01): a button opens a side panel; the
  conversation carries on between pages. Hidden while AI is switched off.
- **Added** three quick questions per kind of page (AI-FR-02), such as "Help me start this
  exercise" on a module or "What should I do first today?" on Today.
- **Added** the context builder (AI-FR-01, AI-NFR-04, AI-NFR-13): the dream or module on
  screen, the plan, tasks due within a week, and on journal pages the attitude check-ins,
  fear log and open obstacles. Never partner names or contacts, never private conflict
  notes. Records are wrapped as data and angle brackets are neutralised, so text in a
  journal cannot change Claude's rules.
- **Added** streamed replies (AI-NFR-01): `POST /api/ai/chat/stream` sends server-sent
  events; the saved reply replaces the streamed text when it is done. A crisis marker at
  the start is held back, never shown. If the browser leaves, the reply is still saved
  and counted.
- **Added** "Based on your plan and your tasks" under each reply (AI-FR-05), stored with
  the message (migration `V56__ai_message_context.sql`), and a copy button.
- **Added** 3 tests to `DreamCoachFlowTests`, `aiFocus.test.ts` (3) and
  `DreamCoachLauncher.test.tsx` (2).
- **Added** ways to keep chats short: **Delete all conversations** on the Dream Coach page,
  **Clear this chat** in the side panel, and a note suggesting a new conversation once a
  chat reaches 20 messages (only the latest 20 are sent to Claude, and long chats cost
  more). `DELETE /api/ai/conversations`; one more test on each side.

### Phase 5: goal and plan builders

- **Added** the plan assistant on each dream's page: **Suggest goals** turns the dream into
  1 to 5 SMART goals (AI-FR-07); **Suggest a stretch goal** offers one bold goal (AI-FR-10);
  **Suggest steps** breaks a chosen goal into 3 to 10 steps with owner, date, resources and
  people (AI-FR-08). Every suggestion is shown as an editable draft with a reason; only the
  ones the participant ticks and adds are saved (AI-FR-04, AC-09). A vague dream or goal
  gets one clarifying question instead of guesses (AI-FR-03).
- **Added** **Check my plan** (AI-FR-09): built-in rules always flag a missing owner, date
  or resources, a goal with no steps, a step due after its goal and overdue steps, so they
  work with AI off (AC-10, AI-NFR-02). With AI, Claude adds vague steps, unrealistic
  timing and gaps, each with a fix; issues pointing outside the participant's plan are
  dropped.
- **Added** **Steps that keep slipping** on Today (AI-FR-11): a step given a new date while
  overdue, and overdue again, gets **Get ideas**: a smaller step, a new date or a helper,
  each one used only if the participant chooses it.
- **Added** a **Resources and people** field on steps (v0.1 FR-05), and a count of how often
  an overdue step was moved (migration `V57__step_resources_and_slips.sql`). Saving a step
  without the field keeps what was there.
- **Changed** Claude answers the builders in structured JSON at medium effort; every field
  is checked (dates in the future, known priorities, length limits) before it is shown.
- **Changed** the daily limit now counts all AI requests (chat, builders, plan check), not
  only chat messages; failed requests and crisis answers do not count. Labels say "AI
  requests".
- **Added** `AiPlanFlowTests` (7), `AiPlanAssistant.test.tsx` (3) and
  `SlippingStepsCard.test.tsx` (2).

### Phase 6: daily use

- **Added** **What should I do now?** on Today (AI-FR-12): pick 15 minutes to 2 hours and
  get the best next step or task from the participant's own open work, with up to two
  alternatives and a reason. Items from anyone else's plan are dropped. No AI call when
  nothing is open.
- **Added** **Resource ideas** for a goal in the plan assistant (AI-FR-13): courses, books,
  tools, organisations, funding and kinds of people. Links are stripped and every idea is
  marked "check before use" until admins keep an approved list (AI-FR-26, Phase 9).
- **Added** **Draft with AI** on the weekly review form (AI-FR-14): fills summary, done,
  blocked, lessons and next priorities from the last seven days; the participant edits
  and saves.
- **Added** AI encouragement in reminder emails (AI-FR-15): a line quoting the
  participant's own "why it matters". Admin switch on AI settings, off by default
  (migration `V58__ai_reminders.sql`); needs the participant's consent, counts toward
  budget and daily limit, and any failure leaves the reminder as it was.
- **Added** the **Pitch coach** on module 11 and the Communication page (AI-FR-16): the AI
  plays a partner, buyer or sponsor, reacts, scores clarity, benefit and ask from 1 to 5,
  and suggests better wording.
- **Added** **Draft with AI** on the Communication form (AI-FR-17): subject and message
  from the request, purpose, dream and partner. The partner's name and role may be used;
  their email and phone are never sent. The participant sends it themselves.
- **Fixed** a query parameter outside its limits (such as `?minutes=1` or `?language=fr`)
  answered 500; it now answers 400.
- **Added** `AiDailyFlowTests` (6), `NextStepCard.test.tsx` (2), `PitchCoachCard.test.tsx` (1).

### Phase 7: module help

- **Added** the **Module helper** on every module page (AIB-01 to AIB-15): **Help me start**
  gives up to three questions, shown one at a time (AI-FR-03), and an example about a
  made-up person; **Draft my answer** fills the exercise form from the participant's own
  records; **Feedback on my answer** reviews what they have typed. Each module has its own
  focus, such as the smallest safe test for fears (module 2) or a passion statement
  (module 14). Modules 2, 3 and 10 also see the fear log, attitude check-ins and open
  obstacles.
- **Changed** a draft only fills the form on screen: the module counts, and unlocks the
  next one, only when the participant saves it (FR-07 change, AC-09). Only the module's
  own text fields are sent or filled; rating fields stay for the participant to score.
- **Added** **Explain my result** on the Assessment page (FR-02 change): the latest scores in
  plain words, change since the first assessment, and one module to focus on next (only a
  module that exists is shown).
- **Fixed** calling an endpoint with the wrong HTTP method answered 500; it now answers 405.
- **Added** `AiModuleFlowTests` (4) and `ModuleHelpCard.test.tsx` (2).

### Phase 8: coach co-pilot

- **Added** the **Weekly AI summary** on a participant's coach page (AI-FR-18): progress
  against the plan, mood trend, risks with reasons and one suggested action. Kept for
  the week (migration `V59__ai_coach_summaries.sql`), so reopening it costs nothing; the
  coach can make it again and rate it accurate or not (AC-16).
- **Added** risk signals with their reasons on the Coaching list (AI-FR-19): falling
  completion, steps overdue again after a new date, three or more overdue items, and a
  falling or low attitude (only when journals are shared). Plain rules, free and
  repeatable; the summary explains them. A participant with signals but not yet quiet
  for 7 days shows "Needs attention".
- **Added** **Draft with AI** in the coach's comment box (AI-FR-20): a short comment on the
  chosen dream, goal, step or the participant overall; the coach edits it and sends it.
- **Added** the cohort summary on the Coaching page (AI-FR-21): overview, shared blockers,
  modules where people are stuck and suggested actions, from participants who gave AI
  consent only, with no names sent.
- **Changed** the co-pilot sees only what the coach may see (D-6, D-8): journals only when
  shared, and nothing about a participant without their own AI consent (AI-NFR-03). It
  uses its own guidelines (describe behaviour, never diagnose), and its requests do not
  use the coach's daily limit.
- **Added** `AiCoachFlowTests` (5), `CoachSummaryCards.test.tsx` (2) and Khmer patterns for
  the risk reasons.

### Phase 9: admin AI

- **Added** an **AI help** switch per cohort on the Cohorts page (AI-FR-24), on by default.
  Off means no AI for that cohort's members (the Dream Coach hides, AI requests answer
  "unavailable") and no co-pilot summaries for their coach (migration `V60__ai_admin.sql`).
- **Added** **Program coaching guidelines** on AI settings (AI-FR-24): the admin's own
  guidance, added after the built-in rules and marked as never overriding them, so an
  edit can tune tone and examples but cannot switch off a safety rule.
- **Added** **Approved resources** on AI settings (AI-FR-26). Resource ideas use these
  first, with the admin's own name, kind and link and an "Approved by the program" mark;
  anything else stays "check before use" without a link (AI-FR-13).
- **Added** **Draft with AI** in the English module editor (AI-FR-22): clearer text in
  original wording, two or three examples and up to five quiz questions; the text only
  fills the form for the admin to save (the app has no quiz yet, so questions are for
  copying).
- **Added** **Translate from English with AI** in the Khmer module editor and **Suggest
  Khmer** for each interface text (AI-FR-23), using a fixed glossary for the app's terms.
  A draft that loses a `{placeholder}` is dropped. Drafts go to the admin, ideally checked
  by the Khmer reviewer (D-4), before saving.
- **Changed** admin AI requests, like coach ones, do not use the admin's own daily limit.
- **Added** `AiAdminFlowTests` (5) and `ModuleContentAiCard.test.tsx` (2).

## [8.1.0] — Phase 5 built (Strengths and Gaps); Khmer text awaiting review

Implements the v0.2 additions in [BRD 8.1.0](BRD%20Sprint%202/BRD_VMS_v70.md): FR-79 to FR-84,
NFR-11, BR-61 to BR-64.

- **Added** the Strengths and Gaps page (`/strengths`, under Plan): strengths and
  weaknesses with required evidence, relevance to one dream, an optional outside view with
  a mismatch flag, and suggestions from Work Style and six-chain scores of 2 or lower that
  are saved only once confirmed.
- **Added** one way to cover each high-relevance weakness. Partner creates a partner
  (To Contact); Delegate and Resource add a row to module 7 or 6 (saving that module's
  exercise if it had none); Learn adds a dated step to one of the dream's goals, at most 2
  at a time across all dreams; Accept needs a reason. Removing the gap or its cover asks
  whether to remove that record too. The last row of a module exercise is always kept, so
  a finished module never becomes unfinished.
- **Added** the one-page profile, saving and retakes with what changed, a `STRENGTHS`
  stage on the Plan page after the dream statement (it does not affect `planReady`), a
  *Strengths and gaps* section in the plan PDF, and a link from the Assessment page and its
  retake reminder.
- **Added** tables `self_assessment_items` and `self_assessment_snapshots` (migration
  `V71__strengths_and_gaps.sql`), included in the account export and in account deletion.
- **Added** about 120 Khmer entries (drafts for a Khmer speaker to review).
- Tests: `StrengthsAndGapsFlowTests` (8), `StrengthsPage.test.tsx` (6), plus updates to
  the access sweep, export shape, plan status, Plan page and API contract tests.

## [8.0.0] — In progress (all 4 phases built; NFR-03 partial, see Phase 4)

Implements [BRD 8.0.0](BRD%20Sprint%202/BRD_VMS_v70.md) for personal use. See its
*Personal-use scope* section for what was dropped and how IDs were renumbered.

### Interface text editing (FR-20)

- **Added** Settings → Account → *Edit interface text* (admins only): search any text
  the app shows, change it in English or Khmer, or reset it to the default. Changes apply
  to every account on this server and keep placeholders such as `{count}`.
- **Added** `ui_text_overrides` (migration `V51__ui_text_overrides.sql`),
  `GET /api/ui-text` (public, so the sign-in page uses it) and `/api/admin/ui-text`.
- The app caches the changes on each device and refreshes them on load; text built at
  start-up picks up a change on the next load.

### Khmer for every page (NFR-03)

- **Added** Khmer for the rest of the interface: every page, dialog, menu, status and
  priority label, chart legend, empty state and error message (about 1,080 new entries in
  `i18n/km.ts`). Text with numbers or names in it uses placeholders, so word order can
  follow Khmer grammar.
- **Added** `tr()` in `i18n/translate.ts`, which any file can call, not only components.
  Changing the language now reloads the page once, so lists built when the app loads,
  such as table columns, also switch.
- **Added** `i18n/formatDate.ts`: Khmer day and month names built in, because Chrome
  ships without Khmer date data and quietly showed English dates.
- **Added** Khmer for server text that has numbers in it (plan stages, objective targets),
  matched by pattern in `translate.ts`.
- **Added** `e2e/khmer.e2e.ts`: every signed-in page in Khmer on a phone, checked for
  sideways scroll and accessibility, with any English still on screen reported.
- **Kept in English on purpose:** your own data, brand and font names, the word typed to
  confirm deleting the account, and partner messages generated by the Communication
  Builder, since those are sent to other people.

### Verification: dialogs, phone check-in, reminder email

- **Added** `e2e/dialogs.e2e.ts`: opens each kind of dialog (the create forms, the vision
  area wizard, Report an issue, an archive confirmation, the command palette and keyboard
  shortcuts) and checks axe rules, an accessible name, focus held inside, Escape closing
  it, and no sideways scroll on a phone in dark mode (NFR-02).
- **Fixed** from those checks: the command palette nested buttons inside list options and
  had no accessible name. It is now a standard combobox (focus stays in the search box,
  the active option is announced). Its "Go to" labels and the ticked dream coaching
  questions were also below AA contrast.
- **Added** an NFR-01 browser check: the whole daily check-in on a phone screen is three
  taps (attitude, habit, due item) with no scrolling sideways.
- **Added** `ReminderSmtpDeliveryTests`: a reminder sent over real SMTP to an in-process
  server (GreenMail) arrives with the right sender, recipient, subject and Today link
  (FR-18).
- **Fixed** A missing required query parameter (for example `date` on `POST /api/habits`)
  answered 500 instead of 400.
- **Added** A reminder email address: reminders can go somewhere other than the login
  email (blank uses the login email), and a *Send test email* button sends one now. The
  reminder card is on the Dashboard as well as the Account page. Migration
  `V50__reminder_email.sql`; the data export includes the address.
- **Checked** the production Docker image for the first time: built, then run with
  Render's limits (512MB, 0.5 CPU) against a throwaway database. It starts in about 30s
  natively, uses about 400MB, logs no errors, and returns a correct Khmer plan PDF.
- **Fixed** Khmer vowel signs in plan PDF table rows sat on the cell border; rows now size
  to the font's real height.

### Browser test suite

- **Added** `npm run test:e2e` in `frontend/`: Playwright checks of the main V8 flows, plus
  axe (WCAG A and AA) on every signed-in page at desktop, dark mode and phone width, and
  on the signed-out pages. It needs the backend running locally and Chrome installed,
  and each run creates and deletes its own temporary accounts.
- **Fixed** from that audit: Dashboard and Appearance controls whose accessible names did
  not match their visible text, unlabelled heatmap cells, scrollable tables keyboard users
  could not reach, and low-contrast text on two Appearance buttons and on summary chips
  in dark mode.

### Follow-up fixes

- **Fixed** Permanently deleting a dream or goal linked to a gratitude entry failed with
  a server error. The entry now stays and loses the link.
- **Added** Fear entries can be edited and restored on the Journal page.
- **Added** `/steps/undated` lists older steps with no date, and Today links to it when
  there are any.
- App version is now 8.0.0.

### Shipped: Phase 4, Khmer, content editing and checks

- **NFR-03, partial** English and Khmer switch on the Account page, remembered per
  device. Translated: navigation, Today, Journal, Assessment, Modules, Plan, Account,
  the commitment and objectives cards, and all 15 modules. Older pages stay in English
  until translated. Khmer text is a first draft that needs a Khmer speaker's review.
- **FR-76** The plan PDF now prints Khmer, using the bundled Noto Sans Khmer font.
- **FR-78** Admins can edit module text and order at `/settings/module-content`.
- **NFR-02** Automated WCAG A and AA checks (axe) pass on the new pages in English and
  on Modules and Today in Khmer. This does not replace a manual screen reader test.
- **NFR-07** Simulated 4G, cold cache, local server: page heading in about 2.4s, and
  all data settled in about 2.6s, or 3.4s on the Dashboard. Not measured in production.
- **Fixed** Quick-add rows forced sideways scrolling on the phone-width Vision Map; the
  account menu's accessible name left out its visible text.

The backend Dockerfile now installs `fontconfig` and `freetype`, which the Khmer PDF
needs. That image has not been built or run yet.

### Migrations (Phase 4)

`V49__learning_module_content_km`

### Shipped: Phase 3, progress, export and account

- **FR-75** Dashboard card measuring BO-01 to BO-06 for one person.
- **FR-76** Download a dream's plan as a PDF from the Plan page. The built-in font
  covers Latin text only, so Khmer text does not print correctly yet.
- **FR-77** Optional daily reminder email, off by default, in the user's time zone.
  Needs `MAIL_HOST`; without it nothing is sent and only the fact is logged.
- **NFR-09** Account page: export all data as JSON, or permanently delete the account
  after entering the password.

New dependency: OpenPDF. New optional settings: `REMINDERS_TODAY_URL`,
`REMINDERS_SEND_HOUR`, `REMINDERS_INACTIVE_AFTER_DAYS`, `REMINDERS_CRON`,
`PROGRESS_TARGET_IMPROVEMENT_PERCENT`, `PROGRESS_TARGET_WEEKLY_COMPLETION_PERCENT`.

### Migrations (Phase 3)

`V48__user_reminders`

### Shipped: Phase 2, assessment, modules and plan

- **FR-71** Assessment page: six barriers scored 1 to 5, compared to the first
  result as a baseline, with a retake prompt after 12 weeks.
- **FR-72** Fifteen original modules in journey order, each unlocking the next.
  Five save their own exercise form; ten are proven by the user's existing data.
- **FR-73** Plan page: one dream's progress from statement through to people.
- **FR-74** Milestones recorded per dream.

### Migrations (Phase 2)

`V44__chain_assessments`, `V45__learning_modules`, `V46__module_completions`,
`V47__milestones`

### Shipped: Phase 1, daily execution

- **FR-64** Steps have an owner, and owner and target date are required when a
  step is saved in full. Status changes use the PATCH endpoint, so older undated
  steps can still be moved.
- **FR-65** Journal page with a fear log and attitude history. Attitude is scored
  on the Today page.
- **FR-66** New `AGREED` partner status between Contacted and Active.
- **FR-67** Today page and `GET /api/daily-plan`: steps and tasks due or overdue.
- **FR-68** Up to three habits with daily checks and streaks.
- **FR-69** Signed, dated dream commitment. An Idea becomes Active when signed.
- **FR-70** Today prompts a weekly review when the last one is 7 or more days old.

The mobile bottom tab for Reviews is replaced by Today. Excel step sheets gain an
Owner column at the end; older workbooks still import, using the account name.
Imported rows may keep an empty target date, so a backup always restores.

### Migrations

`V39__step_owner`, `V40__fear_entries`, `V41__attitude_checkins`, `V42__habits`,
`V43__dream_commitment`

---

## [4.0.0] — 2026-07-25 (10 of 10 items shipped)

Implements **[BRD 4.0.0](BRD%20Sprint%202/BRD_VMS_v70.md)** (dated 2026-07-25).
Builds on BRD v3.0.0 — all v1–v3 requirements remain in force. Requirement
numbering continues from v3 (which ended at FR-33).

Moves the system from *activating* to *integrating* — energy as a portfolio,
cross-area synergy, a searchable insight library, and computed balance signals.

### Shipped
| Item | Description | Commit |
|---|---|---|
| FR-34 Stage A | Energy demand tag + weekly Energy Budget (BR-27, BR-28) | `1c5c20b` |
| FR-34 Stage B | Over-commitment coaching prompt for draining weeks (FR-34.4/34.5) | `4fb6946` |
| FR-37 | Area-starvation signal in the attention feed (BR-31) | `8488b55` |
| FR-36 | PKM Insight Library — search + contextual resurfacing (BR-30) | `cebbf0f` |
| FR-35 | Goal synergy links / cross-pollination (BR-29) | `b78662f` |
| FR-38 | In-app issue & improvement reporting — header report modal, My/All reports, admin triage (BR-32) | `5bf2301` |
| FR-39 | Appearance & theme preferences — presets, 10 accents, high contrast, reduce motion, settings page with live preview, per-account persistence (BR-33, BR-34) | `2ae5df7` |
| FR-40 | Background tone — six curated surface sets, accent-derived Tinted, overridden by high contrast (BR-35) | `4077e17` |
| FR-41 | Categorical pie charts — solid pie with on-slice labels for the two non-semantic dashboard charts | `e033ac5` |
| FR-42 | Font family — system default plus four self-hosted faces, fetched on demand (BR-36) | `e033ac5` |
| FR-43 | Semantic palette & grey ramp — five-shade families, ten-step greys, two new accents (BR-37) | `e033ac5` |

All verified with backend and frontend test suites (backend 127/127, frontend
177/177).

FR-38, FR-39, and FR-40 were added to the v4.0.0 BRD after the original four
items shipped. All are additive with no new infrastructure — FR-38 one table and
role-scoped CRUD, FR-39 seven columns on `app_users` and one user-scoped endpoint
pair, FR-40 one more column on the same endpoint — so they stay within the v4.0.0
release rather than opening a new version.

### Fixed
- An unknown enum value in a JSON request body returned **500 "Unexpected server
  error"** instead of **400**. `GlobalExceptionHandler` already mapped the same
  mistake in a *query parameter* to 400, but the request-body case
  (`HttpMessageNotReadableException`) fell through to the catch-all. Found while
  testing FR-39's enum validation; the fix applies to every `POST`/`PUT` in the
  app, not just the appearance endpoint.
- Appearance settings loaded from the account were written straight back to the
  server on every sign-in — a redundant write on each session start. The
  "skip the next save" flag was being consumed by the save effect's own mount run
  before the loaded state landed, so the echo slipped through. Replaced with a
  comparison against the last-known server payload, which has no ordering
  dependency and also drops no-op writes when a control is toggled off and back on.

- FR-40's Cool, Soft, Tinted, and Flat tones did nothing in **light mode** —
  they returned `#ffffff`, byte-identical to Neutral. Each tone's canvas colour
  was written only to the `--page` CSS variable, which has a single consumer
  (`:root`) that `CssBaseline` paints over when it sets `body` from
  `palette.background.default`. The canvas the user sees comes from the MUI
  theme, so the values now live there. Dark mode was unaffected, which is why it
  looked half-working. Found by manual testing against a real database; the
  existing tests had checked that each tone *had* values and that their contrast
  was sound, but never that they reached the screen — an assertion to that effect
  was added.

- Anonymous requests to protected endpoints answered **403** instead of **401**.
  `SecurityConfig` configured no `authenticationEntryPoint`, so Spring's default
  access-denied handling replied to callers who had presented no credentials at
  all — claiming the caller was known and merely lacked a permission. A
  `RestAuthenticationEntryPoint` (401) and `RestAccessDeniedHandler` (403) are
  now both registered; both are required, because configuring only one makes
  Spring fall back to it for the other case and collapses the two answers into
  one. The genuine 403 path is unchanged: an authenticated non-admin hitting
  admin-only triage still gets 403. Both handlers emit the standard
  `ErrorResponse` shape, so a denial from the filter chain now looks like one
  from a controller.

- The light-mode page canvas rendered pure white while `--page` claimed
  `#fafafa`, so cards never stood out from the page and the Flat tone had no
  canvas step to remove — it looked identical to Neutral. Nothing paints
  `--page`: `CssBaseline` sets `body` from `palette.background.default`, so the
  canvas now lives there, at grey-100. This deliberately supersedes FR-40's AC-3
  (Neutral byte-identical to what shipped): the guarantee was preserving a bug.
- Secondary text was grey-600, which measures 4.88:1 on white and fell **below**
  the 4.5:1 floor as soon as a background tone tinted the canvas — 4.37:1 on
  Cool and 4.27:1 on Soft. Page subtitles render directly on the canvas, not
  inside a card, so this was real rather than theoretical. Moved to grey-700,
  worst case 7.29:1. Found while fixing the canvas above; the tone contrast test
  had hardcoded `#616161` for muted text and so kept passing after FR-43 moved
  that token to the grey ramp — it now reads the value from `surfaceTokens`, so
  the same drift cannot recur.

- The FR-43 palette was largely inert: nine values were defined and referenced by
  nothing. `success`, `warning` and `info` are now wired into MUI's own palette
  slots, so `<Alert severity="success">` and `<Chip color="warning">` draw from
  this app's palette instead of MUI's stock colours; the grey ramp is exposed
  through `palette.grey`; and grey-400/500 back the disabled states. `contrastText`
  is set explicitly on each: MUI derives it from a threshold and would have chosen
  white, which measures 1.90:1 on the warning fill. Nine unused values down to
  three.

- The five original accents (Blue, Teal, Purple, Green, Orange) dropped below
  4.5:1 on their hover and pressed states — six failures across four of them,
  worst 3.34:1 on Purple's light hover. The cause was direction: their
  light-mode hovers were *lighter* than their mains, so contrast fell exactly
  when a user pressed the button. Hover and pressed now darken progressively,
  matching Fluent's own convention and the seven accents added later. Every
  `main` is byte-identical, so no brand colour moved. The theme test asserted
  only 3:1 on transient states to accommodate this; it now asserts 4.5:1
  uniformly, plus a new assertion on the direction of the ramp.

- The `--palette-*` CSS variables named in the FR-43 source tables did not
  exist; the values were reachable only from `theme.ts`. All 40 are now declared
  in `global.css` (30 semantic shades, 10 greys), so plain CSS and components
  ported from a design that names those variables can use them. The objection to
  duplicating them — drift between two hand-maintained copies, which BR-15 exists
  to prevent — is answered by a test that parses the stylesheet and compares
  every declaration against `theme.ts` in both directions: a changed value fails,
  and so does a variable left behind after a shade is renamed. The guard was
  verified by injecting a wrong value and confirming it fails.

- Three high-severity advisories cleared; `npm audit` now reports **0
  vulnerabilities**. `postcss` was a transitive dependency of Vite and took a
  patch bump (8.5.16 → 8.5.25). `react-router` needed more: the fix lands in
  8.3.0, and `react-router-dom` — what the app depended on — is retired at 7.18.2,
  the package having consolidated into `react-router` for v8. So this is a
  migration rather than a version bump: the dependency was replaced and the
  import specifier updated across 33 files. No application code changed; the app
  uses only the classic component APIs (`BrowserRouter`, `Routes`, `Route`,
  `Link`, `NavLink`, `Navigate`, `Outlet` and the hooks), all of which v8 still
  exports.

  Worth recording for context: the advisory is an **RSC Mode CSRF bypass**, and
  this app has no RSC mode — no `createBrowserRouter`, no `RouterProvider`, no
  route actions. It was therefore not exploitable here. The upgrade was done
  anyway, because "not currently reachable" degrades quietly the moment someone
  adopts data routers.

### Known issues
- Three values from the FR-43 palette remain defined but unreferenced: `error.main`
  (the app needs the darker, button-capable shade for its destructive colour, so
  the mid-tone fill has no caller), grey-50 and grey-900. No home was invented for
  them — the row hover that grey-50 might have taken already uses grey-200, and
  switching it would make hover *less* visible, not more. They stay as part of a
  coherent ramp.

### Deferred (needs new infrastructure — future BRD)
Automated agenda generation, predictive push alerts, and fully-automated reviews —
each requires a scheduler, background jobs, a notification channel, or a calendar
model the system does not have. Out of v4.0.0 scope by design.

### Migrations
- `V13__task_energy_demand.sql` (FR-34 Stage A)
- `V14__goal_synergy_link.sql` (FR-35)
- `V15__issue_reports.sql` (FR-38)
- `V16__user_appearance_preferences.sql` (FR-39)
- `V17__user_background_tone.sql` (FR-40)
- `V18__user_font_family.sql` (FR-42)

---

## [3.0.0] — 2026-07-21

Implements **[BRD 3.0.0](BRD%20Sprint%202/BRD_VMS_v70.md)** (dated 2026-07-21).
Builds on BRD v2.0.0 — all v1/v2 requirements remain in force. Requirement
numbering continues from v2 (which ended at FR-31, Addendum D).

Moves the system from *tracking* to *activating*: obstacles must prove creative
persistence before they can be closed, and each Vision Area gets a written
vision statement and a guided setup wizard.

### Shipped
| Item | Description | Commit |
|---|---|---|
| FR-32 | Obstacle Creative Persistence — `rootCause` + `creativeAlternatives`, with Resolved/Accepted status guards (BR-25, BR-26) | `7fe6815` |
| FR-33 | Vision Area vision statement + guided setup wizard | `7fe6815` |

Both verified with backend tests (8 new `ObstacleServiceTest` cases; suite
83/83 green), frontend `tsc -b` + build + 35/35 tests green, and live
end-to-end runs (see the BRD for the full verification log).

### Migrations
- `V10__obstacle_creative_persistence.sql`
- `V11__vision_area_vision_statement.sql`

---

## [2.0.0] — In progress (6 of 11 items shipped)

Implements **[BRD 2.0.0](BRD%20Sprint%202/BRD_VMS_v70.md)** (dated 2026-07-11).
Builds on BRD v1.0.0 — all v1 requirements remain in force. Requirement
numbering continues from v1 (which ended at FR-13).

Moves the system from a task tracker toward an *accelerated achievement engine*
by adding the strategy layer above the execution hierarchy.

### Shipped
| Item | Description | Commit |
|---|---|---|
| FR-17.0 | Expose hook / problem / benefit fields | `741f7a6e` |
| FR-16 | Diligence checkup + guided review templates | `741f7a6e` |
| FR-17 | Persuasive communication module | `741f7a6e` |
| FR-14 | Moonshot goals | `741f7a6e` |
| C-2 + C-3 | Archive confirmation + show-archived / restore | `741f7a6e` |
| C-1 | Excel import persistence — recreates the hierarchy from a workbook | `5be80973` |

All six verified with backend and frontend tests plus Playwright end-to-end runs.

### Pending
- **FR-15** Partner Recruitment Portal — the largest remaining item, next in the
  build order.
- **C-4** Task estimated / actual hours in the UI.
- **C-5** Partner phone in the UI.
- **C-6** Due-date / target-date range filters.
- **C-7** Automatic export snapshot before import.

### Migrations
- `V5__review_diligence_checklist.sql`
- `V6__communication_word_picture.sql`
- `V7__goal_moonshot.sql`

---

## [1.0.0] — 2026-07-11

Implements **[BRD 1.0.0](BRD%20Sprint%202/BRD_VMS_v70.md)** — the baseline BRD, written to
describe the system as already built and deployed.

Established the execution structure: the
`Vision Area → Dream → Goal → Step → Task` hierarchy with progress roll-up,
boards, reviews, partners, and communication.

### Requirements
FR-1 Authentication & account · FR-2 Vision Areas · FR-3 Dreams · FR-4 Goals ·
FR-5 Steps · FR-6 Tasks & task board · FR-7 Partners ·
FR-8 Communication builder · FR-9 Reviews · FR-10 Obstacles ·
FR-11 Excel import / export · FR-12 Dashboard · FR-13 Delete / archive lifecycle

FR-1 through FR-10 and FR-12 shipped as *Implemented*. FR-11 shipped partial —
export complete, import validated structure only; import persistence landed
later as C-1 in v2.0.0.

### Migrations
- `V1__backend_foundation.sql`
- `V2__core_data_model.sql`
- `V3__soft_delete_reviews_and_progress_logs.sql`
- `V4__standardize_archived_flag.sql`

---

## Before 1.0.0

Initial build, `a3fd1734` (2026-07-05) onward — backend foundation, data model,
REST APIs, JWT security, React frontend, and Excel export, delivered in the
phases described in [CLAUDE.md](../CLAUDE.md). Predates the first BRD.
