# Business Requirements Document

> **Document note:** BRD **V146.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v145.md](BRD_VMS_v145.md). Everything there and in earlier versions stays in force unless a requirement below
> changes it. V146 adds one theme, **Serenity**, to Appearance. It removes nothing, and nobody's look changes until they
> choose it.
>
> **Source:** the product owner's request of 31 Dec 2026 to add the Serenity theme to Appearance, with a requirements
> document ([copy](assets/v146/Serenity-Theme-Requirements.md), called "the specification" below) and a sample prototype,
> and the instruction that **no existing business logic is changed or impacted** (section 7).
>
> **How the sources rank:** the no-impact instruction first, then this document, then the specification, then the
> prototype. Statements not taken from these or from the code are marked **Assumption**.
>
> **Checked against** `main` at `c1e6989` by reading the appearance code of the web app and the server, `DESIGN.md` and
> `TodayPage.tsx`, and by opening the prototype at 1,440, 1,280, 900, 390 and 320 px. The running app was not opened.
>
> **Document ID:** BRD_VMS_v146 · **Status:** decisions D-146-1 to D-146-12 answered by the product owner (option A
> of all twelve, 31 Dec 2026); nothing is built yet · **Date:** 31 Dec 2026

---

## 1. Executive Summary

A person opens **Settings → Appearance**, chooses **Serenity**, and VMS becomes a calm workspace: an illustrated
landscape behind the app, frosted panels, soft colours and a serif greeting on Today. They pick one of eight scenes, and
the light in it can follow the time of day.

- **Business Objective:** make daily planning feel calm and personal, without making anything harder to read.
- **Project Scope:** one more theme with its own settings, on every signed-in page.
- **Guarantee:** no change to business rules, plan data, permissions, counts, reports or the other themes. The only server
  change is storing the new appearance choice (section 7).
- **Key Stakeholders:** product owner, all users, Khmer reviewer, developer.

### Sample prototype

[Interactive prototype](assets/v146/VisionMap-Serenity.html) (download and open in a browser;
[licences](assets/v146/LICENSES.txt)). The name and tasks in it were replaced with sample ones.

| Light, morning | Dark, night |
|---|---|
| ![Light, morning](assets/v146/serenity-desktop.png) | ![Dark, night](assets/v146/serenity-dark-night.png) |

| Settings window | Phone, 390 px |
|---|---|
| ![Settings window](assets/v146/serenity-settings.png) | ![Phone](assets/v146/serenity-phone.png) |

| The eight scenes, as the prototype draws them |
|---|
| ![Eight scenes](assets/v146/serenity-scenes.png) |

The prototype is a **picture of the look**. It is one static page with sample data. Where it differs from this document or
from what VMS does today, this document and VMS win.

## 2. Project Background

### 2.1 What the app has today, compared with the specification

| Topic | Specification | App today | Answered by |
|---|---|---|---|
| Themes | Serenity is the fourth of four | 10 theme cards and 6 interface styles: Modern, Classic, Liquid Glass, Tracker, Orbit, Liquid Glass — Premium | D-146-1 |
| Saving | Preview, then **Save changes** or **Cancel** | Every choice applies at once and saves itself after 0.6 seconds | D-146-2 |
| Light or dark | System by default | Light by default (V127) | D-146-3 |
| Density | Comfortable, Standard, Compact | Comfortable, Compact | D-146-4 |
| Reduced motion | System, On, Off | A switch that can ask for less motion than the device, never more (BR-19) | D-146-5 |
| Wallpaper | Upload, part of the preferences | **Background image**, kept on the device and never uploaded | D-146-6 |
| Accent | Colour selector | 23 fixed accents, each checked for contrast | D-146-7 |
| Status colours | Own palette | The same in every style (BR-14) | D-146-8 |
| Fonts | Lora, Playfair Display, Inter, Noto Sans Khmer, Noto Serif Khmer | All but Noto Serif Khmer are in the app | D-146-9 |
| Greeting | On Today | Today's title is "Today"; the greeting is on the Dashboard | D-146-10 |
| Clock | The browser's time zone | The person's own time zone | D-146-11 |
| Pictures and gradients | Throughout | `DESIGN.md` allows none, apart from named exceptions | D-146-12 |

