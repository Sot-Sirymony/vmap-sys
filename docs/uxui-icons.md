# Icons, logo and type sizes (V77.1)

How the app draws its logo, icons and text sizes since [BRD 77.1.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v77.1.0.md).
CI enforces the rules below in `frontend/src/design/no-hardcoded-style.test.ts`.

## Logo

One logo everywhere (files in `frontend/public/brand/`), drawn inline by `BrandMark.tsx`. Its colours follow the
light and dark themes through the `--logo-*` variables in `global.css`.

| Place | Art | Height (`LOGO_SIZE`) |
|---|---|---|
| Sign-in | Mark over "Vision Mapping Management System" (`SignInLogo`) | 144 px (`signIn`) |
| Sidebar | Mark beside "VMap" (`SidebarLogo`) | 32 px (`sidebar`) |
| Collapsed rail | Mark (`BrandMark`) | 24 px (`rail`) |
| Connect page | Mark | 22 px (`connect`) |
| Shared plan and shared report pages | Mark | 36 px (`shared`) |
| Browser tab | `favicon.svg` (mark on a navy tile) | |
| Home screen | `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, named "Vision Map" in `manifest.webmanifest` | |

## Icon sizes

Use `ICON_SIZE` from `frontend/src/design/sizes.ts`, never a number (D-77.1-4).

| Token | px | Use |
|---|---|---|
| `inline` | 14 | Beside 12–13 px text: chips, badges, metadata |
| `control` | 16 | Buttons, menus, inputs |
| `nav` | 18 | Navigation and list rows |
| `bar` | 20 | Phone tab bar, toolbars, page headers |
| `empty` | 40 | Empty states only |

## Concept icons

Each idea of the method has one drawing, in `frontend/src/components/common/concept-icons.tsx` (the V77 sidebar set).
Use it wherever that idea appears. CI fails if a component imports the old lucide stand-in.

| Concept | Icon | Replaced lucide | Used in |
|---|---|---|---|
| Today | `TodayIcon` | — | Sidebar, phone bar |
| Task | `TasksIcon` | `CheckSquare` | Sidebar, phone bar, Tasks board |
| Dashboard | `DashboardIcon` | `LayoutDashboard` | Sidebar, phone bar |
| Coach / assistant | `CoachIcon` | `Bot` | Sidebar, Dream Coach, page and plan assistants, dream detail |
| Vision area | `VisionAreasIcon` | `Compass` | Sidebar, Vision Areas page, area wizard, Getting started |
| Dream | `DreamsIcon` | `MoonStar` | Sidebar, Dreams page, dream wizard, dream detail, timeline, Attention panel, Getting started |
| Goal | `GoalsIcon` | `Target` | Sidebar, Goals page, dream wizard, Attention panel |
| Step | `StepsIcon` | `Footprints` | Sidebar, Steps page, Getting started |
| Vision Map | `VisionMapIcon` | `Network` | Sidebar, phone bar |
| Build my plan | `BuildPlanIcon` | — | Sidebar |
| Plan checklist | `ChecklistIcon` | — | Sidebar |
| Obstacle | `ObstaclesIcon` | `OctagonAlert`, `TrafficCone` | Sidebar, follow-up source |
| Helper | `HelpersIcon` | `LifeBuoy` | Sidebar, Helpers page, journey header, assistants, follow-up source |
| Partner | `PartnersIcon` | `Handshake` | Sidebar, Partners page, follow-up source |
| Request (message) | `RequestsIcon` | — | Sidebar |
| Weekly / monthly review | `WeeklyReviewIcon`, `MonthlyReviewIcon` | `CalendarCheck` | Sidebar |
| Streamline, Insights, Journal, Daily Log, Verses | `StreamlineIcon`, `InsightsIcon`, `JournalIcon`, `DailyLogIcon`, `VersesIcon` | — | Sidebar |
| Growth pages (character, relationship, profile, session path, strengths, setbacks, work style, chain, criticism, passion) | the matching `*Icon` | — | Sidebar |

## Generic action icons (stay lucide)

Actions that are not ideas of the method keep lucide: Send ("I sent it"), RotateCcw (undo), ListChecks (select, checklist
counts), Flame (streak), UserCheck, Moon (dark mode), Lightbulb (tips), Plus, Pencil, Trash, chevrons, close.
Admin and settings links (users, roles, security, palette, reports, Excel) keep lucide too.

## Type sizes

Use the seven tokens, never a literal (`fontSize: 11` fails CI). In MUI `sx`, use `FONT_SIZE` from `sizes.ts` or the
`var(--font-…)` value.

| Token | Size | Use |
|---|---|---|
| `--font-title-page` | 28 px, 800 | One page title (h1) |
| `--font-title-panel` | 20 px, 700 | Section title (h2) |
| `--font-title-card` | 16 px, 700 | Card title |
| `--font-body` | 16 px (Tracker 14 px) | Body |
| `--font-body-sm` | 14 px | Small body, table cells |
| `--font-meta` | 13 px | Labels and metadata |
| `--font-caption` | 12 px (13 px in Khmer) | Counts, badges, captions |
| `--font-input` | 16 px | Text fields, so iPhone Safari never zooms |

Labels are sentence case with no letter-spacing. Khmer is never uppercase. The Text size setting (Appearance → Small,
Medium, Large) scales the root size, so every token follows.
