import { beforeEach, describe, expect, it } from "bun:test";

import type { QuotationFormData } from "@/features/quotation/types";

import {
  findQuotationById,
  isStoredQuotation,
  loadQuotationsFromStorage,
  quotationBackupCollection,
  saveQuotationsToStorage,
} from "../storage";
import { initialFormData, useQuotationStore } from "../store";

const year = new Date().getFullYear();

function quotation(
  overrides: Partial<QuotationFormData> = {}
): QuotationFormData {
  return {
    ...initialFormData,
    id: "abc",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    quotationId: `QUO-${year}-001`,
    quotationDate: `${year}-01-01`,
    bankAccount: "1234",
    quotationFrom: { company: "Studio" },
    quotationFor: { company: "Client" },
    projectTitle: "Website",
    paymentType: "One-time payment",
    items: [
      {
        name: "Design",
        details: ["Logo"],
        quantity: 2,
        rate: 100,
        currency: "RM",
      },
    ],
    depositPercent: 50,
    terms: ["Valid for 30 days"],
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.clear();
  useQuotationStore.getState().resetForm();
});

describe("isStoredQuotation", () => {
  it("accepts a saved quotation, extra fields and legacy USD items", () => {
    expect(isStoredQuotation(quotation())).toBe(true);
    expect(isStoredQuotation({ ...quotation(), legacyField: 1 })).toBe(true);
    expect(
      isStoredQuotation(
        quotation({
          currency: "USD",
          items: [
            {
              name: "Hosting",
              details: [],
              quantity: 1,
              rate: 20,
              currency: "USD",
            },
          ],
        })
      )
    ).toBe(true);
    expect(quotationBackupCollection.isItem(quotation())).toBe(true);
  });

  it("rejects quotations the app would crash on", () => {
    const item = quotation().items[0];
    const { paymentType: _paymentType, ...noPaymentType } = quotation();
    const { bankAccount: _bankAccount, ...noBankAccount } = quotation();
    const { details: _details, ...noDetails } = item;
    const damaged: Array<unknown> = [
      null,
      noPaymentType,
      noBankAccount,
      { ...quotation(), quotationFor: {} },
      { ...quotation(), quotationFrom: { name: "Studio" } },
      { ...quotation(), items: [null] },
      { ...quotation(), items: [noDetails] },
      { ...quotation(), items: [{ ...item, rate: "100" }] },
      { ...quotation(), items: [{ ...item, quantity: null }] },
      { ...quotation(), terms: [1] },
    ];
    for (const value of damaged) {
      expect(isStoredQuotation(value)).toBe(false);
      expect(quotationBackupCollection.isItem(value)).toBe(false);
    }
  });
});

describe("duplicateQuotation", () => {
  it("numbers the copy after the highest number in use", () => {
    saveQuotationsToStorage([
      quotation({ id: "a", quotationId: `QUO-${year}-001` }),
      quotation({ id: "b", quotationId: `QUO-${year}-004` }),
    ]);

    const copyId = useQuotationStore.getState().duplicateQuotation("a");

    expect(copyId).not.toBeNull();
    expect(findQuotationById(copyId ?? "")?.quotationId).toBe(
      `QUO-${year}-005`
    );
  });

  it("duplicates a custom-numbered quotation without throwing", () => {
    saveQuotationsToStorage([quotation({ id: "a", quotationId: "Q-ACME" })]);

    const copyId = useQuotationStore.getState().duplicateQuotation("a");

    expect(copyId).not.toBeNull();
    expect(findQuotationById(copyId ?? "")?.quotationId).toBe(
      `QUO-${year}-001`
    );
    expect(loadQuotationsFromStorage()).toHaveLength(2);
  });
});
