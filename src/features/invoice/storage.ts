import { z } from "zod";

import type { InvoiceFormData } from "@/features/invoice/types";
import type { BackupCollection } from "@/shared/lib/backup";
import {
  generateRandomString,
  getNextDisplayId,
} from "@/shared/lib/id-helpers";
import {
  findItemById,
  loadFromStorage,
  saveItemToArray,
  saveToStorage,
} from "@/shared/lib/storage-helpers";

const STORAGE_KEY = "invoices";
const currentYear = new Date().getFullYear();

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
  const prefix = documentType ? NUMBER_PREFIXES[documentType] : "INV";
  return getNextDisplayId(
    loadInvoicesFromStorage().filter(
      (invoice) => invoice.documentType === documentType
    ),
    (invoice) => invoice.invoiceId,
    `${prefix}-${currentYear}-001`
  );
}

/** The next unused receipt number this year, such as `RCT-2026-002`. */
export function getNextReceiptNumber(): string {
  return getNextDisplayId(
    loadInvoicesFromStorage(),
    (invoice) => invoice.receipt?.number ?? "",
    `RCT-${currentYear}-001`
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
  const today = new Date().toISOString().split("T")[0];

  return {
    ...formData,
    id: formData.id || generateRandomString(10),
    invoiceId: formData.invoiceId || getNextInvoiceId(formData.documentType),
    invoiceDate: formData.invoiceDate || today,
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

/** Where invoices live, for whole-app backups. */
export const invoiceBackupCollection: BackupCollection = {
  key: STORAGE_KEY,
  label: "invoices",
  isItem: isStoredInvoice,
};

export function saveInvoiceToArray(invoiceData: InvoiceFormData): boolean {
  return saveItemToArray(STORAGE_KEY, invoiceData, isInvoiceValid);
}
