import { copyAsDraft } from "@/features/invoice/drafts";
import {
  findInvoiceById,
  getNextInvoiceId,
  getNextReceiptNumber,
  isInvoiceNumberTaken,
  loadInvoicesFromStorage,
  saveInvoicesToArray,
} from "@/features/invoice/storage";
import type { InvoiceFormData, InvoiceReceipt } from "@/features/invoice/types";
import { localDateStamp } from "@/shared/lib/date-input";

function save(
  invoice: InvoiceFormData,
  ...others: Array<InvoiceFormData>
): InvoiceFormData | null {
  return saveInvoicesToArray([invoice, ...others])
    ? findInvoiceById(invoice.id)
    : null;
}

function findIssued(id: string): InvoiceFormData | null {
  const invoice = findInvoiceById(id);
  return invoice?.status === "issued" ? invoice : null;
}

/**
 * Locks a saved draft. Refused while another document carries the same number. Once a document
 * has left draft it only changes through this module; each function returns null when the change
 * isn't allowed or wasn't saved.
 */
export function issueInvoice(id: string): InvoiceFormData | null {
  const invoice = findInvoiceById(id);
  if (
    !invoice ||
    invoice.status ||
    isInvoiceNumberTaken(invoice.invoiceId, id)
  ) {
    return null;
  }
  const issued: InvoiceFormData = { ...invoice, status: "issued" };
  const original = loadInvoicesFromStorage().find(
    (other) =>
      other.status === "cancelled" && other.invoiceId === invoice.replaces
  );
  return original
    ? save(issued, { ...original, replacedBy: issued.invoiceId })
    : save(issued);
}

/** Voids an issued document. Refused once a receipt records payment for it. */
export function cancelInvoice(id: string): InvoiceFormData | null {
  const invoice = findIssued(id);
  if (!invoice || invoice.receipt) {
    return null;
  }
  return save({ ...invoice, status: "cancelled" });
}

/**
 * Cancels an issued document and returns a new draft that replaces it. The original names its
 * replacement only once that is issued, because until then the draft can be renumbered or deleted.
 */
export function replaceInvoice(id: string): InvoiceFormData | null {
  const invoice = findIssued(id);
  if (!invoice || invoice.receipt) {
    return null;
  }
  return save(
    copyAsDraft(invoice, {
      invoiceId: getNextInvoiceId(invoice.documentType),
      invoiceDate: localDateStamp(),
      replaces: invoice.invoiceId,
    }),
    { ...invoice, status: "cancelled" }
  );
}

/** A draft credit or debit note against an issued invoice, starting from its items. */
export function createNote(
  id: string,
  documentType: NonNullable<InvoiceFormData["documentType"]>
): InvoiceFormData | null {
  const invoice = findIssued(id);
  if (!invoice || invoice.documentType) {
    return null;
  }
  return save(
    copyAsDraft(invoice, {
      documentType,
      originalInvoiceId: invoice.invoiceId,
      invoiceId: getNextInvoiceId(documentType),
      invoiceDate: localDateStamp(),
      paymentTerms:
        documentType === "credit-note" ? undefined : invoice.paymentTerms,
    })
  );
}

/** Records payment of an issued invoice and numbers its receipt. One receipt per invoice. */
export function recordReceipt(
  id: string,
  payment: Omit<InvoiceReceipt, "number">
): InvoiceFormData | null {
  const invoice = findIssued(id);
  if (!invoice || invoice.documentType || invoice.receipt) {
    return null;
  }
  return save({
    ...invoice,
    receipt: { ...payment, number: getNextReceiptNumber() },
  });
}

/** MyInvois returns its ID after submission, so it can be added to an issued document. */
export function recordEinvoiceId(
  id: string,
  einvoiceId: string
): InvoiceFormData | null {
  const invoice = findIssued(id);
  if (!invoice) {
    return null;
  }
  return save({ ...invoice, einvoiceId: einvoiceId.trim() || undefined });
}
