# Business Requirements Document

> **Document note:** BRD **V117.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to
> V71.0.0 to V102.1.0 and the later documents on `main`. Everything in those documents stays in force unless a requirement below
> changes it. V117 is about **finding one's way**: the menu and its numbers, the search window, the top bar, the phone
> menu and the shortcuts. It does not remove a page, a menu entry or any data.
>
> **Source:** the product owner's request of 24 Dec 2026 for a BRD V117 to improve the UX/UI of the current system.
>
> **How the request was read:** the request names no topic. The topic was **chosen by the coordinator of the work, not by
> the product owner**, because the other drafts of this round leave it free. V102 advised building before writing more
> BRDs; this document exists because the product owner asked for it.
>
> **Checked against** `main` at `656531a8`, by **using the running app** in a browser at 1,280 × 800 px and at
> 390 × 844 px, with new example accounts (1 dream, 4 goals, 8 steps, 24 tasks, 1 obstacle on a blocked task), and by
> reading the code. The code named here was read again at `8be2bda3` (V102.1) and has not changed on these points.
> **(measured)** means seen in the browser; **(code)** means read only. No users were asked.
>
> **State of the other BRDs:** V102.1 is built. Of V103 to V119, documents only: some are on `main` already (V105, V108 to
> V110, V115, V116, V119), the others are drafts in open pull requests on the day of writing. V117 needs none of them.
>
> **Document ID:** BRD_VMS_v117 · **Status:** **Built**, all phases (27 Dec 2026); Khmer
> review and UAT to do · **Date:** 25 Dec 2026
>
> **Decisions:** the product owner asked on 27 Dec 2026 to build all phases, which settles D-117-1 (A). D-117-2 to D-117-6
> were built with the recommended option **A** each; the product owner has not confirmed these one by one.

---

## 1. Executive Summary

| # | Problem found | What V117 does |
|---|---|---|
| P-1 | **Search does not know the words people use.** 29 of 48 everyday words gave no page and no action: "calendar", "settings", "password", "log out", "people", "reminder", "no date", "past reviews". In Khmer, the English names "goals", "today" and "settings" find no page **(measured)** | Each page is also found by common words, in English and Khmer, whatever language is on |
| P-2 | **The menu hides its own numbers.** VMS counts what waits (blocking obstacles, follow-ups, reviews that are due). Four of the five numbers belong to groups that are folded for a new person. An obstacle that blocked a task was shown nowhere in the menu **(measured)** | What waits is visible also when its group is folded |
| P-3 | **On a phone, search leaves the menu open on top of the page it found.** The way there is More, Search, a word, a result; then the menu still covers the page **(measured)** | The menu closes, and Search is one press away on every page |
| P-4 | **"Dashboard" opens Today.** After a reload of the page, the first press on Dashboard in the menu opens Today; only the second opens the Dashboard. The shortcut does the same **(measured)** | A press on Dashboard always opens the Dashboard |
| P-5 | **The top bar offers what is rarely needed, and not what is needed often.** On every page it has "Add a partner" and "Export", but no Search. "Export" stays English in Khmer **(measured)** | Search takes that place |

**P-4 and the open menu of P-3 are plain defects.** They are small and can be built first, without waiting for the
decisions.

### Before and after

| | Today | After (target) |
|---|---|---|
| Everyday words that show a page or an action, of the 48 tried | 19, not all fitting | **at least 44, all fitting** |
| English page names that find the page when VMS is in Khmer, of the 3 tried | 0 | **3** |
| A blocking obstacle shown in the menu of a new person | No | **Yes** |
| Presses from any page to the search field, phone | 2 (More, Search) | **1** |
| Presses to close the menu after search found a page, phone | 1 | **0** |
| Presses on Dashboard until it opens, after a reload | 2 | **1** |

"After" is what the requirements ask for. It was not tried in the browser.

## 2. Project Background

### 2.1 The search window

The search window (Ctrl K, or Search in the menu) finds a page only when the typed text is a part of its menu name
(`CommandPalette.tsx:110`). V98 added records, and that works well. The names of pages did not get other words. A press
on Enter opens the first line.

48 words were typed. The table shows examples; the full list is in section 7 as the test list.

