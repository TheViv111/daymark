---
name: Daymark mobile UI pass
overview: Mobile-only layout and structural pass (below 820px, targeting 20:9 portrait phone viewports such as 720x1600). Rebuilds phone navigation into a customizable 5-slot bottom bar with a More sheet, adds the Tasks slide-over drawer and keyboard-docked Quick-Add sheet, brings all 6 Calendar views plus agenda/grouped toggle to mobile, and aligns Habits, Focus (Pomo/Stopwatch + Add Timer + Stats), Countdowns, Eisenhower Matrix, and Settings to the reference mobile organization. Visual style, colors, typography, and motion stay Daymark's.
todos:
  - id: mobile-shell-nav
    content: Implement below-820px mobile shell with persistent 5-slot bottom bar (4 primary tabs + More sheet with Edit/pinning), unified top app bar anatomy, FAB rules, and anchored overflow popovers.
    status: pending
  - id: tasks-mobile
    content: Build Tasks mobile screen (Today/Inbox/Lists), left slide-over organizer drawer, Daily Planning lightbulb popover, 3-dot view/sort menu, and keyboard-docked Quick-Add task sheet with Title, Description, Date, Priority flag (Matrix-colored), Tags, Space/List picker, and overflow menu.
    status: pending
  - id: calendar-mobile
    content: Build mobile Calendar with week-strip List view, grouped vs. time-axis agenda toggle, 6-view switcher (List, Year, Month, Week, 3 Day, Day), and 3-dot overflow menu (no paywalls).
    status: pending
  - id: habits-mobile
    content: Build mobile Habits screen with 7-day strip, collapsible time-of-day sections, 3-tab Habit Statistics (Week, Month heat-map grid, Record + date-jump picker), Manage Habits (Active/Archived), and Habit Settings.
    status: pending
  - id: focus-mobile
    content: Build mobile Focus screen with Pomo and Stopwatch tabs, Focus label selector, circular timer/tick dial, Add Timer modal, Focus Statistics dashboard, and 3-dot menu.
    status: pending
  - id: countdown-matrix-settings
    content: Align mobile Countdown list + overflow menu, 2x2 Eisenhower Matrix + overflow menu, and grouped mobile Settings screen (including Tab Bar customization).
    status: pending
isProject: false
---

# Daymark Mobile UI Architecture & Structural Spec

## Scope, Constraints, and Design Guardrails

- **Viewport & Breakpoint**: Applies strictly below the desktop breakpoint (`< 820px`), designed for portrait mobile viewports (reference screenshots are `720 x 1600`, 20:9 aspect ratio). Leave the desktop shell (`>= 820px`: icon rail, desktop organizer, persistent right detail panel) untouched.
- **Structure & Organization Only — Preserve Daymark Aesthetics**: Keep Daymark's existing Material You palette, dark translucent surfaces, accents, typography, and reduced-motion-friendly transitions. Do **not** adopt TickTick's light theme, illustrations, fonts, or brand copy.
- **No Paywall / Upgrade Chrome**: Reference screenshots `#3`, `#4`, `#7`, `#8`, and `#27` show locked/premium previews. Implement the actual functional views shown inside those previews — **never** include "Upgrade Now" buttons, "Premium Account" banners, or "Premium only, sample data for reference" disclaimers.
- **Original Copy**: Keep empty-state messages and helper text original to Daymark.
- **Touch & Safe-Area Ergonomics**: Minimum `44x44px`–`48x48px` tap targets on all header icons, bottom nav slots, checkboxes, and popover rows. Respect top status-bar and bottom gesture-bar safe areas (`env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`).

---

## 1. Shared Mobile Chrome & Navigation Shell

### Bottom Navigation Bar & "More" Sheet (Ref: `#16`, `#17`, `#23`, `#25`, `#32`)

