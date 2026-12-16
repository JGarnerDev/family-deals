// The phone's storage: every "family-deals." key in AsyncStorage, read into
// memory at launch, so `getItem` stays synchronous like the web's localStorage;
// writes go to memory at once and to disk behind it.

import AsyncStorage from "@react-native-async-storage/async-storage";
import type { KeyValue } from "./keyValue";

const PREFIX = "family-deals.";

const memory = new Map<string, string>();

function warn(key: string): (e: unknown) => void {
  return (e) => console.warn(`could not save ${key}`, e);
}

export const storage: KeyValue = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => {
    if (memory.get(key) === value) return;
    memory.set(key, value);
    void AsyncStorage.setItem(key, value).catch(warn(key));
  },
  removeItem: (key) => {
    if (!memory.delete(key)) return;
    void AsyncStorage.removeItem(key).catch(warn(key));
  },
  keys: () => [...memory.keys()],
};

async function preload(): Promise<void> {
  const saved = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
  const pairs = await AsyncStorage.multiGet(saved);
  for (const [key, value] of pairs) if (value != null) memory.set(key, value);
}

export const ready: Promise<void> | null = preload();
