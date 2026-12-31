# Serenity Theme — UI/UX requirements

| Document field | Value |
|---|---|
| Project | Vision Mapping Management System (`vmap-sys`) |
| Module | Settings → Appearance → Theme |
| Version | 1.0 |
| Status | Proposed specification |
| Theme | Serenity |
| Design style | Pastel scenic glassmorphism |
| Theme identifier | `serenity` |

## 1. Overview

Serenity combines illustrated landscapes, frosted glass panels, pastel colors, elegant typography and gentle environmental motion. Users should be able to read a dense project report as easily as they can scan their daily habits.

**Appearance card copy**

> **Serenity**  
> Peaceful landscapes, soft pastel colors and frosted glass for a calm, inspiring workspace. Personalize your scene to match your mood or time of day.

## 2. Objectives

- Make daily planning feel calm and personal.
- Establish a clear visual hierarchy across all modules.
- Preserve existing workflows, information, calculations and navigation.
- Support light, dark and system appearance preferences independently of scene lighting.
- Provide subtle motion with accessible alternatives.
- Keep desktop, tablet and mobile interfaces responsive.
- Support English and Khmer without clipping or obscuring text.

## 3. Appearance settings

### 3.1 Theme selection

Add Serenity as the fourth option in **Settings → Appearance → Theme**.

| Theme | Description |
|---|---|
| Modern | Calm and spacious. The recommended look. |
| Classic | Compact and crisp, for scanning lots of rows. |
| Liquid Glass | Translucent surfaces with fluid gradients and layered depth. |
| Serenity | Peaceful landscapes, soft pastel colors and frosted glass for a calm, inspiring workspace. |

Each selection card includes a preview thumbnail, name, description, selected indicator, hover state, keyboard focus state and live preview.

### 3.2 Serenity customization

Show these controls when Serenity is selected.

| Setting | Control or options | Default |
|---|---|---|
| Background scene | Scene gallery | Alpine Meadow |
| Appearance mode | Light / Dark / System | System |
| Scene lighting | Auto / Morning / Day / Sunset / Night | Auto |
| Glass transparency | Slider | 45% transparent |
| Background blur | Slider | 28px |
| Background brightness | Slider | 100% |
| Background saturation | Slider | 100% |
| Accent color | Color selector | Ocean Blue, `#4263B5` |
| Card density | Comfortable / Standard / Compact | Standard |
| Environmental animation | Toggle | On |
| Animation intensity | Low / Medium / High | Low |
| Sidebar transparency | Slider | 40% transparent |
| Custom wallpaper | Image upload | None |
| Reduced transparency | Toggle | Off |
| Reduced motion | System / On / Off | System |

**Transparency convention.** A 45% transparency setting corresponds to 55% opacity. Use the top navigation as the reference surface. Preserve the component-specific opacity differences in section 7 when moving the general slider. The sidebar has its own setting. Readability takes precedence over transparency.

### 3.3 Preview, save and restore

- Preview adjustments immediately without committing changes.
- **Save changes** persists the selected theme and settings for the signed-in user.
- **Cancel** restores the appearance that was active when the settings were opened.
- **Reset to Serenity defaults** restores the values in section 3.2 in the preview. The user can then save or cancel.
- Restore saved preferences after refresh, logout and login.
- Keep active work, unsaved edits, filters, scroll position and open dialogs intact when appearance changes.
- If preference saving fails, retain the draft and offer a retry.

## 4. Background scenes

### 4.1 Scene gallery

Provide at least eight selectable scenes.

| Scene | Illustration | Main colors |
|---|---|---|
| Alpine Meadow | Mountains, pine trees, cabins and green fields | Blue, mint, cream |
| Misty Forest | Forest layers, soft fog and sunlight | Sage, emerald |
| Ocean Breeze | Calm ocean, gentle waves and distant islands | Cyan, turquoise |
| Cherry Blossom | Flowering trees and falling petals | Pink, lavender |
| Golden Horizon | Sunset over rolling hills | Peach, orange |
| Starry Night | Moon, stars and mountain silhouettes | Navy, purple |
| Cloud Valley | Floating clouds and distant mountain peaks | White, sky blue |
| Khmer Serenity | Lotus ponds, rice fields and Khmer-inspired architecture | Gold, green, ivory |

