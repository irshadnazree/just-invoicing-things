import { z } from "zod";

import { localDateStamp } from "@/shared/lib/date-input";
import { exportJSON } from "@/shared/lib/utils";

/** Format version of backup files. Bump it when the file's shape changes. */
export const BACKUP_VERSION = 1;

const BACKUP_APP = "just-invoicing-things";
const BACKUP_TYPE = "backup";

const storedItemSchema = z.looseObject({
  id: z.string().min(1),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

type StoredItem = z.infer<typeof storedItemSchema>;

const backupFileSchema = z.object({
  app: z.literal(BACKUP_APP),
  type: z.literal(BACKUP_TYPE),
  version: z.number().int().positive(),
  exportedAt: z.string(),
  documents: z.record(z.string(), z.array(z.unknown())),
});

export type BackupFile = z.infer<typeof backupFileSchema>;

/** One saved list: where it lives in storage and how to recognise its items. */
export type BackupCollection = {
  /** The storage key, also used as the list's name in the backup file */
  key: string;
  /** Plural noun for messages, such as "invoices" */
  label: string;
  isItem: (value: unknown) => boolean;
  /** Whether a more recently edited copy may replace the one here. Always, when omitted. */
  canReplace?: (existing: unknown, incoming: unknown) => boolean;
};

export type RestoreResult = {
  /** Documents that were not in this browser */
  added: number;
  /** Documents replaced because the backup's copy was edited more recently */
  updated: number;
  /** Documents already here in the same or a newer version */
  unchanged: number;
  /** Documents kept because the collection refused the backup's newer copy */
  kept: number;
};

/** The part of `localStorage` a restore uses. */
export type BackupStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function readRawList(storage: BackupStorage, key: string): Array<unknown> {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function toTime(timestamp: string | undefined): number {
  const time = timestamp ? Date.parse(timestamp) : Number.NaN;
  return Number.isNaN(time) ? 0 : time;
}

function readExportableItems(
  storage: BackupStorage,
  collection: BackupCollection
): Array<unknown> {
  return readRawList(storage, collection.key).filter(
    (item) =>
      storedItemSchema.safeParse(item).success && collection.isItem(item)
  );
}

/**
 * Every readable document in every collection, as one backup file. Entries
 * a restore would refuse are left out, so the file always restores.
 */
export function createBackup(
  collections: ReadonlyArray<BackupCollection>,
  now = new Date(),
  storage: BackupStorage = localStorage
): BackupFile {
  return {
    app: BACKUP_APP,
    type: BACKUP_TYPE,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    documents: Object.fromEntries(
      collections.map((collection) => [
        collection.key,
        readExportableItems(storage, collection),
      ])
    ),
  };
}

/** Downloads a backup of every collection and returns how many documents it holds. */
export function downloadBackup(
  collections: ReadonlyArray<BackupCollection>,
  now = new Date()
): number {
  const backup = createBackup(collections, now);
  exportJSON(
    backup,
    `just-invoicing-things-backup-${localDateStamp(now)}.json`
  );
  return Object.values(backup.documents).reduce(
    (count, items) => count + items.length,
    0
  );
}

function readBackupItems(
  backup: BackupFile,
  collection: BackupCollection
): Array<StoredItem> {
  const items = backup.documents[collection.key] ?? [];
  return items.map((item, index) => {
    const parsed = storedItemSchema.safeParse(item);
    if (!parsed.success || !collection.isItem(item)) {
      throw new Error(
        `Entry ${index + 1} in the backup's ${collection.label} is damaged or not from this app.`
      );
    }
    return parsed.data;
  });
}

function mergeItems(
  current: Array<unknown>,
  incoming: Array<StoredItem>,
  canReplace: BackupCollection["canReplace"],
  result: RestoreResult
): Array<unknown> {
  const byId = new Map<string, StoredItem>();
  const unreadable: Array<unknown> = [];
  for (const item of current) {
    const parsed = storedItemSchema.safeParse(item);
    if (parsed.success) {
      byId.set(parsed.data.id, parsed.data);
    } else {
      unreadable.push(item);
    }
  }

  for (const item of incoming) {
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
      result.added++;
    } else if (toTime(item.updatedAt) <= toTime(existing.updatedAt)) {
      result.unchanged++;
    } else if (canReplace && !canReplace(existing, item)) {
      result.kept++;
    } else {
      byId.set(item.id, item);
      result.updated++;
    }
  }

  const merged = [...byId.values()].sort(
    (a, b) => toTime(b.createdAt) - toTime(a.createdAt)
  );
  return [...merged, ...unreadable];
}

/**
 * Merges a backup into storage. Nothing is deleted: documents missing here
 * are added, and a document already here is replaced only when the backup's
 * copy was edited more recently and its collection allows it. Either every collection is written or none
 * is. Throws an Error with a message fit to show the user.
 */
export function restoreBackup(
  data: unknown,
  collections: ReadonlyArray<BackupCollection>,
  storage: BackupStorage = localStorage
): RestoreResult {
  const header = z
    .object({ app: z.literal(BACKUP_APP), type: z.literal(BACKUP_TYPE) })
    .safeParse(data);
  if (!header.success) {
    throw new Error(
      "This file is not a backup from this app. To load a single document, use Import JSON in the editor."
    );
  }
  const damaged = "This backup file is damaged and can't be restored.";
  const version = z
    .object({ version: z.number().int().positive() })
    .safeParse(data);
  if (!version.success) {
    throw new Error(damaged);
  }
  // WARNING: Check the version first: a newer format may change the rest of the file's shape
  if (version.data.version > BACKUP_VERSION) {
    throw new Error(
      "This backup was made by a newer version of the app. Reload the page and try again."
    );
  }
  const parsed = backupFileSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(damaged);
  }

  const incoming = collections.map((collection) =>
    readBackupItems(parsed.data, collection)
  );

  const result: RestoreResult = {
    added: 0,
    updated: 0,
    unchanged: 0,
    kept: 0,
  };
  const writes = collections.map((collection, index) => ({
    key: collection.key,
    previous: storage.getItem(collection.key),
    next: JSON.stringify(
      mergeItems(
        readRawList(storage, collection.key),
        incoming[index],
        collection.canReplace,
        result
      )
    ),
  }));

  const written: typeof writes = [];
  try {
    for (const write of writes) {
      storage.setItem(write.key, write.next);
      written.push(write);
    }
  } catch (error) {
    for (const write of written) {
      if (write.previous === null) {
        storage.removeItem(write.key);
      } else {
        storage.setItem(write.key, write.previous);
      }
    }
    throw new Error(
      "The browser refused to save the backup. Its storage may be full. Nothing was changed.",
      { cause: error }
    );
  }

  return result;
}
