# Daymark

A Material You inspired, local first task manager prototype with editorial headings and a frosted dark appearance. TickTick is a feature reference; Daymark uses its own name and UI.

## Run locally

The app has no build step or package dependencies. From this folder run:

```powershell
python -m http.server 4173
```

Then open <http://127.0.0.1:4173>. The service worker enables offline shell caching on localhost. Tasks, habits, preferences, and focus settings are stored in this browser's local storage.

## Included

- My Day, Inbox, Upcoming, and user-created spaces
- Task dates, times, priorities, tags, estimates, notes, checklist, recurrence, and reminder preferences
- Month calendar, habits with weekly check-ins, focus timer, Eisenhower matrix, and basic progress view
- Light or dark appearance, with blue, plum, green, and amber accents chosen independently
- Backup import/export and calendar export
- Responsive installable PWA shell and widget preview

The current prototype does not include accounts or cloud sync. Supabase sync and the Android native widget provider are the next platform steps; the AI task assistant is intentionally deferred.
