/** A synchronous key-value store, as localStorage is; the phone's is storage.native.ts. */
export interface KeyValue {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  /** Every saved key, for clearing the caches. */
  keys(): string[];
}
