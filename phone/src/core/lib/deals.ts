// deals.json (written by `uv run deals refresh`) and the pure logic the screens share.

export const SIZES = ["P", "N", "1", "2", "3", "4", "5", "6", "7", "8"] as const;
export type Size = (typeof SIZES)[number];

export type Flag = "count unclear" | "size unclear" | "members only" | "unknown store";

export interface Offer {
  id: string;
  source: "flyer" | "online" | "regular";
  store_id: string | null;
  merchant: string;
  name: string;
  brand: string | null;
  line: string | null;
  sizes: Size[];
  count_min: number | null;
  count_max: number | null;
  price: number;
  original_price: number | null;
  sale_story: string;
  valid_from: string;
  valid_to: string;
  cents_min: number | null;
  cents_max: number | null;
  flags: Flag[];
}

export interface StoreInfo {
  name: string;
  channels: ("store" | "online")[];
  members_only: boolean;
  website: string | null;
  free_shipping_over: number | null;
}

export interface Deals {
  updated_at: string;
  due_date: string;
  stores: Record<string, StoreInfo>;
  offers: Offer[];
}

export type Loaded = { ok: true; deals: Deals } | { ok: false; error: string };

/** A deals.json as read (fetched or a saved copy), or null when it isn't one. */
export function asDeals(v: unknown): Deals | null {
  if (!v || typeof v !== "object") return null;
  const d = v as Partial<Deals>;
  const ok =
    typeof d.updated_at === "string" &&
    Array.isArray(d.offers) &&
    d.stores !== null &&
    typeof d.stores === "object";
  return ok ? (d as Deals) : null;
}

