import { z } from "zod";

import { dropUnregisteredTax } from "@/features/invoice/drafts";
import {
  findInvoiceById,
  generateId as generateInvoiceId,
  isInvoiceValid,
  loadInvoicesFromStorage,
  saveInvoiceToArray,
} from "@/features/invoice/storage";
import { initialFormData as initialInvoice } from "@/features/invoice/store";
import type { InvoiceFormData } from "@/features/invoice/types";
import {
  getDepositByCurrency,
  getFinalPaymentByCurrency,
  getSecondPaymentByCurrency,
  getTotalByCurrency,
} from "@/features/quotation/calculations";
import {
  findQuotationById,
  generateId as generateQuotationId,
  isQuotationValid,
  loadQuotationsFromStorage,
  saveQuotationToArray,
} from "@/features/quotation/storage";
import { initialFormData as initialQuotation } from "@/features/quotation/store";
import type { QuotationFormData } from "@/features/quotation/types";
import { getInvoiceAmounts, roundToCents } from "@/shared/lib/utils";

export type DocumentKind = "invoice" | "quotation";

export const DOCUMENT_KINDS: ReadonlyArray<DocumentKind> = [
  "invoice",
  "quotation",
];

export const CURRENCIES = ["RM"] as const;
export const PAYMENT_TYPES = ["One-time payment", "Recurring payment"] as const;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const exportedBlankAsMissing = (value: unknown) =>
  value === "" ? undefined : value;

const currency = z.preprocess(
  exportedBlankAsMissing,
  z
    .enum(["RM", "MYR"])
    .transform(() => "RM")
    .optional()
);

const companyDetails = z
  .object({
    company: z.string(),
    address: z.string().optional(),
    registrationNumber: z.string().optional(),
    tin: z.string().optional(),
    email: z.string().optional(),
    phone: z.string().optional(),
  })
  .strict();

const nameOr = <T extends z.ZodType<{ company: string }>>(details: T) =>
  z
    .union([z.string(), details])
    .transform((value) =>
      typeof value === "string" ? { company: value } : value
    );

const company = nameOr(companyDetails);
const seller = nameOr(
  companyDetails.extend({ sstNumber: z.string().optional() })
);

const date = z
  .string()
  .regex(DATE_PATTERN, "Use a YYYY-MM-DD date")
  .refine(
    (value) =>
      !Number.isNaN(Date.parse(value)) &&
      new Date(value).toISOString().slice(0, 10) === value,
    "Not a real date"
  );

const amount = z.number().finite();
const percent = z.number().finite().min(0).max(100);

const exportOnly = {
  id: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
};

const invoiceItem = z
  .object({
    name: z.string(),
    details: z.array(z.string()).default([]),
    code: z.string().default(""),
    quantity: amount.min(0).default(1),
    rate: amount,
    currency,
    amount: amount.optional(),
  })
  .strict();

const invoiceInput = z
  .object({
    ...exportOnly,
    invoiceId: z.string().trim().min(1).optional(),
    invoiceDate: date.optional(),
    dueDate: z.union([z.literal(""), date]).optional(),
    paymentTerms: z.string().optional(),
    invoiceFrom: seller.optional(),
    invoiceTo: company.optional(),
    bankAccount: z.string().optional(),
    currency,
    reductionAmount: amount.min(0).optional(),
    taxRate: percent.nullable().optional(),
    taxExempt: z.boolean().optional(),
    documentType: z.enum(["credit-note", "debit-note"]).optional(),
    originalInvoiceId: z.string().optional(),
    einvoiceId: z.string().optional(),
    status: z.string().optional(),
    replaces: z.string().optional(),
    replacedBy: z.string().optional(),
    receipt: z
      .object({ number: z.string(), date: z.string(), method: z.string() })
      .optional(),
    items: z.array(invoiceItem).optional(),
  })
  .strict();

const quotationItem = z
  .object({
    name: z.string(),
    details: z.array(z.string()).default([]),
    quantity: amount.min(0).default(1),
    rate: amount,
    currency,
    amount: amount.optional(),
  })
  .strict();

