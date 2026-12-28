# Business Requirements Document

> **Document note:** BRD **V119.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the
> later versions. Everything in those documents stays in force unless a requirement below changes it. V119 improves the
> pages where an admin **changes VMS for everybody**: AI settings, Security access, Interface text, Module content and
> Roles. Typed work is not lost without a word, each page says what is saved, and the text of one language is never saved
> as another. It does not remove a feature, a field or any data, and it weakens no security control.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 119 for implement UX/UI current System save to
> directory docs/ BRD Sprint2/".
>
> **How the request was read:** the request names no topic. The coordinator of the work chose this one, not the product
> owner: the settings pages that no other BRD covers. Section 11 shows what the others cover.
>
> **Checked against** `main` at `656531a8`, by **using the running app** in a browser as an admin with a test account, at
> 1,280 × 800 px and 390 × 844 px, and by **reading the code**. Each finding says which. AI had no key, and codes by email
> were off on the test server. The code of these pages is the same on `main` at `8be2bda3`. No admin was asked.
>
> **Other BRDs:** V105, V108 and V109 are on `main`. V103, V104, V106, V107, V110 to V116 and V118 were drafts in open
> pull requests when this was finished, and V117 was still being written.
>
> **Document ID:** BRD_VMS_v119 · **Status:** Built, phases 2 to 4 (27 Dec 2026), at the
> request of the product owner, with the recommended choice A for D-119-1 to D-119-6. To do: the try-out (FR-119-34), the
> Khmer review and the word of the safeguarding lead · **Date:** 25 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V119 does |
|---|---|---|
| P-1 | **Typed changes vanish without a word.** On Module content, choosing another module or pressing an order arrow empties what was typed. On AI settings, Security access and Interface text a click in the menu does the same **(measured)** | VMS asks before typed changes are lost |
| P-2 | **Text can be saved under the wrong language.** When the texts of the chosen language cannot be loaded, Module content shows the old language under the new name, and **Save module** sends the Khmer text as the English one **(measured)**. Everybody would see it, and the old text is gone | Text and language always belong together, and the text from before can be brought back |
| P-3 | **It is not clear what is saved, and when.** After a change on AI settings, "Saved." **never appears**; it appears only when nothing was changed **(measured)**. On AI settings and on Security access, some choices act at one press and others wait for a button | Every save is confirmed. Each group says "Saves at once" or waits for **Save** |
| P-4 | **The main switch of AI settings is 4,337 px down**, below seven reports, and its Save button 5,682 px. On a phone the page is 682 px wide on a 390 px screen **(measured)** | Settings first; reports in a part of their own |
| P-5 | **Interface text is a list of 7,943 texts without a start.** It shows 50, the first is "or", with 50 blue Save buttons. Module order moves one place at a time, each press live for everybody **(measured)** | One text open at a time, a way to find what matters, and an order that is saved once |

**P-1, P-2 and the missing "Saved." are defects**, and small. They can be corrected first, without the rest.

### Before and after

| | Today | After |
|---|---|---|
| Pages, of the 4 tried, that ask before typed changes are lost inside the app | 0 | **4** |
| Text of one language can be sent as another | Yes | **No** |
| "Saved" shown after a changed AI setting | No | **Yes** |
| Position of the switch **Turn on AI features**, computer | 4,337 px | **at most 600 px** |
| Width of AI settings on a phone of 390 px | 682 px | **390 px** |
| Solid buttons on Interface text | 50 | **at most 1** |
| Presses to move module 15 to the top, and changes that everybody sees on the way | 14 and 14 | **1 choice and 1 change** |

"After" is what the requirements ask for. It was not tried in the browser.

**About the order of work.** V102 advised building before writing further BRDs; the product owner asked for this one, and
that is their decision. The advice still holds for building: only phase 2 of V119 should go ahead of approved work.

## 2. Project Background

### 2.1 Why these pages matter

Few people open these pages, but each change reaches **every account**: the words of the app in two languages, the text and
order of the lessons, who gets AI help and what it may cost, and how people sign in. A mistake here is seen by everybody,
and the person who made it may not notice.

The pages were built in different versions, and each has its own way to save:

