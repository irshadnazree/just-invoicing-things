import { findInvoiceById } from "@/features/invoice/storage";
import { useInvoiceStore } from "@/features/invoice/store";
import { findQuotationById } from "@/features/quotation/storage";
import { useQuotationStore } from "@/features/quotation/store";

import {
  assertKind,
  createInvoice,
  createQuotation,
  CURRENCIES,
  getDocument,
  getInvoiceDocument,
  getQuotationDocument,
  listDocuments,
  PAYMENT_TYPES,
  updateDocument,
} from "./documents";
import type { DocumentKind } from "./documents";
import { registerWebMcpTools } from "./webmcp";
import type { ModelContextLike, ToolInput, WebMcpTool } from "./webmcp";

export type OpenView = "edit" | "preview" | "none";

type NavigateTarget =
  | { to: "/invoice/$invoice"; params: { invoice: string } }
  | { to: "/quotation/$quotation"; params: { quotation: string } }
  | { to: "/invoice/preview" }
  | { to: "/quotation/preview" };

export type Navigate = (target: NavigateTarget) => Promise<void>;

let navigate: Navigate | null = null;

const HELP = `just invoicing things: scripting API (documents live only in this browser's localStorage, nothing is uploaded)

READ
  justInvoicingThings.list(kind?)            kind: "invoice" | "quotation"; omit for both, newest first
  justInvoicingThings.get(kind, idOrNumber)  e.g. get("invoice", "INV-2026-001"); returns totals and the full document

WRITE (returns the saved document's summary and totals)
  justInvoicingThings.createInvoice({
    invoiceTo: "Client Sdn Bhd", invoiceFrom: "My Studio", invoiceDate: "2026-12-15",
    invoiceId?: "INV-2026-007", bankAccount?: "...", reductionAmount?: 0,
    dueDate?: "2026-12-29", paymentTerms?: "Payment within 14 days",
    taxRate?: 8, taxExempt?: true,   SST-registered sellers only (needs invoiceFrom.sstNumber)
    documentType?: "credit-note" | "debit-note", originalInvoiceId?: "INV-2026-001", einvoiceId?: "...",
    items: [{ name: "Design", details: ["Landing page"], code?: "D1", quantity: 1, rate: 2500 }]
  }, { open: "none" | "edit" | "preview" })
  justInvoicingThings.createQuotation({
    projectTitle: "Website revamp", quotationFor: "Client", quotationFrom: "My Studio",
    validUntil?: "2027-01-14",
    paymentType: "One-time payment" | "Recurring payment" (no deposit),
    depositPercent: 50, hasSecondPayment: false, secondPaymentPercent: 0,
    items: [{ name: "Build", details: [], quantity: 1, rate: 8000 }],
    terms: ["Valid for 30 days"]
  }, { open })
  justInvoicingThings.update(kind, idOrNumber, patch, { open })   items/terms in a patch replace the whole list
    An invoice with status "issued" or "cancelled" rejects updates. Issuing, cancelling, replacing and
    recording payment are the user's actions in the app.
  justInvoicingThings.open(kind, idOrNumber, "edit" | "preview")

Missing numbers continue from the highest INV- / CRN- / DBN- / QUO-YYYY-NNN used this year; dates default to today.
Omitted quotation terms get one default term: the deposit is part payment, and a reasonable part may be kept if the client cancels. Pass terms: [] for none.
Every amount is in Malaysian ringgit (RM); currency is optional and only "RM" or "MYR" is accepted.
Companies may be a string or { company, address?, registrationNumber?, tin?, email?, phone? }; invoiceFrom
also takes sstNumber?. Only filled details print. A given company replaces that whole party, details included.
An exported JSON file from the editor is valid input and becomes a new draft, without the e-invoice ID
of an issued document.
Lists have no size cap and nothing is deleted to make room; if browser storage is full, the save throws.
To make a PDF, open the preview and print it (window.print(), or CDP Page.printToPDF headlessly).

WebMCP (document.modelContext, or legacy navigator.modelContext), on every page:
  list_documents, get_document (read-only), create_invoice, create_quotation, update_document, open_document
Full docs: /llms.txt`;

function requireNavigate(): Navigate {
  if (!navigate) {
    throw new Error("Navigation is not available until the app has loaded.");
  }
  return navigate;
}

