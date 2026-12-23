export function loadFromStorage<T>(key: string): Array<T> {
  try {
    const stored = localStorage.getItem(key);
    // oxlint-disable-next-line typescript/no-unsafe-return -- stored by saveToStorage<T>; there is no schema to parse it against yet
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

/** Returns false when the browser refuses the write, such as when storage is full. */
export function saveToStorage<T>(key: string, items: Array<T>): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(items));
    return true;
  } catch {
    console.warn(`Failed to save ${key} to localStorage`);
    return false;
  }
}

export function findItemById<T extends { id: string }>(
  key: string,
  id: string
): T | null {
  const items = loadFromStorage<T>(key);
  return items.find((item) => item.id === id) || null;
}

let persistenceRequested = false;

/**
 * Asks the browser not to evict this site's data when disk space runs low. Best effort, once
 * per page load: some browsers ask the user, others decide on their own.
 */
export function requestPersistentStorage(): void {
  const storage = globalThis.navigator?.storage;
  if (persistenceRequested || !storage?.persist) {
    return;
  }
  persistenceRequested = true;
  void storage.persist().catch((error: unknown) => {
    console.warn("Persistent storage request failed:", error);
  });
}

/**
 * Adds or replaces items in one write, newest first, so either all are saved or none is.
 * Nothing is ever evicted to make room: records must be kept, so a full storage makes the
 * save fail instead.
 */
export function saveItemsToArray<
  T extends { id: string; createdAt?: string; updatedAt?: string },
>(
  key: string,
  changed: Array<T>,
  isValid: (itm: T) => boolean = () => true
): boolean {
  if (!changed.every(isValid)) {
    return false;
  }

  try {
    const items = loadFromStorage<T>(key);
    const now = new Date().toISOString();

    for (const item of changed) {
      const existingIndex = items.findIndex((i) => i.id === item.id);
      const itemWithTimestamps = {
        ...item,
        createdAt: item.createdAt || now,
        updatedAt: now,
      };

      if (existingIndex >= 0) {
        items[existingIndex] = itemWithTimestamps;
      } else {
        items.unshift(itemWithTimestamps);
      }
    }

    const saved = saveToStorage(key, items);
    if (saved) {
      requestPersistentStorage();
    }
    return saved;
  } catch {
    return false;
  }
}

/** Adds or replaces one item; see `saveItemsToArray`. */
export function saveItemToArray<
  T extends { id: string; createdAt?: string; updatedAt?: string },
>(key: string, item: T, isValid?: (itm: T) => boolean): boolean {
  return saveItemsToArray(key, [item], isValid);
}
