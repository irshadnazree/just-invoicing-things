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

/**
 * Adds or replaces one item, newest first. Nothing is ever evicted to make
 * room: records must be kept, so a full storage makes the save fail instead.
 */
export function saveItemToArray<
  T extends { id: string; createdAt?: string; updatedAt?: string },
>(key: string, item: T, isValid: (itm: T) => boolean = () => true): boolean {
  if (!isValid(item)) {
    return false;
  }

  try {
    const items = loadFromStorage<T>(key);
    const existingIndex = items.findIndex((i) => i.id === item.id);

    const itemWithTimestamps = {
      ...item,
      createdAt: item.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      items[existingIndex] = itemWithTimestamps;
    } else {
      items.unshift(itemWithTimestamps);
    }

    return saveToStorage(key, items);
  } catch {
    return false;
  }
}
