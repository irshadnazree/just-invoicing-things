import type { InvoiceFormData } from "@/features/invoice/types";

const TITLES = {
  "credit-note": "Credit Note",
  "debit-note": "Debit Note",
} as const;

/** What a document calls itself: "Invoice", "Credit Note" or "Debit Note". */
export function documentTitle(
  documentType: InvoiceFormData["documentType"]
): string {
  return documentType ? TITLES[documentType] : "Invoice";
}

/** The same name in sentence case, for app labels: "Credit note". */
export function documentName(
  documentType: InvoiceFormData["documentType"]
): string {
  const title = documentTitle(documentType);
  return title.charAt(0) + title.slice(1).toLowerCase();
}