| I want | I type | Pages and actions shown (measured) |
|---|---|---|
| The calendar of my dreams | calendar | None. The page is called Timeline |
| To change my password | password, settings | None. The page is Security |
| To sign out | log out, sign out | None. It is in the account menu only |
| People who can help me | people, helper | None. The page is "Who can help" |
| A new person | partner | "New partner", but not the page with the people |
| Steps that have no date | undated, no date | None. The page exists (`/steps/undated`) |
| My earlier reviews | past reviews | None. The page exists (`/reviews/history`), with this very name |
| Help | help | "Who can help" only |
| My tasks that are stuck | blocked | None |
| The AI helper | ai | Daily Log, Chain Assessment, Chain Plans: the letters "ai" stand in these names |
| A row of the menu as I read it | ask the coach | None. The page is called Dream Coach |

Also seen:

- With nothing typed, the window lists the first 12 pages in the order of the menu, from Today to Who can help. These are
  mostly links that the menu already shows. Pages opened lately are not there **(measured)**.
- Each group shows at most 5 lines. Records have "Show all"; pages do not, so a sixth page is left out without a word
  (`CommandPalette.tsx:36-37,110`) **(code)**.
- With the language on Khmer, "review" found goals, steps and tasks, but no review page; "goals", "today" and "settings"
  gave no page **(measured)**. Many people read Khmer and type English, because that is the keyboard in use.
  The last sentence is an assumption (section 5).

### 2.2 The numbers in the menu

V77 gave five links a number or the word "Due": Today, Obstacles, Requests, Weekly Review and Monthly Review. V77 also
decided that a new person sees only Home and My plan open (D-77-3). Together this hides the numbers:

| Number | Its group | Seen by a new person in the open menu | On the narrow menu (icons only) |
|---|---|---|---|
| Today | Home | Yes | Yes |
| Obstacles | Get unstuck | **No**, the group is folded | A grey dot on the group |
| Requests | Get unstuck | **No** | A grey dot |
| Weekly Review, Monthly Review | Look back | **No** | A grey dot |

Test: one open obstacle on a blocked task. The server counted 1 blocking obstacle. The menu showed "Get unstuck" and
nothing else. After opening the group it showed "Obstacles 1" **(measured)**. The narrow menu does show a dot on the
group (`Sidebar.tsx:521`), so the open menu, with more room, says less than the narrow one **(code)**.

### 2.3 On a phone

| Finding | Seen |
|---|---|
| The bar at the bottom has Today, Tasks, Map, Dashboard, More. Search is inside More | measured |
| After Search, a word and a press on "Obstacles", the address was `/obstacles`, the search window was closed, and the menu, 272 of 390 px wide, still covered the page | measured |
| The reason: a link in the menu closes the menu, but Search opens above it and nobody closes it (`Sidebar.tsx`, `SidebarSearch`) | code |
| The top bar and the bar at the bottom both open the same menu ("Toggle sidebar" and "More") | measured |
| The three buttons of the top bar are 28 × 28 px. DESIGN.md asks for 44 | measured |
| Pinned links stand at the top of the menu, not in the bar at the bottom. The dialog says "so your phone shows the same" | code |

### 2.4 Dashboard opens Today

VMS opens Today first after sign-in (V55, on for everyone unless switched off). This should happen "once per sign-in, so
the Dashboard link in the sidebar still opens the Dashboard" (comment in `StartOnToday.tsx`). To know a sign-in, it keeps
a mark made from the session token. Test in the menu:

| Press on Dashboard | Opens (measured) |
|---|---|
| Just after sign-in, first and second press | Dashboard, Dashboard |
| After loading a page again, first press | **Today** |
| Second press | Dashboard |

The likely reason is that a reload renews the token, so the mark no longer fits and VMS believes in a new sign-in
**(code, not proven)**. The same happens with the shortcut `g` then `d` **(measured)**. An app on the home screen of a
phone loads again often, so it is likely to happen there more **(not tried)**.

### 2.5 Top bar, shortcuts and names

- On every page the top bar (Modern and Liquid Glass) has small pictures of partners (on a computer), **+** "Add a partner", "Report an
  issue", "Export" and "Appearance". Export opens Import / Export, a page used now and then. The word "Export" has no Khmer text
  (`Header.tsx:226`), nor has "Vision Mapping" in the Classic style (`Header.tsx:185`). In Khmer the bar showed "Export"
  **(measured)**.
- Eight shortcuts of the form `g` then a letter lead to pages. **Today**, the first page of the menu and of the day, has none.
  `g` then `p` is called "Go to Partners", a word that is no longer in the menu (V80). `g` then `r` is called "Go to
  Reviews" and opens **Past reviews**, not the review to do **(measured)**.
