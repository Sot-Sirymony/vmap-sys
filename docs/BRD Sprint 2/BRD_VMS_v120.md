# Business Requirements Document

> **Document note:** BRD **V120.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V120 changes **what a page shows while data is saved and read again**. A
> page that already shows content keeps it, and only the thing that is working says so. It changes no data, no API and
> no security control.
>
> **Source:** the product owner's request of 26 Dec 2026: "Write a new BRD version to fix the loading behavior across
> all pages after any data-changing action (such as add, update, edit, or archive). Currently, after an action is
> performed, the entire page goes blank and shows a full-page 'fetching data' loader … I want the system to show an
> appropriate, action-specific loading state … instead of blanking out the entire page."
>
> **Checked against** `main` at `f7c284f`, by **reading the frontend code** only. The app was not run, so the findings
> need to be confirmed in a browser before building (see section 9).
>
> **About the words "fetching data":** the code holds no loader with that text and no overlay over the whole screen.
> What this BRD treats as the reported loader is the grey skeleton (`components/common/Loading.tsx`) that stands where
> the page's content was, or above it. The menu and top bar stay. If the owner sees something else, a screenshot and
> the page address are needed (D-120-5).
>
> **Document ID:** BRD_VMS_v120 · **Status:** Built, UAT to do. The product owner accepted D-120-1 to D-120-4 and asked
> for all phases on 26 Dec 2026; D-120-5 is open · **Date:** 26 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V120 does |
|---|---|---|
| P-1 | Vision Map overview and Timeline replace all content with a skeleton while they read the data again after a change | Content stays; it is updated in place |
| P-2 | Vision areas, Past reviews and Messages show a tall skeleton **above** the list after a change, pushing it down | The skeleton is for the first load only |
| P-3 | Who can help → People rebuilds the whole list after **Add** | The list is read again without being rebuilt |
| P-4 | The regular renewal of the sign-in (about every 14 minutes) makes some pages reload as if opened for the first time | A renewed sign-in reloads nothing on screen |
| P-5 | The control that was used often gives no sign that it is working, or only changes its words | One loading standard: the button, row or card that acts says so |

## 2. Project Background

### 2.1 Why it matters

Most work in VMS is many small changes: add a goal, correct a date, archive a step. If the page disappears after each
one, the person loses their place, cannot see what changed, and may think the change failed.

### 2.2 The cause

One `loading` flag stands for two different things: "there is nothing to show yet" and "what is shown is being read
again". After a save, archive or delete, pages read their lists again and set the same flag as on the first load.

The shared hook `hooks/useCrudEntity.ts` does this: `reload()` calls `setLoading(true)` after every change. Goals,
Steps, Tasks, Dreams, Obstacles and Partners already show the skeleton only when the list is empty
(`crud.loading && crud.items.length === 0`). Other pages do not.

### 2.3 Findings by page

| Page | File | What happens now | Problem |
|---|---|---|---|
| Vision Map, overview | `pages/DreamDetailPage.tsx` | `load()` sets `loading`; cards, table and view buttons are hidden until it ends | P-1 |
| Vision Map, one dream | `pages/DreamDetailPage.tsx` | The map stays, but a tree skeleton appears above it and pushes it down | P-2 |
| Timeline | `pages/VisionTimelinePage.tsx` | The whole timeline is removed, after a drag, a quick add, an archive or a drawer save. Scroll position is lost | P-1 |
| Vision areas | `pages/VisionAreasPage.tsx` | `crud.loading && <Loading variant="table" />` above the list | P-2 |
| Past reviews | `pages/ReviewsHistoryPage.tsx` | Same | P-2 |
| Messages | `pages/CommunicationBuilderPage.tsx` | Same; the result count is also cleared | P-2 |
| Who can help → People | `pages/WhoCanHelpPage.tsx` | `<PartnersPage key={version}>` is remounted after Add, so it starts empty | P-3 |
| Today | `components/today/useTodayDay.ts` | The day is cleared when the sign-in is renewed; ordinary actions keep it | P-4 |
| Who can help → Resources | `pages/HelpersPage.tsx` | The list is cleared and an open item is closed when the sign-in is renewed | P-4 |
| Partner detail, Work Style | `pages/PartnerDetailPage.tsx`, `pages/WorkStylePage.tsx` | The whole page becomes a skeleton when the sign-in is renewed | P-4 |

**Found when building (Phase 0).** Issue reports hid its list while reading again after a change, and Import / Export
showed a page skeleton while importing. Both are fixed too.

**About P-4.** The access token lasts 15 minutes and is renewed one minute before it ends
(`context/AuthContext.tsx`). Many pages start their first load again whenever the token value changes. This is not
caused by a person's action, but it looks the same and can happen in the middle of one.

