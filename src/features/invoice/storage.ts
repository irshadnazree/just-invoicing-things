import { z } from "zod";

import type { InvoiceFormData } from "@/features/invoice/types";
import type { BackupCollection } from "@/shared/lib/backup";
import { localDateStamp } from "@/shared/lib/date-input";
import {
  generateRandomString,
  getNextDisplayId,
} from "@/shared/lib/id-helpers";
import {
  findItemById,
  loadFromStorage,
  saveItemsToArray,
  saveItemToArray,
  saveToStorage,
} from "@/shared/lib/storage-helpers";

const STORAGE_KEY = "invoices";

const NUMBER_PREFIXES = {
  "credit-note": "CRN",
  "debit-note": "DBN",
} as const;

/**
 * The next unused number this year, such as `INV-2026-004`. Credit and debit notes each have
 * their own `CRN-` and `DBN-` series.
 */
export function getNextInvoiceId(
  documentType?: InvoiceFormData["documentType"]
): string {
  return getNextDisplayId(
    loadInvoicesFromStorage(),
    (invoice) => invoice.invoiceId,
    documentType ? NUMBER_PREFIXES[documentType] : "INV"
  );
}

/** The next unused receipt number this year, such as `RCT-2026-002`. */
export function getNextReceiptNumber(): string {
  return getNextDisplayId(
    loadInvoicesFromStorage(),
    (invoice) => invoice.receipt?.number,
    "RCT"
  );
}

/** Whether an invoice other than `id` already carries this number. */
export function isInvoiceNumberTaken(invoiceId: string, id: string): boolean {
  const wanted = invoiceId.trim().toUpperCase();
  return (
    wanted !== "" &&
    loadInvoicesFromStorage().some(
      (invoice) =>
        invoice.id !== id && invoice.invoiceId.trim().toUpperCase() === wanted
    )
  );
}

export function generateId(formData: InvoiceFormData): InvoiceFormData {
  return {
    ...formData,
    id: formData.id || generateRandomString(10),
    invoiceId: formData.invoiceId || getNextInvoiceId(formData.documentType),
    invoiceDate: formData.invoiceDate || localDateStamp(),
  };
}

export function loadInvoicesFromStorage(): Array<InvoiceFormData> {
  return loadFromStorage<InvoiceFormData>(STORAGE_KEY);
}

export function saveInvoicesToStorage(invoices: Array<InvoiceFormData>): void {
  saveToStorage(STORAGE_KEY, invoices);
}

export function findInvoiceById(id: string): InvoiceFormData | null {
  return findItemById<InvoiceFormData>(STORAGE_KEY, id);
}

export function deleteInvoicesFromStorage(ids: Array<string>): void {
  const idsToDelete = new Set(ids);
  const invoices = loadInvoicesFromStorage();
  const filteredInvoices = invoices.filter(
    (invoice) => !idsToDelete.has(invoice.id)
  );
  saveInvoicesToStorage(filteredInvoices);
}

export function isInvoiceValid(invoiceData: InvoiceFormData): boolean {
  const hasInvoiceId = invoiceData.invoiceId.trim() !== "";
  // WARNING: invoiceId and invoiceDate are generated, so require something the user entered
  const hasClient = invoiceData.invoiceTo.company.trim() !== "";
  const hasItems = invoiceData.items.length > 0;
  return hasInvoiceId && (hasClient || hasItems);
}

const storedCompanySchema = z.looseObject({
  company: z.string(),
  address: z.string().optional(),
  registrationNumber: z.string().optional(),
  tin: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  sstNumber: z.string().optional(),
});

const storedLineItemSchema = z.looseObject({
  name: z.string(),
  details: z.array(z.string()),
  code: z.string().optional(),
  quantity: z.number(),
  rate: z.number(),
  currency: z.string().optional(),
});

const storedInvoiceSchema = z.looseObject({
  invoiceId: z.string(),
  invoiceDate: z.string(),
  bankAccount: z.string(),
  invoiceFrom: storedCompanySchema,
  invoiceTo: storedCompanySchema,
  items: z.array(storedLineItemSchema),
  currency: z.string().optional(),
  reductionAmount: z.number().optional(),
  taxRate: z.number().optional(),
  taxExempt: z.boolean().optional(),
  dueDate: z.string().optional(),
  paymentTerms: z.string().optional(),
  documentType: z.enum(["credit-note", "debit-note"]).optional(),
  originalInvoiceId: z.string().optional(),
  status: z.enum(["issued", "cancelled"]).optional(),
  replaces: z.string().optional(),
  replacedBy: z.string().optional(),
  receipt: z
    .looseObject({
      number: z.string(),
      date: z.string(),
      method: z.string(),
    })
    .optional(),
  einvoiceId: z.string().optional(),
});

/** Loose check for an invoice read from a backup file: the fields the app reads without a fallback. */
export function isStoredInvoice(value: unknown): boolean {
  return storedInvoiceSchema.safeParse(value).success;
}

function lockedContent(invoice: z.infer<typeof storedInvoiceSchema>): string {
  const {
    status: _status,
    replacedBy: _replacedBy,
    receipt: _receipt,
    einvoiceId: _einvoiceId,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    ...content
  } = invoice;
  return stableStringify(content);
}

function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_key, entry: unknown) =>
    entry !== null && typeof entry === "object" && !Array.isArray(entry)
      ? Object.fromEntries(
          Object.entries(entry).sort(([a], [b]) => (a < b ? -1 : 1))
        )
      : entry
  );
}

/**
 * Whether a backup's newer copy may replace the invoice here. A locked one only accepts what
 * lifecycle.ts could have done to it since: a receipt, a cancellation or an e-invoice ID.
 */
export function canReplaceInvoice(
  existing: unknown,
  incoming: unknown
): boolean {
  const here = storedInvoiceSchema.safeParse(existing);
  const next = storedInvoiceSchema.safeParse(incoming);
  if (!here.success || !next.success || !here.data.status) {
    return true;
  }
  const keepsStatus =
    next.data.status === "cancelled" || next.data.status === here.data.status;
  const keepsReceipt =
    !here.data.receipt ||
    (next.data.status === "issued" &&
      stableStringify(here.data.receipt) ===
        stableStringify(next.data.receipt));
  return (
    keepsStatus &&
    keepsReceipt &&
    lockedContent(here.data) === lockedContent(next.data)
  );
}

/** Where invoices live, for whole-app backups. */
export const invoiceBackupCollection: BackupCollection = {
  key: STORAGE_KEY,
  label: "invoices",
  isItem: isStoredInvoice,
  canReplace: canReplaceInvoice,
};

/** Saves several invoices in one write: all of them or none. */
export function saveInvoicesToArray(invoices: Array<InvoiceFormData>): boolean {
  return saveItemsToArray(STORAGE_KEY, invoices, isInvoiceValid);
}

export function saveInvoiceToArray(invoiceData: InvoiceFormData): boolean {
  return saveItemToArray(STORAGE_KEY, invoiceData, isInvoiceValid);
}
