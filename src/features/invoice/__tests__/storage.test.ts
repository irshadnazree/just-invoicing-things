import { beforeEach, describe, expect, it } from "bun:test";

import type { InvoiceFormData } from "@/features/invoice/types";

import {
  findInvoiceById,
  invoiceBackupCollection,
  isStoredInvoice,
  loadInvoicesFromStorage,
  saveInvoicesToStorage,
} from "../storage";
import { initialFormData, useInvoiceStore } from "../store";

const year = new Date().getFullYear();

function invoice(overrides: Partial<InvoiceFormData> = {}): InvoiceFormData {
  return {
    ...initialFormData,
    id: "abc",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    invoiceId: `INV-${year}-001`,
    invoiceDate: `${year}-01-01`,
    bankAccount: "1234",
    invoiceFrom: { company: "Studio" },
    invoiceTo: { company: "Client" },
    items: [
      {
        name: "Design",
        details: ["Logo"],
        code: "D1",
        quantity: 2,
        rate: 100,
        currency: "RM",
      },
    ],
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.clear();
  useInvoiceStore.getState().resetForm();
});

describe("isStoredInvoice", () => {
  it("accepts a saved invoice, extra fields and legacy USD items", () => {
    expect(isStoredInvoice(invoice())).toBe(true);
    expect(isStoredInvoice({ ...invoice(), legacyField: 1 })).toBe(true);
    expect(
      isStoredInvoice(
        invoice({
          currency: "USD",
          items: [
            {
              name: "Hosting",
              details: [],
              code: "",
              quantity: 1,
              rate: 20,
              currency: "USD",
            },
          ],
        })
      )
    ).toBe(true);
    expect(invoiceBackupCollection.isItem(invoice())).toBe(true);
  });

  it("rejects invoices the app would crash on", () => {
    const item = invoice().items[0];
    const { bankAccount: _bankAccount, ...noBankAccount } = invoice();
    const { details: _details, ...noDetails } = item;
    const damaged: Array<unknown> = [
      null,
      noBankAccount,
      { ...invoice(), invoiceTo: {} },
      { ...invoice(), invoiceFrom: { name: "Studio" } },
      { ...invoice(), items: [null] },
      { ...invoice(), items: [noDetails] },
      { ...invoice(), items: [{ ...item, rate: "100" }] },
      { ...invoice(), items: [{ ...item, quantity: null }] },
      { ...invoice(), items: [{ ...item, details: [1] }] },
    ];
    for (const value of damaged) {
      expect(isStoredInvoice(value)).toBe(false);
      expect(invoiceBackupCollection.isItem(value)).toBe(false);
    }
  });
});

describe("duplicateInvoice", () => {
  it("numbers the copy after the highest number in use", () => {
    saveInvoicesToStorage([
      invoice({ id: "a", invoiceId: `INV-${year}-001` }),
      invoice({ id: "b", invoiceId: `INV-${year}-007` }),
    ]);

    const copyId = useInvoiceStore.getState().duplicateInvoice("a");

    expect(copyId).not.toBeNull();
    expect(findInvoiceById(copyId ?? "")?.invoiceId).toBe(`INV-${year}-008`);
  });

  it("duplicates a custom-numbered invoice without throwing", () => {
    saveInvoicesToStorage([invoice({ id: "a", invoiceId: "ACME-INVOICE" })]);

    const copyId = useInvoiceStore.getState().duplicateInvoice("a");

    expect(copyId).not.toBeNull();
    expect(findInvoiceById(copyId ?? "")?.invoiceId).toBe(`INV-${year}-001`);
    expect(loadInvoicesFromStorage()).toHaveLength(2);
  });

  it("returns null for a missing invoice", () => {
    expect(useInvoiceStore.getState().duplicateInvoice("missing")).toBeNull();
  });
});
