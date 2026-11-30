---
type: doc
purpose: What this project is, its current state, and how to resume work.
audience: [claude, human]
updated: 2026-11-30
see_also: [AGENTS.md, CLAUDE.md, TODO.md]
---

# Family Deals

Finds the cheapest diapers (and later other baby and household items) near Laura and Joe in Montreal, ranked by unit price, as a phone app.

## Current state

P1 done 2026-11-30: `uv run deals refresh` fetches Flipp flyers and online listings near Sherbrooke metro (postal code in `profile.yaml`) and writes `app/public/data/deals.json`; `uv run deals best [--size N]` prints the cheapest ¢/diaper. Hand prices (Costco, Amazon) go in `prices/regular.csv`. P2 app live 2026-11-30 at <https://jgarnerdev.github.io/family-deals/>: Best now, Deal, Compare and Setup screens, installable PWA, `npm run deploy` to GitHub Pages. The plan and wireframes are in [`tasks/plan/`](tasks/plan/PLAN.md). For Laura and Joe (Android, near Sherbrooke metro), hosted on GitHub Pages.

## How to resume

1. Read [`TODO.md`](TODO.md); its **Next:** line says where to start.
1. Install: `uv sync`. Check notes: `uv run deals validate`.
1. Install: `npm install`. Start the app: `npm run app` (`http://localhost:5178/`).
1. Deploy: `uv run deals refresh`, then `npm run deploy` (builds, pushes `dist/` to `gh-pages`). Live at <https://jgarnerdev.github.io/family-deals/>.
1. Install on Android: open that link in Chrome, menu, **Add to Home screen** (or **Install app**).
1. Once per clone: `git config core.hooksPath .githooks` (Markdown auto-fix on commit).

## Files

| Path | Contents |
| --- | --- |
| `AGENTS.md` | working rules for any agent (fixed `##` sections; `lm --rules` sends one to a local model) |
| `CLAUDE.md` | imports `AGENTS.md`, plus Claude-only material |
| `TODO.md` | next step, loose items, index of `tasks/` |
| `VERSION`, `CHANGELOG.md` | current version and what changed |
| `stores/` | the notes: one per store, `flipp_names` maps Flipp merchants to it |
| `profile.yaml` | Laura and Joe's landmark, postal code, due date, sizes, memberships (landmarks only: public repo) |
| `prices/regular.csv` | hand-entered everyday prices |
| `tests/` | pytest, on saved Flipp responses in `tests/fixtures/` |
| `schemas/`, `templates/` | note schemas and starting points |
| `tasks/` | one folder per piece of work |
| `src/deals/` | the CLI |
| `app/` | the React app; `package.json`, `vite.config.ts`, `tsconfig.json` at the root |
