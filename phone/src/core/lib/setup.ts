// The phone's own setup (due date, size, brands, Costco): its shape and how a stored copy is read.
// Each app keeps it in its own store (the web app's `app/setupStore.ts`, the phone's `useSetup`).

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

export const SETUP_KEY = "family-deals.setup.v1";
const COSTCO = ["yes", "no", "unknown"] as const;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A real calendar day written YYYY-MM-DD ("2026-02-31" is not one). */
export function isDay(text: string): boolean {
  if (!DATE.test(text)) return false;
  const d = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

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
    dueDate: typeof d.dueDate === "string" && isDay(d.dueDate) ? d.dueDate : DEFAULT_SETUP.dueDate,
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
