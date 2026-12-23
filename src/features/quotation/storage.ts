import { z } from "zod";

import type { QuotationFormData } from "@/features/quotation/types";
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

const STORAGE_KEY = "quotations";
const currentYear = new Date().getFullYear();
const DEFAULT_QUOTATION_ID = `QUO-${currentYear}-001`;

/** The next unused quotation number this year, such as `QUO-2026-004`. */
export function getNextQuotationId(): string {
  return getNextDisplayId(
    loadQuotationsFromStorage(),
    (quotation) => quotation.quotationId,
    DEFAULT_QUOTATION_ID
  );
}

export function generateId(formData: QuotationFormData): QuotationFormData {
  const today = new Date().toISOString().split("T")[0];

  return {
    ...formData,
    id: formData.id || generateRandomString(10),
    quotationId: formData.quotationId || getNextQuotationId(),
    quotationDate: formData.quotationDate || today,
  };
}

export function loadQuotationsFromStorage(): Array<QuotationFormData> {
  return loadFromStorage<QuotationFormData>(STORAGE_KEY);
}

export function saveQuotationsToStorage(
  quotations: Array<QuotationFormData>
): void {
  saveToStorage(STORAGE_KEY, quotations);
}

export function findQuotationById(id: string): QuotationFormData | null {
  return findItemById<QuotationFormData>(STORAGE_KEY, id);
}

export function deleteQuotationsFromStorage(ids: Array<string>): void {
  const idsToDelete = new Set(ids);
  const quotations = loadQuotationsFromStorage();
  const filteredQuotations = quotations.filter((q) => !idsToDelete.has(q.id));
  saveQuotationsToStorage(filteredQuotations);
}

export function isQuotationValid(quotationData: QuotationFormData): boolean {
  const hasQuotationId = quotationData.quotationId.trim() !== "";
  const hasProjectTitle = quotationData.projectTitle.trim() !== "";

  return hasQuotationId && hasProjectTitle;
}

const storedCompanySchema = z.looseObject({
  company: z.string(),
  address: z.string().optional(),
  registrationNumber: z.string().optional(),
  tin: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
});

const storedLineItemSchema = z.looseObject({
  name: z.string(),
  details: z.array(z.string()),
  quantity: z.number(),
  rate: z.number(),
  currency: z.string().optional(),
});

const storedQuotationSchema = z.looseObject({
  quotationId: z.string(),
  quotationDate: z.string(),
  bankAccount: z.string(),
  projectTitle: z.string(),
  paymentType: z.string(),
  quotationFrom: storedCompanySchema,
  quotationFor: storedCompanySchema,
  items: z.array(storedLineItemSchema),
  currency: z.string().optional(),
  depositPercent: z.number().optional(),
  hasSecondPayment: z.boolean().optional(),
  secondPaymentPercent: z.number().optional(),
  terms: z.array(z.string()),
  validUntil: z.string().optional(),
});

/** Loose check for a quotation read from a backup file: the fields the app reads without a fallback. */
export function isStoredQuotation(value: unknown): boolean {
  return storedQuotationSchema.safeParse(value).success;
}

/** Where quotations live, for whole-app backups. */
export const quotationBackupCollection: BackupCollection = {
  key: STORAGE_KEY,
  label: "quotations",
  isItem: isStoredQuotation,
};

export function saveQuotationToArray(
  quotationData: QuotationFormData
): boolean {
  return saveItemToArray(STORAGE_KEY, quotationData, isQuotationValid);
}