### 4.2 Art direction

Use original or appropriately licensed digital landscape illustrations. Keep gradients soft, forms rounded, shadows subtle and lighting atmospheric. Establish depth through foreground, middle distance and background layers. Keep detail low behind text and use a consistent illustration style across the gallery. Avoid busy photographs and overly saturated colors.

### 4.3 Asset specifications

| Property | Requirement |
|---|---|
| Desktop resolution | 2560 × 1440px recommended |
| Mobile resolution | 1080 × 1920px recommended |
| Format | WebP, AVIF or SVG |
| Position | Center, with a suitable focal point on portrait screens |
| Size and repeat | Cover, no repeat |
| Scrolling | Fixed where supported |
| Image delivery | Compressed, responsive assets |
| Fallback | Matching pastel gradient |
| Transition | 800–1,500ms crossfade |

Show the fallback during loading or if an image fails. Users can upload a wallpaper, preview it, remove it and return to a built-in scene.

## 5. Dynamic lighting and greetings

Use the browser's local time zone. Update lighting at each boundary without a page refresh, including when a suspended tab becomes active again.

| Local time | Automatic lighting | Visual effect |
|---|---|---|
| 05:00–07:59 | Sunrise | Peach sky and warm sunlight |
| 08:00–11:59 | Morning | Soft blue sky and bright landscape |
| 12:00–16:59 | Afternoon | Clear sky and natural greens |
| 17:00–18:59 | Sunset | Orange, pink and lavender gradients |
| 19:00–04:59 | Night | Moonlight, stars and dark blue landscape |

Manual scene lighting overrides the clock until the user selects Auto again. Day uses the afternoon lighting treatment. Changing lighting preserves the selected landscape. Appearance mode controls the interface colors separately. Maintain contrast in every combination.

| Period | Example greeting |
|---|---|
| Morning | Good morning, Sokha |
| Afternoon | Good afternoon, Sokha |
| Evening | Good evening, Sokha |
| Night | Welcome back, Sokha |

Use the authenticated user's display name and localized greeting. Omit the name if unavailable.

## 6. Color system

### 6.1 Light palette

| Token | Color | Hex |
|---|---|---|
| Primary | Ocean Blue | `#4263B5` |
| Primary hover | Deep Blue | `#34519A` |
| Secondary | Lavender | `#DCD7F5` |
| Background | Mist Blue | `#EAF1FA` |
| Sky | Pastel Blue | `#C9DDF5` |
| Surface | Cloud White | `#FFFFFF` |
| Text primary | Midnight Navy | `#17213A` |
| Text secondary | Slate Blue | `#475569` |
| Accent | Blush Pink | `#F5D9E3` |
| Success | Mint Green | `#BDE8D1` |
| Warning | Butter Yellow | `#F8E9B5` |
| Danger | Soft Coral | `#F7C2C2` |

### 6.2 Dark palette

| Token | Color | Hex |
|---|---|---|
| Primary | Moonlight Blue | `#A8BEFF` |
| Background | Midnight | `#10182B` |
| Surface | Deep Navy | `#1D2942` |
| Text primary | Snow White | `#F5F7FF` |
| Text secondary | Mist Gray | `#B8C6DD` |
| Accent | Soft Violet | `#BFA9F6` |
| Success | Seafoam | `#75DDB4` |
| Warning | Golden Sand | `#F7CF82` |
| Danger | Rose Pink | `#FF9BAA` |

### 6.3 Status badges

| Status | Background | Text |
|---|---|---|
| Not started | `#EDF1F7` | `#475569` |
| Active | `#DCEAFF` | `#2455A5` |
| In progress | `#DCEAFF` | `#2455A5` |
| Waiting | `#FFF0CF` | `#83500B` |
| Blocked | `#FFE3E6` | `#A6213D` |
| Completed | `#D8F5E7` | `#086448` |
| Paused | `#EDE5FF` | `#6840A8` |
| Overdue | `#FFE1E1` | `#B42338` |

### 6.4 Priority badges

