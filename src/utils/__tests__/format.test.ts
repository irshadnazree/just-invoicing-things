import { describe, expect, it } from "bun:test";

import { numberToWords } from "../format";

describe("numberToWords", () => {
  it.each([
    [0, "Zero"],
    [7, "Seven"],
    [19, "Nineteen"],
    [20, "Twenty"],
    [45, "Forty Five"],
    [100, "One Hundred"],
    [101, "One Hundred One"],
    [999, "Nine Hundred Ninety Nine"],
    [1000, "One Thousand"],
    [12_345, "Twelve Thousand Three Hundred Forty Five"],
    [1_000_000, "One Million"],
    [2_500_075, "Two Million Five Hundred Thousand Seventy Five"],
  ])("spells %p as %p", (amount, words) => {
    expect(numberToWords(amount)).toBe(words);
  });

  it("drops the cents", () => {
    expect(numberToWords(1500.99)).toBe("One Thousand Five Hundred");
  });

  it("gives up past 999,999,999", () => {
    expect(numberToWords(1_000_000_000)).toBe("Number too large");
  });
});