- `n` creates a record on lists. On Today and on Who can help it does nothing and says nothing **(measured)**.
- **Customise sidebar** is one list of 2,359 px in a window that shows 623 px, with 43 switches and 28 pin buttons.
  Pins keep the order in which they were made; to change it, one unpins and pins again **(measured; order from code)**.
- The page of a dream is called "Dream" in the top bar and "Vision Map" in its heading **(measured)**.

### 2.6 What other BRDs already cover

| Subject | Where | What V117 leaves to it |
|---|---|---|
| Search in records | V98 (built) | All of it |
| Common words for settings in Search | V105, FR-105-30 | The topics of Account, Security and Appearance. V117 brings the words for all other pages and the shared list |
| Content of the Appearance menu; place of the coach button | V105 | All of it |
| One name for the AI helper | V113, FR-113-16 | The name. V117 only makes the menu name findable |
| Setting dates of undated steps; Timeline | V112 | The page itself. V117 only makes it findable |
| Links from record to record; dream page on the map | V115 | All of it |
| Focus, skip link, names in the browser tab | V101 (built), V116 | All of it |
| A page for a wrong address | V102, pull request 88 | All of it |
| Which count is right when lists differ | V106, V111 | How a number is counted. V117 only decides whether it is seen |

### Strengths (keep)

- The top bar and the heading had the same name on 45 of the 49 addresses tried (V98). A goal and a task show their own
  title as the heading, as planned. The two others are the dream page and a module ("Module 1" and "Module").
- The menu has a clear order: Home, plan, getting unstuck, looking back, then the method. The group of the open page is
  always unfolded.
- Search finds records by title or code and says where they belong. Pages hidden from the menu are still found.
- The menu's choices belong to the account, so they are the same on each device.
- The numbers are grey and calm, and can be switched off.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-117-1 | People find a page with their own word | At least 44 of the 48 test words lead to a fitting page or action |
| BO-117-2 | What waits is seen without searching for it | Every number that is above 0 is visible in the open menu, folded or not |
| BO-117-3 | On a phone, finding is as quick as on a computer | 1 press to the search field; the found page is not covered |
| BO-117-4 | A link does what it says | Dashboard opens the Dashboard at the first press, always |
| BO-117-5 | Khmer readers find pages too | English and Khmer words work in both languages |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The search window: words for pages, order of the lines, what it shows before typing, a few actions such as Log out.
- The menu on a computer and on a phone, its numbers, and Customise sidebar.
- The top bar, the shortcuts and their help window, and the small name differences of section 2.5.

**Out of scope**

- New pages, a new order of the menu, or removing entries. V77 decided the order; nothing seen here speaks against it.
- What a number counts, new numbers (V104 proposes one for coaches), and reminders (V118).
- Search inside journals and other private texts. It stays impossible, as V98 decided.
- Everything in the table of section 2.6.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-117-1 | The corrected Dashboard link and phone menu |
| DL-117-2 | A list of words for each page, English and Khmer, with a test that no page is forgotten |
| DL-117-3 | The menu with visible numbers, and a shorter Customise sidebar |
| DL-117-4 | The top bar with Search; corrected shortcuts and help window |
| DL-117-5 | `docs/km-review-v117.csv` with all new Khmer texts and words, `docs/UAT_V117.md`, User Guide and CHANGELOG |

## 5. Assumptions & Constraints

### 5.1 Assumptions

- The 48 test words were chosen by the author. They are a fair start, not the result of a study. UAT should add words.
- Khmer readers sometimes type English page names. UAT with Khmer readers should confirm it.
- A person who folded a group does not mean "never tell me when something waits there". There is a switch for that.

### 5.2 Constraints

- The stack does not change: no new library, no search service. **No migration and no new endpoint are expected.**
- DESIGN.md stays in force: one solid blue button on a page, press areas of 44 px, colour never alone, grey numbers.
- V77's rule that a person's own choice wins stays. Hidden groups and links stay hidden.
- What people type is not stored and not sent anywhere except to the search of V98.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

All are open. The recommendation is the author's.