| Priority | Background | Text |
|---|---|---|
| Low | `#EDF1F7` | `#506078` |
| Medium | `#EEE8FF` | `#6341AE` |
| High | `#FFE8D5` | `#A6430B` |
| Critical | `#FFE0E5` | `#B01839` |

Use labels and icons alongside color. Test the final rendered combinations in both modes, including over custom wallpapers.

## 7. Glass surfaces

### 7.1 Default surface specifications

| Component | Surface opacity | Blur | Radius |
|---|---:|---:|---:|
| Sidebar | 60% | 32px | 26px |
| Top navigation | 55% | 28px | 22px |
| Dashboard cards | 65% | 24px | 22px |
| Task cards | 78% | 20px | 16px |
| Main content panel | 65% | 28px | 24px |
| Modal | 85% | 32px | 26px |
| Assistant chat | 85% | 30px | 24px |
| Dropdown menu | 92% | 24px | 14px |
| Tooltip | 95% | 16px | 10px |
| Input field | 75% | 12px | 12px |

### 7.2 Surface treatment

Combine translucent fills, background blur, subtle white edges, an inner highlight, a diffused shadow and rounded corners. Provide a solid fallback for unsupported browsers and reduced transparency.

```css
[data-theme="serenity"] .glass-panel {
  background: var(--surface-solid, #fff);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-panel);
  box-shadow: var(--shadow-card), var(--shadow-inner);
  transition: background-color 200ms ease, box-shadow 200ms ease;
}

@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
  [data-theme="serenity"]:not([data-reduced-transparency="true"]) .glass-panel {
    background: var(--glass-panel);
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
    backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
  }
}
```

## 8. Typography

### 8.1 Font families

| Purpose | Recommended font |
|---|---|
| Welcome greeting | Lora |
| Decorative heading | Playfair Display |
| Page heading, body and buttons | Inter |
| Numerical values | Inter with tabular numbers |
| Khmer body text | Noto Sans Khmer |
| Khmer decorative headings | Noto Serif Khmer |

### 8.2 Type scale

| Element | Size | Weight |
|---|---:|---:|
| Welcome greeting | 40–48px | 500–600 |
| Page title | 28–32px | 650 |
| Section title | 20–24px | 600 |
| Card title | 16–18px | 600 |
| Task name | 14–15px | 550 |
| Body | 14px | 400 |
| Button | 13–14px | 550 |
| Secondary text | 12–13px | 400 |
| Badge | 11–12px | 600 |
| KPI number | 28–36px | 650 |

Use a body line height of 1.5–1.6. Increase line height where Khmer glyphs require more space. Avoid excessive bold text. Allow text to wrap and scale without clipping at 200% zoom.

## 9. Layout and spacing

The desktop workspace combines a full-screen scenic background, floating left sidebar, floating top navigation, modular glass panels, a floating Assistant button and an optional scene selector.

| Element | Default |
|---|---:|
| Outer margin | 20px |
| Sidebar width | 240px |
| Collapsed sidebar | 72px |
| Sidebar padding | 16px |
| Main content padding | 24px |
| Card padding | 20px |
| Card gap | 16px |
| Section gap | 24px |
| Button height | 40px |
| Input height | 42px |
| Navigation item height | 44px |

### 9.1 Density

| Property | Comfortable | Standard | Compact |
|---|---:|---:|---:|
| Card padding | 24px | 20px | 14px |
| Card spacing | 20px | 16px | 10px |
| Table row height | 56px | 46px | 36px |
| Button height | 46px | 40px | 34px |
| Body font | 15px | 14px | 13px |

Treat row heights as minimums for wrapped content. Maintain usable touch targets at every density.

## 10. Component requirements

### 10.1 Sidebar

Use a floating frosted panel with the Vision Map logo, search field and keyboard shortcut, outline icons, collapsible navigation groups, existing notification counters, expand and collapse controls, and a profile card at the bottom.

| State | Treatment |
|---|---|
| Default | Transparent background |
| Hover | Soft highlight |
| Active page | Translucent card with accent icon |
| Disabled | Muted text and icon |
| Selected | Accent indicator and stronger text |

### 10.2 Buttons

