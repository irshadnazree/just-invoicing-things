import { roundToCents } from "@/shared/lib/utils";

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function convert(n: number): string {
  if (n < 20) {
    return ONES[n];
  }
  if (n < 100) {
    return `${TENS[Math.floor(n / 10)]}${
      n % 10 !== 0 ? ` ${ONES[n % 10]}` : ""
    }`;
  }
  if (n < 1000) {
    return `${ONES[Math.floor(n / 100)]} Hundred${
      n % 100 !== 0 ? ` ${convert(n % 100)}` : ""
    }`;
  }
  if (n < 1_000_000) {
    return `${convert(Math.floor(n / 1000))} Thousand${
      n % 1000 !== 0 ? ` ${convert(n % 1000)}` : ""
    }`;
  }
  if (n < 1_000_000_000) {
    return `${convert(Math.floor(n / 1_000_000))} Million${
      n % 1_000_000 !== 0 ? ` ${convert(n % 1_000_000)}` : ""
    }`;
  }
  return "Number too large";
}

const CURRENCY_UNITS = new Map([
  ["RM", { major: "Ringgit", minor: "Sen" }],
  ["MYR", { major: "Ringgit", minor: "Sen" }],
  ["USD", { major: "Dollars", minor: "Cents" }],
]);

/**
 * Spells a whole amount in English words. With a currency it spells the cents as well and
 * reads like a cheque, e.g. "Ten Ringgit And Fifty Sen Only"; without one it drops the cents.
 * Cents are rounded the way the printed figure is (`roundToCents`), so the two always agree.
 */
export function numberToWords(amount: number, currency?: string): string {
  const totalCents = Math.round(Math.abs(roundToCents(amount)) * 100);
  const whole = currency
    ? Math.floor(totalCents / 100)
    : Math.floor(Math.abs(amount));
  if (whole >= 1_000_000_000) {
    return "Number too large";
  }
  const cents = currency ? totalCents % 100 : 0;
  const sign = amount < 0 && (whole > 0 || cents > 0) ? "Minus " : "";
  const words = `${sign}${whole === 0 ? "Zero" : convert(whole)}`;

  if (!currency) {
    return words;
  }

  const units = CURRENCY_UNITS.get(currency) ?? {
    major: currency,
    minor: "Cents",
  };
  const centsWords = cents === 0 ? "" : ` And ${convert(cents)} ${units.minor}`;
  return `${words} ${units.major}${centsWords} Only`;
}
