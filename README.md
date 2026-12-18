# CTH MTZ Tester

Original MIUI/HyperOS theme (.mtz) tester/editor by **MEHEBUB HASAN SHIMUL · CYBER TEAM HELP**.
Built from scratch — no copied code or assets from any other app.

## v1.4.0
- Background auto-restart (visible consent only): foreground service with ongoing
  notification + Stop, START_STICKY system restart, boot receiver restarts after
  reboot if enabled, toggle in System + Settings, battery-optimization exemption
  request button, MIUI/HyperOS Autostart settings button. Stop in notification
  also turns the toggle off. Nothing runs hidden or without the user enabling it.

## v1.3.0
- Premium fresh design, proper tall bottom tab bar (icon + label, active pill,
  safe-area aware), full-screen fit on all phone sizes — no black strip below tabs
- Apply fixed: saves fresh .mtz to Downloads, tries Xiaomi Themes directly,
  then system chooser, then opens Themes; clear in-app status every step
- New fallback buttons: Share / Open file, Open Downloads, Open Themes

## v1.2.0
- Apply button: export modified .mtz + open Themes import (FileProvider), saved to Downloads
- Apply wallpaper directly (WallpaperManager): Home / Lock / Both
- Add home + lockscreen wallpaper into the .mtz; expanded edit: version bump,
  add any file, delete/rename selected entry
- Fullscreen immersive locked-portrait mobile view, header settings (gear) button
- System tab: live animation wallpaper (Android WallpaperService canvas hologram
  cube/rings/particles, touch ripple) set from app, PIN + biometric app lock,
  auto-lock on return
- Stronger gradient pro design

## v1.1.0
- 3D hologram animated UI (cube, scan ring, glass cards), animation toggle + reduced-motion respect
- Background export: foreground service with progress notification + Stop, keeps working in background
- Developer options: device/WebView info, debug logs, clear cache, test notification, repo link
- Real update check: GitHub Releases API, version compare, APK download via DownloadManager
- Permissions only as needed, explained in-app: notifications (export progress),
  media images (pick wallpaper/icons), internet (update check), foreground service (background export)
- Professional hologram logo/icon

## Features
- Import .mtz/.zip, list all contents with search
- Preview theme info, wallpaper and icons from inside the file
- Edit title/designer/author/version/description in `description.xml`
- Replace wallpaper and any selected icon/preview asset
- Export modified .mtz to Downloads; original backup export
- Recent files list, sample theme generator
- MIUI/HyperOS Themes import guide + open Themes app button
- BN/EN language, accent color settings, developer/update section
- Everything runs on-device; files are never uploaded

## Build
Android project in `android/` (Kotlin WebView, package `com.cyberteamhelp.mtztester`).
GitHub Actions workflow text: `docs/github-actions-build.yml` — paste it into
`.github/workflows/build.yml` in the repo (workflow files cannot be pushed by the GitHub App).

## Test
`node test/test.js` — parses a deflated sample .mtz, edits description.xml,
replaces wallpaper, exports and re-parses. Exported file also validated with Python zipfile.

## Note
Only edit themes you created or are allowed to modify. Some HyperOS versions
limit third-party MTZ import in the Themes app.