| Type | Treatment |
|---|---|
| Primary | Solid accent with subtle shadow |
| Secondary | Frosted white surface |
| Ghost | Transparent with hover highlight |
| Danger | Soft red surface with red icon and label |
| Icon | Circular or rounded-square glass surface |
| Toggle | Rounded animated switch |
| Filter | Soft tint with separate count badge |
| Floating | Accent gradient with subtle shadow |

Provide default, hover, pressed, keyboard focus, disabled and loading states. Give icon-only controls accessible names.

### 10.3 Cards

| Card | Accent |
|---|---|
| Daily planning | Sky blue |
| Habits | Pastel variations |
| Goals | Lavender |
| Completed tasks | Mint green |
| Upcoming tasks | Butter yellow |
| Blocked tasks | Soft coral |
| Daily Log | Peach |
| Personal reflection | Soft pink |
| Progress summary | Light blue |

Use color selectively. Keep information-heavy surfaces neutral and readable.

### 10.4 Tables and lists

Use a single frosted container, higher-opacity row backgrounds, sticky headers, subtle separators, aligned columns, visible selected rows and soft hover states. Preserve progress indicators, sorting, filtering, pagination, customizable columns and compact density.

### 10.5 Forms

Use translucent fields, rounded corners, explicit labels, visible placeholders, focus rings and inline validation. Style date pickers and dropdowns consistently while retaining keyboard support.

### 10.6 Modals and drawers

Provide a floating glass surface, blurred overlay, fixed header and footer, close and expand actions, full-screen mobile mode and unsaved-change confirmation. Keep focus inside active dialogs and return focus to the trigger when closed.

### 10.7 Icons

Prefer one outline library such as Lucide. Recommended stroke width is 1.75–2px.

| Context | Size |
|---|---:|
| Sidebar | 20px |
| Buttons | 16–18px |
| Status | 14–16px |
| Card headers | 20–24px |
| Floating actions | 24px |

## 11. Page requirements

### 11.1 Today

Make Today the primary showcase for Serenity. Leave open landscape space around the greeting. Place daily work in a translucent panel below the scenic header.

- **Hero** — Dynamic greeting, current date and time, landscape, daily progress, task summary, Tomorrow navigation, scene selector and existing menu actions.
- **Daily indicators** — To do, late, done today, stuck and waiting. Preserve the current counting rules and filters.
- **Planning** — Next dream step, weekly review reminders, undated steps, Daily Log and daily planning.
- **Work** — Scheduled, blocked, waiting and upcoming tasks. Preserve all additional existing task groups and actions.
- **Reflection** — Check-in, habits, weekly performance and Close the day.

### 11.2 Habits

Each pastel card shows its icon, name, checkbox, streak, weekly completion dots, progress state and existing menu.

| Habit position | Gradient |
|---|---|
| 1 | Peach |
| 2 | Butter yellow |
| 3 | Mint green |
| Additional supported positions | Sky blue or lavender |

Keep the existing habit limit. On completion, animate the checkmark and highlight the card. Update progress and streaks using existing rules. Any celebration is optional and respects motion preferences.

### 11.3 Tasks — Board

Use translucent Kanban columns and higher-opacity task cards. Preserve all status columns, counts, priorities, due dates, assignees, progress bars, filters and workflows. Show clear drag feedback and highlighted drop zones. Retain collapsible columns and support horizontal navigation within the board.

### 11.4 Tasks — List

Use a glass table container with sticky headers, subtle row shading, compact and standard density, inline status editing, priority indicators, hierarchy breadcrumbs, bulk selection, configurable columns and pagination. Verify readability and performance with hundreds of records.

### 11.5 Vision Map — Map

Preserve **Vision Area → Dream → Goal → Step → Task**.

| Level | Treatment |
|---|---|
| Vision Area | Large glass section with illustration |
| Dream | Lavender-tinted header |
| Goal | Sky-blue accent |
| Step | Teal or mint accent |
| Task | Neutral translucent row |

Retain tree connectors, expansion controls, reporting indicators, add actions and editing.

### 11.6 Vision Map — Timeline

Use a frosted Gantt container, pastel schedule bars, sticky date header, fixed hierarchy column, subdued weekends and a distinct current-day line. Preserve date movement, resizing, zoom and filters. Ensure gridlines and date labels remain legible.

### 11.7 Management Report

