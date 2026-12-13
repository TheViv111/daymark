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
- Month calendar, habits with weekly check-ins and a 12-week heatmap, focus timer with ambient sounds, Eisenhower matrix, and progress view
- Drag-to-reorder tasks (switches the list to manual order), batch multi-select, and a Plan your day rescheduler on the Today page
- Light or dark appearance, with blue, plum, green, and amber accents chosen independently
- Backup import/export and calendar export
- Responsive installable PWA shell and widget preview

## Android app and home screen widgets

The `android/` project wraps the same web UI in a local WebView and mirrors workspace changes through a native bridge. It registers two Android home screen widgets:

- **Tasks:** choose Today, Inbox, or a Space; tap a task to complete it; use **Add task** to open Daymark's task form.
- **Focus:** see the countdown and start or pause the focus timer.

The GitHub Actions workflow builds a debug APK on pushes to `main`. Download `daymark-debug-apk` from that run's **Artifacts** section. To build locally, install JDK 17, Android SDK Platform 35, and Gradle 8.9, then run `gradle -p android app:assembleDebug` from the repository root. The APK is at `android/app/build/outputs/apk/debug/app-debug.apk`.

The app remains local first; Supabase sync can be added after the project credentials are available. The AI task assistant is deferred.

## Windows app

Daymark ships as a Windows desktop app built with Electron. The shell (`desktop/main.js`) serves the static PWA over a local HTTP origin, so the service worker, local storage, and Supabase sync behave exactly as in a browser.

One-time setup (requires Node.js):

```powershell
npm install
```

Run it during development with `npm start`. To build the installers:

```powershell
npm run dist
```

Output lands in `desktop/dist/`:

- `Daymark Setup 1.0.0.exe` — NSIS installer (choose install directory, creates shortcuts)
- `Daymark 1.0.0.exe` — portable single-file build, no install needed
- `win-unpacked/Daymark.exe` — unpacked build for testing

If the Electron binary download fails (GitHub is sometimes unreachable), set `ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/` and `ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/` before `npm install` / `npm run dist`.

## Phone gestures

On touch devices, task rows support:

- **Swipe right** — mark done
- **Swipe left** or **long-press** — action sheet (done, pin, reschedule, delete)
- Pinned tasks sort to the top of each list; deletes offer an Undo toast
- Task reminders fire as browser/Android notifications when permission is granted

The manifest includes a share target, so other apps can send text/links straight into a new task.

## How Daymark updates

**Your data** syncs automatically through Supabase private sync (Settings → Private sync) on every change, and through the native bridge on Android. Backups can also be exported/imported manually from Settings.

**The app itself** updates from GitHub Releases (`TheViv111/daymark`):

- **Windows:** the app checks for updates on launch (and every 4 hours) via `electron-updater`, which reads `latest.yml` from the GitHub release marked **Latest**. If a newer version exists, a dialog offers to download it; once downloaded, "Restart now" installs it. Build and publish with `GH_TOKEN=$(gh auth token) npx electron-builder --win --publish always`, then run `gh release edit v<version> --draft=false --latest` (electron-builder creates the release as a draft). Bump `version` in `package.json` for each Windows release.
- **Android / Obtainium:** pushes to `main` run the *Build Android APK* workflow, which publishes a GitHub Release (`android-v<versionName>-<versionCode>`) with a `Daymark.apk` asset, then re-marks the Windows release as Latest so the two feeds don't collide. In Obtainium, add the app from GitHub repo `TheViv111/daymark` — it lists every release and tracks the newest APK by version code. **Bump `versionCode` in `android/app/build.gradle.kts` before each release** or Android will refuse the update install.
- **Browser/PWA:** the service worker picks up new files on next load; a refresh is enough.
