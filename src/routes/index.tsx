import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";

import { DashboardPage } from "@/features/dashboard/dashboard-page";
import type {
  DashboardDocument,
  LoadDashboardDocuments,
} from "@/features/dashboard/dashboard-page";
import { useInvoiceStore } from "@/features/invoice/store";
import type { InvoiceFormData } from "@/features/invoice/types";
import { useQuotationStore } from "@/features/quotation/store";
import type { QuotationFormData } from "@/features/quotation/types";
import {
  calculateInvoiceTotal,
  calculateQuotationTotal,
} from "@/shared/lib/utils";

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

  return <DashboardPage loadDocuments={loadDocuments} />;
}