const quotationInput = z
  .object({
    ...exportOnly,
    quotationId: z.string().trim().min(1).optional(),
    quotationDate: date.optional(),
    validUntil: z.union([z.literal(""), date]).optional(),
    quotationFrom: company.optional(),
    quotationFor: company.optional(),
    projectTitle: z.string().optional(),
    paymentType: z.preprocess(
      exportedBlankAsMissing,
      z.enum(PAYMENT_TYPES).optional()
    ),
    bankAccount: z.string().optional(),
    currency,
    items: z.array(quotationItem).optional(),
    depositPercent: percent.optional(),
    hasSecondPayment: z.boolean().optional(),
    secondPaymentPercent: percent.optional(),
    terms: z.array(z.string()).optional(),
  })
  .strict();

export type InvoiceInput = z.input<typeof invoiceInput>;
export type QuotationInput = z.input<typeof quotationInput>;

function parse<T extends z.ZodType>(
  schema: T,
  input: unknown,
  label: string
): z.output<T> {
  const result = schema.safeParse(input ?? {});
  if (result.success) {
    return result.data;
  }
  const problems = result.error.issues
    .map((issue) => `${issue.path.join(".") || label}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid ${label}. ${problems}`);
}

const round = roundToCents;

function roundAll(values: Record<string, number>) {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, round(value)])
  );
}

// WARNING: Service Tax Act s.21(2) bars a business that is not registered from showing SST.
function applyTax(
  invoice: InvoiceFormData,
  { taxRate, taxExempt }: { taxRate?: number | null; taxExempt?: boolean },
  label: string
) {
  const charges = typeof taxRate === "number";
  if (charges && taxExempt) {
    throw new Error(`Invalid ${label}. Give taxRate or taxExempt, not both.`);
  }
  if ((charges || taxExempt) && !invoice.invoiceFrom.sstNumber?.trim()) {
    throw new Error(
      `Invalid ${label}. Only an SST-registered business may show SST: give invoiceFrom.sstNumber.`
    );
  }
  if (taxRate !== undefined) {
    invoice.taxRate = taxRate ?? undefined;
    invoice.taxExempt = false;
  }
  if (taxExempt !== undefined) {
    invoice.taxExempt = taxExempt;
    if (taxExempt) {
      invoice.taxRate = undefined;
    }
  }
}

function applyInvoice(
  base: InvoiceFormData,
  raw: unknown,
  label: string
): InvoiceFormData {
  const {
    id: _id,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    items,
    taxRate,
    taxExempt,
    status: exportedStatus,
    replaces: _replaces,
    replacedBy: _replacedBy,
    receipt: _receipt,
    ...fields
  } = parse(invoiceInput, raw, label);
  const next: InvoiceFormData = {
    ...base,
    ...fields,
    currency: fields.currency ?? base.currency,
  };
  // WARNING: A file exported from an issued document carries that document's own MyInvois ID
  if (exportedStatus) {
    next.einvoiceId = base.einvoiceId;
  }
  applyTax(next, { taxRate, taxExempt }, label);
  const taxed = dropUnregisteredTax(next);
  const docCurrency = next.currency || "RM";
  if (!items && !fields.currency) {
    return { ...taxed, currency: docCurrency };
  }
  const nextItems = items
    ? items.map(({ amount: _amount, ...item }) => item)
    : base.items;
  return {
    ...taxed,
    currency: docCurrency,
    items: nextItems.map((item) => ({ ...item, currency: docCurrency })),
  };
}

function applyQuotation(
  base: QuotationFormData,
  raw: unknown,
  label: string
): QuotationFormData {
  const {
    id: _id,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    items,
    ...fields
  } = parse(quotationInput, raw, label);
  const next = {
    ...base,
    ...fields,
    currency: fields.currency ?? base.currency,
    paymentType: fields.paymentType ?? base.paymentType,
  };
  const docCurrency = next.currency || "RM";
  const nextItems = items
    ? items.map(({ amount: _amount, ...item }) => ({
        ...item,
        currency: item.currency ?? docCurrency,
      }))
    : base.items.map((item) =>
        fields.currency ? { ...item, currency: docCurrency } : item
      );
  const deposit =
    next.paymentType === "Recurring payment" ? 0 : next.depositPercent;
  const second = next.hasSecondPayment ? next.secondPaymentPercent : 0;
  if (deposit + second > 100) {
    throw new Error(
      `Invalid ${label}. depositPercent + secondPaymentPercent must not exceed 100.`
    );
  }
  return { ...next, currency: docCurrency, items: nextItems };
}

