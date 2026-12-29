# Business Requirements Document

> **Document note:** BRD **V132.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions, above all V83, V84, V90 and V113 (the
> Assistant). Everything in those documents stays in force unless a requirement below changes it. V132 **restyles the
> Assistant chat, shows its replies as formatted text, and makes its day summary agree with Today**. It removes no
> feature, permission, address or data.
>
> **Source:** the product owner's request of 29 Dec 2026: "write next BRD for improve assistant chat bot UX/UI", with two
> working prototypes (welcome screen and active conversation), their source, and a description of the design.
>
> **How the request was read:** the prototypes are the model for **layout and look**. Where they do less than VMS does
> today, or break a rule VMS already keeps, VMS keeps what it has (section 2.3). Those points are decisions in 5.3.
>
> **Checked against** `main` at `6f900df`, by reading the code. Both prototypes were opened in Chromium at 320, 390, 768,
> 1,280 and 1,440 px. The running VMS app was not used, no AI request was sent, and no user was asked.
>
> **Document ID:** BRD_VMS_v132 · **Status:** D-132-1 to D-132-7 answered: option A of each, taken from
> the product owner's go-ahead of 29 Dec 2026 to build all phases; built (see section 13); UAT to do ·
> **Date:** 29 Dec 2026

---

## 1. Executive Summary

The Assistant can already look up the plan, propose changes, and undo them for 7 days. Its chat window has not kept up:
replies show raw `**` marks, the message box scrolls away with the conversation, and a day summary can miss late work.

| Part | After V132 |
|---|---|
| **Panel** | Floating, rounded, 532 px wide, 745 px when expanded; full screen on a phone |
| **Welcome** | "What would you like to work on?", a permission card and three question cards |
| **Conversation** | Compact permission bar, clear message sides, formatted replies, cards for lists |
| **Message box** | Always in view; grows with the text; shows the requests left |
| **Day summary** | The same late and due items as Today, steps included |

- **Project Name:** Assistant conversation design.
- **Business Objective:** A person reads a reply quickly, trusts its figures, and always has the message box at hand.
- **Project Scope:** The Assistant panel, the Assistant page and the other places that show the same chat.
- **Key Stakeholders:** Product owner, users, coaches, developer.
- **Timeline:** Four phases.
- **Feasibility:** **Possible** with the current stack. No new table, API or library is expected. The instructions
  sent to Claude and the day's records sent with them change slightly. Phase 1 confirms this.

### Sample prototype

[Open the prototype](assets/v132/VisionMap-AssistantChat.html) (download it, then open it in a browser; **New
conversation** shows the welcome screen). This copy has sample names and tasks in place of personal ones, and its summary
is corrected to agree with Today. Replies are simulated.

| Conversation, 1,280 px | Welcome, 1,280 px | Phone, 390 px |
|---|---|---|
| ![Conversation on a desktop](assets/v132/chat-desktop.png) | ![Welcome screen on a desktop](assets/v132/welcome-desktop.png) | ![Conversation on a phone](assets/v132/chat-phone.png) |

## 2. Project Background

### 2.1 Today (read in the code)

| Topic | Found |
|---|---|
| Panel | A 420 px drawer, full width on a phone (`DreamCoachLauncher.tsx`). It opens over a form dialog too |
| Head | Title, Close, New conversation, Clear this chat (asks first), and a link to the Assistant page |
| Chat | One component, `DreamCoachChat.tsx`, is used in **five** places: the panel, the Assistant page, the weekly review, Build my plan and the page assistants |
| Reply | Arrives piece by piece. Shown as plain text; only item codes such as T-001 become links |
| Under a reply | What was looked up, change cards (before → after, Approve, Not this with a reason, Approve all), Done with Undo, plan batch table, Helpful, Not helpful, Copy, "Based on…" |
| Message box | 2 to 8 lines, 4,000 characters; the typed text is kept when the panel closes (V113) |
| History | On the server. The Assistant page lists, opens and deletes conversations |
| Permissions | Six boxes in Account → AI. The switch **Work with my plan (MCP)** stands on top of the chat |

### 2.2 Problems addressed

