import { beforeEach, describe, expect, it } from "bun:test";

import { useInvoiceStore } from "@/features/invoice/store";

import {
  addInvoice,
  addQuotation,
  installAgentApi,
  list,
  open,
  update,
  WEBMCP_TOOLS,
} from "../agent-api";
import type { Navigate } from "../agent-api";
import { getDocument } from "../documents";
import type { ModelContextLike, WebMcpTool } from "../webmcp";

const year = new Date().getFullYear();

function tool(name: string): WebMcpTool {
  const found = WEBMCP_TOOLS.find((t) => t.name === name);
  if (!found) {
    throw new Error(`Missing tool ${name}`);
  }
  return found;
}

async function rejectionOf(promise: Promise<object>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error("Expected the promise to reject.");
}

beforeEach(() => {
  localStorage.clear();
  useInvoiceStore.getState().resetForm();
});

describe("createInvoice", () => {
  it("numbers, dates and saves a new invoice with totals", async () => {
    const result = await addInvoice({
      invoiceTo: "Client Sdn Bhd",
      invoiceFrom: { company: "Studio" },
      reductionAmount: 100,
      items: [
        { name: "Design", rate: 1500, quantity: 2 },
        { name: "Hosting", rate: 49.995, details: ["12 months"] },
      ],
    });
    expect(result.number).toBe(`INV-${year}-001`);
    expect(result.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(result.to).toBe("Client Sdn Bhd");
    expect(result.currency).toBe("RM");
    expect(result.subtotal).toBe(3049.99);
    expect(result.total).toBe(2949.99);
    expect(result.opened).toBe("none");
    expect(result.document.items[1]).toEqual({
      name: "Hosting",
      rate: 49.995,
      quantity: 1,
      code: "",
      details: ["12 months"],
      currency: "RM",
    });

    const second = await addInvoice({ invoiceTo: "Another", currency: "MYR" });
    expect(second.number).toBe(`INV-${year}-002`);
    expect(second.currency).toBe("RM");
    expect(list("invoice")).toHaveLength(2);
  });

  it("accepts an exported invoice and ignores its id and amounts", async () => {
    const result = await addInvoice({
      id: "old-id",
      createdAt: "2020-01-01T00:00:00.000Z",
      invoiceId: "INV-2020-050",
      invoiceDate: "2020-02-03",
      invoiceTo: { company: "Client" },
      currency: "MYR",
      items: [
        { name: "Work", rate: 10, quantity: 3, amount: 30, currency: "RM" },
      ],
    });
    expect(result.id).not.toBe("old-id");
    expect(result.number).toBe("INV-2020-050");
    expect(result.document.currency).toBe("RM");
    expect(result.document.items[0].currency).toBe("RM");
  });

  it("rejects invalid or empty input without saving", async () => {
    expect(await rejectionOf(addInvoice({}))).toMatch(
      /client \(invoiceTo\) or at least one item/
    );
    expect(
      await rejectionOf(addInvoice({ invoiceTo: "A", currency: "USD" }))
    ).toMatch(/currency/);
    expect(
      await rejectionOf(
        addQuotation({
          projectTitle: "X",
          items: [{ name: "Build", rate: 1, currency: "USD" }],
        })
      )
    ).toMatch(/items\.0\.currency/);
    expect(
      await rejectionOf(
        addInvoice({ invoiceTo: "A", invoiceDate: "15/12/2026" })
      )
    ).toMatch(/YYYY-MM-DD/);
    expect(
      await rejectionOf(addInvoice({ invoiceTo: "A", clientName: "typo" }))
    ).toMatch(/clientName|Unrecognized/);
    expect(await rejectionOf(addInvoice({ items: [{ name: "x" }] }))).toMatch(
      /items\.0\.rate/
    );
    expect(list()).toHaveLength(0);
  });

  it("checks the open option before saving", async () => {
    expect(
      await rejectionOf(addInvoice({ invoiceTo: "A" }, { open: "print" }))
    ).toMatch(/open must be/);
    expect(list()).toHaveLength(0);
  });
});

describe("createQuotation", () => {
  it("defaults to a one-time payment and splits the payments in RM", async () => {
    const result = await addQuotation({
      projectTitle: "Website",
      quotationFor: "Client",
      depositPercent: 50,
      hasSecondPayment: true,
      secondPaymentPercent: 30,
      items: [
        { name: "Build", rate: 1000 },
        { name: "Local support", rate: 500, currency: "RM" },
      ],
      terms: ["Valid 30 days"],
    });
    expect(result.number).toBe(`QUO-${year}-001`);
    expect(result.paymentType).toBe("One-time payment");
    expect(result.totalByCurrency).toEqual({ RM: 1500 });
    const full = getDocument("quotation", result.id);
    expect("depositByCurrency" in full && full.depositByCurrency).toEqual({
      RM: 750,
    });
    expect(
      "finalPaymentByCurrency" in full && full.finalPaymentByCurrency
    ).toEqual({ RM: 300 });
  });

  it("requires a project title and payments within 100%", async () => {
    expect(await rejectionOf(addQuotation({ quotationFor: "Client" }))).toMatch(
      /projectTitle/
    );
    expect(
      await rejectionOf(
        addQuotation({
          projectTitle: "X",
          depositPercent: 80,
          hasSecondPayment: true,
          secondPaymentPercent: 30,
        })
      )
    ).toMatch(/must not exceed 100/);
  });

  it("leaves the unused deposit out of the 100% check for recurring payments", async () => {
    const result = await addQuotation({
      projectTitle: "Retainer",
      paymentType: "Recurring payment",
      depositPercent: 80,
      hasSecondPayment: true,
      secondPaymentPercent: 50,
    });
    expect(result.document.secondPaymentPercent).toBe(50);
  });

  it("reads blank choices from an exported editor file as unset", async () => {
    const result = await addQuotation({
      projectTitle: "Exported",
      currency: "",
      paymentType: "",
    });
    expect(result.document.currency).toBe("RM");
    expect(result.document.paymentType).toBe("One-time payment");
  });

  it("rejects dates that roll over into the next month", async () => {
    expect(
      await rejectionOf(
        addQuotation({ projectTitle: "X", quotationDate: "2026-02-30" })
      )
    ).toMatch(/Not a real date/);
  });
});

describe("update and lookup", () => {
  it("finds documents by number and merges a patch", async () => {
    const created = await addInvoice({
      invoiceTo: "Client",
      items: [{ name: "A", rate: 10 }],
    });
    const updated = await update("invoice", created.number, {
      invoiceTo: "Renamed",
    });
    expect(updated.id).toBe(created.id);
    expect(updated.to).toBe("Renamed");
    expect(updated.document.items).toEqual([
      {
        name: "A",
        rate: 10,
        quantity: 1,
        code: "",
        details: [],
        currency: "RM",
      },
    ]);
    expect(updated.document.createdAt).toBe(created.document.createdAt);
  });

  it("keeps a stored item currency (older USD documents) when a patch touches neither items nor currency", async () => {
    const created = await addInvoice({
      invoiceTo: "Client",
      items: [{ name: "A", rate: 10 }],
    });
    useInvoiceStore.getState().loadInvoice(created.id);
    useInvoiceStore.getState().updateItem(0, "currency", "USD");
    useInvoiceStore.getState().saveInvoice();

    const updated = await update("invoice", created.id, { bankAccount: "1" });
    expect(updated.document.items[0].currency).toBe("USD");
  });

  it("never reuses a number after an older document is edited", async () => {
    const first = await addInvoice({ invoiceTo: "A" });
    await addInvoice({ invoiceTo: "B" });
    await update("invoice", first.number, { bankAccount: "x" });
    const third = await addInvoice({ invoiceTo: "C" });
    expect(third.number).toBe(`INV-${year}-003`);
  });

  it("refreshes an editor that has the document open", async () => {
    const created = await addInvoice({ invoiceTo: "Client" });
    useInvoiceStore.getState().loadInvoice(created.id);
    await update("invoice", created.id, { invoiceTo: "Changed" });
    expect(useInvoiceStore.getState().formData.invoiceTo.company).toBe(
      "Changed"
    );
  });

  it("reports unknown documents and kinds", async () => {
    expect(await rejectionOf(update("invoice", "INV-1999-001", {}))).toMatch(
      /No invoice/
    );
    expect(() => list("receipt")).toThrow(/kind must be/);
  });
});

describe("open and installAgentApi", () => {
  it("navigates to the editor or loads the preview", async () => {
    const visits: Array<unknown> = [];
    const navigate: Navigate = async (target) => {
      visits.push(target);
    };
    const created = await addInvoice({ invoiceTo: "Client" });
    const cleanup = installAgentApi(navigate, null);
    try {
      expect(window).toHaveProperty("justInvoicingThings");
      await open("invoice", created.number, "edit");
      await open("invoice", created.id, "preview");
      expect(useInvoiceStore.getState().formData.id).toBe(created.id);
      expect(visits).toEqual([
        { to: "/invoice/$invoice", params: { invoice: created.id } },
        { to: "/invoice/preview" },
      ]);
      expect(await rejectionOf(open("invoice", created.id, "print"))).toMatch(
        /open must be/
      );
    } finally {
      cleanup();
    }
    expect(window).not.toHaveProperty("justInvoicingThings");
    expect(await rejectionOf(open("invoice", created.id, "edit"))).toMatch(
      /Navigation is not available/
    );
  });

  it("registers every tool and marks the read-only ones", () => {
    const names: Array<string> = [];
    const mc: ModelContextLike = {
      registerTool(t) {
        names.push(`${t.name}:${t.annotations?.readOnlyHint}`);
      },
    };
    installAgentApi(async () => {}, mc)();
    expect(names).toEqual([
      "list_documents:true",
      "get_document:true",
      "create_invoice:false",
      "create_quotation:false",
      "update_document:false",
      "open_document:false",
    ]);
  });

  it("runs tools end to end with JSON input", async () => {
    const created = await tool("create_quotation").execute({
      projectTitle: "App",
      items: [{ name: "Build", rate: 100 }],
      open: "none",
    });
    expect(created).toMatchObject({ kind: "quotation", projectTitle: "App" });
    expect(await tool("list_documents").execute({})).toMatchObject({
      documents: [{ kind: "quotation", projectTitle: "App" }],
    });
    expect(
      await tool("get_document").execute({
        kind: "quotation",
        id: `QUO-${year}-001`,
      })
    ).toMatchObject({ totalByCurrency: { RM: 100 } });
  });
});
