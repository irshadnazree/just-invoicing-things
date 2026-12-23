import { describe, expect, it } from "bun:test";

import { formatDecimal, getInvoiceAmounts, roundToCents } from "../utils";

const items = [{ quantity: 3, rate: 111.11 }];
const registered = { sstNumber: "W10-1808-31000000" };

describe("getInvoiceAmounts", () => {
  it("charges SST on the discounted amount, rounded to cents", () => {
    const amounts = getInvoiceAmounts({
      items,
      reductionAmount: 33.33,
      taxRate: 8,
      invoiceFrom: registered,
    });
    expect(amounts.tax).toBe(24);
    expect(amounts.total).toBe(324);
    expect(amounts.showsTax).toBe(true);
  });

  it("never shows tax without a registration number", () => {
    for (const invoiceFrom of [undefined, {}, { sstNumber: "  " }]) {
      const amounts = getInvoiceAmounts({ items, taxRate: 8, invoiceFrom });
      expect(amounts.showsTax).toBe(false);
      expect(amounts.tax).toBe(0);
      expect(amounts.taxRate).toBeNull();
    }
  });

  it("shows an exempt invoice with no tax, whatever rate is left over", () => {
    const amounts = getInvoiceAmounts({
      items,
      taxRate: 8,
      taxExempt: true,
      invoiceFrom: registered,
    });
    expect(amounts).toMatchObject({
      showsTax: true,
      taxExempt: true,
      taxRate: null,
      tax: 0,
    });
  });
});

describe("rounding", () => {
  it("rounds every half cent of 6% SST up, against exact integer arithmetic", () => {
    const wrong: Array<{ cents: number; tax: number }> = [];
    for (let cents = 1; cents <= 200_000; cents++) {
      const { tax } = getInvoiceAmounts({
        items: [{ quantity: 1, rate: cents / 100 }],
        taxRate: 6,
        invoiceFrom: registered,
      });
      const expected = Math.floor((cents * 6 + 50) / 100) / 100;
      if (tax !== expected) {
        wrong.push({ cents, tax });
      }
    }
    expect(wrong).toEqual([]);
    expect(roundToCents(6.015)).toBe(6.02);
  });

  it("prints what it rounds, for negatives and near-zero too", () => {
    expect(formatDecimal(1.005)).toBe("1.01");
    expect(formatDecimal(-1.005)).toBe("-1.01");
    expect(formatDecimal(-0.001)).toBe("0.00");
    expect(formatDecimal(1_234_567_890.125)).toBe("1234567890.13");
  });

  it("keeps the printed column adding up with sub-cent rates", () => {
    const discounted = getInvoiceAmounts({
      items: [{ quantity: 1, rate: 10.004 }],
      reductionAmount: 0.006,
      taxRate: 8,
      invoiceFrom: registered,
    });
    expect(discounted).toMatchObject({
      subtotal: 10,
      discount: 0.01,
      excludingTax: 9.99,
      tax: 0.8,
      total: 10.79,
    });
    const doubled = getInvoiceAmounts({
      items: [
        { quantity: 1, rate: 10.004 },
        { quantity: 1, rate: 10.004 },
      ],
      taxRate: 8,
      invoiceFrom: registered,
    });
    expect(doubled.total).toBe(21.61);
  });

  it("charges negative lines their share of SST and accepts a 0% rate", () => {
    const amounts = { quantity: 1, rate: -100 };
    expect(
      getInvoiceAmounts({
        items: [amounts],
        taxRate: 8,
        invoiceFrom: registered,
      })
    ).toMatchObject({ tax: -8, total: -108 });
    expect(
      getInvoiceAmounts({ items, taxRate: 0, invoiceFrom: registered })
    ).toMatchObject({ taxRate: 0, tax: 0, showsTax: true });
  });
});