| # | Problem | Cause in the code |
|---|---|---|
| P-1 | Replies show `**Overdue (2):**` with the marks | The text is printed as it came, and Claude is never told which formatting the app can show |
| P-2 | **The day summary misses late work.** Today showed 3 late, the reply 2 | `AiContextBuilder.appendTasks` gives Claude **tasks only**. Today counts **steps and tasks**. In the product owner's sample the missing item is a step, and so are the stuck and the waiting item. The list also stops at 10 without saying so |
| P-3 | The message box moves out of view in a long chat | Head, messages and box scroll together |
| P-4 | A person reading back is pulled to the end while a reply arrives | Each new piece scrolls to the end |
| P-5 | A screen reader may read an arriving reply again and again | The whole list is a live region |
| P-6 | Opening an earlier conversation means leaving the page | The list is only on the Assistant page |
| P-7 | Enter can send a half-composed word on keyboards that compose text | The Enter key is not checked for composing |

P-1 and P-2 were seen in the product owner's screenshot. P-3 to P-7 are read from the code and **not yet tried** in the
running app.

### 2.3 Where the prototypes differ from VMS (seen or measured)

| # | Finding | Answered by |
|---|---|---|
| F-1 | They explain the difference between 3 and 2 with a note. The figure itself is wrong | FR-132-19 to 21 |
| F-2 | Two default widths: 484 px (welcome) and 532 px (conversation). The panel would jump at the first message | D-132-3 |
| F-3 | No Stop, "Looking up…" line, error with Try again, kept text, crisis message, AI consent, long-chat notice, batch table, before → after, reason for Not this, Approve all or 30-minute expiry | BR-132-1 |
| F-4 | Two permission boxes; VMS has six | FR-132-08 |
| F-5 | Conversations and ratings are saved in the browser; VMS keeps them on the server | BR-132-4 |
| F-6 | In the conversation, **every** control is lower than 44 px (15 of 15 at 390 px, the lowest 22 px) | BR-132-3 |
| F-7 | Text under 12 px: 11 pieces at 320 and 390 px, 4 from 768 px | BR-132-3 |
| F-8 | On opening, the keyboard focus is on Expand, not on the message box | FR-132-04 |
| F-9 | Inter, blue `#3455D6`, gradients and 👋. `DESIGN.md` has Nunito Sans, `#2855D9`, no gradient, no emoji in greetings. V131 brings a third blue, `#3056CB`, to Today | D-132-2, D-132-6 |
| F-10 | A 15 px message box makes iPhone Safari zoom in; VMS uses 16 px | FR-132-24 |
| F-11 | Light colours only, English only | NFR-132-02, NFR-132-04 |

No sideways scroll and no script error was found at the five widths. Send with Enter, new line with Shift + Enter, Esc,
approve and undo worked. Screen reader and contrast were not tested.

## 3. Business Objectives

| ID | Objective | Measure | Today | Target |
|---|---|---|---|---|
| BO-132-1 | Replies are easy to read | Formatting marks visible in the replies of the test set | Seen in the screenshot | **0** |
| BO-132-2 | The summary can be trusted | Late, due today, stuck and waiting items in "how is my day" replies that agree with Today, over 20 test plans | Steps are missing | **20 of 20** |
| BO-132-3 | The message box is always at hand | Box in view at 390 × 844 and 1,280 × 800 with 20 messages | Scrolls away | **Always** |
| BO-132-4 | An earlier conversation is close | Presses to open one, without leaving the page | Leaves the page | **2** |
| BO-132-5 | Nothing is lost | Actions of today's chat present after the change | — | **All** |

The targets are proposals.

## 4. Project Scope & Deliverables

**In scope:** panel, welcome, conversation, reply formatting, message box, history in the panel, the day records given to
Claude; phone, tablet, desktop; light, dark, high contrast; English and Khmer.

**Out of scope:** new tools or permissions; a change of AI model, daily limit or budget; voice, files and pictures;
editing a sent message; search in conversations; sharing a conversation; saving conversations in the browser; the launcher
button's place in the bar.

| ID | Deliverable |
|---|---|
| DL-132-1 | The new panel, welcome screen, conversation and message box |
| DL-132-2 | A safe formatter for replies, and the matching instruction to Claude |
| DL-132-3 | Day records for Claude that agree with Today |
| DL-132-4 | An Assistant section in `DESIGN.md` recording each approved exception |
| DL-132-5 | Tests, a new run of the assistant test set (V84), `CHANGELOG.md`, `USER_GUIDE.md`, Khmer drafts (`docs/km-review-v132.csv`), `docs/UAT_V132.md` |

## 5. Assumptions, Constraints & Decisions

### 5.1 Assumptions

- The figures in the request (500 and 499 requests, 2 overdue, 5 due today) are one day's sample, not values to build in.
- "Clear this chat" keeps its present meaning: this conversation is deleted for good, after a question.

### 5.2 Constraints

