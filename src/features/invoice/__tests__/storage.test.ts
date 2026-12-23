import { beforeEach, describe, expect, it } from "bun:test";

import type { InvoiceFormData } from "@/features/invoice/types";
import { createBackup, restoreBackup } from "@/shared/lib/backup";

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

const later = "2026-01-03T00:00:00.000Z";
const receipt = {
  number: `RCT-${year}-001`,
  date: "2026-01-02",
  method: "Cash",
};

function restore(here: InvoiceFormData, incoming: InvoiceFormData) {
  saveInvoicesToStorage([incoming]);
  const file = createBackup([invoiceBackupCollection]);
  saveInvoicesToStorage([here]);
  const result = restoreBackup(file, [invoiceBackupCollection]);
  return { result, stored: findInvoiceById("abc") };
}

describe("restoring over a locked invoice", () => {
  it("keeps it when the newer copy is a draft, has other content or lost its receipt", () => {
    const paid = invoice({ status: "issued", receipt });
    const newer: Array<InvoiceFormData> = [
      invoice({ updatedAt: later }),
      invoice({ updatedAt: later, status: "issued" }),
      invoice({ updatedAt: later, status: "cancelled" }),
      invoice({
        updatedAt: later,
        status: "issued",
        receipt,
        bankAccount: "9",
      }),
    ];
    for (const incoming of newer) {
      const { result, stored } = restore(paid, incoming);
      expect(result).toMatchObject({ updated: 0, kept: 1 });
      expect(stored).toEqual(paid);
    }
    const cancelled = invoice({ status: "cancelled" });
    const reopened = invoice({ updatedAt: later, status: "issued" });
    expect(restore(cancelled, reopened).stored?.status).toBe("cancelled");
  });

  it("accepts a receipt, cancellation or e-invoice id added since", () => {
    const issued = invoice({ status: "issued" });
    const newer: Array<InvoiceFormData> = [
      invoice({ updatedAt: later, status: "issued", receipt }),
      invoice({ updatedAt: later, status: "cancelled" }),
      invoice({ updatedAt: later, status: "issued", einvoiceId: "UUID" }),
    ];
    for (const incoming of newer) {
      const { result, stored } = restore(issued, incoming);
      expect(result).toMatchObject({ updated: 1, kept: 0 });
      expect(stored).toEqual(incoming);
    }
  });

  it("still updates drafts, and round-trips every new field", () => {
    const full = invoice({
      updatedAt: later,
      status: "issued",
      receipt,
      taxRate: 6,
      dueDate: "2026-02-01",
      paymentTerms: "14 days",
      invoiceFrom: { company: "Studio", sstNumber: "W10", address: "1 Road" },
    });
    expect(restore(invoice(), full).stored).toEqual(full);
  });
});

describe("importJSON", () => {
  it("starts a clean draft whatever was open and whatever the file records", () => {
    useInvoiceStore.setState({
      formData: invoice({
        invoiceFrom: { company: "Studio", sstNumber: "W10" },
        taxRate: 8,
        dueDate: "2026-02-01",
      }),
    });
    useInvoiceStore.getState().importJSON({
      ...invoice({
        status: "issued",
        einvoiceId: "UUID",
        replaces: "INV-1",
        receipt: { number: "RCT-1", date: "2026-01-02", method: "Cash" },
      }),
    });

    const { formData } = useInvoiceStore.getState();
    expect(formData.id).not.toBe("abc");
    for (const field of [
      "status",
      "einvoiceId",
      "replaces",
      "receipt",
      "taxRate",
      "dueDate",
    ] as const) {
      expect(formData[field]).toBeUndefined();
    }
  });
});

describe("SST choice", () => {
  it("is dropped with the seller's SST number, so it can't come back by itself", () => {
    useInvoiceStore.setState({
      formData: invoice({
        invoiceFrom: { company: "Studio", sstNumber: "W10" },
        taxRate: 8,
      }),
    });
    const { updateNestedField } = useInvoiceStore.getState();
    updateNestedField("invoiceFrom", "company", "Studio 2");
    expect(useInvoiceStore.getState().formData.taxRate).toBe(8);
    updateNestedField("invoiceFrom", "sstNumber", "");
    updateNestedField("invoiceFrom", "sstNumber", "W10");
    expect(useInvoiceStore.getState().formData.taxRate).toBeUndefined();
  });
});
