---
name: TickTick tasks shell
overview: Desktop-only pass. Rebuild tasks into TickTick’s icon rail, organizer, list, and detail editor; match the habit screens; rebuild the calendar so year, month, week, day, agenda, multi-day, and multi-week look and behave like the sample views; cycle countdown formats; add restrained premium motion; then rebuild the Windows app. The Eisenhower matrix stays. Phone UI waits for a later pass.
todos:
  - id: rail-organizer
    content: Desktop icon rail plus a Tasks-only organizer (Today, Next 7 Days, Inbox, lists, tags, filters, completed, trash). Leave the phone nav as it is.
    status: pending
  - id: task-list-detail
    content: Desktop task list with inline add, sections (list and board), tags, trash, and a persistent right editor.
    status: pending
  - id: habits-desktop
    content: Desktop habits week board plus a right-hand detail panel with streak, rates, and a month calendar.
    status: pending
  - id: calendar-desktop
    content: Rebuild the desktop calendar to the sample views. Year wash, month chips, week and day duration blocks, agenda spine, 3-day and 2-week layouts, plus drag, resize, and list filter.
    status: pending
  - id: countdown-cycle
    content: Cycle each countdown card through days, weeks, and 7m 2d on click.
    status: pending
  - id: motion-polish
    content: Add restrained desktop motion. Rail, panels, checks, countdowns, and dialogs, with reduced-motion support.
    status: pending
  - id: desktop-exe
    content: Bump the app version and rebuild the Windows installer and portable exe.
    status: pending
isProject: false
---
# Desktop workspace, calendar, habits, and the Windows app

This pass is desktop only. Widths at or above the current desktop breakpoint (about 820px) get the new shell. The phone bottom bar and overflow menu stay as they are so the later phone pass can replace them from screenshots. The Eisenhower matrix is already the same idea as the screenshot, so it is not rebuilt.

## Eisenhower matrix

The new screenshot is four quadrants: Urgent & Important, Not Urgent & Important, Urgent & Unimportant, Not Urgent & Unimportant, each with a colored label and an empty “No Task” state. [app.js](app.js) `matrixPage()` already lays tasks out that way (urgent = due today or overdue, important = high or medium priority). No behavior change. During the visual polish, quadrant titles can pick up those four colors and the empty line can read “No tasks”. The add button stays on the page, not a new workflow.

## What the task screenshots are asking for

Ignoring glass and illustration style:

- **Icon rail.** Icons only, with tooltips. Tasks, Calendar, Focus, Habits, Countdowns, Matrix, Notes, Statistics. Search and Settings at the bottom. Today, Inbox, and Next 7 Days are not on this rail.
- **Task organizer, Tasks module only.** Today, Next 7 Days, Inbox, then Lists you create (Study for chemistry), then Tags, then Filters, Completed, and Trash at the bottom.
- **Task list.** The chosen view. Inline add at the top. Open tasks only in Today, Next 7 Days, Inbox, and lists. Completed is its own view, grouped by the day you finished.
- **Detail editor.** The blank area beside the list. Selecting a task fills it (title, list, tags, date, description, checklist). It is not a popup.
- **Sections.** A list can split into groups such as School and Courses. List view stacks them. Board view shows them as columns, with Add Section.
- **Countdown cards.** Click one card to cycle only that card: days, then weeks, then `7m 2d` (14 Dec 2026 to 16 Jul 2027), then back to days.

## Habits, from the two screenshots

The habit module uses the same icon rail. No task organizer.

- Week strip across the top: weekday, date, and a check when every habit for that day is done.
- Habits grouped in a section (the screenshot’s “Night”), each as a card: icon, name, check-in count, streak, and seven dots for this week. Click a dot to check in.
- Selecting a habit opens a right panel, same role as the task editor: monthly check-ins, total check-ins, monthly rate, streak, and a month calendar of check marks. Arrow buttons move the month. Close the panel and the week board stays.

Today’s habits page is one scrolling table plus a heat map. That becomes this week board and detail panel. Heat map can remain under the cards as a quiet extra, not a second page.

## Calendar, from the sample screenshots

The current calendar is a different design. Year view is twelve tiny month grids with a dot on busy days. Month view shows at most three priority-colored titles, then “+N”. Week, 3-day, and day are hour rows with a one-line chip, so a 3-hour task looks the same as a 15-minute one. The list view is a flat text agenda. The view switcher is a row of text buttons under the page title. The samples are pastel blocks, a real time scale, and a floating switcher. This pass rebuilds those views on desktop. Colors stay Daymark’s: each task uses its list color as a soft tint, with the accent for today. There is no upgrade button and no “premium sample” line.

Shared chrome, beside the icon rail, full width, no task organizer:

- Header: calendar icon and the period (“September” or “2026”), then a round add button, a view menu, previous, Today, next, and a more menu.
- A floating pill centered along the bottom: Year, Month, Week, Day, Agenda, Multi-Day, Multi-Week. The active segment is filled. This is the main switcher. The header menu jumps to the same views.

Views:

