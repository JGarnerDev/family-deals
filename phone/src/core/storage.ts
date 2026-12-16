// Where the app keeps its state between launches. The web uses localStorage,
// which is there at once; the phone (storage.native.ts) reads its store first,
// so `ready` says when `getItem` gives the saved values.

import type { KeyValue } from "./keyValue";

export type { KeyValue } from "./keyValue";

const memory = new Map<string, string>();

const inMemory: KeyValue = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => void memory.set(key, value),
  removeItem: (key) => void memory.delete(key),
  keys: () => [...memory.keys()],
};

const browser = (store: Storage): KeyValue => ({
  getItem: (key) => store.getItem(key),
  setItem: (key, value) => store.setItem(key, value),
  removeItem: (key) => store.removeItem(key),
  keys: () => Object.keys(store),
});

export const storage: KeyValue =
  typeof localStorage === "undefined" ? inMemory : browser(localStorage);

/** Resolves once the saved state can be read; null where it can be read at once. */
export const ready: Promise<void> | null = null;