### 2.2 What the prototype does (measured)

Contrast was measured on the drawn pixels behind the text, in all 8 scenes with 4 lights (32 combinations), at the default
glass settings, in light and dark mode.

| # | Finding | Answered by |
|---|---|---|
| F-1 | No sideways page scroll at any of the five widths | Keep (FR-146-33) |
| F-2 | At 1,440 px the greeting is readable in all 32 combinations. At 390 px the greeting is under 3 : 1 in **11 of 32** and the line below it under 4.5 : 1 in **14 of 32**; the worst is 1.7 : 1 | FR-146-17 |
| F-3 | In dark mode, 14 px text on a panel is under 4.5 : 1 in 6 of 32; the worst is 4.05 : 1 | FR-146-16 |
| F-4 | Golden Horizon has sunset light and Starry Night has night light whatever is chosen, apart from Golden Horizon at night | FR-146-11 |
| F-5 | Four lights; the specification has five in Auto | FR-146-12 |
| F-6 | The picture is stretched to the window, so the sun is an oval | FR-146-10 |
| F-7 | Cherry Blossom and Cloud Valley share Alpine Meadow's mountains. Khmer Serenity has temple towers but no lotus pond or rice field | FR-146-09 |
| F-8 | Each scene is a drawing of 10 to 25 KB compressed | NFR-146-05 |
| F-9 | At 390 px, 15 of 18 buttons and links are lower than 44 px, and the date is 10 px and in capitals | NFR-146-03 |
| F-10 | Only the clouds move. There is no brightness, saturation, sidebar transparency, animation intensity or wallpaper setting | FR-146-04 |
| F-11 | Its accent is `#214D87`; the specification says `#4263B5` | The specification (section 6.3) |
| F-12 | "My word for this year" has no field in VMS | Not built (BR-146-3) |

### 2.3 A conflict inside the specification

It lets a person combine any scene light with a light or dark interface, and sets panels at 65% opacity. It also asks for
4.5 : 1 contrast. Both cannot hold without help. Calculated on flat colours, for secondary text on a 65% panel:

| Combination | Contrast at 65% | At 78% | At 85% | Needed |
|---|---|---|---|---|
| Light interface over a night scene (`#203559`) | 3.8 : 1 | 5.0 : 1 | 5.8 : 1 | 4.5 : 1 |
| Dark interface over snow or cloud (`#FFFAF1`) | 2.8 : 1 | 4.2 : 1 | 5.3 : 1 | 4.5 : 1 |

The specification says readability comes first, so the app corrects the glass by itself (FR-146-16).

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-146-1 | A calm, personal workspace | Built-in scenes to choose from | 8 |
| BO-146-2 | The choice lasts | Same look after sign-out and on a second device (own wallpaper excepted) | Yes |
| BO-146-3 | Reading stays easy | Tested combinations of scene, light and mode that meet the contrast rule | All |
| BO-146-4 | Nothing is lost | Actions and figures in Modern that are missing in Serenity | **0** |
| BO-146-5 | Nothing else changes | Changes to business rules, plan data, counts, permissions or other themes | **0** |

## 4. Project Scope & Deliverables

**In scope:** the theme and its settings; eight scenes with five lights; the frosted look of every signed-in page, window,
drawer, menu, table, board, chart and the Assistant; environmental motion; computer, tablet and phone; light and dark;
English and Khmer.

**Out of scope:** any change to another theme or to a default; new content or a new order on any page; points, levels,
rewards or sample figures; sign-in, shared plan links, emails, PDF and Excel files; the bottom bar and menu contents.

| WP | Work package |
|---|---|
| WP1 | Theme, storage and settings |
| WP2 | Scenes and light |
| WP3 | Frosted surfaces, colours and type |
| WP4 | Pages |
| WP5 | Motion, wallpaper and quick scene switch |

