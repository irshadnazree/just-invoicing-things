import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";

import { DashboardPage } from "@/features/dashboard/dashboard-page";
import type {
  DashboardBackup,
  DashboardDocument,
  LoadDashboardDocuments,
} from "@/features/dashboard/dashboard-page";
import { invoiceBackupCollection } from "@/features/invoice/storage";
import { useInvoiceStore } from "@/features/invoice/store";
import { documentName } from "@/features/invoice/titles";
import type { InvoiceFormData } from "@/features/invoice/types";
import { quotationBackupCollection } from "@/features/quotation/storage";
import { useQuotationStore } from "@/features/quotation/store";
import type { QuotationFormData } from "@/features/quotation/types";
import { downloadBackup, restoreBackup } from "@/shared/lib/backup";
import {
  calculateInvoiceTotal,
  calculateQuotationTotal,
} from "@/shared/lib/utils";

const BACKUP_COLLECTIONS = [invoiceBackupCollection, quotationBackupCollection];

// WARNING: An editor still holding its old copy would autosave it over the restored one.
function reloadOpenDocuments() {
  const invoiceStore = useInvoiceStore.getState();
  if (invoiceStore.formData.id) {
    invoiceStore.loadInvoice(invoiceStore.formData.id);
  }
  const quotationStore = useQuotationStore.getState();
  if (quotationStore.formData.id) {
    quotationStore.loadQuotation(quotationStore.formData.id);
  }
}

const backup: DashboardBackup = {
  download: () => downloadBackup(BACKUP_COLLECTIONS),
  restore: (data) => {
    const result = restoreBackup(data, BACKUP_COLLECTIONS);
    reloadOpenDocuments();
    return result;
  },
};

export const Route = createFileRoute("/")({
  component: Dashboard,
});

function toDashboardInvoice(invoice: InvoiceFormData): DashboardDocument {
  return {
    id: invoice.id,
    documentId: invoice.invoiceId,
    client: invoice.invoiceTo?.company || "Unknown Company",
    date: invoice.invoiceDate,
    total: calculateInvoiceTotal(invoice),
    currency: invoice.currency || "RM",
    updatedAt: invoice.updatedAt,
    type: "invoice",
    typeName: documentName(invoice.documentType),
    status: invoice.status,
  };
}

function toDashboardQuotation(quotation: QuotationFormData): DashboardDocument {
  return {
    id: quotation.id,
    documentId: quotation.quotationId,
    client: quotation.quotationFor?.company || "Unknown Company",
    date: quotation.quotationDate,
    total: calculateQuotationTotal(quotation),
    currency: quotation.currency || "RM",
    updatedAt: quotation.updatedAt,
    type: "quotation",
  };
}

function Dashboard() {
  const getAllInvoicesAsync = useInvoiceStore(
    (state) => state.getAllInvoicesAsync
  );
  const getAllQuotationsAsync = useQuotationStore(
    (state) => state.getAllQuotationsAsync
  );

  const loadDocuments: LoadDashboardDocuments = useCallback(
    () =>
      Promise.all([getAllInvoicesAsync(), getAllQuotationsAsync()]).then(
        ([invoices, quotations]) => ({
          invoices: invoices.map(toDashboardInvoice),
          quotations: quotations.map(toDashboardQuotation),
        })
      ),
    [getAllInvoicesAsync, getAllQuotationsAsync]
  );

  return <DashboardPage backup={backup} loadDocuments={loadDocuments} />;
}
