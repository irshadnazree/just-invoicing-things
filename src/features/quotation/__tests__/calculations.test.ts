import { describe, expect, it } from "bun:test";

import type { QuotationLineItem } from "@/features/quotation/types";

import {
  getDepositByCurrency,
  getFinalPaymentByCurrency,
  getSecondPaymentByCurrency,
  getTotalByCurrency,
} from "../calculations";

function item(
  currency: string,
  quantity: number,
  rate: number
): QuotationLineItem {
  return { name: "Item", details: [], currency, quantity, rate };
}

describe("getTotalByCurrency", () => {
  it("sums quantity × rate per currency", () => {
    expect(
      getTotalByCurrency([
        item("RM", 2, 100),
        item("USD", 1, 50),
        item("RM", 3, 10),
      ])
    ).toEqual({ RM: 230, USD: 50 });
  });

  it("returns an empty record for no items", () => {
    expect(getTotalByCurrency([])).toEqual({});
  });
});

describe("getDepositByCurrency", () => {
  it("takes the deposit percentage of each currency total", () => {
    expect(
      getDepositByCurrency("One-time payment", 40, { RM: 1000, USD: 250 })
    ).toEqual({ RM: 400, USD: 100 });
  });

  it("has no deposit for recurring payments", () => {
    expect(getDepositByCurrency("Recurring payment", 40, { RM: 1000 })).toEqual(
      {}
    );
  });
});

describe("getSecondPaymentByCurrency", () => {
  it("is empty without a second payment", () => {
    expect(getSecondPaymentByCurrency(false, 30, { RM: 1000 })).toEqual({});
  });

  it("takes the second-payment percentage of each total", () => {
    expect(getSecondPaymentByCurrency(true, 30, { RM: 1000 })).toEqual({
      RM: 300,
    });
  });
});

describe("getFinalPaymentByCurrency", () => {
  it("leaves the remainder after deposit and second payment", () => {
    expect(
      getFinalPaymentByCurrency(
        { RM: 1000, USD: 200 },
        { RM: 500 },
        { RM: 300, USD: 50 }
      )
    ).toEqual({ RM: 200, USD: 150 });
  });
});
