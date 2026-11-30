// The phone's own setup (due date, size, brands, Costco), kept in localStorage.
// Read with useSyncExternalStore: `useSetup()` in `app/setup-hook.ts`.

import { SIZES, type Filters, type Size, suggestSizes } from "./deals";

export interface Setup {
  dueDate: string; // YYYY-MM-DD
  size: Size | "auto"; // "auto" = suggest from the due date
  brands: string[]; // empty = all
  costco: Filters["costco"];
}

export const DEFAULT_SETUP: Setup = {
  dueDate: "2026-12-25",
  size: "auto",
  brands: [],
  costco: "unknown",
};

const KEY = "family-deals.setup.v1";
const COSTCO = ["yes", "no", "unknown"] as const;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A stored setup, field by field; anything missing or malformed falls back to the default. */
export function parseSetup(raw: string | null): Setup {
  let d: Record<string, unknown> = {};
  try {
    const v: unknown = raw ? JSON.parse(raw) : {};
    if (v && typeof v === "object" && !Array.isArray(v)) d = v as Record<string, unknown>;
  } catch {
    return DEFAULT_SETUP;
  }
  return {
    dueDate:
      typeof d.dueDate === "string" && DATE.test(d.dueDate) ? d.dueDate : DEFAULT_SETUP.dueDate,
    size:
      d.size === "auto" || (SIZES as readonly unknown[]).includes(d.size)
        ? (d.size as Setup["size"])
        : DEFAULT_SETUP.size,
    brands:
      Array.isArray(d.brands) && d.brands.every((b) => typeof b === "string")
        ? (d.brands as string[])
        : DEFAULT_SETUP.brands,
    costco: (COSTCO as readonly unknown[]).includes(d.costco)
      ? (d.costco as Setup["costco"])
      : DEFAULT_SETUP.costco,
  };
}

/** The sizes the Best screen offers: the picked one, or the suggestion for the due date. */
export function sizesFor(setup: Setup, today: string): Size[] {
  return setup.size === "auto" ? suggestSizes({ dueDate: setup.dueDate, today }) : [setup.size];
}

export function filtersOf(setup: Setup): Filters {
  return { brands: setup.brands, costco: setup.costco };
}

// The store. Private windows and blocked storage throw; the app still works for the session.

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: Setup = DEFAULT_SETUP;

function readRaw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function getSetup(): Setup {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseSetup(raw);
  }
  return cached;
}

export function getServerSetup(): Setup {
  return DEFAULT_SETUP;
}

export function saveSetup(next: Setup): void {
  const raw = JSON.stringify(next);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    // Not saved, but kept for this session.
  }
  cachedRaw = readRaw(); // what getSetup will compare against, saved or not
  cached = next;
  for (const l of listeners) l();
}

export function subscribeSetup(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