| Page | How it saves today | Asks before losing changes? | Says that it saved? |
|---|---|---|---|
| Security access: sign-in methods, two-step rule | A bar "1 unsaved change(s)", then a window with the changes in words | Only when the tab is closed or reloaded | Yes |
| Security access: Claude connector | At once, when a choice is pressed | – | No |
| Security access: Behaviour check | A second Save of its own | No | Yes |
| AI settings: AI features | Button at the end of the page | No | **Not after a change** |
| AI settings: Assistant tools | At once, at each press | – | No |
| Interface text | A button for each text | No | No; a line "Default: …" appears |
| Module content: text | Button | No | Yes |
| Module content: order | At once, at each arrow | – | No |
| Roles | A window with the change in words and a reason | – | Yes |

### 2.2 Typed changes that vanish (P-1)

| Tried | Result | Cause in the code |
|---|---|---|
| Module content: type a summary, look at another module, come back | The text is gone, no question | `ModuleContentPage.tsx:66-74` fills the form again for each module |
| Module content: type a summary, press an order arrow of **another** module | The text is gone, no question | The arrow loads all modules again (`:94-107`), which fills the form again |
| AI settings: change a number, choose Tasks in the menu, press Back | The old number is back, no question | No check on the page |
| Security access: change a switch, choose Tasks in the menu, press Back | The change is gone, no question | Only closing the tab is watched (`SecurityAccessPage.tsx:119-124`) |
| Interface text: type a new text, choose Tasks in the menu | Page left, no question | No check on the page |
| Interface text: type a new text, search for another word, search for the first one again | The text is gone, no question | The row leaves the list, and its text with it (`InterfaceTextPage.tsx:132-141`) |

VMS already has the right tool: `useUnsavedChangesPrompt` (V51) asks when a link is followed or the tab is closed. Only the
page of a saved report uses it. V98 keeps unsaved text in the forms of the plan and leaves settings out on purpose
(FR-98-18). V119 does not change that: it **asks**, and stores nothing.

### 2.3 The wrong language (P-2)

Tried: Module content in Khmer; choose **English**, while the server answers with an error for that request.

1. The language box says "English".
2. The page shows the error, with a way to try again. The form below still holds the **Khmer** text.
3. **Save module** is on. A press sent the Khmer title and summary to the address of the English text. The test stopped
   this request before the server, so nothing was changed.

The same is possible for a moment on a slow connection, between choosing the language and the arrival of the text (read from
code, `ModuleContentPage.tsx:49-60`, `:76-88`).

Saving replaces the text. The server keeps no earlier one (`LearningModuleAdminService.updateContent`). A module has no
"Reset to default", as Interface text has. The security log says that module text was changed, but not what it was (read from code).

### 2.4 Saved or not? (P-3)

- **AI settings.** The server saved a changed number (answer 200), but "Saved." did not appear within 1.2 seconds, nor any
  other message. After a second press without a change it did. Cause: the form is built anew when a value
  changes (`AiSettingsPage.tsx:88`), and the message is lost with the old form. An admin may press again and again, or
  leave in doubt.
- **Security access.** With the keyboard on the choice "Pilot" of the Claude connector, **one press of the arrow key** sent
  the change to "Everyone". No bar, no question. The test stopped the request. Moving through choices with the arrows is
  normal use of the keyboard. The switches above it wait for **Save changes**, and nothing on the page says that these do
  not.
- The page can show two bars at once, "1 unsaved change(s)" at the bottom and another inside Behaviour check, each with its
  own **Discard** and Save.
- **AI settings** mixes both ways too: Assistant tools save at each press; the parts below wait for a button about
  3,200 px further down.

### 2.5 AI settings as a page (P-4)

| From the top | Card | Kind |
|---|---|---|
| 167 px | Claude API key | Setting |
| 453 px | Approved resources | List |
| 749 to 2,449 px | Plan builder quality, Plan accuracy, Get help assistant accuracy, Page assistant quality | Reports |
| 2,464 px | Assistant tools | Setting |
| 3,172 to 4,222 px | Assistant accuracy, Assistant use, Batches of changes | Reports |
| 4,238 to 5,735 px | **AI features**: the main switch, models, budget, limits, pages, guidelines, help lines | Setting |