/** Never rejects: a failed fetch comes back as `{ ok: false }` for the screen to show. */
export async function loadDeals(url: string): Promise<Loaded> {
  try {
    const r = await fetch(url, { cache: "no-cache" });
    if (!r.ok) return { ok: false, error: `deals.json: HTTP ${r.status}` };
    const deals = asDeals(await r.json());
    if (!deals) return { ok: false, error: "deals.json has no offers" };
    return { ok: true, deals };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

const DAY_MS = 24 * 60 * 60 * 1000;

function daysBetween({ from, to }: { from: string; to: string }): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

/**
 * Sizes worth watching (same rule as the CLI's `suggest_sizes`): Newborn and 1 until three
 * weeks after the due date, then 1 and 2 to three months, then 2 and 3.
 */
export function suggestSizes({ dueDate, today }: { dueDate: string; today: string }): Size[] {
  const weeks = daysBetween({ from: dueDate, to: today }) / 7;
  if (weeks < 3) return ["N", "1"];
  if (weeks < 13) return ["1", "2"];
  return ["2", "3"];
}

export function isCurrent(o: Offer, today: string): boolean {
  return !o.valid_to || o.valid_to >= today;
}

export interface Filters {
  brands: readonly string[]; // empty = all brands
  costco: "yes" | "no" | "unknown";
}

/** Offers for one size (plus those that don't say), current, matching the setup's filters. */
export function offersFor(
  offers: readonly Offer[],
  { size, filters, today }: { size: Size; filters: Filters; today: string },
): Offer[] {
  return offers.filter(
    (o) =>
      (o.sizes.length === 0 || o.sizes.includes(size)) &&
      isCurrent(o, today) &&
      (filters.brands.length === 0 || (o.brand !== null && filters.brands.includes(o.brand))) &&
      !(filters.costco === "no" && o.flags.includes("members only")),
  );
}

/** Brands named in the offers, most offers first. */
export function brandsIn(offers: readonly Offer[]): string[] {
  const n = new Map<string, number>();
  for (const o of offers) if (o.brand) n.set(o.brand, (n.get(o.brand) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([b]) => b);
}

export function hasExactCount(o: Offer): boolean {
  return o.cents_max !== null && o.cents_min === o.cents_max;
}

/** "17.8¢", "~16.8–58.3¢" for a range of counts, "?" with no count. */
export function centsText(o: Offer): string {
  if (o.cents_max === null || o.cents_min === null) return "?";
  if (hasExactCount(o)) return `${o.cents_max.toFixed(1)}¢`;
  return `~${o.cents_min.toFixed(1)}–${o.cents_max.toFixed(1)}¢`;
}

export function countText(o: Offer): string {
  if (o.count_min === null || o.count_max === null) return "count ?";
  return o.count_min === o.count_max ? `${o.count_min} ct` : `${o.count_min}–${o.count_max} ct`;
}

export function sizeLabel(size: Size): string {
  if (size === "N") return "Newborn";
  if (size === "P") return "Preemie";
  return `Size ${size}`;
}

export function sizesText(o: Offer): string {
  if (o.sizes.length === 0) return "size ?";
  const first = o.sizes[0]!;
  const last = o.sizes[o.sizes.length - 1]!;
  return o.sizes.length === 1 ? sizeLabel(first) : `${first}–${last}`;
}

/** "Huggies Little Snugglers", or the merchant's name when no brand is read. */
export function title(o: Offer): string {
  return [o.brand, o.line].filter(Boolean).join(" ") || o.name;
}

export function money(dollars: number): string {
  return `$${dollars.toFixed(2)}`;
}

const WEEKDAY = new Intl.DateTimeFormat("en-CA", { weekday: "short", timeZone: "UTC" });
const DAY = new Intl.DateTimeFormat("en-CA", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** "until Wed" within a week, "until Wed, Dec 9" after. "" for no end date. */
export function untilText(validTo: string, today: string): string {
  if (!validTo) return "";
  const d = new Date(`${validTo}T00:00:00Z`);
  return daysBetween({ from: today, to: validTo }) < 7
    ? `until ${WEEKDAY.format(d)}`
    : `until ${DAY.format(d)}`;
}

export function dayText(date: string): string {
  return DAY.format(new Date(`${date}T00:00:00Z`));
}

/** "3 h ago", "2 days ago". */
export function agoText({ since, now }: { since: string; now: number }): string {
  const h = Math.max(0, Math.round((now - Date.parse(since)) / 3_600_000));
  if (h < 1) return "just now";
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

/** Flyers change weekly; data older than this is worth a warning. */
export const STALE_DAYS = 8;

export function isStale({ updatedAt, now }: { updatedAt: string; now: number }): boolean {
  return now - Date.parse(updatedAt) > STALE_DAYS * DAY_MS;
}

/** Percent off the regular price, when the flyer or shop gives one. */
export function savingPct(o: Offer): number | null {
  if (!o.original_price || o.original_price <= o.price) return null;
  return Math.round((1 - o.price / o.original_price) * 100);
}

export interface BrandRow {
  brand: string;
  /** Each store's cheapest exact-count offer for this brand, cheapest store first. */
  stores: { id: string; name: string; cents: number; offerId: string }[];
}

/**
 * For each brand, the stores that sell it ranked by their lowest ¢/diaper (exact counts only),
 * brands with the cheapest offer first.
 */
export function byBrand(offers: readonly Offer[], stores: Deals["stores"]): BrandRow[] {
  const low = new Map<string, Map<string, Offer>>(); // brand -> store -> cheapest offer
  for (const o of offers) {
    if (!hasExactCount(o) || !o.brand || !o.store_id) continue;
    const perStore = low.get(o.brand) ?? new Map<string, Offer>();
    const prev = perStore.get(o.store_id);
    if (!prev || o.cents_max! < prev.cents_max!) perStore.set(o.store_id, o);
    low.set(o.brand, perStore);
  }
  const rows: BrandRow[] = [];
  for (const [brand, perStore] of low) {
    const list = [...perStore.values()]
      .map((o) => ({
        id: o.store_id!,
        name: stores[o.store_id!]?.name ?? o.merchant,
        cents: o.cents_max!,
        offerId: o.id,
      }))
      .sort((a, b) => a.cents - b.cents);
    rows.push({ brand, stores: list });
  }
  return rows.sort((a, b) => a.stores[0]!.cents - b.stores[0]!.cents);
}

/** A Google Maps search for the store's branches near the station. */
export function directionsUrl(storeName: string): string {
  const q = `${storeName} near Sherbrooke metro station, Montreal`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}