A fixed bottom navigation bar sits on all top-level module screens (`Tasks`, `Matrix`, `Habits`, `Focus`, `Calendar`, `Countdown`). It hides on sub-pages/modals (`Settings`, `Add Timer`, `Focus Statistics`, `Habit Statistics`, `Manage Habits`, `Habit Settings`) and when the keyboard is open (`Quick-Add`).

- **5 Equal Slots (Icon-Only, Centered)**:
  1. **Tasks** (checkbox icon) — default primary tab
  2. **Eisenhower Matrix** (4-quadrant icon) — default primary tab
  3. **Habits** (pie/gauge icon) — default primary tab
  4. **Focus** (bullseye/target icon) — default primary tab
  5. **More** (`...` horizontal dots) — fixed 5th slot
- **Active State**: Highlight the active tab icon with Daymark's primary accent. When viewing a module launched from `More` (such as `Calendar` or `Countdown`), highlight the `...` slot.
- **Expanded "More" Bottom Sheet (`#16`)**:
  - Tapping `...` dims the page behind it and slides up a compact bottom sheet directly above the bottom navigation bar.
  - **Sheet Header**: `More` label aligned left; `Edit` text button aligned right (opens tab customization, same screen as `Settings > Tab Bar`, letting the user swap which modules occupy slots 1–4).
  - **Sheet Body**: Horizontal/grid row of icon buttons for all remaining modules not pinned to slots 1–4 (e.g., `Countdown`, `Calendar`, plus `Notes` or `Statistics` if enabled). Tapping a module navigates to it and closes the sheet.

### Top App Bar Anatomy

All top-level screens share a consistent single-row header (`56px` height, horizontal padding `16px`):

- **Left**: Optional navigation trigger (`≡` hamburger on Tasks; `←` back or `×` close on sub-pages) + screen title (`Today`, `December`, `Countdown`, `Eisenhower Matrix`, `Habit`) OR inline text tabs (`Pomo` / `Stopwatch` on Focus, `Active` / `Archived` on Manage Habits).
- **Right**: Compact horizontal cluster of 1 to 3 icon buttons (`24px` icons with `44px` hit areas, `4–8px` spacing), always ending with the vertical 3-dot overflow icon (`⋮`) when an overflow menu exists.

### Floating Action Button (FAB) & Popover Rules

- **FAB (`+`)**: `56x56px` circular primary action button anchored bottom-right (`16px` from right edge, `16px` above the bottom navigation bar).
  - **Shown on**: Tasks (`#17`), Calendar List/Agenda/Month/Week/3-Day/Day (`#9`, `#10`), Countdown (`#12`), Eisenhower Matrix (`#23`), Habits (`#25`), Manage Habits (`#30`), and Habit Record (`#26`, using a calendar-jump icon instead of `+`).
  - **Omitted on**: Calendar Year view (`#6`), Focus timer (`#32`, `#33`), Settings (`#1`), Habit Settings (`#31`), and stats dashboards (`#14`, `#27`, `#28`).
- **Anchored Overflow Popovers (`#2`, `#5`, `#11`, `#15`, `#20`, `#21`, `#22`, `#24`)**: Rounded floating menu card anchored near the triggering button (`8px` offset), containing icon + text rows (`44–48px` row height) and optional hairline group dividers. Tapping outside dismisses it.

---

## 2. Tasks Module (Ref: `#17`–`#22`)

### 2.1 Main Tasks View — `Today` / `Inbox` / Custom Lists (`#17`)

- **Top Bar**:
  - Left: Hamburger menu (`≡`) + active list title (`Today`, `Inbox`, or custom list name).
  - Right: Lightbulb icon (Daily Planning menu `#22`) + 3-dot overflow (`⋮`, menu `#21`).
- **Main Content**:
  - Scrollable list of open tasks (or grouped sections if the list has sections; Kanban board horizontal columns if Board view is selected).
  - Empty state: Centered minimal icon/mark + bold primary line (original Daymark copy) + muted secondary line.
