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

export const webStorageAdapter: StorageAdapter = {
  getItem(key) {
    try {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(key);
      }
      return memoryFallback.get(key) ?? null;
    } catch {
      return memoryFallback.get(key) ?? null;
    }
  },
  setItem(key, value) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
      } else {
        memoryFallback.set(key, value);
      }
    } catch {
      memoryFallback.set(key, value);
    }
  },
  removeItem(key) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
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