export function invoiceTotals(invoice: InvoiceFormData) {
  const amounts = getInvoiceAmounts(invoice);
  return {
    currency: invoice.currency,
    subtotal: round(amounts.subtotal),
    reduction: round(amounts.discount),
    totalExcludingTax: round(amounts.excludingTax),
    taxRate: amounts.taxRate,
    taxExempt: amounts.taxExempt,
    tax: amounts.tax,
    total: round(amounts.total),
  };
}

export function quotationTotals(quotation: QuotationFormData) {
  const totals = getTotalByCurrency(quotation.items);
  const deposits = getDepositByCurrency(
    quotation.paymentType,
    quotation.depositPercent,
    totals
  );
  const secondPayments = getSecondPaymentByCurrency(
    quotation.hasSecondPayment,
    quotation.secondPaymentPercent,
    totals
  );
  return {
    totalByCurrency: roundAll(totals),
    depositByCurrency: roundAll(deposits),
    secondPaymentByCurrency: roundAll(secondPayments),
    finalPaymentByCurrency: roundAll(
      getFinalPaymentByCurrency(totals, deposits, secondPayments)
    ),
  };
}

function invoiceSummary(invoice: InvoiceFormData) {
  return {
    kind: "invoice" as const,
    id: invoice.id,
    number: invoice.invoiceId,
    documentType: invoice.documentType ?? "invoice",
    status: invoice.status ?? "draft",
    receiptNumber: invoice.receipt?.number,
    date: invoice.invoiceDate,
    from: invoice.invoiceFrom.company,
    to: invoice.invoiceTo.company,
    itemCount: invoice.items.length,
    ...invoiceTotals(invoice),
    editPath: `/invoice/${invoice.id}`,
    updatedAt: invoice.updatedAt,
  };
}

function quotationSummary(quotation: QuotationFormData) {
  return {
    kind: "quotation" as const,
    id: quotation.id,
    number: quotation.quotationId,
    date: quotation.quotationDate,
    projectTitle: quotation.projectTitle,
    paymentType: quotation.paymentType,
    from: quotation.quotationFrom.company,
    to: quotation.quotationFor.company,
    itemCount: quotation.items.length,
    totalByCurrency: roundAll(getTotalByCurrency(quotation.items)),
    editPath: `/quotation/${quotation.id}`,
    updatedAt: quotation.updatedAt,
  };
}

export type InvoiceSummary = ReturnType<typeof invoiceSummary>;
export type QuotationSummary = ReturnType<typeof quotationSummary>;
export type DocumentSummary = InvoiceSummary | QuotationSummary;

export function assertKind(kind: unknown): DocumentKind {
  if (kind === "invoice" || kind === "quotation") {
    return kind;
  }
  throw new Error('kind must be "invoice" or "quotation".');
}

/** Saved documents, most recently updated first. Omit `kind` for both. */
export function listDocuments(kind?: DocumentKind): Array<DocumentSummary> {
  const invoices =
    kind === "quotation" ? [] : loadInvoicesFromStorage().map(invoiceSummary);
  const quotations =
    kind === "invoice" ? [] : loadQuotationsFromStorage().map(quotationSummary);
  return [...invoices, ...quotations].sort((a, b) =>
    (b.updatedAt || "").localeCompare(a.updatedAt || "")
  );
}

/** Looks up by the internal `id` first, then by the document number (e.g. `INV-2026-001`). */
export function findInvoice(ref: string): InvoiceFormData | null {
  return (
    findInvoiceById(ref) ??
    loadInvoicesFromStorage().find((invoice) => invoice.invoiceId === ref) ??
    null
  );
}

