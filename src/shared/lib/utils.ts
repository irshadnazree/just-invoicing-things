import { clsx } from "clsx";
import type { ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: Array<ClassValue>) {
  return twMerge(clsx(inputs));
}

export function sanitizeFilename(str: string) {
  return str
    .replaceAll(/[^a-z0-9]/gi, "-")
    .replaceAll(/-+/g, "-")
    .replaceAll(/^-|-$/g, "")
    .toUpperCase();
}

export function formatCurrency(
  amount: number,
  currencySymbol: string,
  decimals = 2
) {
  return `${currencySymbol} ${formatDecimal(amount, decimals)}`;
}

export function formatDecimal(amount: number, decimals = 2) {
  return roundHalfUp(amount, decimals).toFixed(decimals);
}

// WARNING: 6% of 100.25 is held as 6.01499…, which `toFixed` alone rounds down; 15 digits drops that error.
function roundHalfUp(amount: number, decimals: number) {
  const scale = 10 ** decimals;
  const scaled = Number((Math.abs(amount) * scale).toPrecision(15));
  return (Math.sign(amount) * Math.round(scaled)) / scale + 0;
}

/** Rounds to cents exactly as `formatDecimal` prints them, so figures, words and API totals agree. */
export function roundToCents(amount: number) {
  return roundHalfUp(amount, 2);
}

type PricedItem = {
  quantity: number;
  rate: number;
};

function calculateItemsTotal(items: Array<PricedItem>) {
  return items.reduce((sum, item) => sum + item.quantity * item.rate, 0);
}

type TaxableInvoice = {
  items: Array<PricedItem>;
  reductionAmount?: number;
  taxRate?: number | null;
  taxExempt?: boolean;
  invoiceFrom?: { sstNumber?: string };
};

/**
 * An invoice's amounts. SST applies only when the billing party gave a registration number,
 * because an unregistered business must not show tax; it is charged on the discounted amount.
 * Every figure is in whole cents, so the printed column adds up.
 */
export function getInvoiceAmounts(invoice: TaxableInvoice) {
  const subtotal = roundToCents(calculateItemsTotal(invoice.items));
  const discount = roundToCents(invoice.reductionAmount || 0);
  const excludingTax = roundToCents(subtotal - discount);
  const registered = Boolean(invoice.invoiceFrom?.sstNumber?.trim());
  const taxExempt = registered && invoice.taxExempt === true;
  const taxRate = registered && !taxExempt ? (invoice.taxRate ?? null) : null;
  const tax =
    taxRate === null ? 0 : roundToCents((excludingTax * taxRate) / 100);
  return {
    subtotal,
    discount,
    excludingTax,
    taxRate,
    taxExempt,
    showsTax: taxExempt || taxRate !== null,
    tax,
    total: roundToCents(excludingTax + tax),
  };
}

export function calculateInvoiceTotal(invoice: TaxableInvoice) {
  return getInvoiceAmounts(invoice).total;
}

export function calculateQuotationTotal(quotation: {
  items: Array<PricedItem>;
}) {
  return calculateItemsTotal(quotation.items);
}

export function downloadFile(
  content: string | Blob,
  filename: string,
  type = "application/json"
) {
  const blob =
    typeof content === "string" ? new Blob([content], { type }) : content;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportJSON(data: unknown, filename: string) {
  const dataStr = JSON.stringify(data, null, 2);
  downloadFile(dataStr, filename, "application/json");
}

// oxlint-disable-next-line quality/no-unknown-returns -- callers own the shape of the imported JSON
export async function readJsonFile(file: File): Promise<unknown> {
  try {
    const jsonData = JSON.parse(await file.text()) as unknown;
    return jsonData;
  } catch {
    throw new Error("Failed to parse JSON file. Please check the file format.");
  }
}

export function generatePrintFilename(
  fromCompany: string,
  toCompany: string,
  documentId: string
) {
  const sanitizedFromCompany = sanitizeFilename(
    fromCompany.split(" ")[0] || ""
  );
  const sanitizedToCompany = sanitizeFilename(toCompany.split(" ")[0] || "");
  const sanitizedDocumentId = sanitizeFilename(documentId);

  return `${sanitizedDocumentId}-${sanitizedFromCompany}-${sanitizedToCompany}`;
}
