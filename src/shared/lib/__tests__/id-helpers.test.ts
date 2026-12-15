import { describe, expect, it } from "bun:test";

import {
  generateRandomString,
  getNextDisplayId,
  incrementCodeFlexible,
  incrementDisplayId,
} from "../id-helpers";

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

describe("incrementCodeFlexible", () => {
  it("keeps the prefix and zero padding", () => {
    expect(incrementCodeFlexible("ITEM-009")).toBe("ITEM-010");
    expect(incrementCodeFlexible("A1")).toBe("A2");
  });

  it("grows past the padding width", () => {
    expect(incrementCodeFlexible("X99")).toBe("X100");
  });

  it("throws when the code does not end in digits", () => {
    expect(() => incrementCodeFlexible("ABC")).toThrow(/end with digits/);
  });
});

describe("incrementDisplayId", () => {
  const fallback = `INV-${year}-001`;

  it("increments this year's number", () => {
    expect(incrementDisplayId(`INV-${year}-041`, fallback)).toBe(
      `INV-${year}-042`
    );
  });

  it("restarts at 001 in a new year", () => {
    expect(incrementDisplayId("QUO-2001-120", fallback)).toBe(
      `QUO-${year}-001`
    );
  });

  it("falls back for other formats and on overflow", () => {
    expect(incrementDisplayId("custom-7", fallback)).toBe(fallback);
    expect(incrementDisplayId(`INV-${year}-999`, fallback)).toBe(fallback);
  });
});

describe("getNextDisplayId", () => {
  const fallback = `INV-${year}-001`;

  it("increments the highest number this year, whatever was edited last", () => {
    const docs = [
      { id: `INV-${year}-003`, updatedAt: "2026-03-01T00:00:00.000Z" },
      { id: `INV-${year}-007`, updatedAt: "2026-01-01T00:00:00.000Z" },
      { id: `INV-${year}-005`, updatedAt: "2026-02-01T00:00:00.000Z" },
    ];
    expect(getNextDisplayId(docs, byId, fallback)).toBe(`INV-${year}-008`);
  });

  it("ignores other years and custom numbers", () => {
    const docs = [
      { id: `INV-${year - 1}-450`, updatedAt: "2026-03-01T00:00:00.000Z" },
      { id: "custom-900", updatedAt: "2026-03-01T00:00:00.000Z" },
      { id: `INV-${year}-002`, updatedAt: "2026-01-01T00:00:00.000Z" },
    ];
    expect(getNextDisplayId(docs, byId, fallback)).toBe(`INV-${year}-003`);
    expect(getNextDisplayId(docs.slice(0, 2), byId, fallback)).toBe(fallback);
  });

  it("falls back with no documents or a blank number", () => {
    expect(getNextDisplayId([], byId, fallback)).toBe(fallback);
    expect(
      getNextDisplayId(
        [{ id: "  ", updatedAt: "2026-01-01T00:00:00.000Z" }],
        byId,
        fallback
      )
    ).toBe(fallback);
  });
});