- **FAB (`+`)**: Opens the Quick-Add Task Bottom Sheet (`#19`).

### 2.2 Left Navigation Drawer (`#18`)

Triggered by tapping `≡` on the Tasks header (or edge-swiping from the left). Slides over a dimmed backdrop at ~82–85% viewport width.

- **Drawer Header**:
  - Left: Circular avatar + user display name/identifier.
  - Right: 3 icon buttons — **Search** (magnifying glass), **Notifications/Updates** (bell, optional), and **Settings** (gear icon, navigates to `#1`).
- **Smart Views Group** (vertical list, full-width pill highlight on active item):
  - `Today` (with date-badge icon + open count on right)
  - `Next 7 Days` (aligning with desktop organizer)
  - `Inbox` (tray icon + open count)
- **Hairline Divider**
- **User Lists / Spaces Group**:
  - Vertical list of custom lists/spaces (e.g., `Work`, `Study`, `Exercise`, `Home`), each showing leading emoji/icon, list name, and right-aligned open task count.
  - Below custom lists (separated by a divider or collapsible headers): `Tags`, `Filters`, `Completed`, and `Trash` so mobile has full parity with the desktop organizer.
- **Sticky Drawer Footer**:
  - Left: `+ Add` button (creates a new list/space).
  - Right: Manage Lists icon (`≡⚙`, reorder/edit/delete lists).

### 2.3 Quick-Add Task Bottom Sheet — Priority Implementation (Ref: `#19`, `#20`)

Triggered by the `+` FAB on Tasks. Docks directly above the soft keyboard over a dimmed backdrop, with rounded top corners.

- **Row 1 — Task Title Input**: Auto-focused single/multi-line text input (placeholder e.g. `What would you like to do?`).
- **Row 2 — Description Input**: Smaller muted text input immediately underneath (placeholder `Description`).
- **Row 3 — Compact Action Toolbar** (left-to-right horizontal icon strip):
  1. **Date & Time Picker** (calendar icon + active date label such as `Today`, highlighted in accent color when set). Opens date/time/repeat picker.
  2. **Priority Flag** (flag icon). Tapping opens a 4-option priority selector whose colors match the **Eisenhower Matrix** quadrants:
     - **High** (Urgent & Important) → Red flag
     - **Medium** (Not Urgent & Important) → Yellow/Amber flag
     - **Low** (Urgent & Unimportant) → Blue flag
     - **None** (Not Urgent & Unimportant) → Green or neutral/muted flag
  3. **Tags Picker** (tag icon). Opens multi-select tag picker (`tags: string[]`).
  4. **List / Space Picker** (arrow-into-box / folder icon). Assigns the task to a space/list (`Inbox`, `Study`, `Home`, `Work`, etc.).
  5. **More (`...`)** (`#20`). Opens an anchored popover directly above the toolbar with 5 actions:
     - `Image` (attach image to task)
     - `Template` (insert from saved template, optional)
     - `Convert to Note` (switches item type to Note)
     - `Full-Screen` (expands into the full task detail editor)
     - `Settings` (configure quick-add defaults)
  6. **Far-Right Action**: Primary **Submit / Save** button (enabled once Title is non-empty; replaces or sits beside optional voice-input trigger).

### 2.4 Tasks Overflow & Planning Popovers (`#21`, `#22`)

- **3-Dot Menu (`#21`)**:
  - Group 1: `View >` (List vs. Board/Kanban), `Background` (optional), `Show Details` (toggle description/tag preview lines), `Show Completed`, `View Options`.
  - Divider.
  - Group 2: `Group & Sort`, `Select` (enters multi-select batch mode), `Share`.