Retain the executive summary, KPI cards, charts, goal health, reporting period and scope, comparison controls, detailed tables and all original figures. Use high-contrast opaque backgrounds for print and export. Hide decorative scenery in printed reports.

### 11.8 Dashboard

Use modular KPI cards, progress rings, soft-colored charts, goal performance, weekly and monthly progress and consistent status colors. An illustrated welcome area is optional.

### 11.9 Assistant Chat

Use a floating glass drawer, readable high-opacity messages, distinct user and assistant messages, structured responses, compact MCP permission panel and a fixed composer. Preserve conversation history, request accounting, permissions, approvals and undo behavior.

### 11.10 Remaining modules

Apply the same tokens and components to Vision Areas, Dreams, Goals, Steps, Obstacles, Who Can Help, Weekly Review, Monthly Review, Journal, Insights, Profile Assessment, Session Path, Settings and all remaining application modules.

## 12. Animation

### 12.1 Environmental motion

| Effect | Duration | Behavior |
|---|---:|---|
| Clouds | 60–120s | Slow horizontal drift |
| Petals | 15–30s | Gentle fall |
| Mist | 40–80s | Subtle atmospheric movement |
| Stars | 4–8s | Soft brightness changes |
| Water | 12–20s | Gentle reflections |
| Sunlight | 15–30s | Subtle illumination changes |
| Scene transition | 800–1,500ms | Crossfade |

### 12.2 Interface motion

| Interaction | Duration |
|---|---:|
| Button hover | 150ms |
| Card hover | 200ms |
| Modal opening | 250ms |
| Sidebar collapse | 250ms |
| Dropdown opening | 150ms |
| Checkbox completion | 200ms |
| Progress update | 400ms |
| Theme switching | 350ms |

Avoid flashing and distracting movement. Pause decorative animation in inactive tabs. Provide an off switch and respect reduced motion. Prefer opacity and transform animations where practical.

## 13. Responsive behavior

| Device | Width | Layout |
|---|---|---|
| Large desktop | ≥1440px | Full sidebar and spacious workspace |
| Desktop | 1200–1439px | Standard floating sidebar |
| Laptop | 1024–1199px | Compact sidebar and reduced spacing |
| Tablet | 768–1023px | Collapsible navigation |
| Mobile | 480–767px | Single column |
| Small mobile | 320–479px | Compact cards and navigation drawer |

Use portrait-optimized scenery, reduce blur where necessary, preserve touch targets and allow full-screen drawers. Keep tables, charts and board overflow inside their containers. Prevent unintended horizontal page scrolling. Keep fixed actions clear of the keyboard and device safe areas.

## 14. Accessibility

- Target WCAG 2.2 AA. Verify at least 4.5:1 contrast for normal text and 3:1 for large text.
- Test effective contrast over rendered scenery, including custom wallpapers. Increase opacity or switch to solid surfaces when necessary.
- Provide visible keyboard focus, logical tab order, accessible labels and keyboard navigation.
- Support reduced motion and reduced transparency.
- Support 200% text zoom, English and Khmer.
- Pair status colors with text or icons. Decorative scenery must not intercept input or distract screen readers.

## 15. Technical implementation

### 15.1 Theme architecture

Extend the existing theme manager. Adapt the following examples to the repository's conventions.

```typescript
type Theme =
  | 'modern'
  | 'classic'
  | 'liquid-glass'
  | 'serenity';
```

Apply resolved settings at the application root.

```html
<html
  data-theme="serenity"
  data-mode="light"
  data-scene="alpine-meadow"
  data-density="standard"
  data-lighting="morning"
  data-reduced-transparency="false">
```

### 15.2 CSS design tokens

