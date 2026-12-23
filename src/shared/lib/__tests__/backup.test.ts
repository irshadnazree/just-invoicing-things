import { describe, expect, it } from "bun:test";

import { z } from "zod";

import { BACKUP_VERSION, createBackup, restoreBackup } from "../backup";
import type { BackupCollection, BackupStorage } from "../backup";

const docSchema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
type Doc = z.infer<typeof docSchema>;

const isDoc = (value: unknown) => docSchema.safeParse(value).success;
const docs: BackupCollection = { key: "docs", label: "docs", isItem: isDoc };
const notes: BackupCollection = { key: "notes", label: "notes", isItem: isDoc };
const COLLECTIONS = [docs, notes];

class MemoryStorage implements BackupStorage {
  readonly quotaExceededKey: string | undefined;

  readonly items = new Map<string, string>();

  constructor(quotaExceededKey?: string) {
    this.quotaExceededKey = quotaExceededKey;
  }

  getItem(key: string) {
    return this.items.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    if (key === this.quotaExceededKey) {
      throw new Error("QuotaExceededError");
    }
    this.items.set(key, value);
  }

  removeItem(key: string) {
    this.items.delete(key);
  }

  put(key: string, docs: Array<Doc>) {
    this.items.set(key, JSON.stringify(docs));
  }

  list(key: string): Array<Doc> {
    return z.array(docSchema).parse(JSON.parse(this.getItem(key) ?? "[]"));
  }
}

function doc(id: string, created: number, updated = created): Doc {
  return {
    id,
    name: `Doc ${id}`,
    createdAt: new Date(Date.UTC(2026, 0, created)).toISOString(),
    updatedAt: new Date(Date.UTC(2026, 0, updated)).toISOString(),
  };
}

function backupOf(documents: Record<string, Array<object>>) {
  return {
    app: "just-invoicing-things" as const,
    type: "backup" as const,
    version: BACKUP_VERSION,
    exportedAt: "2026-12-15T00:00:00.000Z",
    documents,
  };
}

describe("createBackup", () => {
  it("holds every item of every collection, with no cap", () => {
    const storage = new MemoryStorage();
    const many = Array.from({ length: 150 }, (_, index) => doc(`${index}`, 1));
    storage.put(docs.key, many);
    storage.put(notes.key, [doc("n", 1)]);

    expect(
      createBackup(COLLECTIONS, new Date("2026-12-15T00:00:00Z"), storage)
    ).toEqual(backupOf({ docs: many, notes: [doc("n", 1)] }));
  });

  it("leaves out entries a restore would refuse, so the file always restores", () => {
    const source = new MemoryStorage();
    source.items.set(
      docs.key,
      JSON.stringify([doc("a", 1), { id: "broken" }, null, "text", doc("b", 2)])
    );
    const file = structuredClone(createBackup(COLLECTIONS, new Date(), source));

    expect(file.documents[docs.key]).toEqual([doc("a", 1), doc("b", 2)]);
    const target = new MemoryStorage();
    expect(restoreBackup(file, COLLECTIONS, target)).toEqual({
      added: 2,
      updated: 0,
      unchanged: 0,
      kept: 0,
    });
  });

  it("round-trips into an empty browser", () => {
    const source = new MemoryStorage();
    source.put(docs.key, [doc("b", 2), doc("a", 1)]);
    const file = structuredClone(createBackup(COLLECTIONS, new Date(), source));
    const target = new MemoryStorage();

    expect(restoreBackup(file, COLLECTIONS, target)).toEqual({
      added: 2,
      updated: 0,
      unchanged: 0,
      kept: 0,
    });
    expect(target.list(docs.key)).toEqual([doc("b", 2), doc("a", 1)]);
    expect(target.list(notes.key)).toEqual([]);
  });
});

describe("restoreBackup", () => {
  it("adds missing documents and never deletes local ones", () => {
    const storage = new MemoryStorage();
    storage.put(docs.key, [doc("local", 5)]);

    const result = restoreBackup(
      backupOf({ docs: [doc("old", 1), doc("new", 9)] }),
      COLLECTIONS,
      storage
    );

    expect(result).toEqual({ added: 2, updated: 0, unchanged: 0, kept: 0 });
    expect(storage.list(docs.key).map((item) => item.id)).toEqual([
      "new",
      "local",
      "old",
    ]);
  });

  it("keeps whichever copy was edited last", () => {
    const storage = new MemoryStorage();
    storage.put(docs.key, [
      { ...doc("a", 1, 5), name: "Local edit" },
      { ...doc("b", 1, 2), name: "Stale" },
    ]);

    const result = restoreBackup(
      backupOf({
        docs: [
          { ...doc("a", 1, 3), name: "Older backup" },
          { ...doc("b", 1, 4), name: "Newer backup" },
        ],
      }),
      COLLECTIONS,
      storage
    );

    expect(result).toEqual({ added: 0, updated: 1, unchanged: 1, kept: 0 });
    const names = new Map(
      storage.list(docs.key).map((item) => [item.id, item.name])
    );
    expect(names.get("a")).toBe("Local edit");
    expect(names.get("b")).toBe("Newer backup");
  });

  it("rejects files that are not backups, with a hint for single documents", () => {
    const storage = new MemoryStorage();
    expect(() =>
      restoreBackup({ invoiceId: "INV-1" }, COLLECTIONS, storage)
    ).toThrow(/not a backup.*Import JSON/);
    expect(() => restoreBackup([], COLLECTIONS, storage)).toThrow(
      /not a backup/
    );
  });

  it("rejects backups from a newer format version", () => {
    expect(() =>
      restoreBackup(
        { ...backupOf({}), version: BACKUP_VERSION + 1 },
        COLLECTIONS,
        new MemoryStorage()
      )
    ).toThrow(/newer version/);
  });

  it("reports a newer format even when the rest of the file changed shape", () => {
    const { documents: _documents, ...header } = backupOf({});
    expect(() =>
      restoreBackup(
        { ...header, version: BACKUP_VERSION + 1, collections: [] },
        COLLECTIONS,
        new MemoryStorage()
      )
    ).toThrow(/newer version/);
  });

  it("calls a file with a malformed version or body damaged", () => {
    const storage = new MemoryStorage();
    expect(() =>
      restoreBackup({ ...backupOf({}), version: "1" }, COLLECTIONS, storage)
    ).toThrow(/damaged/);
    const { documents: _documents, ...header } = backupOf({});
    expect(() => restoreBackup(header, COLLECTIONS, storage)).toThrow(
      /damaged/
    );
  });

  it("writes nothing when any entry is damaged", () => {
    const storage = new MemoryStorage();
    storage.put(docs.key, [doc("local", 1)]);

    expect(() =>
      restoreBackup(
        backupOf({
          docs: [doc("fine", 2)],
          notes: [doc("ok", 1), { id: "x" }],
        }),
        COLLECTIONS,
        storage
      )
    ).toThrow(/Entry 2 in the backup's notes/);
    expect(storage.list(docs.key)).toEqual([doc("local", 1)]);
    expect(storage.getItem(notes.key)).toBeNull();
  });

  it("rolls back earlier collections when a later write fails", () => {
    const storage = new MemoryStorage(notes.key);
    storage.put(docs.key, [doc("local", 1)]);

    expect(() =>
      restoreBackup(
        backupOf({ docs: [doc("new", 2)], notes: [doc("n", 1)] }),
        COLLECTIONS,
        storage
      )
    ).toThrow(/storage may be full. Nothing was changed/);
    expect(storage.list(docs.key)).toEqual([doc("local", 1)]);
    expect(storage.getItem(notes.key)).toBeNull();
  });
});