function parseView(view: unknown, fallback: OpenView): OpenView {
  if (view === undefined) {
    return fallback;
  }
  if (view === "edit" || view === "preview" || view === "none") {
    return view;
  }
  throw new Error('open must be "edit", "preview" or "none".');
}

function hasUnsavedChanges<T extends { id: string; updatedAt: string }>(
  draft: T,
  stored: T | null
) {
  return (
    draft.id !== "" &&
    JSON.stringify({ ...draft, updatedAt: "" }) !==
      JSON.stringify(stored && { ...stored, updatedAt: "" })
  );
}

/** Show a saved document in the editor or the print preview. */
export async function open(kind: unknown, ref: unknown, view?: unknown) {
  const docKind = assertKind(kind);
  const target = parseView(view, "edit");
  const { id } = getDocument(docKind, ref);
  if (target === "none") {
    return { kind: docKind, id, opened: "none" as const };
  }
  const go = requireNavigate();
  if (docKind === "invoice") {
    if (target === "preview") {
      const store = useInvoiceStore.getState();
      if (
        hasUnsavedChanges(store.formData, findInvoiceById(store.formData.id))
      ) {
        store.saveInvoice();
      }
      store.loadInvoice(id);
      await go({ to: "/invoice/preview" });
    } else {
      await go({ to: "/invoice/$invoice", params: { invoice: id } });
    }
  } else if (target === "preview") {
    const store = useQuotationStore.getState();
    if (
      hasUnsavedChanges(store.formData, findQuotationById(store.formData.id))
    ) {
      store.saveQuotation();
    }
    store.loadQuotation(id);
    await go({ to: "/quotation/preview" });
  } else {
    await go({ to: "/quotation/$quotation", params: { quotation: id } });
  }
  return { kind: docKind, id, opened: target };
}

// WARNING: An editor already showing this document would autosave its stale copy over the update.
function refreshOpenEditor(kind: DocumentKind, id: string) {
  if (kind === "invoice") {
    if (useInvoiceStore.getState().formData.id === id) {
      useInvoiceStore.getState().loadInvoice(id);
    }
  } else if (useQuotationStore.getState().formData.id === id) {
    useQuotationStore.getState().loadQuotation(id);
  }
}

async function finish<T extends { id: string }>(
  kind: DocumentKind,
  result: T,
  view: OpenView
) {
  if (view !== "none") {
    await open(kind, result.id, view);
  }
  return { ...result, opened: view };
}

export function list(kind?: unknown) {
  return listDocuments(kind === undefined ? undefined : assertKind(kind));
}

export function get(kind: unknown, ref: unknown) {
  return getDocument(assertKind(kind), ref);
}

export async function addInvoice(input: unknown, options?: { open?: unknown }) {
  const view = parseView(options?.open, "none");
  const saved = createInvoice(input);
  return finish("invoice", getInvoiceDocument(saved.id), view);
}

export async function addQuotation(
  input: unknown,
  options?: { open?: unknown }
) {
  const view = parseView(options?.open, "none");
  const saved = createQuotation(input);
  return finish("quotation", getQuotationDocument(saved.id), view);
}

export async function update(
  kind: unknown,
  ref: unknown,
  patch: unknown,
  options?: { open?: unknown }
) {
  const docKind = assertKind(kind);
  const view = parseView(options?.open, "none");
  const saved = updateDocument(docKind, ref, patch);
  refreshOpenEditor(docKind, saved.id);
  return finish(docKind, getDocument(docKind, saved.id), view);
}

const COMPANY_SCHEMA = {
  oneOf: [
    { type: "string" },
    {
      type: "object",
      properties: {
        company: { type: "string" },
        address: { type: "string", description: "May span lines" },
        registrationNumber: {
          type: "string",
          description: "BRN, NRIC or passport number",
        },
        tin: { type: "string", description: "Tax identification number" },
        email: { type: "string" },
        phone: { type: "string" },
      },
      required: ["company"],
      additionalProperties: false,
    },
  ],
};

const [NAME_SCHEMA, DETAILS_OBJECT_SCHEMA] = COMPANY_SCHEMA.oneOf;