| ID | Question | Options | Recommended |
|---|---|---|---|
| D-117-1 | How much of this to build? | **A.** All, in four building phases, the defects first. **B.** Only the defects (phase 1). | **A** |
| D-117-2 | How does a folded group show that something waits? | **A.** The links that have a number stay visible under the folded heading. **B.** A grey dot on the heading, as on the narrow menu. **C.** The groups Get unstuck and Look back are open for everyone at first. | **A**: it shows what waits and is one press away. B says only "something". C makes the menu of a new person longer for all |
| D-117-3 | Where is Search on a phone? | **A.** A button in the top bar. **B.** In the bar at the bottom, in place of Dashboard, which moves into More. **C.** As today, in More. | **A**: the bar at the bottom stays as people know it |
| D-117-4 | What does the top bar hold on a computer? | **A.** Search, Report an issue, Appearance; the partners and Export move out (they stay in the menu, on their pages and in Search). **B.** Search is added, everything stays. **C.** As today. | **A**: fewer and more useful buttons |
| D-117-5 | What does Search show before typing? | **A.** The last 5 pages of this visit, then the pages of today's list. **B.** As today. | **A** |
| D-117-6 | What does `g` then `r` open? | **A.** The weekly review, the first review of the menu. **B.** Past reviews, and the help window says so. | **A**: it is what the menu shows as "Weekly Review" |

## 6. Functional Requirements

### 6.1 WP1 Defects

| ID | Requirement | Priority |
|---|---|---|
| FR-117-01 | A press on **Dashboard** in the menu or in the bar at the bottom, the choice Dashboard in Search, and its shortcut always open the Dashboard, also as the first action after a reload. | Must |
| FR-117-02 | **Start on Today** keeps working: after a new sign-in, or when VMS is opened at its plain address, Today opens first, once. A reload of another page is not a new sign-in. | Must |
| FR-117-03 | On a phone the menu closes when Search opens from it. After a choice, only the found page is on the screen. Closing Search without a choice leads back to the page, not to the menu. | Must |
| FR-117-04 | "Export", "Vision Mapping" and any other fixed English text in the top bar are translated. | Must |

### 6.2 WP2 Search by one's own words

| ID | Requirement | Priority |
|---|---|---|
| FR-117-05 | Each page and action in Search has a list of common words. A page is found by its name **or** by one of its words. | Must |
| FR-117-06 | The names and words of **both languages** count, whatever language is on. A page is shown under its name in the language that is on. | Must |
| FR-117-07 | When a page is found by another word, the line says which: "Timeline · calendar". | Should |
| FR-117-08 | Order: names that begin with the text, then names with a word that begins with it, then common words that begin with it, then the rest. Letters inside a word count only from 3 letters on, so "ai" does not bring Daily Log. | Must |
| FR-117-09 | Search also finds pages that are not in the menu: **Steps with no date**, **Past reviews**, **New Streamline review** and **Use VMS in Claude**; for people with the right, **Module content** and **Interface text**. | Must |
| FR-117-10 | Search also offers the actions **Log out** and **Customise sidebar**, and "blocked" leads to Tasks with the filter Blocked. Log out works as in the account menu and never without a press or Enter on that line. | Should |
| FR-117-11 | When more than 5 pages fit, the group ends with **Show all pages ({count})**, which unfolds them in the window. | Should |
| FR-117-12 | Before typing, Search shows what D-117-5 decides. Only pages are remembered, never a record or its title, and only until the tab is closed. | Should |
| FR-117-13 | A page the person has no right to see is never shown, whatever word is typed. | Must |
| FR-117-14 | When nothing fits, the window says "Nothing found for "{text}"." and offers **Show all pages**. | Should |

### 6.3 WP3 The menu

| ID | Requirement | Priority |
|---|---|---|
| FR-117-15 | A folded group shows that something waits in it, in the way D-117-2 decides, on a computer and in the phone menu. With A, the links with a number stand under the folded heading and go when their number is 0. | Must |
| FR-117-16 | A screen reader hears it with the heading: "Get unstuck, folded, 1 blocking". | Must |
| FR-117-17 | Hidden links, hidden groups and numbers that were switched off stay so. | Must |
| FR-117-18 | **Customise sidebar** has three folded parts: **Pinned**, **Groups and links**, **Numbers**. Each says its state when folded ("2 pinned", "3 hidden", "All on"). Within Groups and links, a group's links show when the group is opened. | Should |
| FR-117-19 | Pinned links have **Move up** and **Move down**. | Should |
| FR-117-20 | The dialog says what is true for a phone: "Your phone's menu shows the same. The bar at the bottom does not change." | Must |

### 6.4 WP4 Top bar, phone and shortcuts

