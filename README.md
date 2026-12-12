# Daymark

A Material You inspired, local first task manager prototype with editorial headings and a frosted dark appearance. TickTick is a feature reference; Daymark uses its own name and UI.

## Run locally

The browser app has no build step or package dependencies. From this folder run:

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

## Android app and home screen widgets

The `android/` project wraps the same web UI in a local WebView and mirrors workspace changes through a native bridge. It registers two Android home screen widgets:

- **Tasks:** choose Today, Inbox, or a Space; tap a task to complete it; use **Add task** to open Daymark's task form.
- **Focus:** see the countdown and start or pause the focus timer.

The GitHub Actions workflow builds a debug APK on pushes to `main`. Download `daymark-debug-apk` from that run's **Artifacts** section. To build locally, install JDK 17, Android SDK Platform 35, and Gradle 8.9, then run `gradle -p android app:assembleDebug` from the repository root. The APK is at `android/app/build/outputs/apk/debug/app-debug.apk`.

The app remains local first; Supabase sync can be added after the project credentials are available. The AI task assistant is deferred.
