# Family Deals

Finds the cheapest diapers (and later other baby and household items) near Laura and Joe in Montreal, ranked by unit price, as a phone app.

Start at `README.md` for what the project is. Rules shared by all of Jeff's projects are in the hub's `../AGENTS.md`; this file wins inside this project.

## Project

- **Keep `TODO.md` current:** remove items once done (git and `CHANGELOG.md` keep the record), add new ones, keep the **Next:** line true.
- **`TODO.md` is an index, not notes:** a one-sentence **Next:** line, then one line per open item linking its notes (`tasks/<name>.md`, or `tasks/<name>/` for bigger work). No paragraphs or decision logs; decisions that still hold go in this file, the README or `docs/DECISIONS.md`.
- **Backlog:** "put it in the backlog" moves an item's notes to `tasks/backlog/<name>.md` (a task folder to `tasks/backlog/<name>/`) and leaves only its name and link under `## Backlog` at the bottom of `TODO.md`. Don't read `tasks/backlog/` or suggest its items unless Jeff asks; pulling one back reverses the move.

## Layout

| Path | Contents |
| --- | --- |
| `stores/` | one note per file, id = filename |
| `schemas/` | JSON Schemas (YAML) for frontmatter. The source of truth for fields |
| `templates/` | starting points for new notes |
| `tasks/<name>.md` | the notes for one open item in `TODO.md` |
| `tasks/<name>/` | one folder per bigger piece of work: `TODO.md` checklist and `PLAN.md` |
| `src/deals/` | the `deals` CLI |
| `app/` | the React app (Vite, React Compiler, jeff-ui), served on `http://localhost:5178/` |

Notes in `stores/`: ids are lowercase-kebab and equal the filename. Frontmatter starts with `type` and `id`.

## Commands

- **Use `uv run deals` before reading many files.** If a data question will recur, add a command for it. Commands print plain text.
- **Deals:** `uv run deals refresh` (fetch Flipp, write `app/public/data/deals.json`; `--from DIR` reads saved responses), `uv run deals best [--size N]`. Tests: `uv run pytest`.
- **App:** `npm run deploy` builds and pushes `dist/` to the `gh-pages` branch (GitHub Pages, `https://jgarnerdev.github.io/family-deals/`). Only when Jeff says so. Run `npm test` and `npx vitest` from an uppercase `C:/` cwd: from `c:/` or `/c/` Vitest loads twice and fails with "failed to find the current suite".
- **Long-running processes go through `node scripts/run.ts`:** `up <server>` starts a dev server or reuses the running one, `job <name> -- <args>` runs a long job unless it's already running (`job <name> --detach -- <args>` runs it in the background, surviving a Claude Code restart; `wait <name>` blocks until it ends and prints its exit code and log tail), `list` shows what's running, `stop <name>` stops one. A hook blocks direct starts and, when the session ends, stops the servers it started (`up <server> --keep` survives). A new server or job goes in `scripts/run.json` with a fixed port and a guard pattern; test with `node --test scripts/run.test.ts`.
- **An app starts with `npm run app`:** its server is named `app` in `run.json`, and `package.json` has `"app": "node scripts/run.ts up app"` as the only start script (no `dev`, `preview` or `start`). The server's `command` calls vite directly, never an npm script that comes back to `run.ts`; the guard blocks `npx vite` with `use: "npm run app"`.

## Code style

- **The look comes from jeff-ui** (`app/`): lay out with its primitives (`Row`, `Column`, `Grid`, `Box`) and components, and pick its theme with `data-theme` in `app/index.html`. No raw colors, `.ui-*` selectors or `--ui-*` overrides in app CSS; a missing component or look is a jeff-ui TODO first (`../jeff-ui-project/README.md`).
- React Compiler does the memoizing in `app/`: no `useMemo`, `useCallback` or `memo`.

## Testing

- **Run `uv run deals validate` after any edit** to notes and fix every problem before finishing.
- **After a change in `app/`:** `npm run typecheck`, `npm test` and `npm run build` pass.

## Lint

The pre-commit hook formats staged code (Prettier, `ruff format`) and lints it (oxlint, `ruff check`). Lint errors block the commit. Configs: `.oxlintrc.json`, `ruff.toml`, `.prettierrc.json`, shared across Jeff's projects. By hand: `npm run lint`, `npm run format`; `uvx ruff@0.17.6 check --fix .`, `uvx ruff@0.17.6 format .`

**When you fix a lint error, add a line below** on how to write the code so it doesn't come back: the rule id, then what to do instead. Write code that follows these from the start. If it would help every project, also add it to the hub starter's copy (`Organized/.claude/skills/new-project/starter/AGENTS.md`).

- `ruff B007` (loop variable not used): name it `_` or `_name`.
- `ruff B023` (closure doesn't bind the loop variable): bind it as a default argument, `lambda m, note=note: ...`, or pass it in, so the closure keeps this iteration's value.
- `ruff E731` (lambda assigned to a name): write a `def`.
- `ruff B904` (raise inside `except` loses the cause): `raise NewError(...) from e`, or `from None` when the cause is noise.
- `react(refs)` (ref read or written during render): for a "latest callback", use `useEffectEvent`, not a ref set each render. A ref that must track a value is assigned in `useLayoutEffect(() => { r.current = v; })`. Keep refs out of objects read during render: a hook that returns refs alongside an api has callers destructure them (`const { search, ...p } = usePanel()`) and pass each ref as its own prop.
- `react(set-state-in-effect)`: subscribe to outside state (media queries, stores) with `useSyncExternalStore`, not `useEffect` + `setState`. A fetch on mount starts with its loading state already true and sets state only in the promise's `.then` (an effect event), never before the `await`.
- `react(purity)` (`Math.random`, `Date.now` during render): move the impure work into a module function and run it once with `useState(() => make())`, or in an effect or event handler.
- `react(immutability)` (render local mutated after render): build arrays with a `for` loop and `push`, not a `map` callback that bumps an outer `let`. Never `map.set` on a memoized value during render; put a lazy per-key cache inside a memoized closure helper.
- `react-hooks(exhaustive-deps)`: a function an effect calls is an effect event (`useEffectEvent`) left out of the deps, never a `useCallback` (React Compiler does the memoizing; see the hub's `PREFERENCES.md`). Deps are plain names: compute an expression into a variable first (`const followed = follows ? ctx : null;`).
- `react(no-children-prop)`: pass children between tags. Specs that render components are `.spec.tsx` with JSX.
- `vitest(no-conditional-expect)`, `vitest(expect-expect)`: filter first, assert the filtered list is non-empty, then assert each item. No `expect` inside `if`.
- `eslint(no-unused-vars)`: delete unused imports, helpers and fixtures. Git keeps the history.
- `eslint(no-control-regex)`: placeholder sentinels use Private Use characters (`\uE000`–`\uF8FF`), not control characters.
- `unicorn(no-thenable)`: never name an object key `then` (it makes the object awaitable); use `since`, `after` or similar.

## Git

- **Versioning:** a change that breaks something a reader or script relied on bumps MAJOR, a new capability bumps MINOR, a fix bumps PATCH. Adding notes never bumps. A bump edits `VERSION` and prepends a dated `CHANGELOG.md` entry, committed together.
- Commit only when Jeff says so, straight to the default branch.