| ID | Requirement | Priority |
|---|---|---|
| FR-117-21 | On a phone, **Search** is one press away on every page after sign-in, as D-117-3 decides. | Must |
| FR-117-22 | On a computer the top bar holds what D-117-4 decides. When the menu is narrow, Search in the top bar is the visible way to the search window; today there is none. | Must |
| FR-117-23 | The buttons of the top bar have a press area of at least 44 × 44 px on a phone. | Must |
| FR-117-24 | `g` then `y` opens **Today**. `g` then `p` is called "Go to Who can help". `g` then `r` follows D-117-6. The help window uses the names of the menu. | Must |
| FR-117-25 | `n` on Who can help opens the choice of person or resource, as the **+** there does; on Today it opens a new task. | Could |
| FR-117-26 | The dream page has one name in the top bar and in the heading, and so has a module ("Module 1"). If V115 changes the heading of the dream page, V115 decides the name. | Should |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-117-01 | WCAG 2.2 AA; in particular 2.1.1 (keyboard), 2.4.5 (more than one way), 3.2.3 (same order of the menu), 3.2.4 (same names) and 4.1.2. |
| NFR-117-02 | Pages and actions appear at once while typing: within 100 ms on the test computer, without a request to the server. |
| NFR-117-03 | The list of words adds at most 10 KB (compressed) to the first load, or is loaded when Search opens. |
| NFR-117-04 | The menu does not jump under the pointer: a change of the numbers moves links only when the page changes. |
| NFR-117-05 | All new texts and words exist in English and as Khmer drafts for review. |
| NFR-117-06 | Light and dark mode and all interface styles follow DESIGN.md. Nothing scrolls sideways from 360 px. |

### Business rules

| ID | Rule |
|---|---|
| BR-117-1 | A link always opens the page it names. A start page may only replace the plain address, never a press. |
| BR-117-2 | A page is named the same in the menu, the top bar, the heading, Search and the shortcuts. Other words help to find it; they never replace the name. |
| BR-117-3 | Every page that a person can open without a record has at least two common words in Search. A test fails when a new page has none. |
| BR-117-4 | A number that the person did not switch off is visible in the menu whenever it is above 0. |

### Data and API

| Part | Change |
|---|---|
| Database | None expected |
| Server | None. `sidebarPreferences` already keeps the order of the pins |
| Browser | A list of words beside `pageNames.ts`; the last pages in the memory of the tab (`sessionStorage`), cleared at log out |

### Test list of words

partner, helper, people, review, report, log, calendar, week, password, sign out, log out, settings, language, khmer,
dark, notifications, reminder, help, guide, export, excel, print, share, progress, today, to do, habits, checklist,
undated, no date, past reviews, module, session, strength, blocked, bible, verse, coach, ask the coach, ai, map,
follow up, archive, customise, issue, task, plan, dream.

Words of settings (password, settings, language, khmer, dark, notifications, reminder, export) are asked for by V105 as
well. Whoever is built first brings the shared list; the other adds to it.

### Example

> Dara reads VMS in Khmer. She waits for an answer and one task is stuck. She opens VMS on her phone. The menu shows
> **Get unstuck** with **Obstacles 1** under it, although she never opened that group. Later she wants to see all dreams
> on a calendar. She presses Search in the top bar, types "calendar" and gets the Timeline under its Khmer name. One
> press, and the page is there, with nothing on top of it.

## 8. User Acceptance Criteria

| ID | I can see that | Checks |
|---|---|---|
| AC-117-01 | After loading any page again, my first press on Dashboard opens the Dashboard; so does `g` then `d`. | FR-117-01 |
| AC-117-02 | After signing in, Today opens first. After I switch Start on Today off, the Dashboard does. | FR-117-02 |
| AC-117-03 | On a phone I press More, Search, type "obst" and choose Obstacles. The page is not covered. | FR-117-03 |
| AC-117-04 | In Khmer the top bar has no English word. | FR-117-04 |
| AC-117-05 | At least 44 of the 48 test words show a fitting page or action, and "calendar" shows "Timeline · calendar". | FR-117-05, 07, 09, 10 |
| AC-117-06 | With VMS in Khmer, "goals", "today" and "settings" find their pages. With VMS in English, the Khmer names do. | FR-117-06 |
| AC-117-07 | "ai" shows the AI helper and not Daily Log; "task" shows Tasks first. | FR-117-08 |
| AC-117-08 | A text that fits more than 5 pages lets me show them all. A text that fits nothing says so and offers all pages. | FR-117-11, 14 |
| AC-117-09 | Before I type, I see what D-117-5 decides. After log out nothing of it is left. | FR-117-12 |
| AC-117-10 | A participant who types "users" or "roles" sees no admin page. | FR-117-13 |
| AC-117-11 | With one obstacle on a blocked task and Get unstuck folded, a new person sees it in the menu, and a screen reader says it. | FR-117-15, 16 |
| AC-117-12 | After I switch off the number for Obstacles, or hide the link, it does not show under the folded group either. | FR-117-17 |
| AC-117-13 | Customise sidebar opens without scrolling at 1,280 × 800 px. I can move a pin up, and the menu shows the new order on my phone too. | FR-117-18, 19, 20 |
| AC-117-14 | On a phone, one press on any page opens the search field. All buttons of the top bar are at least 44 × 44 px. | FR-117-21, 23 |
| AC-117-15 | With the narrow menu on a computer I see a Search button. | FR-117-22 |
| AC-117-16 | Each shortcut of the help window opens the page it names, Today among them. | FR-117-24, 25 |
| AC-117-17 | The page of a dream and of a module has the same name in the top bar and in the heading. | FR-117-26 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request, can go live alone, and ends with a stop for the product owner.

