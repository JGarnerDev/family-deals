// This week's prices: the copy saved on the phone at once, then the published
// deals.json (GitHub Pages, updated by `uv run deals refresh` and `npm run deploy`).
// It fetches again when the app comes back to the front, and on pull-to-refresh.

import { useEffect, useEffectEvent, useState } from "react";
import { AppState } from "react-native";
import { asDeals, type Deals, type Loaded, loadDeals } from "../core/lib/deals";
import { storage } from "../core/storage";

const DEALS_URL = "https://jgarnerdev.github.io/family-deals/data/deals.json";
const SAVED_KEY = "family-deals.deals";

function saved(): Deals | null {
  const raw = storage.getItem(SAVED_KEY);
  if (!raw) return null;
  try {
    return asDeals(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function todayIso(at: number): string {
  const d = new Date(at);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export interface DealsState {
  /** The newest prices there are: fetched, or the saved copy. */
  deals: Deals | null;
  /** Why the last fetch failed, while showing the saved copy (or nothing). */
  error: string | null;
  loading: boolean;
  /** ms, when the prices were last asked for: for "updated … ago" and "today". */
  now: number;
  today: string;
  refresh: () => void;
}

export function useDeals(): DealsState {
  const [deals, setDeals] = useState(saved);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(() => Date.now());

  const apply = (loaded: Loaded) => {
    setNow(Date.now());
    if (loaded.ok) {
      setDeals(loaded.deals);
      setError(null);
      storage.setItem(SAVED_KEY, JSON.stringify(loaded.deals));
    } else {
      setError(loaded.error);
    }
    setLoading(false);
  };
  const refresh = () => {
    setLoading(true);
    void loadDeals(DEALS_URL).then(apply);
  };
  const onLoaded = useEffectEvent(apply);
  const onActive = useEffectEvent(refresh);

  // Loading starts true, so the first fetch changes no state until it answers.
  useEffect(() => {
    void loadDeals(DEALS_URL).then(onLoaded);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") onActive();
    });
    return () => sub.remove();
  }, []);

  return { deals, error, loading, now, today: todayIso(now), refresh };
}
