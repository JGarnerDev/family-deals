import { createContext, use, useSyncExternalStore } from "react";
import { useSearchParams } from "react-router";
import type { Deals, Size } from "../phone/src/core/lib/deals";
import { type Setup, sizesFor } from "../phone/src/core/lib/setup";
import { getServerSetup, getSetup, subscribeSetup } from "./setupStore";

export interface DealsValue {
  deals: Deals;
  today: string; // YYYY-MM-DD on the phone
  now: number; // ms, when the app opened
}

export const DealsContext = createContext<DealsValue | null>(null);

export function useDeals(): DealsValue {
  const v = use(DealsContext);
  if (!v) throw new Error("useDeals outside <DealsContext>");
  return v;
}

export function useSetup(): Setup {
  return useSyncExternalStore(subscribeSetup, getSetup, getServerSetup);
}

/** The size being looked at: `?size=` when it is one of the setup's sizes, else the first. */
export function useSize(): { sizes: Size[]; size: Size; pick: (s: Size) => void } {
  const { today } = useDeals();
  const sizes = sizesFor(useSetup(), today);
  const [params, setParams] = useSearchParams();
  const asked = params.get("size");
  const size = sizes.find((s) => s === asked) ?? sizes[0]!;
  const pick = (s: Size) => setParams({ size: s }, { replace: true });
  return { sizes, size, pick };
}

export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
