// The web app's setup store, in localStorage, read with useSyncExternalStore (`useSetup()` in context.tsx).
// Private windows and blocked storage throw; the app still works for the session.

import { DEFAULT_SETUP, parseSetup, type Setup, SETUP_KEY } from "../phone/src/core/lib/setup";

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: Setup = DEFAULT_SETUP;

function readRaw(): string | null {
  try {
    return localStorage.getItem(SETUP_KEY);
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
    localStorage.setItem(SETUP_KEY, raw);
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
    if (e.key === SETUP_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
