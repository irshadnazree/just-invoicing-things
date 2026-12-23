import { useNavigate } from "@tanstack/react-router";

import { numberToWords } from "@/features/invoice/format";
import { useInvoiceStore } from "@/features/invoice/store";
import { useLockedInvoiceSync } from "@/features/invoice/use-locked-invoice-sync";
import { DocumentPreviewPage } from "@/shared/components/document/document-preview-page";
import { PartyDetails } from "@/shared/components/document/party-details";
import { printWithTitle } from "@/shared/lib/print";
import {
  formatDecimal,
  generatePrintFilename,
  getInvoiceAmounts,
} from "@/shared/lib/utils";

/** The printable receipt for the paid invoice the invoice store holds. */
export function ReceiptPage() {
  const { formData } = useInvoiceStore();
  const navigate = useNavigate();
  useLockedInvoiceSync();
  const { receipt } = formData;
  const { total } = getInvoiceAmounts(formData);

  function goBack() {
    void navigate({
      to: "/invoice/$invoice",
      params: { invoice: formData.id || "new" },
    });
  }

  function printReceipt() {
    printWithTitle(
      generatePrintFilename(
        formData.invoiceFrom.company || "",
        formData.invoiceTo.company || "",
        receipt?.number ?? ""
      )
    );
  }

  return (
    <DocumentPreviewPage
      border="thin"
      createLabel="Back to invoice"
      emptyDescription="Open a paid invoice to see its receipt here."
      hasDocument={Boolean(receipt)}
      onBack={goBack}
      onPrint={printReceipt}
      title="Receipt"
    >
      {receipt && (
        <>
          <div className="border-black border-b p-4">
            <h2 className="font-normal text-4xl">Official Receipt</h2>
          </div>
          <div className="grid gap-4 border-black border-b p-4 sm:grid-cols-2">
            <div>
              <div className="mb-2 font-bold">Issued By</div>
              <div className="wrap-anywhere mb-1 font-medium">
                {formData.invoiceFrom.company}
              </div>
              <PartyDetails party={formData.invoiceFrom} />
            </div>
            <div>
              <div className="mb-2 font-bold">Received From</div>
              <div className="wrap-anywhere mb-1 font-medium">
                {formData.invoiceTo.company}
              </div>
              <PartyDetails party={formData.invoiceTo} />
            </div>
          </div>
          <div className="wrap-anywhere flex flex-col gap-2 border-black border-b p-4">
            {[
              ["Receipt No #", receipt.number],
              ["Payment Date", receipt.date],
              ["Payment Method", receipt.method],
              ["For Invoice No #", formData.invoiceId],
              [
                "Amount Received",
                `${formData.currency} ${formatDecimal(total, 2)}`,
              ],
            ].map(([label, value]) => (
              <div className="flex flex-wrap gap-x-4 gap-y-1" key={label}>
                <div className="font-bold">{label}</div>
                <div className="tabular-nums">{value}</div>
              </div>
            ))}
          </div>
          <div className="p-4">
            <span className="font-bold">Amount (in words) : </span>
            <span className="capitalize">
              {numberToWords(total, formData.currency)}
            </span>
          </div>
        </>
      )}
    </DocumentPreviewPage>
  );
}