- **Year.** Four columns of months. Each month has a Sunday-start weekday row and the day numbers. A day with tasks is a tinted cell, so a busy stretch reads as a wash across the mini month. Click a day to open Day. Click the month name to open Month.
- **Month.** Sunday-start grid. The date sits at the top of the cell, and today is a filled circle. Days from the previous and next month stay visible and muted. Each task is a chip: checkbox, title, time, and the list tint. The cell grows with its tasks and the page scrolls. It does not stop at three items. Checking the box completes the task. Clicking the chip opens the task editor.
- **Week.** Seven columns. Dates in the header, today circled. The left gutter is hours. Midnight through 7 AM is one collapsed band (“12 AM – 7 AM”) so the daytime grid is what you see; click the band to expand it. A timed task is a block whose top is the start and whose height is `duration`. Inside: checkbox, title, and the start–end range, on the list tint. Tasks with a date and no time sit in an all-day row under the dates.
- **Day.** The same time grid in one column. Blocks span the width of the day. The date is circled and the weekday sits above the column.
- **Agenda.** A scrolling list, not a grid. Each day has a large numeral and weekday, then a vertical spine. Each event is a dot on that spine and a wide tinted card: time range, then title. The next day follows underneath.
- **Multi-Day.** The week time grid with three columns. The header menu reads “3 days”.
- **Multi-Week.** Two week rows in the month chip style, so each day has room for titles. The header menu reads “2 weeks”.

Scheduling on the time grids (Week, Day, Multi-Day):

- Drag a block to another day or hour to change its date and start time.
- Drag the bottom edge to change `duration`.
- Drag across empty time to create a task with that start and length.
- The more menu filters which lists are visible, and opens an arrange drawer of undated tasks that can be dropped onto a day.

Not in this pass: Google or Outlook subscriptions, batch Ctrl-select, and the separate Gantt timeline inside a list.

## What the app does now

In [app.js](app.js), `sidebar()` is one 248px column where Today, Inbox, Upcoming, and every module are peers. Task details open in `detailDialog()`. Delete removes the task. A task has one `tag` string. Lists have no sections. Completed tasks stay inside Today. Countdown `unit` does not cycle, and months render as “N months”. Habits are a week table. The calendar draws dots, clipped month titles, and hour-row chips, and it does not place tasks by duration.

## Desktop shell

```mermaid
flowchart LR
  rail[Icon rail]
  org[Task organizer]
  list[List or module]
  detail[Detail editor]
  rail --> org
  org --> list
  list --> detail
```

- Rail is about 64px, icons and tooltips, accent on the active module.
- Organizer is about 240px and only on Tasks.
- Detail column is on Tasks and Habits. Empty until something is selected, then it slides open.
- Calendar, Focus, Countdowns, Matrix, Notes, Statistics, and Settings use the rail plus a full main area.
- Below 820px, do not ship this shell. Keep today’s phone navigation so it still runs until the phone screenshots arrive.

## Data

- Lists gain `sections: [{id, name}]`. Tasks gain `sectionId`.
- `tag` becomes `tags: string[]`. `state.tags` holds name and color. The old string is copied in.
- Delete sets `deletedAt`. Trash can restore or delete permanently.
- Countdown `display` is `days`, `weeks`, or `months`, cycled by clicking the card. Delete does not cycle it.
- Weeks format is `Nw Nd` when there is a remainder. Months are calendar months plus leftover days, as `7m 2d`.
- Today and Inbox widget rules stay, so Android widgets keep working.
- Next 7 Days is today through the next 6 days. Undated tasks stay in Inbox.
- Filters in the organizer (list, tag, priority, due) sit on top of the current task view.

Copy stays Daymark’s. The empty Today line is original, not TickTick’s “It’s all clear today”.

## Motion and finish

Keep Material You, the current accents, and the dark translucent blur. Motion should feel like a quiet music app or Obsidian: surfaces ease, nothing bounces hard, and nothing flashes the whole page.

- Switching a rail icon crossfades the main area instead of snapping.
- The active rail pill eases between icons.
- The detail panel slides in and out.
- Checking a task draws the check and fades the row.
- Countdown numbers crossfade when the format changes.
- Habit dots and countdown cards lift slightly on hover.
- Dialogs scale and fade in.
- `prefers-reduced-motion` turns these into instant changes.

No particle backgrounds, no extra glass layers, no new typeface.

## Windows package

After the desktop UI is in, bump [package.json](package.json) from `1.0.0` to `1.1.0` and run `npm run dist`. Electron Builder writes an NSIS installer and a portable exe under `desktop/dist`. That is the build to open. The app shell in [desktop/main.js](desktop/main.js) already serves these files, so the package picks up `app.js` and `styles.css` with no shell changes.

## Left for later

- Phone layout, after you send those screenshots.
- Pomodoro overview, focus-record list, and the circular timer. Focus stays as it is.
- Photo backgrounds on countdown cards.
- List Timeline (Gantt) view.
- External calendars.
- Rich text in the task body. The editor uses description, notes, checklist, and image, which we already store.