- **Lightbulb Menu (`#22`)**:
  - `Suggested Tasks` (surfaces overdue, high-priority, or inbox tasks to pull into Today).
  - `Plan Your Day` (focused triage sheet to review and schedule today's queue).

---

## 3. Calendar Module (Ref: `#2`–`#10`)

Calendar is accessible from the `More` sheet (or pinned to the bottom bar). It supports **6 view modes** via the top view-switcher popover (`#5`), replacing the desktop floating pill with a compact mobile header switcher.

### 3.1 Calendar Header & Popovers (`#2`, `#5`, `#9`, `#10`)

- **Header**:
  - Left: Active period label (`December` for List/Month/Week/3-Day/Day, or `2026` for Year).
  - Right (1 to 3 icons depending on active view):
    1. **Layout Toggle** (shown on List view `#9`/`#10` and Week view `#8`):
       - On **List view**: toggles between **Grouped List (`#10`)** and **Time-Axis Agenda (`#9`)**.
       - On **Week view**: toggles between **Timeline blocks** and **Grid layout**.
    2. **View Switcher** (middle icon, opens `#5` popover):
       - `List`
       - `Year`
       - `Month`
       - `Week`
       - `3 Day`
       - `Day`
       - Active view displays a right-aligned checkmark (`✓`).
    3. **3-Dot Overflow (`⋮`, opens `#2` popover)**:
       - `Filter View Range` (filter visible lists/spaces and habits)
       - `View Options` (show/hide completed, week start day, show habits)
       - `Arrange Tasks` (opens a bottom drawer of undated/unscheduled tasks to assign to dates/times)
       - `Select` (batch multi-select)
       - `Share`
       - *(Omit `Calendar Subscription` in this pass, matching desktop scope.)*

### 3.2 All 6 Mobile Calendar Views

| View | Ref | Mobile Layout & Structural Behavior |
| :--- | :--- | :--- |
| **List (Grouped)** | `#10` | **Default mobile view.** 7-day horizontal week strip (`Sun 13`–`Sat 19`, today/selected date in filled circle; swipe left/right to change weeks). Below strip: rounded cards grouped by source/section (e.g., `Habit` card with checkable rows and right-aligned date badge `Today`, followed by task groups). FAB (`+`) bottom-right. |
| **List (Time Agenda)** | `#9` | Triggered by left header toggle on List view. Same 7-day week strip. Main area renders a **chronological time-ordered feed**: left timestamp column (`8:00 PM`) + status check/dot + horizontal task/habit row card. Undated items sit in a compact all-day header above timed items. FAB (`+`) bottom-right. |
| **Year** | `#6` | Header shows year (`2026`) + View Switcher + `⋮` (no FAB). Body is a **3-column × 4-row grid** of all 12 months (`Jan`–`Dec`). Each mini-month has `S M T W T F S` headers and compact day numbers. Busy days carry a subtle tinted wash; today has an accent highlight. Tap a month name → opens Month view; tap a day → opens Day/List view. |
| **Month** | `#7` | Full-viewport **7-column Sunday-start grid** (`S M T W T F S`), swipeable by month, with a quick `Today` jump action in the header. Each cell shows the date numeral at top (today circled) and stacked compact tinted task bars inside. Overflow days from adjacent months stay visible and muted. Tapping a cell opens/focuses that day's schedule. |
| **Week** | `#8` | 7-column weekday header (`S`–`S` + dates, today circled) pinned above a scrollable **hourly time grid** (left hour gutter `09`–`16`, expandable/scrollable 24h; all-day strip above hours). Timed tasks render as **duration-scaled vertical blocks** in their list tint. Supports drag-to-move and toggling to grid layout. |
| **3 Day** | `#4` | Same vertical hourly time grid as Week view, showing **3 side-by-side day columns** so task block titles stay legible on narrow phones. Supports long-press + drag to reschedule and edge-drag to resize duration. |
| **Day** | `#3` | 7-day horizontal week strip pinned under the header (`Today` jump in header), above a **single-column full-width hourly time grid**. Timed tasks span the full width proportional to duration; includes a horizontal current-time indicator line with dot. Long-press an empty hour slot to create a timed task directly. |

---

## 4. Habits Module (Ref: `#25`–`#31`)

### 4.1 Main Habit Screen (`#25`)

- **Top Bar**:
  - Left: Title `Habit`.
  - Right (3 icons):
    1. **Statistics** (pie chart icon) → opens Habit Statistics (`#26`–`#29`).
    2. **Manage Habits** (card/list icon) → opens Active/Archived list (`#30`).
    3. **Habit Settings** (sliders/list icon) → opens Habit Settings (`#31`).
- **7-Day Week Strip**: Horizontal row of 7 days (`Tue 8`–`Mon 14`, rolling/swipeable), with selected day in a filled circle. Tapping any past day lets the user inspect or toggle check-ins for that day.
- **Collapsible Section Cards**:
  - Habits grouped by time-of-day section (e.g., `Morning`, `Afternoon`, `Night`, `Anytime`).
  - Each section is a rounded card with a header row: section name on left, item count + collapse chevron (`1 ⌄`) on right.
  - **Habit Row**: Left check-in toggle (green checkmark when done, habit icon/circle when unchecked), habit title (`Read`), and right-aligned stat block (bold numeral `317` over muted label `Total Days`).
- **FAB (`+`)**: Bottom-right, opens Add Habit flow.

### 4.2 Habit Statistics (`#26`, `#27`, `#28`, `#29`)

Full-screen modal/page launched from the pie-chart icon on `#25`.

- **Shared Header**: Close (`×`) on left; centered **3-segment pill tab switcher** (`Week`, `Month`, `Record`); Share icon on right (`Week` and `Month` tabs).
- **`Week` Tab (`#28`)**:
  - Single rounded card with `< This Week >` navigation header.
  - Column headers `Su Mo Tu We Th Fr Sa` (current day circled).
  - One row per habit: icon + habit name + 7 rounded-square check-in cells (filled for checked-in days, muted for unchecked).
- **`Month` Tab (`#27`)**:
  - `< Dec >` month navigation header (no paywall/sample banner).
  - **2-column grid of per-habit mini month heat-map cards**: each card displays the habit icon + name over a 7-column grid of small rounded squares (filled = completed, light/muted = missed, subtle hatch/empty = unscheduled/future).
- **`Record` Tab (`#26`) & Date-Jump Picker (`#29`)**:
  - Reverse-chronological stack of daily summary cards (`14th Dec`, `13th Dec`, `12th Dec`...).
  - Each day card shows date title + right chevron `>`, followed by each habit's icon, name, horizontal completion progress bar, and status label (`Checked` / partial).
  - **Bottom-Right Calendar FAB**: Opens the **Date-Jump Picker Modal (`#29`)** — a centered dialog with `< December 2026 >` header, Sunday-start month grid with indicator dots under dates containing records, selected date circled, and bottom `Cancel` / `Confirm` buttons.

### 4.3 Manage Habits (`#30`) & Habit Settings (`#31`)

- **Manage Habits (`#30`)**:
  - Header: Back arrow (`←`) + two underline tabs (`Active`, `Archived`).
  - Body: Same collapsible section cards (`Night` `1 ⌄`) listing habit icon, title, and `Total Days` for editing, reordering, or archiving/restoring.
  - Bottom-right FAB (`+`) to add a habit.
- **Habit Settings (`#31`)**:
  - Header: Back arrow (`←`) + title `Habit Settings`.
  - Body: Single grouped rounded card with 4 rows:
    1. `Habit Ringtone` (current selection subtitle + `>`)
    2. `Sort by Check-in Status` (toggle switch + helper subtitle: *unchecked-in habits appear at the top of the list*)
    3. `Manage Section` (`>` to add/rename/reorder time-of-day sections)
    4. `Show in "Today" & "Next 7 days"` (toggle switch — controls whether due habits appear in Tasks `Today`/`Next 7 Days` and Calendar `List` view)

---

## 5. Focus Module — Pomo & Stopwatch (Ref: `#13`–`#15`, `#32`–`#33`)

### 5.1 Main Focus Screen (`#32`, `#33`)

- **Top Bar**:
  - Left: Two underline tabs — `Pomo` and `Stopwatch`.
  - Right (3 icons):
    1. **Focus Statistics** (pie chart icon → `#14`).
    2. **Add Timer** (`+` icon → `#13`).
    3. **3-Dot Overflow (`⋮` → `#15`)**: `Focus Settings`, `Add Record`, `Archived`.
- **Center Stage**:
  - **Focus Target Pill**: Centered subtle label `Focus >` above the timer ring; tapping lets the user bind the session to a specific task, list, or custom timer preset.
  - **Timer Dial**:
    - `Pomo` (`#32`): Clean circular progress ring with centered large tabular countdown (`60:00`). Tapping or dragging adjusts duration.
    - `Stopwatch` (`#33`): Circular **radial tick-mark dial** with centered elapsed readout (`00:00`).
  - **Primary CTA**: Centered pill button (`Start` → transforms to `Pause` / `Stop` controls when running).
- No FAB on this screen.

### 5.2 Add Timer Modal (`#13`)

Launched from `+` in the Focus header.

- **Header**: Close (`×`) on left, title `Add Timer`, Save checkmark (`✓`) on right.
- **Form Stack**:
  1. **Name Input Bar**: Rounded text field (`Name`) with a right-side link icon to bind a task/list.
  2. **Icon Picker Card**: Section label `Icon`, preview strip (selected icon + monogram/letter toggle `A`), and a 7-column grid of circular icons.
  3. **Timer Mode Card**: Section label `Timer mode`, radio options for `Pomo` (with inline numeric duration box `60` + `Minutes` label) and `Stopwatch`.

### 5.3 Focus Statistics Dashboard (`#14`)

Launched from the pie-chart icon in the Focus header.

- **Header**: Close (`×`) on left, `Focus Statistics` centered, Share/export icon on right.
- **Scrollable Card Stack**:
  1. **2×2 KPI Summary Grid**:
     - `Today's Pomo` (count + delta vs. yesterday)
     - `Today's Focus (h)` (`0h 0m` + delta vs. yesterday)
     - `Total Pomo` (all-time count)
     - `Total Focus Duration` (`0h 0m`)
  2. **Focus Record Card**: Header `Focus Record` + right `+` button (log manual record). Chronological rows showing circular icon, date (`3 Dec`), time range (`07:02 PM - 08:02 PM`), and right-aligned duration (`1h`).
  3. **Details Card**: Header `Details` + right period navigator (`< Today >`); 4-segment pill switcher (`Day`, `Week`, `Month`, `Custom`); centered donut chart (`No Data` when empty); below chart: `Focus Ranking` header with right `List ⌄` filter and ranked breakdown (`None` when empty).
  4. **Trends Card**: Header `Trends` + period navigator (`< This Week >`) + focus trend chart.

---

## 6. Countdown Module (Ref: `#11`, `#12`)

- **Top Bar**: Title `Countdown` on left; 3-dot overflow (`⋮`) on right.
- **3-Dot Overflow (`#11`)**:
  - `Show Group` (toggle grouping countdowns by category/status)
  - `Archived` (view archived/past countdowns)
  - *(Optional/later: `Import Birthdays` if contacts integration is added.)*
- **Main Content (`#12`)**:
  - Vertical stack of full-width rounded cards (`12px` vertical gap, `16px` horizontal screen padding).
  - **Card Anatomy**:
    - Left: Circular icon badge.
    - Middle: Bold countdown title (`Weekend`, `New Year's Day`, `My Birthday`).
    - Right: Large accent numeral (`5`, `18`, `214`) stacked above muted unit label (`Days Left`).
  - **Tap Behavior**: Tapping a card cycles only that card's unit format (`Days Left` → `Nw Nd` weeks → `Nm Nd` calendar months + days, e.g., `7m 2d` → back to days), matching desktop behavior. Long-press or edit icon opens edit/delete/archive.
- **FAB (`+`)**: Bottom-right, opens Add Countdown modal.

---

## 7. Eisenhower Matrix Module (Ref: `#23`, `#24`)

- **Top Bar**: Title `Eisenhower Matrix` on left; 3-dot overflow (`⋮`) on right.
- **3-Dot Overflow (`#24`)**: `Edit` (customize quadrant labels/filters), `Manage View`, `Show Completed`, `User Guide` (optional).
- **Main Content (`#23`)**:
  - Full-height **2×2 equal-size card grid** (`8–10px` gap) filling the space between the top bar and bottom navigation bar. Each quadrant scrolls independently when populated.
  - **Quadrants & Priority Color Mapping** (shared with Quick-Add Priority Flag `#19`):
    - **Top-Left (`I`)**: Red badge + `Urgent & Important`
    - **Top-Right (`II`)**: Yellow/Amber badge + `Not Urgent & Important`
    - **Bottom-Left (`III`)**: Blue badge + `Urgent & Unimportant`
    - **Bottom-Right (`IV`)**: Green badge + `Not Urgent & Unimportant`
  - Empty state centered inside each quadrant: `No Tasks`.
- **FAB (`+`)**: Bottom-right, floating over quadrant IV.

---

## 8. Settings Screen (Ref: `#1`)

Accessed via the gear icon in the Tasks left drawer (`#18`) or `More` sheet.

- **Top Bar**: Back arrow (`←`) + title `Settings`. No bottom navigation bar.
- **Account Header Row**: Avatar + account name/email + optional user stats/badges + right chevron `>` (omit TickTick's `Premium Account / Upgrade Now` banner).
- **Grouped Rounded Cards** (each row: leading icon, label, right chevron `>`):
  - **Card 1 — Navigation**: `Tab Bar` (customize which 4 modules sit in the bottom bar vs. `More` sheet).
  - **Card 2 — Core Preferences**:
    - `Appearance` (theme, accents, blur/surface intensity)
    - `Date & Time` (week start day, 12h/24h format)
    - `Sounds & Notifications`
    - `Widgets` (Android widget configuration)
    - `General` (default list, quick-add behavior, language)
  - **Card 3 — Data**: `Integrations & Import` (export/backup/import JSON or tasks).
  - **Card 4 — Support** (optional): `Help & Feedback` (omit `Recommend to Friends`).

---

## 9. State & Data Additions for Mobile Parity

To support the mobile structure cleanly alongside the desktop data model:

- `settings.mobileBottomTabs`: Ordered array of 4 pinned module IDs (default `['tasks', 'matrix', 'habits', 'focus']`); all other enabled modules render inside the `More` sheet (`#16`).
- `settings.calendarMobileListMode`: `'grouped' | 'timeline'` (toggled by the top-left action icon on Calendar List view `#9`/`#10`).
- `settings.habitSettings`: `{ ringtone, sortByCheckinStatus: boolean, showInTodayAndNext7: boolean, sections: string[] }` (`#31`).
- `focusPresets`: `[{ id, name, icon, mode: 'pomo' | 'stopwatch', durationMinutes, linkedTaskId? }]` plus `focusRecords: [{ id, presetId?, taskId?, startedAt, endedAt, durationSec }]` (`#13`, `#14`).
- `archivedAt` support on Habits (`#30`), Countdowns (`#11`), and Focus timers (`#15`) so each module's `Archived` view works consistently.

---

## 10. Explicitly Out of Scope for This Pass

- Changing Daymark's visual design language, color palette, dark translucent surfaces, or font stack.
- Modifying the desktop (`>= 820px`) layout.
- Paywalls, upgrade CTAs, or sample-data banners.
- External calendar subscriptions (Google/Outlook) and Contacts birthday import.
- AI Features screen or referral/sharing growth prompts (`Recommend to Friends`).