- The stack in `CLAUDE.md` stays. No new library; no font or image from another site.
- The chat stays a part that is downloaded when first opened (FR-130-17). The page limits of `pageBudget.e2e.ts` are not
  raised without approval (FR-130-21).
- A longer instruction or record list costs tokens on every message. Phase 1 measures it.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Choices | Recommended |
|---|---|---|---|
| D-132-1 | Where does the new conversation design apply? | **A.** In all five places that show the chat; the floating frame is for the panel only. **B.** In the panel only | **A**: it is one component; B would need two to keep and test |
| D-132-2 | Colours and font | **A.** The sample's layout, sizes and corners, with the colours and font of the page it opens on. **B.** The sample's own values (Inter, `#3455D6`) everywhere | **A**: the panel opens over every page, so B would show two blues side by side |
| D-132-3 | Default width | **A.** 532 px for welcome and conversation. **B.** 484 px, then 532 px at the first message | **A**: no jump |
| D-132-4 | How do lists become colour-coded cards? | **A.** Claude marks a group as late, due, stuck, waiting or done; the app draws the icon and colour and counts the lines. **B.** The server builds the card from its own data and keeps it with the reply | **A**: no new table, works in Khmer and after a reload. B is exact by design, but needs stored data |
| D-132-5 | **All conversations** | **A.** Opens the list inside the panel, with a link to the full page. **B.** Leaves for the Assistant page, as today | **A** |
| D-132-6 | Gradient AI icon and emoji | **A.** The gradient icon is allowed as one exception in `DESIGN.md`; no emoji. **B.** Both, as drawn. **C.** Neither | **A**: the icon is in the request; emoji in greetings are ruled out today |
| D-132-7 | Conversation after closing the panel | **A.** Reopens where it was until the browser tab closes, also after a reload. **B.** Kept only until a reload, as today | **A** |

## 6. Functional Requirements

Written for the recommended choice of each decision.

### 6.1 WP1 Panel

| ID | Requirement |
|---|---|
| FR-132-01 | From 600 px, the panel floats at the right with 12 px of space around it and rounded corners, over a dimmed, slightly blurred page. It is 532 px wide, or less when the screen is narrower. |
| FR-132-02 | **Expand** makes it 745 px (at most 96% of the screen); **Collapse** brings it back. The choice is remembered on the device. It is not shown on a phone. |
| FR-132-03 | Below 600 px the panel fills the screen, respects the safe areas, and the message box stays above the on-screen keyboard. |
| FR-132-04 | On opening, the focus goes to the message box, or to the title on a touch screen so the keyboard does not cover the reply. Esc closes the panel and the focus returns to where it was. In history or in a question, Esc goes one step back first. |
| FR-132-05 | The head holds the AI icon, **Assistant**, Expand and Close, then **New conversation**, **All conversations** and **Clear this chat**. Clear shows only in a saved conversation and asks before it deletes. |
| FR-132-06 | Head and message box stay in place; only the messages scroll. |
| FR-132-07 | The panel still opens over a form dialog, and closing it leaves the form as it was (V9). |

### 6.2 WP2 Welcome and permissions

| ID | Requirement |
|---|---|
| FR-132-08 | An empty conversation shows a permission card: **Work with my plan (MCP)** with its switch, one sentence on what On or Off means, and **Choose what it may do**, which leads to the six boxes in Account → AI. The sentence can be closed; the switch stays. |
| FR-132-09 | Under it: "What would you like to work on?" and the page's three questions as cards with an icon. The questions stay those of each page (`quickActionsFor`), not only the three for Today. |
| FR-132-10 | From the first message, the card becomes a one-line bar with the switch and **Permissions**. The state is said in words, not only by the switch. |
| FR-132-11 | The card and the bar show only where the switch shows today (tools on for the person; not in the weekly review, Build my plan or the page assistants). |
| FR-132-12 | Without AI consent, with AI off or with no requests left, the message of V113 shows in place of the questions. |

### 6.3 WP3 Messages and formatting

| ID | Requirement |
|---|---|
| FR-132-13 | The person's messages are blue bubbles at the right, at most 88% wide. Replies stand at the left without a bubble, headed by the icon, **Assistant** and **AI suggestion**. |
| FR-132-14 | The app formats these in a reply: paragraphs, bold, bullet and numbered lists, short headings, and item codes as links. Anything else shows as plain text. A mark that is not closed never hides text. |
| FR-132-15 | A heading followed by a list shows as a card. A group marked late, due today, stuck, waiting or done gets its icon, state colour and a number (D-132-4). The app counts the lines and adds those of an "and 4 more" line (FR-132-20); a number Claude writes in the heading is not shown. |
| FR-132-16 | The instruction to Claude names exactly these formats, asks for short replies and no emoji, and says that lists of records use the group marks. |
| FR-132-17 | Earlier replies are formatted the same way when they are opened. Nothing saved is changed. |
| FR-132-18 | While a reply arrives, it is formatted as far as it is complete, without marks flashing or the text jumping. |