- The first card says how to add a key. That AI stays off until a switch 4,000 px further down is on, the first screen does
  not say.
- The reports are empty on a new system, and take about 2,700 px all the same.
- The money spent this month, and the warning at 80%, stand near the end of the page.
- **Help lines shown in a crisis**, the most serious text on the page, is the last field.
- On a phone the page is 6,941 px long and 682 px wide, because of the tables in the reports; also the key and its button
  reach beyond the screen. DESIGN.md asks that tables scroll inside their own frame. Security access is 16 px too wide.

### 2.6 Interface text and Module content (P-5)

**Interface text**

- 8,569 px on a computer, 9,459 px on a phone: 50 boxes, each with a solid **Save**, although DESIGN.md allows one.
- "Showing 50 of 7943. Search to narrow the list." There is no next page. Even a search for "Save"
  finds 267 texts, and only 50 of them can be reached. The list is in the order of the alphabet, so it
  starts with pieces such as "or", ", day closed" and "· Due this week".
- After Save no message appears; only the line "Default: …" and **Reset to default** show that something happened.
- Nothing says on which page a text stands. Pieces of a sentence cannot be judged alone.
- The only filter is **Changed only**. A Khmer editor cannot list the texts that have no Khmer yet, or that a Khmer speaker
  has not checked.
- The rule about `{count}` stands at the top. A mistake is told only after Save, in English. (Read from code; the server
  refuses the text, which is right.)

**Module content**

- 15 modules with 30 arrows. Each press is one request, live for everybody: modules unlock from top to bottom, so a person
  can meet a half-finished order. No message, no Undo.
- The arrows are small. On a phone 30 of the page's controls are lower than the 44 px of DESIGN.md.
- "Saved." stays while the next text is typed, until another module is chosen or Save is pressed again.

### Strengths (keep)

- **Roles** needs no redesign. Its window says in words what a change adds or removes and how many people it reaches, asks
  for a reason, and keeps Save in view although the content is 1,250 px long. It is the model for this document.
- The Save window of **Security access** says each change with its effect ("… will be signed out").
- "At least one sign-in method must stay on" is said before saving.
- **Interface text** has Reset to default, and the server refuses a text without its placeholders.
- **Personal Security** is short, does not scroll sideways, and clears the password fields after a change. Its second solid
  button is in V105. No further problem worth a requirement was found.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-119-1 | No typed setting is lost by surprise | On all pages in scope, every way out with changes asks first |
| BO-119-2 | Nobody saves a text in the wrong language | A test with a failed and a slow answer never sends text of another language |
| BO-119-3 | An admin always knows what is live | After every change the page says that it is saved, or that it is not yet |
| BO-119-4 | The common settings are found at once | 4 of 5 people find the AI switch and this month's cost within 15 seconds |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- `/settings/ai`, `/settings/security-access`, `/settings/interface-text` and `/settings/module-content`: saving, order of
  the page, messages, phone layout and Khmer.
- `/settings/roles` only for the shared rule about unsaved changes in its window.

**Out of scope**

