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

  it("spells a negative amount", () => {
    expect(numberToWords(-45)).toBe("Minus Forty Five");
  });
});

describe("numberToWords with a currency", () => {
  it.each([
    [
      2949.99,
      "RM",
      "Two Thousand Nine Hundred Forty Nine Ringgit And Ninety Nine Sen Only",
    ],
    [1500, "RM", "One Thousand Five Hundred Ringgit Only"],
    [1500, "MYR", "One Thousand Five Hundred Ringgit Only"],
    [0.5, "USD", "Zero Dollars And Fifty Cents Only"],
    [100.1, "USD", "One Hundred Dollars And Ten Cents Only"],
    [0, "USD", "Zero Dollars Only"],
    [19.999, "RM", "Twenty Ringgit Only"],
    [7, "SGD", "Seven SGD Only"],
    [100.175, "RM", "One Hundred Ringgit And Seventeen Sen Only"],
    [-0.001, "RM", "Zero Ringgit Only"],
    [-12.5, "RM", "Minus Twelve Ringgit And Fifty Sen Only"],
    [1_000_000_000, "RM", "Number too large"],
  ])("spells %p %s", (amount, currency, words) => {
    expect(numberToWords(amount, currency)).toBe(words);
  });
});