```css
[data-theme="serenity"] {
  --color-primary: #4263B5;
  --color-primary-hover: #34519A;
  --color-secondary: #DCD7F5;
  --color-accent: #F5D9E3;
  --text-primary: #17213A;
  --text-secondary: #475569;
  --background: #EAF1FA;
  --surface-solid: #FFFFFF;
  --background-overlay: rgba(255, 255, 255, 0.12);
  --glass-sidebar: rgba(255, 255, 255, 0.60);
  --glass-nav: rgba(255, 255, 255, 0.55);
  --glass-panel: rgba(255, 255, 255, 0.65);
  --glass-card: rgba(255, 255, 255, 0.78);
  --glass-modal: rgba(255, 255, 255, 0.85);
  --glass-input: rgba(255, 255, 255, 0.75);
  --glass-border: rgba(255, 255, 255, 0.72);
  --glass-blur: 28px;
  --glass-saturation: 140%;
  --radius-sidebar: 26px;
  --radius-panel: 24px;
  --radius-card: 20px;
  --radius-button: 12px;
  --radius-input: 12px;
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  --shadow-card: 0 8px 32px rgba(31, 45, 75, 0.08);
  --shadow-floating: 0 16px 48px rgba(31, 45, 75, 0.14);
  --shadow-inner: inset 0 1px 0 rgba(255, 255, 255, 0.65);
  --transition-fast: 150ms;
  --transition-normal: 250ms;
  --transition-scene: 1200ms;
  --font-heading: "Lora", "Noto Serif Khmer", serif;
  --font-body: "Inter", "Noto Sans Khmer", sans-serif;
}

[data-theme="serenity"][data-mode="dark"] {
  --color-primary: #A8BEFF;
  --color-accent: #BFA9F6;
  --text-primary: #F5F7FF;
  --text-secondary: #B8C6DD;
  --background: #10182B;
  --surface-solid: #1D2942;
  --glass-sidebar: rgba(29, 41, 66, 0.60);
  --glass-nav: rgba(29, 41, 66, 0.55);
  --glass-panel: rgba(29, 41, 66, 0.65);
  --glass-card: rgba(29, 41, 66, 0.78);
  --glass-modal: rgba(29, 41, 66, 0.85);
  --glass-input: rgba(29, 41, 66, 0.75);
  --glass-border: rgba(255, 255, 255, 0.18);
}
```

### 15.3 Suggested files

| Location | Contents |
|---|---|
| `src/themes/serenity/` | `serenity.css`, `serenity-dark.css`, `serenity-tokens.css`, `serenity-animations.css`, `serenity-responsive.css`, `serenity-config.ts` |
| `src/themes/serenity/components/` | SceneBackground, SceneSelector, GlassPanel, GlassCard, SerenityPreview |
| `public/assets/themes/serenity/` | alpine-meadow, misty-forest, ocean-breeze, cherry-blossom, golden-horizon, starry-night, cloud-valley, khmer-serenity and thumbnails |

Use existing shared components where possible. The suggested paths are illustrative.

### 15.4 User preferences

```json
{
  "theme": "serenity",
  "mode": "system",
  "density": "standard",
  "serenity": {
    "scene": "alpine-meadow",
    "lighting": "auto",
    "glassTransparency": 45,
    "sidebarTransparency": 40,
    "blur": 28,
    "brightness": 100,
    "saturation": 100,
    "accentColor": "#4263B5",
    "animationsEnabled": true,
    "animationIntensity": "low",
    "reducedMotion": "system",
    "reducedTransparency": false,
    "customWallpaper": null
  }
}
```

Use the existing preference API and a user-specific local cache. Keep previous settings compatible and supply defaults for missing Serenity properties. Resolve system appearance and automatic lighting at runtime. Store the user's chosen mode separately from its current resolved value.

## 16. Performance targets

| Requirement | Target |
|---|---|
| Cached theme switching | Under 500ms |
| Cached scene transition | Under 1.5 seconds |
| Animation | Target 60 FPS on supported devices |
| Desktop background | Preferably below 500KB |
| Mobile background | Preferably below 250KB |
| Layout shift | CLS below 0.1 |
| Background loading | Lazy-load inactive scenes |
| Browsers | Chrome, Edge, Safari and Firefox |
| Fallback | Solid surface or matching gradient |

Reuse background layers. Avoid per-row backdrop blur, unnecessary re-renders and loading all scenes at startup. Test long task lists, Kanban boards and lower-performance devices. Theme changes must preserve active work.

## 17. Business logic and data preservation

Preserve the following throughout implementation.

