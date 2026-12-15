import { afterEach, beforeEach, describe, expect, it } from "bun:test";

import {
  findItemById,
  loadFromStorage,
  saveItemToArray,
  saveToStorage,
} from "../storage-helpers";

type Doc = { id: string; name: string; createdAt?: string; updatedAt?: string };

const KEY = "test-docs";

function doc(id: string): Doc {
  return { id, name: `Doc ${id}` };
}

function circularDoc(id: string): Doc & { self?: object } {
  const item: Doc & { self?: object } = doc(id);
  item.self = item;
  return item;
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  localStorage.clear();
});

describe("loadFromStorage", () => {
  it("returns an empty list for a missing key or broken JSON", () => {
    expect(loadFromStorage<Doc>(KEY)).toEqual([]);
    localStorage.setItem(KEY, "{not json");
    expect(loadFromStorage<Doc>(KEY)).toEqual([]);
  });
});

describe("saveToStorage", () => {
  it("round-trips through localStorage", () => {
    expect(saveToStorage(KEY, [doc("a")])).toBe(true);
    expect(loadFromStorage<Doc>(KEY)).toEqual([doc("a")]);
  });

  it("returns false when the write fails", () => {
    expect(saveToStorage(KEY, [circularDoc("a")])).toBe(false);
    expect(loadFromStorage<Doc>(KEY)).toEqual([]);
  });
});

describe("saveItemToArray", () => {
  it("adds new items first and stamps createdAt and updatedAt", () => {
    saveItemToArray(KEY, doc("a"));
    saveItemToArray(KEY, doc("b"));
    const items = loadFromStorage<Doc>(KEY);
    expect(items.map((item) => item.id)).toEqual(["b", "a"]);
    expect(items[0].createdAt).toBeString();
    expect(items[0].updatedAt).toBeString();
  });

  it("updates an existing item in place and keeps its createdAt", () => {
    saveItemToArray(KEY, {
      ...doc("a"),
      createdAt: "2020-01-01T00:00:00.000Z",
    });
    saveItemToArray(KEY, doc("b"));
    const [, saved] = loadFromStorage<Doc>(KEY);
    saveItemToArray(KEY, { ...saved, name: "Renamed" });
    const items = loadFromStorage<Doc>(KEY);
    expect(items.map((item) => item.id)).toEqual(["b", "a"]);
    expect(items[1].name).toBe("Renamed");
    expect(items[1].createdAt).toBe("2020-01-01T00:00:00.000Z");
  });

  it("keeps only the 100 newest items by default", () => {
    for (let index = 1; index <= 101; index++) {
      expect(saveItemToArray(KEY, doc(String(index)))).toBe(true);
    }
    const items = loadFromStorage<Doc>(KEY);
    expect(items).toHaveLength(100);
    expect(items[0].id).toBe("101");
    expect(findItemById<Doc>(KEY, "1")).toBeNull();
    expect(findItemById<Doc>(KEY, "2")?.name).toBe("Doc 2");
  });

  it("honours a custom limit", () => {
    for (const id of ["a", "b", "c"]) {
      saveItemToArray(KEY, doc(id), () => true, 2);
    }
    expect(loadFromStorage<Doc>(KEY).map((item) => item.id)).toEqual([
      "c",
      "b",
    ]);
  });

  it("rejects invalid items without writing", () => {
    expect(saveItemToArray(KEY, doc("a"), () => false)).toBe(false);
    expect(loadFromStorage<Doc>(KEY)).toEqual([]);
  });

  it("returns false when the write fails", () => {
    saveItemToArray(KEY, doc("a"));
    expect(saveItemToArray(KEY, circularDoc("b"))).toBe(false);
    expect(loadFromStorage<Doc>(KEY).map((item) => item.id)).toEqual(["a"]);
  });
});
