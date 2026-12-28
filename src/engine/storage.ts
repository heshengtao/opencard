/**
 * Platform-agnostic persistence boundary.
 * Web defaults to localStorage; future Tauri v2 desktop/mobile builds can inject
 * an FS/Store-backed adapter without changing any engine code.
 */
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const memoryFallback = new Map<string, string>();

function getBrowserStorage(): StorageAdapter | null {
  const g = globalThis as { localStorage?: StorageAdapter };
  return g.localStorage ?? null;
}

export const webStorageAdapter: StorageAdapter = {
  getItem(key) {
    try {
      const ls = getBrowserStorage();
      if (ls) return ls.getItem(key);
      return memoryFallback.get(key) ?? null;
    } catch {
      return memoryFallback.get(key) ?? null;
    }
  },
  setItem(key, value) {
    try {
      const ls = getBrowserStorage();
      if (ls) {
        ls.setItem(key, value);
      } else {
        memoryFallback.set(key, value);
      }
    } catch {
      memoryFallback.set(key, value);
    }
  },
  removeItem(key) {
    try {
      const ls = getBrowserStorage();
      if (ls) {
        ls.removeItem(key);
      } else {
        memoryFallback.delete(key);
      }
    } catch {
      memoryFallback.delete(key);
    }
  },
};

let activeStorage: StorageAdapter = webStorageAdapter;

export function setStorageAdapter(adapter: StorageAdapter): void {
  activeStorage = adapter;
}

export function getStorageAdapter(): StorageAdapter {
  return activeStorage;
}
