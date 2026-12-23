import type { CompanyInfo } from "@/shared/lib/types";

export type InvoiceLineItem = {
  name: string;
  details: Array<string>;
  code: string;
  quantity: number;
  rate: number;
  currency: string;
};

/** Proof of payment issued against an invoice */
export type InvoiceReceipt = {
  number: string;
  /** `YYYY-MM-DD` */
  date: string;
  method: string;
};

export type InvoiceListItem = {
  id: string;
  invoiceId: string;
  invoiceFor: string;
  invoiceDate: string;
  total: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
  documentType?: InvoiceFormData["documentType"];
  status?: InvoiceFormData["status"];
};

export type InvoiceFormData = {
  id: string;
  createdAt: string;
  updatedAt: string;
  invoiceId: string;
  invoiceDate: string;
  /** `YYYY-MM-DD`, or empty when the invoice has none */
  dueDate?: string;
  paymentTerms?: string;
  bankAccount: string;
  invoiceFrom: CompanyInfo;
  invoiceTo: CompanyInfo;
  items: Array<InvoiceLineItem>;
  currency: string;
  /** The discount taken off the subtotal */
  reductionAmount: number;
  /** SST rate in percent, set only by the user; ignored unless the seller is SST-registered */
  taxRate?: number;
  /** Prints "SST: Exempt" in place of a rate */
  taxExempt?: boolean;
  /** Absent for an ordinary invoice */
  documentType?: "credit-note" | "debit-note";
  /** Number of the invoice a credit or debit note corrects */
  originalInvoiceId?: string;
  /** Absent while a draft. Issued and cancelled documents can't be edited. */
  status?: "issued" | "cancelled";
  /** Number of the cancelled invoice this one replaces */
  replaces?: string;
  /** Number of the invoice that replaced this cancelled one */
  replacedBy?: string;
  receipt?: InvoiceReceipt;
  /** The ID LHDN's MyInvois gave this document, printed when filled */
  einvoiceId?: string;
};

export type InvoiceStore = {
  formData: InvoiceFormData;
  updateField: <K extends keyof InvoiceFormData>(
    field: K,
    value: InvoiceFormData[K]
  ) => void;
  updateNestedField: (
    parent: "invoiceFrom" | "invoiceTo",
    field: keyof CompanyInfo,
    value: string
  ) => void;
  addItem: () => void;
  duplicateItem: (index: number) => void;
  removeItem: (index: number) => void;
  updateItem: <K extends keyof InvoiceLineItem>(
    index: number,
    field: K,
    value: InvoiceLineItem[K]
  ) => void;
  addItemDetail: (itemIndex: number) => void;
  removeItemDetail: (itemIndex: number, detailIndex: number) => void;
  updateItemDetail: (
    itemIndex: number,
    detailIndex: number,
    value: string
  ) => void;
  importJSON: (
    jsonData: Partial<InvoiceFormData> & {
      items?: Array<InvoiceLineItem & { amount?: number }>;
    }
  ) => void;
  /** False when nothing was saved: the write failed, or the stored copy is locked (and now loaded) */
  saveInvoice: () => boolean;
  /** Loads the stored copy when it is issued or cancelled; returns whether it is */
  syncLockedInvoice: () => boolean;
  loadInvoice: (id: string) => boolean;
  getAllInvoices: () => Array<InvoiceFormData>;
  getAllInvoicesAsync: () => Promise<Array<InvoiceFormData>>;
  deleteInvoice: (id: string) => void;
  bulkDeleteInvoices: (ids: Array<string>) => void;
  duplicateInvoice: (id: string) => string | null;
  initializeInvoice: () => void;
  isValidInvoice: () => boolean;
  resetForm: () => void;
};
