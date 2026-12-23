import { describe, expect, it } from "bun:test";

import { localDateStamp } from "../date-input";

describe("localDateStamp", () => {
  it("uses the local calendar day, not the UTC one", () => {
    expect(localDateStamp(new Date(2027, 0, 1, 0, 30))).toBe("2027-01-01");
    expect(localDateStamp(new Date(2026, 11, 31, 23, 30))).toBe("2026-12-31");
  });
});
