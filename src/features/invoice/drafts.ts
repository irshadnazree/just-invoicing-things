import type { InvoiceFormData } from "@/features/invoice/types";
import { generateRandomString } from "@/shared/lib/id-helpers";

/**
 * A new, unsaved draft with the parties, items and amounts of `source`. Nothing that records
 * what happened to the source (issue, cancellation, receipt, e-invoice ID, due date) comes along.
 */
export function copyAsDraft(
  source: InvoiceFormData,
  overrides: Partial<InvoiceFormData> & { invoiceId: string }
): InvoiceFormData {
  const {
    status: _status,
    replaces: _replaces,
    replacedBy: _replacedBy,
    receipt: _receipt,
    einvoiceId: _einvoiceId,
    dueDate: _dueDate,
    ...content
  } = source;
  const now = new Date().toISOString();

  return {
    ...content,
    items: content.items.map((item) => ({
      ...item,
      details: [...item.details],
    })),
    id: generateRandomString(10),
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}
