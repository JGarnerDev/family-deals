# Changelog

Newest first. Bump rules are in `AGENTS.md` (Git, Versioning).

## 0.5.0 — 2026-12-05

### Changed

- Phone app: Setup moved from the tab bar to a gear in the header (as in the assistant); the tab bar keeps Best now and Compare
- `CHANGELOG.md` re-saved as UTF-8 (it was Windows-1252)

## 0.4.0 — 2026-12-02

### Added

- `scripts/run.ts` (the hub starter's copy): `job <name> --detach -- <args>` runs a long job in the background, logging to `.run/<name>.log`; it survives a Claude Code restart and records its exit code. `wait <name>` blocks until it ends, then prints the exit code and the log's tail

## 0.3.0 — 2026-11-30

### Added

- Phone app (PWA): Best now, Deal, Compare and Setup screens, reading `deals.json`; works offline with the last prices
- `npm run deploy` publishes the app to GitHub Pages (`gh-pages` branch)
- `deals.json` carries offer ids, store info, due date and sizes

## 0.2.0 â€” 2026-11-30

### Added

- `deals refresh` and `deals best`: Flipp flyer and online diaper prices near Sherbrooke metro, ranked by Â¢/diaper
- Store notes (15), `profile.yaml`, `prices/regular.csv` for hand prices
- Parser for brand, line, size and count in English and French names, with fixture tests

## 0.1.0 â€” 2026-11-29

### Added

- Project created from the hub starter
