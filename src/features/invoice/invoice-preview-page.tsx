import { useNavigate } from "@tanstack/react-router";

import { numberToWords } from "@/features/invoice/format";
import { useInvoiceStore } from "@/features/invoice/store";
import { DocumentItemRow } from "@/shared/components/document/document-item-row";
import { DocumentPreviewPage } from "@/shared/components/document/document-preview-page";
import { DocumentTotalRow } from "@/shared/components/document/document-total-row";
import { PartyDetails } from "@/shared/components/document/party-details";
import { printWithTitle } from "@/shared/lib/print";
import {
  formatDecimal,
  generatePrintFilename,
  getInvoiceAmounts,
} from "@/shared/lib/utils";

/** The printable invoice for whatever the invoice store holds. */
export function InvoicePreviewPage() {
  const { formData } = useInvoiceStore();
  const navigate = useNavigate();

  const amounts = getInvoiceAmounts(formData);
  const money = (value: number) =>
    `${formData.currency} ${formatDecimal(value, 2)}`;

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
      title="Invoice preview"
    >
      <div className="border-black border-b p-4">
        <div className="flex items-center justify-start">
          <h2 className="font-normal text-4xl">Invoice</h2>
        </div>
      </div>

      <div className="border-black border-b pb-10">
        <table className="w-full border-collapse">
          <tbody>
            <tr className="border-black border-b">
              <td className="w-1/3 border-black align-top max-sm:block max-sm:w-full max-sm:border-b sm:border-r p-3 max-sm:p-2">
                <div className="mb-4 font-bold">Invoice Details</div>
                <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
                  <div className="font-bold">Invoice No #</div>
                  <div className="tabular-nums">{formData.invoiceId}</div>
                </div>
                <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
                  <div className="font-bold">Invoice Date</div>
                  <div>{formData.invoiceDate}</div>
                </div>
                {formData.dueDate && (
                  <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
                    <div className="font-bold">Due Date</div>
                    <div>{formData.dueDate}</div>
                  </div>
                )}
                {formData.paymentTerms?.trim() && (
                  <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
                    <div className="font-bold">Payment Terms</div>
                    <div>{formData.paymentTerms}</div>
                  </div>
                )}
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  <div className="font-bold">Bank Account Number</div>
                  <div>{formData.bankAccount}</div>
                </div>
              </td>
              <td className="w-1/3 border-black align-top max-sm:block max-sm:w-full max-sm:border-b sm:border-r p-3 max-sm:p-2">
                <div className="mb-4 font-bold">Billed By</div>
                <div className="mb-1 font-medium">
                  {formData.invoiceFrom.company}
                </div>
                <PartyDetails party={formData.invoiceFrom} />
              </td>
              <td className="w-1/3 align-top max-sm:block max-sm:w-full p-3 max-sm:p-2">
                <div className="mb-4 font-bold">Billed To</div>
                <div className="mb-1 font-medium">
                  {formData.invoiceTo.company}
                </div>
                <PartyDetails party={formData.invoiceTo} />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <table className="w-full border-collapse">
        <thead>
          <tr className="border-black border-b">
            <th className="w-1/25 border-black border-r p-3 max-sm:p-2 text-left" />
            <th className="w-61/100 border-black border-r p-3 max-sm:p-2 text-left">
              Item
            </th>
            <th className="w-1/10 border-black border-r p-3 text-center max-sm:hidden">
              Quantity
            </th>
            <th className="w-1/10 border-black border-r p-3 text-center max-sm:hidden">
              Rate
            </th>
            <th className="w-3/20 p-3 max-sm:p-2 text-center">Amount</th>
          </tr>
        </thead>
        <tbody>
          {formData.items.map((item, index) => (
            <DocumentItemRow
              align="center"
              alignTop
              currency={formData.currency}
              details="indented"
              index={index}
              item={item}
              key={`item-${index}-${item.name}`}
              name="block"
              numberSuffix="."
            />
          ))}
        </tbody>
        <tfoot>
          <tr className="border-black border-b">
            <td className="py-5 max-sm:hidden" colSpan={5} />
            <td className="py-5 sm:hidden" colSpan={3} />
          </tr>

          {amounts.showsTax && (
            <DocumentTotalRow
              align="center"
              label="Subtotal"
              value={money(amounts.subtotal)}
            />
          )}
          <DocumentTotalRow
            align="center"
            boldLabel
            label="Discount"
            value={`(${money(amounts.discount)})`}
          />
          {amounts.showsTax && (
            <>
              <DocumentTotalRow
                align="center"
                label="Excl. SST"
                value={money(amounts.excludingTax)}
              />
              <DocumentTotalRow
                align="center"
                label={amounts.taxExempt ? "SST" : `SST (${amounts.taxRate}%)`}
                value={amounts.taxExempt ? "Exempt" : money(amounts.tax)}
              />
            </>
          )}
          <DocumentTotalRow
            align="center"
            boldLabel
            boldValue
            label={
              amounts.showsTax
                ? "Total incl. SST"
                : `Total (${formData.currency})`
            }
            value={money(amounts.total)}
          />
        </tfoot>
      </table>

      <div className="p-4">
        <span className="font-bold">Total (in words) : </span>
        <span className="capitalize">
          {numberToWords(amounts.total, formData.currency)}
        </span>
      </div>
    </DocumentPreviewPage>
  );
}