| ID | Deliverable |
|---|---|
| DL-146-1 | The style `SERENITY` in the web app, server and API description, with one migration |
| DL-146-2 | Its light and dark values in `design/tokens.ts` and a stylesheet loaded only when the theme is on |
| DL-146-3 | Eight original scenes with small preview pictures |
| DL-146-4 | The Serenity settings in Appearance |
| DL-146-5 | A Serenity section in `DESIGN.md` with its named exceptions |
| DL-146-6 | Tests, `CHANGELOG.md`, `API.md`, `USER_GUIDE.md`, `docs/UAT_V146.md`, Khmer texts and `docs/km-review-v146.csv` |

## 5. Assumptions, Constraints & Decisions

**Assumptions:** "Serenity" is a product name and is not translated; its description and the scene names are. The slider
ranges and greeting hours in section 6 are proposals, because the specification gives none.

**Constraints:** no new library except one font (D-146-9). No picture or font from another site. No colour or size written
into a component. Existing API calls go on working.

### Decisions for the product owner

**Answered:** option A of all twelve, accepted by the product owner on 31 Dec 2026. The requirements are written for it.

| ID | Question | A (recommended, **chosen**) | B |
|---|---|---|---|
| D-146-1 | Where does Serenity stand? | A new theme card with its own style, after the existing ones. All of today's themes and styles stay | Reduce the list to the four in the specification; people on the others would lose their look |
| D-146-2 | How are changes saved? | Serenity and its settings are previewed, then **Save changes** or **Cancel**. All other appearance settings go on saving themselves | Serenity saves itself too, with Undo |
| D-146-3 | Light or dark at first? | **System**, as specified | Light, as the other themes with their own style |
| D-146-4 | Three densities? | Keep the app's two. "Standard" is today's **Comfortable**. A third value would change every list in every theme | Add a third density to the whole app |
| D-146-5 | Reduced motion | Keep the app's switch. The device's request for less motion always wins | Add "Off", which moves things although the device asks not to |
| D-146-6 | Where is a wallpaper kept? | On the device, with today's **Background image**. Nothing is uploaded | On the server: new storage, size limits, privacy rules and account deletion |
| D-146-7 | Accent colours | Three checked colours from the prototype: **Ocean Blue** `#4263B5`, **Pine**, **Iris** | Any colour; some would be unreadable |
| D-146-8 | Status and priority colours | The specification's colours in light mode. It gives none for dark mode, so dark keeps the app's | Keep the app's colours in both |
| D-146-9 | Fonts | Lora for the greeting and section titles, Inter for the rest, Noto Serif Khmer added for Khmer titles. A font the person chose is kept. Text sizes stay the app's. No Playfair Display: Lora does its job | All fonts and sizes as specified, with 14 px body text in place of 16 px |
| D-146-10 | Today | The greeting is the large heading and "Today" a small line above it. All blocks stay in today's order | Reorder Today as in the prototype, habits first |
| D-146-11 | Whose clock sets the light? | The person's time zone in VMS, which already decides what "today" is | The browser's |
| D-146-12 | Departing from `DESIGN.md` | Pictures, gradients, frosted content, pastel habit cards and larger corners are allowed in Serenity only, and listed there | Leave them out |

## 6. Functional Requirements

### 6.1 WP1: choosing, settings and saving