- Database records, API integrations, authentication, authorization and permissions.
- Task workflows, application routes, navigation and validation rules.
- Reporting and progress calculations, task counts and historical data.
- AI Assistant and MCP functionality, including approval and undo behavior.
- Filters, sorting, pagination, keyboard shortcuts and drag-and-drop interactions.
- English and Khmer translations, notifications and exports.

Keep preference storage changes backward compatible. Display points, levels, rewards and streaks only when supported by real system data or an independently approved feature. Do not invent values for decorative widgets.

## 18. Acceptance criteria

| ID | Verification |
|---|---|
| AC-01 | Serenity appears in Settings → Appearance alongside the existing themes. |
| AC-02 | Users can preview changes before saving and cancel without committing them. |
| AC-03 | Selecting Serenity updates all supported modules. |
| AC-04 | All eight built-in scenes are available. |
| AC-05 | Users can manually switch scenes. |
| AC-06 | Automatic lighting follows local time without a reload. |
| AC-07 | Opacity and blur controls update the appropriate surfaces. |
| AC-08 | Existing themes remain functional after switching to Serenity and back. |
| AC-09 | Saved preferences persist after refresh and login. |
| AC-10 | Task and reporting information remains unchanged across themes. |
| AC-11 | Light, dark and system modes work correctly. |
| AC-12 | Desktop, tablet and mobile layouts remain usable. |
| AC-13 | Reduced motion and reduced transparency work correctly. |
| AC-14 | Text remains readable across supported scenes and lighting conditions. |
| AC-15 | Buttons, forms, dropdowns and dialogs retain their behavior. |
| AC-16 | Existing business workflows pass regression testing. |
| AC-17 | English and Khmer text display without clipping. |
| AC-18 | Printed and exported reports remain readable and preserve their data. |
| AC-19 | Background loading meets the layout shift target. |
| AC-20 | Users can reset Serenity to its default configuration. |

## 19. Recommended implementation sequence

| Phase | Scope | Priority |
|---|---|---|
| 1 | Theme registration, design tokens and Appearance settings | Critical |
| 2 | Scenic backgrounds, glass surfaces and navigation | Critical |
| 3 | Today, Habits and Dashboard | High |
| 4 | Tasks, Board, List and Vision Map | High |
| 5 | Timeline, reports, modals and Assistant | High |
| 6 | Dynamic lighting and environmental animation | Medium |
| 7 | Custom wallpapers and personalization | Medium |
| 8 | Accessibility, performance and regression verification | Critical |

Run relevant checks during each phase and repeat them across all four themes before release.

## 20. Implementation prompt for a coding agent

Use the following prompt together with this specification.

```text
Act as a senior UI/UX designer and frontend architect. Implement Serenity in
the existing Vision Mapping Management System repository, vmap-sys.

Inspect the project architecture, framework, component library, theme manager,
CSS conventions, appearance settings, localization and preference storage first.

Add Serenity alongside Modern, Classic and Liquid Glass. Follow sections 1–19
of this document. Use the existing architecture, reusable components and
theme-scoped CSS variables. Avoid duplicated components and unnecessary dependencies.

Create a calm productivity workspace with illustrated pastel scenery, frosted
surfaces, a floating sidebar, generous spacing, serif greetings, Inter body
text, Khmer font support and consistent outline icons. Keep text readable.

Start with Alpine Meadow, automatic lighting, Standard density, 28px blur and
Ocean Blue accents. Support scene selection, light/dark/system mode, opacity,
blur, accent colors, custom wallpapers, motion settings and density.

Apply the theme across all existing pages, dialogs, drawers, dashboards,
reports, tables, charts, task boards, maps, timelines and AI chat interfaces.
Preserve every existing theme, route, API, permission, workflow, calculation,
translation, validation rule and user record. Use real application data.
Do not introduce fake metrics or non-functional controls.

Use original or properly licensed assets. Implement accessible contrast,
keyboard navigation, reduced motion, reduced transparency and opaque fallbacks.
Optimize large task lists and boards. Support desktop, tablet and mobile.

Make the changes in the repository. Run the existing build and tests, address
implementation-related failures and verify all 20 acceptance criteria.
Check all themes, major pages, modal states, responsive layouts, preference
persistence, English and Khmer, printing and unchanged reporting data.

Report modified files, test results, required configuration or migrations,
unverified criteria and remaining limitations.
```