### 6.4 WP4 A day summary that agrees with Today

| ID | Requirement |
|---|---|
| FR-132-19 | The day's records given to Claude hold **steps and tasks**, in the groups of Today (`TodayInMotion`): Focus, Stuck, Waiting on others, Late, Due today, In progress, Coming up. |
| FR-132-20 | Each group carries its full number. When a list is shortened, the records say how many are left out, and a reply says "and 4 more" instead of a wrong total. |
| FR-132-21 | Replies use the words of the app: **Late**, not "overdue". A stuck or waiting item that is also late stays in its own group, as on Today. |
| FR-132-22 | A summary opens with the person's first name and no more than one greeting line, and closes with at most one question. |

### 6.5 WP5 Actions under a reply

| ID | Requirement |
|---|---|
| FR-132-23 | One row holds **Helpful**, **Not helpful**, **Copy** and **Response context**. Copy gives clean text without formatting marks and says "Copied"; when the browser refuses, it says so. **Response context** opens "Based on…" and what was looked up. "It did the wrong thing" stays after Not helpful. |

Change cards, Undo, the batch table and the permission notice take the new card look; what they do does not change.
The follow-up questions stand once, under the last reply, as chips.

### 6.6 WP6 Message box and scrolling

| ID | Requirement |
|---|---|
| FR-132-24 | The box starts at one line and grows to about five, then scrolls inside. Its text is 16 px. |
| FR-132-25 | Enter sends, Shift + Enter starts a new line, and Enter while a word is being composed does neither. |
| FR-132-26 | **AI requests left** and **Send** with an arrow stand inside the box. Send is grey while the box is empty, so a waiting **Approve** is then the only solid button. While a reply arrives, **Stop** stands in its place wherever stopping is possible today. |
| FR-132-27 | From 3,500 characters, the box says how many are left of 4,000. |
| FR-132-28 | The chat follows a new reply only when the person is at the end. Otherwise it stays, and **Jump to latest** appears. |
| FR-132-29 | The safety line under the box keeps its two present wordings, with and without the plan. |

### 6.7 WP7 Conversations

| ID | Requirement |
|---|---|
| FR-132-30 | **All conversations** shows the saved ones in the panel, newest first, with title and date. A press opens one; each can be deleted after a question. **Open the Assistant page** leads to the full page. |
| FR-132-31 | Loading, empty and failed lists each have their own message, the last with **Try again**. |
| FR-132-32 | The open conversation is remembered for the browser tab (D-132-7) by its number only, and forgotten on sign out. If it no longer exists, the welcome screen shows. |

### 6.8 Design values

| Property | Value | Note |
|---|---|---|
| Panel width | 532 px; expanded 745 px | Today 420 px |
| Panel corners | 22 px; 0 on a phone | `DESIGN.md`: 12 px; recorded as an exception |
| Bubble and card corners | 15 px | Same |
| Reply text | 14 px, line height 1.56 | Khmer: line height 1.7 |
| Message box text | 16 px | Request: 15 px (F-10) |
| Colours and font | Those of the page (D-132-2 A) | Sample: `#3455D6`, `#19233C`, `#536382`, Inter |

The values are tokens in `design/tokens.ts` with dark and high-contrast counterparts. The Text size setting scales them.

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-132-01 | **Safe text.** Replies are drawn as elements, never as HTML from the text. No picture is loaded and no web address in a reply becomes a link; only VMS pages do. |
| NFR-132-02 | Contrast 4.5:1 for text and 3:1 for focus and control edges in light, dark and high contrast. Blur is off in high contrast. |
| NFR-132-03 | Everything works by keyboard with a visible focus. A screen reader hears once that a reply is being written, and then the finished reply once. |
| NFR-132-04 | Every part works in Khmer at 390 px. |
| NFR-132-05 | No sideways scroll at 320, 390, 768, 1,280 and 1,440 px, or at 200% zoom. |
| NFR-132-06 | No new library. The panel's own code adds nothing to the first load of a page beyond the page limits. |
| NFR-132-07 | The tokens of an average message grow by no more than 10%, measured on the test set. |
| NFR-132-08 | Motion follows `DESIGN.md`; reduce motion is honoured. |

