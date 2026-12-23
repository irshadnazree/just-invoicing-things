import { beforeEach, describe, expect, it } from "bun:test";

import type { InvoiceFormData } from "@/features/invoice/types";

import {
  cancelInvoice,
  createNote,
  issueInvoice,
  recordEinvoiceId,
  recordReceipt,
  replaceInvoice,
} from "../lifecycle";
import {
  findInvoiceById,
  getNextInvoiceId,
  saveInvoicesToStorage,
} from "../storage";
import { initialFormData, useInvoiceStore } from "../store";

const year = new Date().getFullYear();
const payment = { date: `${year}-02-01`, method: "Bank transfer" };

function draft(overrides: Partial<InvoiceFormData> = {}): InvoiceFormData {
  return {
    ...initialFormData,
    id: "abc",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    invoiceId: `INV-${year}-001`,
    invoiceDate: `${year}-01-01`,
    dueDate: `${year}-01-15`,
    invoiceFrom: { company: "Studio" },
    invoiceTo: { company: "Client" },
    items: [
      {
        name: "Design",
        details: [],
        code: "",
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
  saveInvoicesToStorage([draft()]);
});

describe("issueInvoice", () => {
  it("locks the invoice against the editor's save", () => {
    const store = useInvoiceStore.getState();
    store.loadInvoice("abc");
    expect(issueInvoice("abc")?.status).toBe("issued");

    useInvoiceStore.getState().updateField("bankAccount", "999");
    expect(useInvoiceStore.getState().saveInvoice()).toBe(false);
    expect(useInvoiceStore.getState().formData.status).toBe("issued");
    expect(useInvoiceStore.getState().formData.bankAccount).toBe("");

    expect(findInvoiceById("abc")?.status).toBe("issued");
    expect(findInvoiceById("abc")?.bankAccount).toBe("");
  });

  it("is refused while another invoice carries the same number", () => {
    saveInvoicesToStorage([draft(), draft({ id: "xyz" })]);
    expect(issueInvoice("abc")).toBeNull();
  });
});

describe("cancelling and replacing", () => {
  it("only acts on issued invoices", () => {
    expect(cancelInvoice("abc")).toBeNull();
    expect(replaceInvoice("abc")).toBeNull();
    expect(recordReceipt("abc", payment)).toBeNull();
    expect(createNote("abc", "credit-note")).toBeNull();
  });

  it("keeps the cancelled original and links the replacement to it", () => {
    issueInvoice("abc");
    const replacement = replaceInvoice("abc");

    expect(replacement?.invoiceId).toBe(`INV-${year}-002`);
    expect(replacement?.status).toBeUndefined();
    expect(replacement?.dueDate).toBeUndefined();
    expect(replacement?.replaces).toBe(`INV-${year}-001`);
    expect(findInvoiceById("abc")?.status).toBe("cancelled");
    expect(findInvoiceById("abc")?.replacedBy).toBeUndefined();

    issueInvoice(replacement?.id ?? "");
    expect(findInvoiceById("abc")?.replacedBy).toBe(`INV-${year}-002`);
  });

  it("follows the replacement's number if it changed before it was issued", () => {
    issueInvoice("abc");
    const replacement = replaceInvoice("abc");
    useInvoiceStore.getState().loadInvoice(replacement?.id ?? "");
    useInvoiceStore.getState().updateField("invoiceId", `INV-${year}-009`);
    useInvoiceStore.getState().saveInvoice();
    issueInvoice(replacement?.id ?? "");

    expect(findInvoiceById("abc")?.replacedBy).toBe(`INV-${year}-009`);
  });
});

describe("credit and debit notes", () => {
  it("numbers each in its own series, leaving invoice numbers alone", () => {
    issueInvoice("abc");

    expect(createNote("abc", "credit-note")?.invoiceId).toBe(`CRN-${year}-001`);
    expect(createNote("abc", "credit-note")?.invoiceId).toBe(`CRN-${year}-002`);
    const debit = createNote("abc", "debit-note");
    expect(debit?.invoiceId).toBe(`DBN-${year}-001`);
    expect(debit?.originalInvoiceId).toBe(`INV-${year}-001`);
    expect(getNextInvoiceId()).toBe(`INV-${year}-002`);
  });

  it("can't be raised against another note or be paid", () => {
    issueInvoice("abc");
    const note = createNote("abc", "credit-note");
    issueInvoice(note?.id ?? "");

    expect(createNote(note?.id ?? "", "debit-note")).toBeNull();
    expect(recordReceipt(note?.id ?? "", payment)).toBeNull();
  });
});

describe("receipts and e-invoice ids", () => {
  it("numbers one receipt per invoice and then refuses to cancel it", () => {
    saveInvoicesToStorage([
      draft(),
      draft({ id: "two", invoiceId: `INV-${year}-002` }),
    ]);
    issueInvoice("abc");
    issueInvoice("two");

    expect(recordReceipt("abc", payment)?.receipt?.number).toBe(
      `RCT-${year}-001`
    );
    expect(recordReceipt("abc", payment)).toBeNull();
    expect(recordReceipt("two", payment)?.receipt?.number).toBe(
      `RCT-${year}-002`
    );
    expect(cancelInvoice("abc")).toBeNull();
    expect(replaceInvoice("abc")).toBeNull();
  });

  it("adds the MyInvois id to an issued invoice", () => {
    issueInvoice("abc");
    expect(recordEinvoiceId("abc", " F9D425P6DS7D8IU ")?.einvoiceId).toBe(
      "F9D425P6DS7D8IU"
    );
    expect(recordEinvoiceId("abc", " ")?.einvoiceId).toBeUndefined();
  });
});