/** Looks up by the internal `id` first, then by the document number (e.g. `QUO-2026-001`). */
export function findQuotation(ref: string): QuotationFormData | null {
  return (
    findQuotationById(ref) ??
    loadQuotationsFromStorage().find(
      (quotation) => quotation.quotationId === ref
    ) ??
    null
  );
}

function requireRef(ref: unknown): string {
  if (typeof ref !== "string" || !ref.trim()) {
    throw new Error("id must be a document id or number, as a string.");
  }
  return ref.trim();
}

function notFound(kind: DocumentKind, ref: string) {
  return new Error(`No ${kind} with id or number "${ref}".`);
}

/** One saved invoice with its totals. */
export function getInvoiceDocument(ref: unknown) {
  const key = requireRef(ref);
  const invoice = findInvoice(key);
  if (!invoice) {
    throw notFound("invoice", key);
  }
  return { ...invoiceSummary(invoice), document: invoice };
}

/** One saved quotation with its totals and deposit and payment splits. */
export function getQuotationDocument(ref: unknown) {
  const key = requireRef(ref);
  const quotation = findQuotation(key);
  if (!quotation) {
    throw notFound("quotation", key);
  }
  return {
    ...quotationSummary(quotation),
    ...quotationTotals(quotation),
    document: quotation,
  };
}

export function getDocument(kind: DocumentKind, ref: unknown) {
  return kind === "invoice"
    ? getInvoiceDocument(ref)
    : getQuotationDocument(ref);
}

function persistInvoice(invoice: InvoiceFormData) {
  if (!isInvoiceValid(invoice)) {
    throw new Error(
      "An invoice needs a client (invoiceTo) or at least one item."
    );
  }
  if (!saveInvoiceToArray(invoice)) {
    throw new Error("The browser refused to save the invoice (storage full?).");
  }
  const saved = findInvoiceById(invoice.id);
  if (!saved) {
    throw new Error("The invoice was not found after saving.");
  }
  return saved;
}

function persistQuotation(quotation: QuotationFormData) {
  if (!isQuotationValid(quotation)) {
    throw new Error("A quotation needs a projectTitle.");
  }
  if (!saveQuotationToArray(quotation)) {
    throw new Error(
      "The browser refused to save the quotation (storage full?)."
    );
  }
  const saved = findQuotationById(quotation.id);
  if (!saved) {
    throw new Error("The quotation was not found after saving.");
  }
  return saved;
}

/** Validate, number and save a new invoice. Missing number and date are generated like in the editor. */
export function createInvoice(input: unknown): InvoiceFormData {
  const draft = applyInvoice(
    { ...initialInvoice, id: "", invoiceId: "", invoiceDate: "" },
    input,
    "invoice"
  );
  return persistInvoice(generateInvoiceId(draft));
}

/** Validate, number and save a new quotation. Defaults to a one-time payment in RM. */
export function createQuotation(input: unknown): QuotationFormData {
  const draft = applyQuotation(
    { ...initialQuotation, paymentType: "One-time payment", currency: "RM" },
    input,
    "quotation"
  );
  return persistQuotation(generateQuotationId(draft));
}

/** Merge `patch` into a saved document. A given `items` or `terms` list replaces the old one. */
export function updateDocument(
  kind: DocumentKind,
  ref: unknown,
  patch: unknown
): InvoiceFormData | QuotationFormData {
  const key = requireRef(ref);
  if (kind === "invoice") {
    const existing = findInvoice(key);
    if (!existing) {
      throw notFound(kind, key);
    }
    if (existing.status) {
      throw new Error(
        `${existing.invoiceId} is ${existing.status} and can't be edited. Only the user can cancel, replace or correct it, in the app.`
      );
    }
    return persistInvoice(applyInvoice(existing, patch, "patch"));
  }
  const existing = findQuotation(key);
  if (!existing) {
    throw notFound(kind, key);
  }
  return persistQuotation(applyQuotation(existing, patch, "patch"));
}
