// The phone's setup (due date, size, brands, Costco), kept in storage.

import { useSyncExternalStore } from "react";
import { parseSetup, type Setup, SETUP_KEY } from "../core/lib/setup";
import { storage } from "../core/storage";

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: Setup = parseSetup(null);

function getSetup(): Setup {
  const raw = storage.getItem(SETUP_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseSetup(raw);
  }
  return cached;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function saveSetup(next: Setup): void {
  storage.setItem(SETUP_KEY, JSON.stringify(next));
  for (const l of listeners) l();
}

export function useSetup(): Setup {
  return useSyncExternalStore(subscribe, getSetup, getSetup);
}
