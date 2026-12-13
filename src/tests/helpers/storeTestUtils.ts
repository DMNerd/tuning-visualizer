export class MemoryStorage implements Storage {
  map = new Map<string, string>();
  setItemCounts = new Map<string, number>();

  get length() {
    return this.map.size;
  }

  key(index: number) {
    return [...this.map.keys()][index] ?? null;
  }

  getItem(key: string) {
    return this.map.has(key) ? (this.map.get(key) ?? null) : null;
  }

  setItem(key: string, value: unknown) {
    this.map.set(key, String(value));
    this.setItemCounts.set(key, (this.setItemCounts.get(key) || 0) + 1);
  }

  removeItem(key: string) {
    this.map.delete(key);
  }

  clear() {
    this.map.clear();
    this.setItemCounts.clear();
  }

  getSetItemCount(key: string) {
    return this.setItemCounts.get(key) || 0;
  }
}

export interface RehydratableStore {
  persist: { rehydrate: () => Promise<void> | void };
}

// Re-imports an aliased module (e.g. "@features/...") with a cache-busting
// query so each test gets fresh module-level store state. Pass the module
// type (`typeof import("...")`) to get a typed result.
export function importFresh<Module>(specifier: string): Promise<Module> {
  const cacheKey = `${Date.now()}-${Math.random()}`;
  return import(`${specifier}?t=${cacheKey}`) as Promise<Module>;
}

// Fresh-imports a persisted store module, rehydrates the named store export
// from storage, and returns it.
export async function rehydrateFresh<Store extends RehydratableStore>(
  specifier: string,
  exportName: string,
): Promise<Store> {
  const store = (await importFresh<Record<string, Store>>(specifier))[
    exportName
  ];
  await store.persist.rehydrate();
  return store;
}
