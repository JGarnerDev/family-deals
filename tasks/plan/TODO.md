---
type: task
summary: Build Family Deals in phases P1-P4 (diaper data, app, auto refresh, more items)
status: open
next_by: claude
updated: 2026-11-30
---

# Plan: what's left

Plan: [`PLAN.md`](PLAN.md). Wireframes: [`wireframes.html`](wireframes.html).

- [x] P1 Diaper data: profile, store notes, Flipp fetch, parser, `deals best`, fixture tests
- [ ] Store coordinates (nearest branch to Sherbrooke metro) for the distance column
- [ ] Check Walmart and Amazon free-shipping thresholds ($35 from memory)
- [ ] Hand-enter Costco and Amazon prices in `prices/regular.csv`
- [ ] P2 App v1: four screens, PWA and `npm run deploy` built; live at <https://jgarnerdev.github.io/family-deals/>; left: install on both phones
- [ ] P3 GitHub Action daily refresh of `deals.json`, stale warning in app
- [ ] P4 More items, stock-up thresholds, price history
- [ ] Costco membership unknown (shown tagged meanwhile); ask Laura and Joe
