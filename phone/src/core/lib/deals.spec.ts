import { expect, test } from "vitest";
import {
  agoText,
  asDeals,
  byBrand,
  centsText,
  isStale,
  type Offer,
  offersFor,
  suggestSizes,
  untilText,
} from "./deals";

function offer(over: Partial<Offer>): Offer {
  return {
    id: "x",
    source: "flyer",
    store_id: "maxi",
    merchant: "Maxi",
    name: "Pampers Swaddlers",
    brand: "Pampers",
    line: "Swaddlers",
    sizes: ["1"],
    count_min: 100,
    count_max: 100,
    price: 20,
    original_price: null,
    sale_story: "",
    valid_from: "2026-11-26",
    valid_to: "2026-12-02",
    cents_min: 20,
    cents_max: 20,
    flags: [],
    ...over,
  };
}

const ALL = { brands: [], costco: "unknown" } as const;

test("suggestSizes follows the CLI's rule around the due date", () => {
  expect(suggestSizes({ dueDate: "2026-12-25", today: "2026-11-30" })).toEqual(["N", "1"]);
  expect(suggestSizes({ dueDate: "2026-12-25", today: "2027-01-20" })).toEqual(["1", "2"]);
  expect(suggestSizes({ dueDate: "2026-12-25", today: "2027-04-01" })).toEqual(["2", "3"]);
});

test("offersFor keeps the size, offers that don't say, and drops ended flyers", () => {
  const offers = [
    offer({ id: "a" }),
    offer({ id: "b", sizes: [] }),
    offer({ id: "c", sizes: ["3"] }),
    offer({ id: "d", valid_to: "2026-11-29" }),
  ];
  const got = offersFor(offers, { size: "1", filters: ALL, today: "2026-11-30" });
  expect(got.map((o) => o.id)).toEqual(["a", "b"]);
});

test("offersFor hides Costco only when the setup says no membership", () => {
  const offers = [offer({ id: "a", flags: ["members only"] }), offer({ id: "b" })];
  const today = "2026-11-30";
  expect(offersFor(offers, { size: "1", filters: ALL, today })).toHaveLength(2);
  const no = { brands: [], costco: "no" } as const;
  expect(offersFor(offers, { size: "1", filters: no, today }).map((o) => o.id)).toEqual(["b"]);
});

test("offersFor with brands picked drops other brands and unbranded offers", () => {
  const offers = [
    offer({ id: "a" }),
    offer({ id: "b", brand: "Huggies" }),
    offer({ id: "c", brand: null }),
  ];
  const filters = { brands: ["Huggies"], costco: "unknown" } as const;
  expect(offersFor(offers, { size: "1", filters, today: "2026-11-30" }).map((o) => o.id)).toEqual([
    "b",
  ]);
});

test("centsText shows exact, range and unknown counts", () => {
  expect(centsText(offer({}))).toBe("20.0¢");
  expect(centsText(offer({ cents_min: 16.8, cents_max: 58.3 }))).toBe("~16.8–58.3¢");
  expect(centsText(offer({ cents_min: null, cents_max: null }))).toBe("?");
});

test("untilText names the weekday within a week, the date after", () => {
  expect(untilText("2026-12-02", "2026-11-30")).toBe("until Wed");
  expect(untilText("2026-12-16", "2026-11-30")).toMatch(/^until Wed, Dec 16$/);
  expect(untilText("", "2026-11-30")).toBe("");
});

test("agoText and isStale", () => {
  const now = Date.parse("2026-11-30T12:00:00Z");
  expect(agoText({ since: "2026-11-30T09:00:00Z", now })).toBe("3 h ago");
  expect(agoText({ since: "2026-11-27T12:00:00Z", now })).toBe("3 days ago");
  expect(isStale({ updatedAt: "2026-11-25T12:00:00Z", now })).toBe(false);
  expect(isStale({ updatedAt: "2026-11-20T12:00:00Z", now })).toBe(true);
});

test("byBrand ranks each brand's stores by their cheapest exact-count pack", () => {
  const offers = [
    offer({ id: "m1", cents_min: 25, cents_max: 25 }),
    offer({ id: "m2", cents_min: 22, cents_max: 22 }),
    offer({ id: "c1", store_id: "costco", merchant: "Costco", cents_min: 18, cents_max: 18 }),
    offer({ id: "h1", brand: "Huggies", cents_min: 30, cents_max: 30 }),
    offer({ id: "range", brand: "Huggies", cents_min: 10, cents_max: 40 }),
  ];
  const stores = { maxi: { name: "Maxi" }, costco: { name: "Costco" } } as never;
  const rows = byBrand(offers, stores);
  expect(rows.map((r) => r.brand)).toEqual(["Pampers", "Huggies"]);
  expect(rows[0]!.stores).toEqual([
    { id: "costco", name: "Costco", cents: 18, offerId: "c1" },
    { id: "maxi", name: "Maxi", cents: 22, offerId: "m2" },
  ]);
  expect(rows[1]!.stores.map((s) => s.offerId)).toEqual(["h1"]);
});

test("asDeals takes a deals.json and rejects anything else", () => {
  const d = { updated_at: "2026-12-15T10:00:00Z", due_date: "2026-12-25", stores: {}, offers: [] };
  expect(asDeals(d)).toBe(d);
  expect(asDeals(null)).toBeNull();
  expect(asDeals("x")).toBeNull();
  expect(asDeals({ ...d, offers: undefined })).toBeNull();
  expect(asDeals({ ...d, stores: null })).toBeNull();
  expect(asDeals({ ...d, updated_at: 3 })).toBeNull();
});