const SELLER_SCHEMA = {
  oneOf: [
    NAME_SCHEMA,
    {
      ...DETAILS_OBJECT_SCHEMA,
      properties: {
        ...DETAILS_OBJECT_SCHEMA.properties,
        sstNumber: {
          type: "string",
          description: "SST registration number, only if registered",
        },
      },
    },
  ],
};

const DATE_SCHEMA = {
  type: "string",
  pattern: String.raw`^\d{4}-\d{2}-\d{2}$`,
  description: "YYYY-MM-DD; defaults to today",
};

const CURRENCY_SCHEMA = {
  type: "string",
  enum: [...CURRENCIES, "MYR"],
  description:
    "Optional; RM (Malaysian ringgit) is the only currency, and MYR is an alias",
};

const OPEN_SCHEMA = {
  type: "string",
  enum: ["none", "edit", "preview"],
  description:
    'Show the saved document in the editor or the print preview. Default "none"',
};

const KIND_SCHEMA = { type: "string", enum: ["invoice", "quotation"] };

const REF_SCHEMA = {
  type: "string",
  description: "The document's id or its number, e.g. INV-2026-001",
};

const DETAILS_SCHEMA = {
  type: "array",
  items: { type: "string" },
  description: "Bullet lines under the item",
};

const INVOICE_PROPERTIES = {
  invoiceId: {
    type: "string",
    minLength: 1,
    description: "Invoice number; the next INV-YYYY-NNN when omitted",
  },
  invoiceDate: DATE_SCHEMA,
  dueDate: { type: "string", description: 'YYYY-MM-DD, or "" for none' },
  paymentTerms: { type: "string" },
  invoiceFrom: { ...SELLER_SCHEMA, description: "Who is billing" },
  invoiceTo: { ...COMPANY_SCHEMA, description: "The client" },
  bankAccount: { type: "string" },
  currency: CURRENCY_SCHEMA,
  reductionAmount: {
    type: "number",
    minimum: 0,
    description: "Discount taken off the subtotal",
  },
  taxRate: {
    type: ["number", "null"],
    minimum: 0,
    maximum: 100,
    description:
      "SST percent, such as 8 or 6. Needs invoiceFrom.sstNumber; null removes it. Never set unless the user says so",
  },
  taxExempt: {
    type: "boolean",
    description: 'Prints "SST: Exempt". Needs invoiceFrom.sstNumber',
  },
  documentType: {
    type: "string",
    enum: ["credit-note", "debit-note"],
    description: "Omit for an invoice",
  },
  originalInvoiceId: {
    type: "string",
    description: "Number of the invoice a credit or debit note corrects",
  },
  einvoiceId: {
    type: "string",
    description: "ID from LHDN's MyInvois. Never invent one",
  },
  items: {
    type: "array",
    items: {
      type: "object",
      properties: {
        name: { type: "string" },
        details: DETAILS_SCHEMA,
        code: { type: "string" },
        quantity: { type: "number", minimum: 0, description: "Default 1" },
        rate: { type: "number", description: "Unit price" },
      },
      required: ["name", "rate"],
      additionalProperties: false,
    },
  },
};

const QUOTATION_PROPERTIES = {
  quotationId: {
    type: "string",
    minLength: 1,
    description: "Quotation number; the next QUO-YYYY-NNN when omitted",
  },
  quotationDate: DATE_SCHEMA,
  validUntil: {
    type: "string",
    description: 'Last day of the offer, YYYY-MM-DD, or "" for none',
  },
  quotationFrom: { ...COMPANY_SCHEMA, description: "Who is quoting" },
  quotationFor: { ...COMPANY_SCHEMA, description: "The client" },
  projectTitle: { type: "string" },
  paymentType: {
    type: "string",
    enum: [...PAYMENT_TYPES],
    description: 'Default "One-time payment"',
  },
  bankAccount: { type: "string" },
  currency: CURRENCY_SCHEMA,
  depositPercent: {
    type: "number",
    minimum: 0,
    maximum: 100,
    description: "Ignored for recurring payments",
  },
  hasSecondPayment: { type: "boolean" },
  secondPaymentPercent: {
    type: "number",
    minimum: 0,
    maximum: 100,
    description: "Deposit (if any) + second payment must not exceed 100",
  },
  terms: { type: "array", items: { type: "string" } },
  items: {
    type: "array",
    items: {
      type: "object",
      properties: {
        name: { type: "string" },
        details: DETAILS_SCHEMA,
        quantity: { type: "number", minimum: 0, description: "Default 1" },
        rate: { type: "number", description: "Unit price" },
        currency: CURRENCY_SCHEMA,
      },
      required: ["name", "rate"],
      additionalProperties: false,
    },
  },
};

