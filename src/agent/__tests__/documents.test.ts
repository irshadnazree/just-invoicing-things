import { beforeEach, describe, expect, it } from "bun:test";

import { initialFormData as initialInvoice } from "@/features/invoice/store";
import { initialFormData as initialQuotation } from "@/features/quotation/store";

import { listDocuments } from "../documents";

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