| ID | Requirement | Priority |
|---|---|---|
| FR-146-01 | Theme shows a card **Serenity** after the existing cards, with a small landscape picture and "Peaceful landscapes, soft pastel colors and frosted glass for a calm, inspiring workspace." It has selected, hover and keyboard focus states. Interface style lists it too. | Must |
| FR-146-02 | Choosing it starts a **preview** on the whole app: nothing is saved. **Save changes** saves it to the account; **Cancel** brings back the look from before the preview exactly. | Must |
| FR-146-03 | The card stays selected in Light, Dark and System, because the mode is one of Serenity's settings. | Should |
| FR-146-04 | While Serenity is on, Appearance shows the settings of the table below. A change shows at once and joins the preview. | Must |
| FR-146-05 | **Reset to Serenity defaults** puts the defaults in the preview; the person then saves or cancels. The app's own **Reset to defaults** works as today. | Must |
| FR-146-06 | Leaving Appearance with an unsaved preview asks whether to save or discard it. If saving fails, the preview stays and **Try again** is offered. | Must |
| FR-146-07 | Choosing another theme card works as today: it applies at once, the style becomes Modern (or that theme's own) and **Undo** is offered. The Serenity settings are kept for next time. | Must |
| FR-146-08 | Changing the look never reloads the page and keeps typed text, filters, scroll position and open windows. | Must |

| Setting | Choices | Default | Kept |
|---|---|---|---|
| Scene | The eight scenes, as a gallery | Alpine Meadow | Account |
| Light or dark | Light / Dark / System | System | Account (existing setting) |
| Scene lighting | Auto / Morning / Day / Sunset / Night | Auto | Account |
| Glass transparency | 0 to 65% | 45% | Account |
| Sidebar transparency | 0 to 65% | 40% | Account |
| Background blur | 0 to 40 px | 28 px | Account |
| Background brightness | 70 to 120% | 100% | Account |
| Background saturation | 50 to 130% | 100% | Account |
| Accent colour | Ocean Blue / Pine / Iris | Ocean Blue | Account |
| Environmental animation | On / Off | On | Account |
| Animation intensity | Low / Medium / High | Low | Account |
| Reduced transparency | On / Off | Off | Account |
| Density, Reduce motion, High contrast, Text size, Font | As today | Not changed by the theme | Account (existing settings) |
| Own wallpaper | As today's Background image | None | This device |

### 6.2 WP2: scenes and light

| ID | Requirement | Priority |
|---|---|---|
| FR-146-09 | Eight scenes: Alpine Meadow, Misty Forest, Ocean Breeze, Cherry Blossom, Golden Horizon, Starry Night, Cloud Valley, Khmer Serenity. Each is original, in one drawing style, and has the content and main colours of section 4.1 of the specification. A Khmer reviewer approves Khmer Serenity before release. | Must |
| FR-146-10 | The scene fills the window without stretching, stays still while the page scrolls, and has a suitable part in view on an upright phone. | Must |
| FR-146-11 | Every scene can be shown in every light, and keeps its landscape. | Must |
| FR-146-12 | In **Auto** the light follows the person's clock: Sunrise 05:00–07:59, Morning 08:00–11:59, Afternoon 12:00–16:59, Sunset 17:00–18:59, Night 19:00–04:59. It changes at the hour without a reload, also when a sleeping tab wakes. **Day** is the Afternoon light. | Must |
| FR-146-13 | A chosen light stays until Auto is chosen again. Light never changes the interface between light and dark. | Must |
| FR-146-14 | Scenes change with a 0.8 to 1.5 second crossfade. While a picture loads, or if it fails, a matching soft gradient shows. | Must |

### 6.3 WP3: surfaces, colours and type

| ID | Requirement | Priority |
|---|---|---|
| FR-146-15 | Surfaces have the opacity, blur and corners of section 7.1 of the specification. The Glass transparency slider moves them together: each point above or below 45% takes away or adds one point of opacity. The sidebar has its own slider. Windows, menus and tooltips never go below their specified opacity. | Must |
| FR-146-16 | **Readable whatever is chosen:** when a combination would put text below the contrast rule, the app adds a soft wash or more opacity until it passes. Appearance then says so: "Panels are a little more solid here, so text stays readable." | Must |
| FR-146-17 | Text directly on a scene (the greeting, date and Today's buttons) has a wash behind it, on every scene, light and width. | Must |
| FR-146-18 | Surfaces are solid, without blur, with Reduced transparency, with High contrast, when the device asks for more contrast or less transparency, and when the browser cannot blur. High contrast also removes the scene. Appearance says why. | Must |
| FR-146-19 | Interface colours are those of sections 6.1 and 6.2 of the specification. Status and priority follow D-146-8, always with their icon and word. The primary button is solid accent with a readable label: white in light mode, dark in dark mode. | Must |
| FR-146-20 | The greeting is 40 to 48 px on a computer and smaller on a phone. Khmer has its own taller lines and is never cut. | Must |
| FR-146-21 | Buttons, fields, menus, windows and drawers take the new surface only. What they do, their order, keyboard use and focus do not change. | Must |

### 6.4 WP4: pages

Every page keeps all its content, actions, counts and order. Only the surface changes, as below.

| ID | Page | Requirement | Priority |
|---|---|---|---|
| FR-146-22 | Sidebar and top bar | Floating frosted panels with a gap around them. Links, groups, signals, pins, search and widths as today. | Must |
| FR-146-23 | Today | Open landscape behind the heading: greeting with the person's name, date, time, five indicators, progress, Tomorrow and Customise Today. The work blocks follow on frosted panels. | Must |
| FR-146-24 | Today, greeting | "Good morning" from 05:00, "Good afternoon" from 12:00, "Good evening" from 18:00, as on the Dashboard; "Welcome back" from 22:00 to 04:59. No name when there is none. | Should |
| FR-146-25 | Habits | Peach, butter yellow and mint cards for the first, second and third habit, with today's tick, streak, week dots and menu. The limit of three stays. | Should |
| FR-146-26 | Boards (Tasks and the planning pages of V145) | Translucent columns and denser cards; a clear drop area while dragging. | Must |
| FR-146-27 | Lists and tables | One frosted frame, near-solid rows and a header that stays visible as today. **No blur per row.** | Must |
| FR-146-28 | Vision Map and Timeline | Frosted frame. The level colours of V122 and V124 (dream lavender, goal blue, step teal) stay, as they match the specification. | Must |
| FR-146-29 | Management Report and Dashboard | Same figures and charts on high-opacity panels. Printed and exported reports are white and solid, without scenery. | Must |
| FR-146-30 | Assistant | Frosted drawer with near-solid messages. History, permissions, approvals and undo as today. | Must |
| FR-146-31 | All other pages | The same surfaces; no page is left in another style. | Must |

### 6.5 WP5: motion, wallpaper, quick switch and small screens

| ID | Requirement | Priority |
|---|---|---|
| FR-146-32 | Clouds, petals, mist, stars, water and sunlight move slowly, with the durations of section 12.1 of the specification. Intensity sets how many things move and how far, never faster. Motion stops when it is off, when Reduce motion or the device asks for less, and in a hidden tab. | Should |
| FR-146-33 | No page scrolls sideways from 320 px up. The sidebar and bottom bar change over at the same widths as today. A phone may use less blur. | Must |
| FR-146-34 | An own Background image replaces the scene while it is set; removing it brings the scene back. FR-146-16 and FR-146-17 apply to it too. | Should |
| FR-146-35 | Today has a small button to change scene and light. It saves at once, because it is one quick choice. It is hidden with High contrast. | Could |

## 7. No impact on existing business logic

This section answers the product owner's instruction. It outranks every other requirement.

### 7.1 What must not change

| Area | Rule |
|---|---|
| Plan data | No record, field, status, date, progress or history is read differently or written by the theme |
| Rules and calculations | Progress, overdue, blocked, counts, streaks, reviews, reports and AI limits stay as they are |
| API | Every existing address, field and answer stays. The appearance endpoint only **gains** an optional part |
| Security | Sign-in, permissions, data scoping and the content security policy stay |
| Assistant and connector | Tools, permissions, approvals and undo stay |
| Behaviour | Routes, filters, sorting, paging, drag and drop, shortcuts, validation and notifications stay |
| Exports | Excel, PDF and printed content stay |
| Other themes | The ten cards, six styles, accents, fonts, tones and defaults look and save as before |

### 7.2 The only server changes allowed

| Change | Why it is safe |
|---|---|
| `SERENITY` added to the `ThemePreset` and `InterfaceStyle` lists | Fits the existing columns. No account is moved to it |
| One new, empty-by-default column for the Serenity settings on the user's account | No existing column or row value changes. Empty means the defaults |
| An optional `serenity` part in the existing appearance request and answer, checked by the server against the choices and ranges of section 6.1 | Left out, it keeps what is stored, so older clients go on working |

The migration takes the next free number on `main` just before merging (V206 today). Nothing else in `backend/` changes.

### 7.3 How it is proved

| ID | Check |
|---|---|
| NI-1 | All existing backend, web and browser tests pass. No test that checks behaviour is edited |
| NI-2 | The API description differs from the one before only by the additions of 7.2; the connector description does not differ |
| NI-3 | With the same data, Today, Tasks, Dashboard and Management Report show the same figures in Modern and in Serenity |
| NI-4 | The same actions in Modern and in Serenity send the same requests |
| NI-5 | Pictures of the main pages in every existing style are the same before and after the release |

## 8. Business Rules

| ID | Rule |
|---|---|
| BR-146-1 | The person chooses the theme. No account is moved to it, and no default changes. |
| BR-146-2 | A theme changes how VMS looks, never what a person can do or see. |
| BR-146-3 | Only real data is shown. A decoration of the prototype that has no data in VMS is not built. |
| BR-146-4 | Readability wins over transparency; a request for less motion, less transparency or more contrast wins over the theme. |
| BR-146-5 | A person's own wallpaper stays on their device. |

## 9. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-146-01 | WCAG 2.2 AA: 4.5 : 1 for text, 3 : 1 for large text, focus rings and control edges, measured on the drawn page for all 8 scenes, 5 lights and both modes, at the default and the highest transparency, at 1,440 and 390 px. Own wallpapers are tested with a black, a white and a busy picture. |
| NFR-146-02 | Scenery is hidden from screen readers and takes no clicks or focus. Works at 200% zoom and in Khmer at 390 px. |
| NFR-146-03 | Nothing below 12 px (13 px in Khmer). Buttons are at least 44 px high where the pointer is a finger. Sentence case, no capitals. |
| NFR-146-04 | A theme or scene already loaded shows in under 0.5 seconds; a scene change ends within 1.5 seconds. Layout shift stays under 0.1. |
| NFR-146-05 | One scene is at most 250 KB on a phone and 500 KB on a computer, and only the chosen one is loaded; the gallery uses small pictures. The sign-in page downloads nothing more (its 350 KB check holds). |
| NFR-146-06 | Lists of several hundred tasks and full boards scroll as smoothly as in Liquid Glass — Premium on the same device. If not, inner surfaces lose their blur first. |
| NFR-146-07 | Works in current Chrome, Edge, Safari and Firefox. New-code coverage at least 80%. |

## 10. User Acceptance Criteria

The last column gives the matching criterion of section 18 of the specification.

| ID | Criterion | Covers | Spec. |
|---|---|---|---|
| AC-146-01 | Serenity stands in Appearance beside all existing themes, and I can choose it with the keyboard | FR-146-01 | AC-01 |
| AC-146-02 | I preview Serenity, change three settings and press Cancel: my old look is back and nothing was saved | FR-146-02 | AC-02 |
| AC-146-03 | I save, sign out and sign in on another device: the same scene and settings are there | FR-146-02 | AC-09 |
| AC-146-04 | Every page of the menu, and its windows and drawers, is in Serenity | FR-146-31 | AC-03 |
| AC-146-05 | I can choose each of the eight scenes, and each looks right in all lights | FR-146-09, 11 | AC-04, 05 |
| AC-146-06 | With the clock moved from 16:59 to 17:00 the light becomes Sunset without a reload | FR-146-12 | AC-06 |
| AC-146-07 | The transparency and blur sliders change panels; the sidebar slider changes only the sidebar | FR-146-15 | AC-07 |
| AC-146-08 | From Serenity I choose Ocean, then Undo: each time the look is right, and Ocean looks as before the release | FR-146-07 | AC-08 |
| AC-146-09 | The checks NI-1 to NI-5 pass | Section 7 | AC-10, 15, 16 |
| AC-146-10 | Light, Dark and System work with every light, and System follows the device | FR-146-13 | AC-11 |
| AC-146-11 | At 1,440, 1,024, 768, 390 and 320 px every page is usable, without sideways scrolling | FR-146-33 | AC-12 |
| AC-146-12 | With the device asking for less motion nothing in the scene moves; asking for less transparency, panels are solid and Appearance says why | FR-146-18, 32 | AC-13 |
| AC-146-13 | The greeting and panel text pass the contrast measurement in every combination, on a phone too | FR-146-16, 17 | AC-14 |
| AC-146-14 | Today, Tasks and Appearance in Khmer show all text uncut | FR-146-20 | AC-17 |
| AC-146-15 | A Management Report printed from Serenity is white, has no scenery and has the same figures | FR-146-29 | AC-18 |
| AC-146-16 | A slow or missing picture shows the gradient and moves nothing on the page | FR-146-14 | AC-19 |
| AC-146-17 | Reset to Serenity defaults shows the defaults; Cancel still brings back my saved settings | FR-146-05 | AC-20 |
| AC-146-18 | I open a form, type, switch the device from light to dark: my text is still there | FR-146-08 | – |

## 11. Project Timeline and Deliverables

| Phase | Work | Check |
|---|---|---|
| 0 Decide (**done**, 31 Dec 2026) | Product owner answers D-146-1 to D-146-12 | Written in section 5 |
| 1 Base | WP1 and the colours of WP3. The card is **not shown** yet | Server and component tests; NI-1, NI-2 |
| 2 Scenes and surfaces | WP2, the rest of WP3, sidebar and top bar | Contrast measurement |
| 3 Pages | WP4: Today, Dashboard and habits; boards, lists and maps; reports, windows and Assistant; the rest | NI-3 to NI-5, print, Khmer. Then the card is shown |
| 4 Life | WP5: motion, wallpaper, quick switch | Motion and speed checks |
| 5 Release check | All widths, browsers, documents, UAT | Section 10 |

Each phase is its own pull request. Until the card is shown, nobody can turn the theme on by mistake.

## 12. Risks and Mitigation Strategies

| Risk | Impact | Mitigation |
|---|---|---|
| Text over a picture is hard to read | People cannot work; the prototype already fails on a phone | FR-146-16, FR-146-17 and the automatic measurement |
| Blur and motion on large surfaces | Slow scrolling, battery use | No blur per row, less blur on a phone, motion Low by default, Reduced transparency |
| Shared styles are edited for Serenity | Another theme changes | Own stylesheet, limited to `data-style="serenity"`; NI-5 |
| An older server does not know `SERENITY` | Requests fail after a rollback | Release the server first; a rollback sets such accounts back to Modern |
| Preview in one theme, saving at once in the others | A person loses a choice, or saves one by mistake | One clear bar with Save changes and Cancel; FR-146-06 |
| Khmer Serenity shows a temple or symbol wrongly | It offends | Khmer reviewer approves the picture (FR-146-09) |
| Copied artwork | Legal claim | Original drawings only, source noted in the repository |
| A seventh style adds test combinations | Faults go unseen | Add it to the token, contrast and browser look tests |
| Another agent takes V146's migration number or edits the same files | Merge conflicts | Small pull requests; check `main` before merging (`CLAUDE.md`) |

## 13. Where the specification is answered

| Specification | Here |
|---|---|
| 1–2 Overview, objectives | Sections 1, 3 |
| 3 Appearance settings | 6.1, D-146-1 to D-146-7 |
| 4–5 Scenes, lighting, greetings | 6.2, FR-146-24, FR-146-34 |
| 6–8 Colours, glass, type | 6.3, D-146-7 to D-146-9 |
| 9 Layout and density | FR-146-22, D-146-4. Other sizes: the app's own tokens |
| 10–11 Components, pages | 6.3, 6.4 |
| 12 Animation | FR-146-32. Buttons, windows and menus keep the app's own timing (`DESIGN.md`) |
| 13–14 Responsive, accessibility | FR-146-33, section 9 |
| 15 Technical implementation | 7.2. Its code and file names are examples; the app's own names and folders are used |
| 16–17 Performance, data preservation | Sections 9, 7 |
| 18–20 Acceptance, sequence, prompt | Sections 10, 11. The prompt is not a requirement |

## 14. Project Team

| Role | Responsibility | Name |
|---|---|---|
| Product owner | Decisions, acceptance, sign-off | |
| Khmer reviewer | Khmer texts and the Khmer Serenity scene | |
| Developer | Build and test | |

## 15. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
| | Product owner | | |
