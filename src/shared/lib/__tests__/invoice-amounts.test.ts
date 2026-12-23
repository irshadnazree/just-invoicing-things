import { describe, expect, it } from "bun:test";

import { getInvoiceAmounts } from "../utils";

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
