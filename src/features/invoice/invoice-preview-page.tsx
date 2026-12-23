import { useNavigate } from "@tanstack/react-router";

import { InvoiceSheet } from "@/features/invoice/components/invoice-sheet";
import { useInvoiceStore } from "@/features/invoice/store";
import { documentTitle } from "@/features/invoice/titles";
import { useLockedInvoiceSync } from "@/features/invoice/use-locked-invoice-sync";
import { DocumentPreviewPage } from "@/shared/components/document/document-preview-page";
import { printWithTitle } from "@/shared/lib/print";
import { generatePrintFilename } from "@/shared/lib/utils";

/** The printable invoice for whatever the invoice store holds. */
export function InvoicePreviewPage() {
  const { formData } = useInvoiceStore();
  const navigate = useNavigate();
  useLockedInvoiceSync();

  function goBack() {
    void navigate({
      to: "/invoice/$invoice",
      params: { invoice: formData.id || "new" },
    });
  }

  function printInvoice() {
    printWithTitle(
      generatePrintFilename(
        formData.invoiceFrom.company || "",
        formData.invoiceTo.company || "",
        formData.invoiceId || ""
      )
    );
  }

  return (
    <DocumentPreviewPage
      border="thin"
      createLabel="Create invoice"
      emptyDescription="Open an invoice from the list, or create a new one to see it here."
      hasDocument={formData.id !== ""}
      onBack={goBack}
      onPrint={printInvoice}
      title={`${documentTitle(formData.documentType)} preview`}
    >
      <InvoiceSheet invoice={formData} />
    </DocumentPreviewPage>
  );
}