### Strengths (keep)

- Goals, Steps, Tasks, Dreams, Obstacles and Partners keep their list while reading it again.
- The record page and drawer (`components/record-detail/RecordDetail.tsx`) keep the record while reading it again.
- The Dashboard reads again after a change without its skeletons (`reloadSummary(false)`).
- Changing a status in a list shows "Saving…" on that row only when it takes more than a second
  (`hooks/useRowChange.tsx`).
- Forms show "Saving…" and cannot be sent twice; confirm dialogs show "Archiving…" or "Deleting…".

## 3. Business Objectives

1. After a change, the person still sees the page they were on, at the same place.
2. The person can tell what is working, and that their click was taken.
3. Every page behaves the same way, so a new page gets it without extra work.

## 4. Project Scope & Deliverables

### Project Scope

**In:** every signed-in page that shows data and can change it; the reload after add, edit, status change, move,
reschedule, archive, restore, delete and bulk actions; the reload after a renewed sign-in.

**Out:** the sign-in pages; the first load of a page (its skeleton stays); the reload of the whole app after a change
of language or a new release; server speed; offline use.

### Project Deliverables

| Deliverable | Content |
|---|---|
| Loading standard | Section 6.1, added to `DESIGN.md` |
| Shared change | `useCrudEntity` tells the first load apart from a reload; `Button` can show a spinner |
| Page changes | The pages in section 2.3 |
| Tests | Section 9 |

## 5. Assumptions & Constraints

### Assumptions

- The server's answers are correct; the page changes what it shows only after the server has answered.
- The findings come from reading code and will be confirmed in the running app before building.

### Constraints

- React 19, the current MUI components and `DESIGN.md` (loading words end with "…"; reduced motion is respected).
- New words go to `i18n/km.ts` in one block under `// V120`.
- No new library.

### 5.3 Decisions for the product owner

| ID | Question | Answer |
|---|---|---|
| D-120-1 | Should a saving button show a spinner as well as its words? | **Accepted.** Yes: spinner and words, using the MUI button's `loading` state |
| D-120-2 | What shows while a whole list or map is read again? | **Accepted.** A thin progress line at the top of that list or map, only after 1 second |
| D-120-3 | Should the screen change before the server answers? | **Accepted.** No. A refused change would have to be taken back in front of the person |
| D-120-4 | Is the sign-in renewal (P-4) part of this work? | **Accepted.** Yes. Without it, pages still go blank from time to time |
| D-120-5 | Is there a loader that says "fetching data" or covers the whole screen? | **Open.** Owner to send a screenshot and the address if this BRD does not describe what they see |

## 6. Functional Requirements

### 6.1 The loading standard

| Situation | What shows | What does not show |
|---|---|---|
| First load, nothing to show yet | Skeleton shaped like the content | |
| A change from a form or dialog | Spinner and "Saving…" on the button used; the form stays open until the answer | Page skeleton |
| A change on one row or card (status, restore, move, tick) | A mark on that row or card; its controls are off until the answer | Page skeleton |
| Archive or delete | "Archiving…" or "Deleting…" on the confirm button, or on the row when there is no dialog | Page skeleton |
| A bulk action | Spinner on the bulk button | Page skeleton |
| Reading a list or map again after a change | The old content stays; a progress line after 1 second | Skeleton, empty state, "no results" |
| Reading again fails | The old content stays, with an error message and **Try again** | A blank page |

### 6.2 WP1 Keep the content

| ID | Requirement | Priority |
|---|---|---|
| FR-120-01 | A page shows its first-load skeleton only while it has never received its data | Must |
| FR-120-02 | `useCrudEntity` gives two values: `loading` (first load) and `refreshing` (read again). Every page that uses it follows them, so no page has to test the list's length itself | Must |
| FR-120-03 | Vision Map (overview and one dream) and Timeline keep their content while reading again | Must |
| FR-120-04 | Vision areas, Past reviews and Messages put no skeleton above a list that is shown | Must |
| FR-120-05 | After **Add** on Who can help, the People list is read again without being remounted | Must |
| FR-120-06 | While reading again, scroll position, open rows, filters, sorting, page number, selection and open drawers stay as they are. A record that no longer exists leaves the selection | Must |
| FR-120-07 | An empty state appears only after an answer that holds no records | Must |
| FR-120-08 | If reading again fails, FR-120-06 still applies and the message says the change was saved, when it was | Must |

### 6.3 WP2 Say what is working

