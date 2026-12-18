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
- [x] Store coordinates (nearest branch to Sherbrooke metro) for the distance column: done 2026-12-17 from OpenStreetMap; pharmacies and grocers 0.4-1.4 km, Costco 3.8 km, Walmart 6.4 km
- [ ] Check Walmart and Amazon free-shipping thresholds: Walmart confirmed $35 (2026-12-17); amazon.ca down again 2026-12-17 afternoon (503), $35 still unconfirmed; needs a browser (2026-12-18: Chrome extension not connected; web search only gives US figures)
- [ ] Hand-enter Costco and Amazon prices in `prices/regular.csv`: needs a browser (amazon.ca 503, costco.ca loads its grid by script, trackers 403). Leads 2026-12-17: Amazon Pampers Swaddlers S1 160 ct $29.97 (tracker, 2026-11-06; average $34.88); Costco Kirkland Supreme S1 192 ct $39.71 on Costco same-day (2026-12-18: costco.ca lists Kirkland S1 at 192 ct, <https://www.costco.ca/p/-/kirkland-signature-diapers-sizes-1-2/4000399927>, price shows only in a browser)
- [x] P2 App v1: four screens, PWA and `npm run deploy` built; live at <https://jgarnerdev.github.io/family-deals/>; installing on their phones moved to the Christmas handoff (`../gift-handoff.md`, 2026-12-17)
- [ ] P3 GitHub Action daily refresh of `deals.json`, stale warning in app
- [ ] P4 More items, stock-up thresholds, price history
- [ ] Costco membership unknown (shown tagged meanwhile); ask Laura and Joe
