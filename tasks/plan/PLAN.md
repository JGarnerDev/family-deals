# Family Deals plan

**Status (2026-11-30):** P1 done (`uv run deals refresh`, `uv run deals best`). Next is P2. Wireframes: [`wireframes.html`](wireframes.html) (also published as a private artifact: <https://claude.ai/artifact/5FzCgc2tGS6x5d7ofjBLcs>).

## Goal

A phone app for Laura and Joe that shows the cheapest diapers near them this week, ranked by **¢ per diaper**. Diapers first; wipes, formula and other items later.

## Facts

- **Location:** near Sherbrooke metro station (Plateau, Montreal), about 45.519, -73.568. The repo stores only this landmark, never a street address. Flipp needs a postal code; use one near the station (FSA H2L or H2X, confirm in P1).
- **Due date: 2026-12-25.** Under four weeks from the plan date, so P1 and P2 come first and fast; P3 and P4 can wait.
- **Baby not born yet.** Sizes to watch: Newborn and Size 1. The app takes a due date and suggests sizes from it; the size picker overrides that once the baby is here. Don't push big Newborn buys: babies outgrow them in weeks.
- **They drive.** Default max distance 10 km from the station.
- **Phones:** Android. The PWA installs from Chrome ("Add to home screen").
- **Hosting:** GitHub Pages. On a free GitHub plan that needs a public repo, so nothing personal goes in it.
- **Language:** English UI for now.
- **Brands:** no preference yet. Show every brand by default; Setup can narrow it later.
- **Where they'd buy:** Costco (membership unknown) and maybe Amazon.ca **without Prime**. So an Amazon price counts shipping unless the order meets the free-shipping minimum, and Subscribe & Save (open to non-Prime) is listed as its own price. Costco: warehouse and costco.ca prices both go in `prices/regular.csv`, plus Costco's monthly coupon book from Flipp. Costco offers always show, tagged "members only"; P4 can add a check of whether a year of diaper savings covers the membership fee.

## How it works

1. **Sources:** Flipp flyers near the postal code (Walmart, Shoppers, Pharmaprix, Jean Coutu, Uniprix, Familiprix, Costco, grocers), plus `prices/regular.csv`: dated everyday prices Jeff enters by hand (Costco, Amazon, Walmart.ca). Those sites block scraping; the hand prices are the baseline a flyer deal has to beat.
2. **Fetch:** `uv run deals refresh` pulls flyer items matching diaper terms (EN and FR: diapers, couches). Copy Cooking's Flipp client (`Cooking/src/cook/specials.py`, `fetch_flipp` and `_fix`) into `src/deals/`, since the GitHub Action can't see `../Cooking`.
3. **Normalize:** parse brand, line, size and count from item text; compute ¢/diaper. Ranges ("select sizes, 20-40 ct") get a `~` price and a "count unclear" flag; a known-counts table per brand/line/size fills gaps.
4. **Publish:** write `public/data/deals.json` (one record per offer, plus `updated_at`) and a weekly snapshot under `data/history/` for "usual price".
5. **App:** static PWA. Fetches `data/deals.json` each time it opens (network first, cached copy offline), so new data needs no app rebuild.
6. **Distance:** straight-line km from the station to each store, from store coordinates in `stores/` notes.

## Phases

### P0 Scaffold (done)

`new-project` starter: `deals` CLI, `stores/` notes, React app on port 5178.

### P1 Diaper data

- Profile in `profile.yaml`: postal code, home coordinates, stores, memberships (Costco: unknown, always shown and tagged; Amazon Prime: no), max distance 10 km. Brands: all. Due date 2026-12-25.
- Store notes in `stores/` (id, name, address, coordinates, Flipp merchant, membership needed). Replace the placeholder `store` schema fields.
- Flipp fetch, parser, ¢/diaper, `uv run deals best --size newborn` printing the ranked list.
- Tests from saved flyer fixtures (`tests/fixtures/`).
- **Done when** the CLI's top 5 matches a hand check of one week's flyers.

### P2 App v1, deployed by hand

- Screens: Best now, Deal, Compare, Setup (see wireframes). Setup has a due date instead of a fixed size until the baby arrives. Setup is stored on the phone (`localStorage`).
- PWA manifest and service worker; Vite `base` set for the Pages path (`/family-deals/`).
- `npm run deploy`: build and push `dist/` to the `gh-pages` branch from Jeff's machine (jeff-ui is linked by local folder, so CI can't build the app).
- **Done when** both Android phones have it installed and see this week's deals.

### P3 Automatic refresh

- GitHub Action, daily early morning plus Thursday (flyer turnover): `uv run deals refresh`, commit `deals.json` to `gh-pages`. Python only; no app build in CI.
- App shows "updated 3 h ago" and a stale warning after 2 days.
- **Done when** a week passes with no manual step.

### P4 More items and alerts

- Items as config: search terms plus a unit (per diaper, per wipe, per 100 g formula). Reuse Cooking skills where they fit (`add-store-flyer`).
- "Stock up" threshold per item, highlighted in the app. Push alerts need a sender (Pages can't send); decide later.
- Price history chart from weekly snapshots (`jeff-ui/charts`).

## Risks

| Risk | Plan |
| --- | --- |
| Flyer text gives count ranges or none | `~` price, "count unclear" flag, known-counts table |
| Flipp endpoints are unofficial | Same as Cooking. Fixtures catch breakage; hand prices keep the app useful |
| Everyday online prices can't be scraped | Hand entries in `prices/regular.csv`, dated; stale ones flagged |
| Public repo | Only the landmark and postal code; no names beyond first names, no street address |

## Open questions

- Costco membership: ask Laura and Joe, then set it in the profile.