| ID | Requirement | Priority |
|---|---|---|
| FR-120-09 | `components/common/Button.tsx` has a busy state: spinner, the busy words, and no second click | Must |
| FR-120-10 | Create and edit forms, confirm dialogs and bulk actions use it | Must |
| FR-120-11 | Restore, board moves and quick actions on a row or card mark that row or card. Status changes that already use `useRowChange` stay as they are | Should |
| FR-120-12 | Other rows and controls stay usable while one row saves | Should |
| FR-120-13 | Success and error messages are unchanged from V100 and V94 | Must |

### 6.4 WP3 A renewed sign-in reloads nothing

| ID | Requirement | Priority |
|---|---|---|
| FR-120-14 | A renewed access token for the same user does not clear content, close a drawer or item, or show a skeleton | Must |
| FR-120-15 | Signing in as another user, or signing out, still clears everything shown | Must |

## 7. Non-Functional Requirements

- **Accessibility:** a busy control sets `aria-busy`; the progress line has a name for screen readers; focus stays on
  the control used, or moves as it does today when that control is removed.
- **Speed:** V120 adds no request.
- **Languages:** every new word is in English and Khmer.
- **Phone:** the same rules at 390 px width; nothing shifts when the progress line appears.
- **Security:** no change. Cached data is still cleared after every write and on sign-in and sign-out.

### Business rules

- **BR-120-1:** content that is shown is not replaced by a placeholder.
- **BR-120-2:** the control that started a change shows that the change is running.
- **BR-120-3:** the screen never says something was saved before the server says so.

## 8. User Acceptance Criteria

Each is checked with the network slowed to about 3 seconds per request.

| ID | Criterion |
|---|---|
| AC-120-01 | On each page in section 2.3, add, edit and archive one record: the content never disappears or moves down |
| AC-120-02 | On the Timeline, scroll to a lower row and drag a date: the row is still in view afterwards |
| AC-120-03 | Press Save: the button shows a spinner and "Saving…", and a second press sends nothing |
| AC-120-04 | Stop the server after a save is accepted and before the list is read again: the old list stays with **Try again** |
| AC-120-05 | Leave the Vision Map, Timeline, Today, Resources, a Partner and Work Style open for 20 minutes: none of them shows a skeleton or closes anything |
| AC-120-06 | Open a page for the first time: its skeleton shows as before |
| AC-120-07 | Sign out and sign in as another user: nothing of the first user is shown |

## 8.1 As built

- **Confirmed in the running app** before the change: Vision areas, Past reviews, Messages, the Vision Map overview and
  Who can help showed a skeleton after a change. `frontend/e2e/keepContentV120.e2e.ts` checks these, the Timeline and a
  saving button.
- **WP3:** instead of changing each page, `AuthContext` gives pages the same token for as long as one sign-in lasts, and
  `apiClient` sends the newest one in its place. A new sign-in gives a new token.
- **FR-120-10, partly:** the bulk Status, Priority and Date menus keep their "Saving…" words without a spinner.
- **Not checked by hand:** AC-120-02 by dragging a date, AC-120-04, the 20-minute wait of AC-120-05 (a test covers the
  token), phone width, and the Khmer words.

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Depends on |
|---|---|---|
| 0 | Confirm section 2.3 in the running app; try every other page with a slowed network and add what is found | Building approved |
| 1 | WP1: `useCrudEntity`, then the pages (fixes what the owner reported) | Phase 0 |
| 2 | WP2: button busy state and row marks | Phase 1 |
| 3 | WP3: sign-in renewal | Phase 1 |

### Tests to add

- `useCrudEntity`: `loading` is true only before the first answer; `refreshing` is true during later reads.
- One test per page in section 2.3: content stays in the document while a reload is waiting.
- `Button`: the busy state blocks a second click.
- A token change for the same user does not clear Today, Resources or a Partner.

## 10. Risks and Mitigation Strategies

| Risk | Effect | Mitigation |
|---|---|---|
| A page was missed | It still goes blank | Phase 0 tries every page with a slowed network |
| Old content is acted on while it is read again | A change is made on a record that moved or was archived | Mark the changed row busy (FR-120-11); the server already refuses changes that are not allowed |
| A slower old answer overwrites a newer one | Old values shown | Only the answer to the latest read is used |
| Changing effects that depend on the token breaks sign-out | Another user's data stays on screen | FR-120-15, AC-120-07 |

## 11. Project Team

| Stakeholder | Role |
|---|---|
| Product owner | Answers D-120-5, accepts the work |
| Frontend developer | Builds WP1 to WP3 |
| Tester | Runs section 8 |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Signature | Date |
|---|---|---|---|
| | Product owner | | |
| | Developer | | |
