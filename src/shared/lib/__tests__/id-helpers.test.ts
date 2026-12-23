import { describe, expect, it } from "bun:test";

import { generateRandomString, getNextDisplayId } from "../id-helpers";

const year = new Date().getFullYear();

function byId(doc: { id: string }) {
  return doc.id;
}

describe("generateRandomString", () => {
  it("returns alphanumerics of the requested length", () => {
    const value = generateRandomString(24);
    expect(value).toHaveLength(24);
    expect(value).toMatch(/^[A-Za-z0-9]+$/);
  });
});

describe("getNextDisplayId", () => {
  const first = `INV-${year}-001`;

  it("increments the highest number this year, whatever was edited last", () => {
    const docs = [
      { id: `INV-${year}-003`, updatedAt: "2026-03-01T00:00:00.000Z" },
      { id: `INV-${year}-007`, updatedAt: "2026-01-01T00:00:00.000Z" },
      { id: `INV-${year}-005`, updatedAt: "2026-02-01T00:00:00.000Z" },
    ];
    expect(getNextDisplayId(docs, byId, "INV")).toBe(`INV-${year}-008`);
  });

  it("ignores other years and custom numbers", () => {
    const docs = [
      { id: `INV-${year - 1}-450`, updatedAt: "2026-03-01T00:00:00.000Z" },
      { id: "custom-900", updatedAt: "2026-03-01T00:00:00.000Z" },
      { id: `INV-${year}-002`, updatedAt: "2026-01-01T00:00:00.000Z" },
    ];
    expect(getNextDisplayId(docs, byId, "INV")).toBe(`INV-${year}-003`);
    expect(getNextDisplayId(docs.slice(0, 2), byId, "INV")).toBe(first);
  });

  it("starts at 001 with no documents or a blank number", () => {
    expect(getNextDisplayId([], byId, "INV")).toBe(first);
    expect(
      getNextDisplayId(
        [{ id: "  ", updatedAt: "2026-01-01T00:00:00.000Z" }],
        byId,
        "INV"
      )
    ).toBe(first);
  });

  it("leaves other prefixes to their own series", () => {
    const docs = [{ id: `INV-${year}-003` }, { id: `TAX-${year}-050` }];
    expect(getNextDisplayId(docs, byId, "INV")).toBe(`INV-${year}-004`);
    expect(getNextDisplayId(docs, byId, "QUO")).toBe(`QUO-${year}-001`);
  });

  it("counts lowercase numbers and runs on past 999", () => {
    expect(getNextDisplayId([{ id: `inv-${year}-001` }], byId, "INV")).toBe(
      `INV-${year}-002`
    );
    const docs = [{ id: `INV-${year}-001` }, { id: `INV-${year}-999` }];
    expect(getNextDisplayId(docs, byId, "INV")).toBe(`INV-${year}-1000`);
    docs.push({ id: `INV-${year}-1000` });
    expect(getNextDisplayId(docs, byId, "INV")).toBe(`INV-${year}-1001`);
  });
});