| Phase | Work | Needs | Size |
|---|---|---|---|
| 0 Decide | D-117-1 to D-117-6 | – | – |
| 1 Defects | WP1 | No decision except D-117-1 | Small |
| 2 Menu numbers | FR-117-15 to 17 | D-117-2 | Small |
| 3 Search | WP2 | D-117-5 | Medium, with a Khmer review |
| 4 Top bar, shortcuts, Customise | WP4, FR-117-18 to 20 | D-117-3, D-117-4, D-117-6 | Medium |

**Order with the other BRDs:** phase 1 fits anywhere. Phase 3 should come with or just after the settings topics of V105,
which use the same list. Phase 4 touches the same top bar as V105 (Appearance menu, coach button) and should not be built at
the same time.

### Where the work goes

| Phase | Files (in `frontend/src`) |
|---|---|
| 1 | `components/today/StartOnToday.tsx`; `components/layout/Sidebar.tsx`, `sidebar-context.tsx`, `Header.tsx`; `i18n` |
| 2 | `components/layout/Sidebar.tsx`, `nav-items.ts` |
| 3 | `components/common/CommandPalette.tsx`; `config/pageNames.ts` and a new list of words beside it; `i18n` |
| 4 | `components/layout/Header.tsx`, `CustomiseSidebarDialog.tsx`, `GlobalShortcuts.tsx`; `components/common/ShortcutHelp.tsx` |

### Tests to add

- Unit: the test list of words in both languages; the order of the lines; rights; a page without words fails (BR-117-3);
  folded groups with numbers on, off and hidden; each shortcut against the name of the page it opens.
- Browser: Dashboard as the first press after a reload, with a renewed token; the phone way of AC-117-03; the menu at
  1,280 px, narrow, and at 390 px in Khmer.
- UAT: five tasks of the kind "find the page where…", without help, each with a word of the person's own. New words that
  fail go into the list.

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| Common words bring too many pages | Order of FR-117-08; at most 5 lines before "Show all pages" |
| The words grow old when pages change | The test of BR-117-3; the list stands beside the page names |
| Links that appear under a folded group feel restless | They change only when the page changes (NFR-117-04); each number can be switched off; D-117-2 has a quieter option B |
| Correcting the Dashboard link breaks Start on Today | FR-117-02 and AC-117-02 are tested together with AC-117-01 |
| People miss Export or the partners in the top bar | Both stay in the menu or on their pages, and Search finds them; the CHANGELOG says it |
| Khmer words are not the ones people use | Drafts are marked for review; UAT with Khmer readers |
| V105 and V117 both build a list of words | One shared list; the order is in section 9 |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-117-1 to D-117-6; accepts each phase |
| UAT testers | One new person, one who uses VMS daily, one who mostly uses a phone |
| Khmer reviewer | Checks the texts and the words of the search list |
| Developer | Builds the phases, tests and documentation |

### Other candidates considered for V117

| Candidate | Why not |
|---|---|
| A new order or fewer entries in the menu (32 links on a participant's menu) | V77 decided it, and people can hide and pin. No finding here shows that the order is wrong |
| Pinned links in the bar at the bottom of the phone | Changes a bar that people know by heart; can follow if UAT asks for it |
| A path ("breadcrumb") on every page | Records already have one. Most other pages are one level deep |
| A menu entry for Steps with no date and Past reviews | They have links where they are needed; finding them by Search is enough |
| Remembering what people searched for | Private, and of little use beyond the last pages |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-117-1 to D-117-6 open | |
| | UAT lead | | |
| | Khmer reviewer | | |