- Which settings exist, what they do, who may change them, and every check the server makes.
- Users, Cohorts, Two-step sign-in and the security log (V104). Appearance and Account (V105).
- The place of these pages in the menu (V117).
- What the AI reports measure. AI help inside the plan (V113).
- New languages. A review process for Khmer inside the app; it still waits for a reviewer.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-119-1 | One question before unsaved changes are lost, on all pages in scope |
| DL-119-2 | Module content that keeps text and language together, with the earlier text one press away |
| DL-119-3 | One way to save and to say so |
| DL-119-4 | AI settings in two parts, **Settings** and **Reports**, that fits a phone |
| DL-119-5 | A lighter Interface text page and a module order that is saved once |
| DL-119-6 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v119.csv`), `docs/UAT_V119.md` |

## 5. Assumptions & Constraints

### Assumptions

- **Assumption:** few people are admins, and they open these pages rarely. Clear words matter more than speed.
- **Assumption:** Khmer editors work mainly in Interface text and Module content, on a computer.
- How often module text or interface text is changed in production is `[TBC]`; the security log can count it.

### Constraints

- **V119 weakens no security control.** Permissions, reasons, codes by email, two-step sign-in, limits, masking of the key,
  and the entries in the security log stay at least as they are. Nothing that asks for a confirmation today asks for less.
- Keys, secrets, passwords and codes are never kept, neither by the question before leaving nor in an address.
- The stack does not change. No new library.
- One small migration is expected for D-119-2, option A: the earlier text of a module. Its number is the next free one at
  the time of merging. Everything else needs none.
- Assistant tools were built in V83 to save at each change. That stays; V119 only makes it visible.
- Existing addresses and API calls go on working. New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-119-1 | How much of this to build? | **A.** All, in three building phases. **B.** Only the corrections (phase 2). | **A**, with phase 2 first in any case. With little time, **B**: it covers P-1, P-2 and the missing "Saved." | Open |
| D-119-2 | How can a wrong module text be taken back? | **A.** VMS keeps the text from before the last save, for each module and language, with **Bring back the text from before**. **B.** Only an **Undo** in the message, until the page is left. **C.** Nothing, as today. | **A**: a wrong text is often noticed days later. **B** needs no migration | Open |
| D-119-3 | How does the Claude connector on Security access save? | **A.** With the page's other choices: the bar, then the window that says what will happen. **B.** At once, after a question. | **A**: one page, one way to save | Open |
| D-119-4 | How is AI settings divided? | **A.** Two tabs, **Settings** and **Reports**. **B.** One page, settings first, reports folded below. | **A**: they answer different questions, and the reports are loaded only when opened | Open |
| D-119-5 | How does Interface text show the texts? | **A.** One line for each; a press opens it for editing. **B.** Boxes as today, with the Save button only on a changed text. | **A**: about five times as many texts in view. **B** is less work | Open |
| D-119-6 | How is the order of modules changed? | **A.** Arrange freely, then **Save order**. **B.** At once as today, with a message and Undo. | **A**: nobody meets a half-finished order | Open |

## 6. Functional Requirements

The requirements are written for the recommended option of every decision.

### 6.1 WP1 Nothing is lost, nothing is mixed up

| ID | Requirement |
|---|---|
| FR-119-01 | With unsaved changes on AI settings, Security access, Interface text or Module content, every way out asks first: a link, the menu, search, Back, closing or reloading the tab. The question names what is open, such as "The text of module 3 is not saved", with **Stay** and **Leave without saving**. |
| FR-119-02 | The same question comes before another module or another language is chosen on Module content, and before a search, a filter or a language change would close a changed text on Interface text. |
| FR-119-03 | Changing the order of modules never touches typed text. |
| FR-119-04 | The window for a role asks before it closes with changes, and so do the Save windows with a typed reason. |
| FR-119-05 | Unsaved settings are not stored (FR-98-18 stays). For fields with a key, a secret or a password the question says only that something is not saved, never what. |
| FR-119-06 | On Module content the form always shows the text of the language in the box. While that text is loading, the form is not shown and cannot be saved. |
| FR-119-07 | When the text cannot be loaded, the form stays away, and the page says "The English text could not be loaded" with **Try again**. The other language can still be chosen. |
| FR-119-08 | A save always goes to the module and language whose text was loaded into the form, also when the box has changed since. |
| FR-119-09 | Before saving, the form names its target: "Save the English text of module 3". When a text for English holds mostly Khmer letters, or a text for Khmer holds none, VMS asks once whether this is right. It does not forbid it. |
| FR-119-10 | VMS keeps the text from before the last save, with date and name of the person who changed it. **Bring back the text from before** shows both texts, then swaps them (D-119-2). |

### 6.2 WP2 One way to save

| ID | Requirement |
|---|---|
| FR-119-11 | After every successful save the page says so, also when the form is loaded again. The message goes when something is changed again. |
| FR-119-12 | A group whose choices act at once has the line "Saves at once" under its heading, and each change is confirmed: "Saved: Assistant tools are on". A group that waits has a **Save** that is off until something changed. |
| FR-119-13 | A choice in a group that acts at once never acts by moving with the arrow keys. It acts after Space, Enter or a press. |
| FR-119-14 | On Security access the choice for the Claude connector joins the bar of unsaved changes and the Save window of the page (D-119-3). The window says what happens, for example "Turn the Claude connector off. Connected apps stop at once." |
| FR-119-15 | Security access has one bar of unsaved changes for the whole page, with Behaviour check in it. The window lists the changes by section, and each part keeps the checks it has today. When one part is refused, the window says which part is saved and which is not. |
| FR-119-16 | Removing a person from the pilot list and turning off a fixed app client ask first, and name the person or client. |
| FR-119-17 | AI settings shows the bar of unsaved changes at the bottom, as Security access does, so that Save is always in view. |
| FR-119-18 | When a save fails, everything typed stays, and the reason stands beside the button. |

### 6.3 WP3 AI settings

| ID | Requirement |
|---|---|
| FR-119-19 | AI settings has the tabs **Settings** and **Reports** (D-119-4). Each has its own address, so that reload, Back and a link keep it. A person who may open the page today sees both. |
| FR-119-20 | At the top of **Settings** stands the state in one line: "AI is off. Add a key first.", "AI is off. A key is saved.", or "AI is on. $4.10 of $20.00 used this month." |
| FR-119-21 | The order of **Settings** is: state and main switch; key; budget and limits; help lines in a crisis; models; where AI helps; assistant tools; guidelines and owner roles; approved resources. |
| FR-119-22 | When there is no key, the main switch is off, with the reason and a way to the key beside it. |
| FR-119-23 | **Reports** has one choice of period for all reports that have one today. A report without figures is one line. All figures of today stay. |
| FR-119-24 | No page in scope scrolls sideways from 360 px. Wide tables scroll inside their own frame, which can be reached with the keyboard. |

### 6.4 WP4 Words and lessons

| ID | Requirement |
|---|---|
| FR-119-25 | Interface text shows one line for each text: the English, the present text, and "Changed" when it was changed. A press opens it with its box, **Save**, **Reset to default** and, where offered today, **Suggest Khmer**. One is open at a time (D-119-5). |
| FR-119-26 | More than 50 texts are reached with **Show 50 more**. |
| FR-119-27 | The filters are **All**, **Changed**, and for Khmer **No Khmer yet**, each with its number. Search, filter and language are in the address, by the rules of V98 (FR-98-07 to FR-98-11). |
| FR-119-28 | Texts of three letters or fewer, and pieces that start with a sign, come last when no search is typed. |
| FR-119-29 | Placeholders are shown as fixed parts above the box. A missing or unknown one is said while typing, in the language of the person, and Save is off until it is right. The check of the server stays. |
| FR-119-30 | After Save the line shows the new text and "Saved. People see it when they load VMS again." with **Undo**. |
| FR-119-31 | The order of modules is changed by dragging, by arrows, or by choosing a place from 1 to 15. Nothing is live until **Save order** (D-119-6). The page shows "Order changed, not saved" with **Discard**. |
| FR-119-32 | Before the order is saved, one sentence says what it means: "Modules unlock from top to bottom. Saved progress is kept." After it, the message has **Undo**. |
| FR-119-33 | Module content shows the list of modules and the form beside each other on a computer. On a phone the list comes first, and a press opens the form. A module without text in the chosen language says so in the list. |
| FR-119-34 | One admin and one Khmer editor try the pages before phase 2 and after phase 4: turn AI on, find this month's cost, change one text in both languages, move a module, leave in the middle of a change. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-119-01 | **Security stays the same or gets stricter.** Every existing test for permissions, reasons, codes, the key and the log passes without a change to what it checks. |
| NFR-119-02 | Text and language are matched on the server too: a save names the version it started from. When the text was changed by someone else in the meantime, it is refused with a clear message. |
| NFR-119-03 | Interface text answers to typing in the search within 100 ms with 8,000 texts. |
| NFR-119-04 | WCAG 2.2 AA: messages are read out, tabs and open lines say their state, the focus stays in place after a save, and the order of modules can be changed without dragging. |
| NFR-119-05 | Buttons and arrows are at least 44 px high on a phone. At most one solid button on each page. |
| NFR-119-06 | All pages work in Khmer at 390 px, in light and dark mode and in all interface styles. |
| NFR-119-07 | All new texts exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-119-1 | A choice that reaches every account never looks like one that is still a draft. |
| BR-119-2 | Text of one language is never sent as another. |
| BR-119-3 | VMS says "Saved" only after the server has saved, and always then. |
| BR-119-4 | A question about unsaved changes never shows a key, a secret or a password. |

### Data and API

| Item | Change |
|---|---|
| Database | Optional columns or a small table for the module text from before, with date and person. Existing rows stay as they are |
| Server, module text | The answer names the version of the text; saving may send it back. Without it, saving works as today. A new call brings back the text from before, with the same permission and the same entry in the log as saving |
| Server, settings | No change to what is accepted or checked |
| Browser | The pages in section 9, one shared bar for unsaved changes, `useUnsavedChangesPrompt` with a window of the app in place of the browser's |
| Baselines | `openapi.json` and the contract snapshot are made again |

### Texts, with Khmer drafts

The Khmer is a first draft and needs a Khmer speaker.

| English | Khmer draft |
|---|---|
| Leave without saving | ចាកចេញដោយមិនរក្សាទុក |
| Stay on this page | នៅលើទំព័រនេះ |
| Saves at once | រក្សាទុកភ្លាមៗ |
| Not saved yet | មិនទាន់រក្សាទុក |
| Save order | រក្សាទុកលំដាប់ |
| Bring back the text from before | យកអត្ថបទមុនមកវិញ |
| The English text could not be loaded. | មិនអាចផ្ទុកអត្ថបទភាសាអង់គ្លេសបានទេ។ |
| No Khmer yet | មិនទាន់មានភាសាខ្មែរ |

### Example: leaving in the middle

> **The Khmer text of "Write your plan" is not saved.**
> **[Stay on this page]** [Leave without saving]

## 8. User Acceptance Criteria

| ID | Criterion | Requirement |
|---|---|---|
| AC-119-01 | I type on each of the four pages and choose Tasks in the menu: VMS asks. **Stay** keeps every letter. | FR-119-01 |
| AC-119-02 | The same with Back, with search and when I close the tab. | FR-119-01 |
| AC-119-03 | I type a summary and choose another module or language: VMS asks first. | FR-119-02 |
| AC-119-04 | I type a summary and move another module: my text is still there. | FR-119-03 |
| AC-119-05 | I change a role or type a reason and press Esc: VMS asks. A typed key is never shown in a question. | FR-119-04, 05 |
| AC-119-06 | The English text cannot be loaded: I see no Khmer text under "English", and I cannot save. | FR-119-06, 07 |
| AC-119-07 | On a slow connection I change the language and press Save at once: no text goes to the wrong language. | FR-119-08 |
| AC-119-08 | I put Khmer text in the English form: VMS asks once. | FR-119-09 |
| AC-119-09 | I saved a wrong module text last week and bring back the one from before. | FR-119-10 |
| AC-119-10 | I change the daily limit on AI settings and save: the page says so. I change it again: the message goes. | FR-119-11 |
| AC-119-11 | I can tell for each group whether it saves at once, and I read a message after each change. | FR-119-12 |
| AC-119-12 | I walk through the choices of the Claude connector with the arrow keys: nothing is sent. I save it with the other changes, and the window says what happens. | FR-119-13, 14 |
| AC-119-13 | I change a sign-in method and the behaviour check: one bar, one window, and every check of today. If one part is refused, I read which. | FR-119-15 |
| AC-119-14 | Removing a person from the pilot, or turning off a client, asks me by name. | FR-119-16 |
| AC-119-15 | Save is in view on AI settings wherever I am, and after a failed save my typing is still there. | FR-119-17, 18 |
| AC-119-16 | On opening AI settings I see whether AI is on, why not, and this month's cost, without scrolling. | FR-119-20 to 22 |
| AC-119-17 | Every setting and every report figure of today is still there. | FR-119-19, 21, 23 |
| AC-119-18 | On a phone no page in scope moves sideways. | FR-119-24 |
| AC-119-19 | I list the texts without Khmer, open one, save it, and take it back with Undo. Reload keeps my list. | FR-119-25 to 28, 30 |
| AC-119-20 | I delete `{count}` from a text: I am told at once, and Save is off. | FR-119-29 |
| AC-119-21 | I move module 15 to place 1 and save once. Until then a second person sees the old order. | FR-119-31, 32 |
| AC-119-22 | On a phone I open a module from the list and come back to it. | FR-119-33 |
| AC-119-23 | A person without the permission still cannot open or change any of these pages. | NFR-119-01 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request, is useful alone, and ends with a stop for the product owner.

| Phase | Work | Requirements | Size |
|---|---|---|---|
| 1 Decide | D-119-1 to D-119-6 | – | – |
| 2 Corrections | Ask before leaving, text and language together, "Saved." always shown, no sideways page | FR-119-01 to 09, 11, 18, 24 | Small to medium, no migration |
| 3 Saving and AI settings | One way to save, the two tabs | FR-119-12 to 17, 19 to 23 | Medium |
| 4 Words and lessons | Interface text, order of modules, text from before | FR-119-10, 25 to 34 | Medium, with a migration |

**Place among the other work:** phase 2 can be built at any time; it touches pages that no open phase changes. Phases 3
and 4 come after the approved work of V102. If V104 is built first, phase 3 uses its dialogs.

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `useUnsavedChangesPrompt.ts`; `AiSettingsPage.tsx`, `SecurityAccessPage.tsx`, `InterfaceTextPage.tsx`, `ModuleContentPage.tsx`, `RoleEditor.tsx`; the tables in `components/ai/*Card.tsx` |
| 3 | `ClaudeConnectorAdminCard.tsx`, `BehaviourAccessCard.tsx`, `AssistantAdminCards.tsx`; a shared bar in `components/common/` |
| 4 | `InterfaceTextPage.tsx`, `ModuleContentPage.tsx`; `LearningModuleAdminService`, its controller and a migration |

### Tests to add

- Unit: the question for each way out; a failed and a slow answer after a change of language; "Saved." after a changed and
  an unchanged value; no request from the arrow keys; placeholders while typing; the order of modules.
- Backend: the text from before; two people who change the same text; the permission and the log entry of the new call.
- Browser: section 2.2 again on all pages; the pages at 390 px, in Khmer.
- The present tests of the pages and of permissions must still pass.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Joining two kinds of saves on Security access drops a check | Each part keeps its own call and its own checks (FR-119-15); NFR-119-01 |
| Half of the changes are saved and half refused | The window says which part is saved (FR-119-15) |
| The question before leaving is tiresome | It comes only when something really differs from what is saved |
| The Back button of the browser is not caught by today's tool | Named in FR-119-01 and tested on its own |
| Admins look for a report or a setting in its old place | Two tabs with plain names; nothing is removed; the User Guide shows the new order |
| The check for Khmer letters is wrong for names or short words | It only asks, once, and never forbids |
| A migration number is taken by another branch | The next free number is chosen just before merging (CLAUDE.md) |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-119-1 to D-119-6; accepts each phase |
| Program admin | Tries AI settings and Security access |
| Khmer editor | Tries Interface text and Module content; checks the new texts |
| Safeguarding lead | Confirms the place of the help lines (FR-119-21) |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### What other BRDs already cover

| Subject | BRD |
|---|---|
| Users, Cohorts, Two-step sign-in (admin), Security log | V104 |
| Appearance, Account, one solid button on personal Security, colours and type sizes | V105 |
| Import and Undo of an import | V110 |
| Registration, sign-in and connecting Claude as a person | V114 |
| The lesson pages as people read them | V107 |
| Unsaved text in the forms of the plan | V98 (built) |
| Show and hide with the eye icon | V102.1 (built) |

### Other candidates considered for V119

| Candidate | Why not now |
|---|---|
| A new layout for Roles | It works well; see Strengths |
| Editing a text directly on the page where it stands | A good later step for Interface text, but a much larger change |
| A full history of module text | One earlier version answers the need found here |
| The security methods reference at the end of Security access | It is folded, and disturbs nobody |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | *Waiting: D-119-1 to D-119-6* | |
