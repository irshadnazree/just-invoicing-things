import { beforeEach, describe, expect, it } from "bun:test";

import { issueInvoice } from "@/features/invoice/lifecycle";
import { initialFormData as initialInvoice } from "@/features/invoice/store";
import { initialFormData as initialQuotation } from "@/features/quotation/store";

import {
  createInvoice,
  createQuotation,
  getInvoiceDocument,
  listDocuments,
  updateDocument,
} from "../documents";

beforeEach(() => {
  localStorage.clear();
});

describe("listDocuments", () => {
  it("lists a restored document that has no updatedAt last", () => {
    const { updatedAt: _invoiceUpdatedAt, ...invoice } = {
      ...initialInvoice,
      id: "restored",
      invoiceId: "INV-2020-001",
    };
    localStorage.setItem("invoices", JSON.stringify([invoice]));
    localStorage.setItem(
      "quotations",
      JSON.stringify([
        {
          ...initialQuotation,
          id: "recent",
          quotationId: "QUO-2026-001",
          projectTitle: "Website",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
      ])
    );

    expect(listDocuments().map((summary) => summary.id)).toEqual([
      "recent",
      "restored",
    ]);
  });
});

describe("SST", () => {
  const items = [{ name: "Design", rate: 100 }];
  const seller = { company: "Studio", sstNumber: "W10-1808-31000000" };

  it("is refused for a seller without a registration number", () => {
    for (const tax of [{ taxRate: 8 }, { taxExempt: true }]) {
      expect(() =>
        createInvoice({ invoiceFrom: "Studio", items, ...tax })
      ).toThrow("Only an SST-registered business");
    }
    expect(listDocuments()).toEqual([]);
  });

  it("is added to a registered seller's total, and can be switched off", () => {
    const { id } = createInvoice({ invoiceFrom: seller, items, taxRate: 8 });
    expect(getInvoiceDocument(id)).toMatchObject({
      totalExcludingTax: 100,
      tax: 8,
      total: 108,
    });

    updateDocument("invoice", id, { taxExempt: true });
    expect(getInvoiceDocument(id)).toMatchObject({
      taxExempt: true,
      taxRate: null,
      total: 100,
    });

    updateDocument("invoice", id, { taxRate: 6 });
    expect(getInvoiceDocument(id)).toMatchObject({
      taxExempt: false,
      total: 106,
    });

    updateDocument("invoice", id, { invoiceFrom: "Studio" });
    expect(getInvoiceDocument(id)).toMatchObject({ tax: 0, total: 100 });
  });

  it("does not come back when a registration number is added later", () => {
    const { id } = createInvoice({ invoiceFrom: seller, items, taxRate: 8 });
    updateDocument("invoice", id, { invoiceFrom: "Studio" });
    updateDocument("invoice", id, { invoiceFrom: seller });
    expect(getInvoiceDocument(id)).toMatchObject({ taxRate: null, total: 100 });
  });
});

describe("issued invoices and notes", () => {
  it("numbers a credit note in its own series and reports it as a draft", () => {
    createInvoice({ invoiceTo: "Client" });
    const note = createInvoice({
      invoiceTo: "Client",
      documentType: "credit-note",
      status: "issued",
    });

    expect(note.invoiceId).toStartWith("CRN-");
    expect(note.status).toBeUndefined();
    expect(getInvoiceDocument(note.id).status).toBe("draft");
  });

  it("drops the e-invoice id of an issued document it copies, not a given one", () => {
    const copy = createInvoice({
      invoiceTo: "Client",
      status: "issued",
      einvoiceId: "UUID-1",
    });
    const own = createInvoice({ invoiceTo: "Client", einvoiceId: "UUID-2" });

    expect(copy.einvoiceId).toBeUndefined();
    expect(own.einvoiceId).toBe("UUID-2");
  });

  it("refuses to change an issued invoice", () => {
    const invoice = createInvoice({ invoiceTo: "Client" });
    issueInvoice(invoice.id);

    expect(() =>
      updateDocument("invoice", invoice.id, { bankAccount: "1" })
    ).toThrow("is issued");
  });
});

describe("default quotation terms", () => {
  it("says what happens to a deposit unless terms are given", () => {
    const [term] = createQuotation({ projectTitle: "A" }).terms;
    expect(term).toContain("part payment");
    expect(term).toContain("keep a reasonable amount");
    expect(createQuotation({ projectTitle: "B", terms: [] }).terms).toEqual([]);
  });
});