const STORAGE_NOTE =
  "Documents are saved only in this browser's localStorage; nothing is uploaded.";

function withoutOpen(input: ToolInput) {
  const { open: _open, ...rest } = input;
  return rest;
}

export const WEBMCP_TOOLS: ReadonlyArray<WebMcpTool> = [
  {
    name: "list_documents",
    description: `List saved invoices and quotations (newest first) with numbers, clients and totals. ${STORAGE_NOTE}`,
    inputSchema: {
      type: "object",
      properties: {
        kind: { ...KIND_SCHEMA, description: "Omit to list both" },
      },
    },
    annotations: { readOnlyHint: true },
    execute: async (input) => ({ documents: list(input?.kind) }),
  },
  {
    name: "get_document",
    description:
      "Get one saved invoice or quotation in full, with computed totals (and deposit and payment splits for quotations).",
    inputSchema: {
      type: "object",
      properties: { kind: KIND_SCHEMA, id: REF_SCHEMA },
      required: ["kind", "id"],
    },
    annotations: { readOnlyHint: true },
    execute: async (input) => get(input?.kind, input?.id),
  },
  {
    name: "create_invoice",
    description: `Create and save an invoice. Needs a client (invoiceTo) or at least one item; the number and date are generated when omitted. Returns the saved invoice with totals. ${STORAGE_NOTE}`,
    inputSchema: {
      type: "object",
      properties: { ...INVOICE_PROPERTIES, open: OPEN_SCHEMA },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
    execute: async (input) =>
      addInvoice(withoutOpen(input), { open: input?.open }),
  },
  {
    name: "create_quotation",
    description: `Create and save a quotation. Needs a projectTitle; the number and date are generated when omitted. Returns the saved quotation with totals and payment splits. ${STORAGE_NOTE}`,
    inputSchema: {
      type: "object",
      properties: { ...QUOTATION_PROPERTIES, open: OPEN_SCHEMA },
      required: ["projectTitle"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
    execute: async (input) =>
      addQuotation(withoutOpen(input), { open: input?.open }),
  },
  {
    name: "update_document",
    description:
      "Change fields of a saved invoice or quotation. `patch` takes the same fields as create_invoice or create_quotation; a given items or terms list replaces the old one. Issued and cancelled invoices can't be changed.",
    inputSchema: {
      type: "object",
      properties: {
        kind: KIND_SCHEMA,
        id: REF_SCHEMA,
        patch: { type: "object" },
        open: OPEN_SCHEMA,
      },
      required: ["kind", "id", "patch"],
    },
    annotations: { readOnlyHint: false },
    execute: async (input) =>
      update(input?.kind, input?.id, input?.patch, { open: input?.open }),
  },
  {
    name: "open_document",
    description:
      "Show a saved invoice or quotation in the editor or the print preview (print the preview to make a PDF).",
    inputSchema: {
      type: "object",
      properties: {
        kind: KIND_SCHEMA,
        id: REF_SCHEMA,
        view: { type: "string", enum: ["edit", "preview"] },
      },
      required: ["kind", "id"],
    },
    annotations: { readOnlyHint: false },
    execute: async (input) => open(input?.kind, input?.id, input?.view),
  },
];

/** Install `window.justInvoicingThings` and the WebMCP tools. Returns a cleanup for `useEffect`. */
export function installAgentApi(
  nav: Navigate,
  mc?: ModelContextLike | null
): () => void {
  navigate = nav;
  const api = {
    version: 1,
    help: HELP,
    list,
    get,
    createInvoice: addInvoice,
    createQuotation: addQuotation,
    update,
    open,
  };
  Object.defineProperty(window, "justInvoicingThings", {
    value: api,
    configurable: true,
  });
  const unregister = registerWebMcpTools(WEBMCP_TOOLS, mc);
  return () => {
    unregister();
    if (navigate === nav) {
      navigate = null;
    }
    Reflect.deleteProperty(window, "justInvoicingThings");
  };
}