## 8. Business Rules

| ID | Rule |
|---|---|
| BR-132-1 | Every action and message of today's chat stays, including those the prototypes leave out (F-3). |
| BR-132-2 | The plan changes only after **Approve**, and every change can be undone for 7 days. |
| BR-132-3 | Text is at least 12 px (13 px in Khmer). Buttons are at least 41 px on a computer and 44 px on a phone or touch screen. |
| BR-132-4 | Conversations and ratings are kept on the server. The browser keeps only the typed text, the width, closed hints and the number of the open conversation. |
| BR-132-5 | A person sees only their own conversations and plan. The assistant's permissions do not change. |
| BR-132-6 | The crisis message keeps its own look, comes before any formatting and is never folded. |

## 9. User Acceptance Criteria

| ID | As a user… | Covers |
|---|---|---|
| AC-132-01 | I say "hi" and read a formatted reply with no `**` in it | FR-132-14 |
| AC-132-02 | Today shows 3 late, one of them a step; the Assistant lists the same 3 | FR-132-19 |
| AC-132-03 | With 20 messages, the message box is still in view, on my phone too | FR-132-06 |
| AC-132-04 | I scroll up while a reply arrives, and I am not pulled down | FR-132-28 |
| AC-132-05 | I open last week's conversation from the panel without leaving my page | FR-132-30 |
| AC-132-06 | I expand the panel, close it, open it again, and it is still wide | FR-132-02 |
| AC-132-07 | I approve a change, see Done, and undo it | BR-132-2 |
| AC-132-08 | I turn **Work with my plan** off and see in words what that means | FR-132-10 |
| AC-132-09 | I copy a reply into an email, and it has no formatting marks | FR-132-23 |
| AC-132-10 | I open the Assistant over a form, close it, and my form is unchanged | FR-132-07 |
| AC-132-11 | In Khmer, dark mode or high contrast, everything can be read | NFR-132-02, NFR-132-04 |

## 10. Project Timeline and Deliverables

| Phase | Work | Size |
|---|---|---|
| 1 Confirm | D-132-1 to 7; try P-3 to P-7 in the running app; measure tokens; confirm no table or API change | Small |
| 2 Replies | WP3 and WP4, with a new run of the test set. **First, because it repairs P-1 and P-2** | Medium |
| 3 Panel and conversation | WP1, WP2, WP5, WP6, design values | Medium |
| 4 History and checks | WP7, the other four places, documents, UAT | Medium |

## 11. Risks and Mitigation

| Risk | Mitigation |
|---|---|
| A new instruction makes the assistant answer or use its tools worse | Run the test set before and after; do not release below the present score |
| Claude forgets a group mark | The list still shows as a plain card; no figure depends on the mark |
| More records cost more | FR-132-20 shortens lists; NFR-132-07 sets the limit |
| The change reaches five places at once | Tests for each place; D-132-1 B is the way back |
| A feature is dropped because the prototype lacks it | BR-132-1; list today's actions in phase 1 and test each |
| V131 changes Today's colours and font at the same time | D-132-2 A takes them from the page, so the two can be built in either order |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
|  | Product owner |  |  |

## 13. Record of the Build (29 Dec 2026)

The product owner asked to "start implement all phases of BRD v132" without choosing other options, so each question of
5.3 is built as recommended (option A). A different answer can still be given.

| Point | What was built or found |
|---|---|
| P-1, P-2 | Repaired. The assistant's records of the day come from the same place as Today. A test with 12 steps in every state compares the two, group by group |
| API and tables | No change |
| FR-132-08 | The closable sentence is the On or Off sentence of the switch. It replaces the first-time notice of V83 ("The assistant can now look things up…"); that it asks for approval stands in the safety line under the box |
| FR-132-17 | A line that is bold as a whole, followed by a list, is read as a heading, because earlier replies wrote theirs so |
| FR-132-06 | On the Assistant page, the message box stays at the foot of the screen while the page scrolls. Inside Build my plan, the page assistants and the weekly review, the chat stays part of the page |
| NFR-132-07 | **Open.** The instruction adds 819 characters. In a chat without the plan tools and with a small plan, that is about 26% more prompt text, over the 10%; with the tools, the prompt is much longer and the share smaller. To be measured in tokens on the test set |
| Test set | **Not run.** It needs a Claude key (`AssistantEvalRunTests`). Run it before the release (section 11) |
| P-3 to P-7 | The new behaviour is checked in a browser with stood-in replies. A real reply from Claude has not been seen yet |
