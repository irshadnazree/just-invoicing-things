import { numberToWords } from "@/features/invoice/format";
import { documentTitle } from "@/features/invoice/titles";
import type { InvoiceFormData } from "@/features/invoice/types";
import { DocumentItemRow } from "@/shared/components/document/document-item-row";
import { DocumentTotalRow } from "@/shared/components/document/document-total-row";
import { PartyDetails } from "@/shared/components/document/party-details";
import { formatDecimal, getInvoiceAmounts } from "@/shared/lib/utils";

/** The body of a printed invoice, credit note or debit note. */
export function InvoiceSheet({ invoice }: { invoice: InvoiceFormData }) {
  const title = documentTitle(invoice.documentType);
  const amounts = getInvoiceAmounts(invoice);
  const money = (value: number) =>
    `${invoice.currency} ${formatDecimal(value, 2)}`;
  const references = [
    ["Original Invoice No #", invoice.originalInvoiceId],
    ["Replaces", invoice.replaces],
    ["Replaced by", invoice.replacedBy],
    ["e-Invoice ID", invoice.einvoiceId],
  ] as const;

  return (
    <>
      <div className="border-black border-b p-4">
        <div className="flex items-center justify-start">
          <h2 className="font-normal text-4xl">{title}</h2>
        </div>
      </div>

      {invoice.status === "cancelled" && (
        <div className="border-black border-b p-4 text-center font-bold text-2xl uppercase tracking-widest">
          Cancelled
        </div>
      )}

      <div className="border-black border-b pb-10">
        <table className="w-full border-collapse">
          <tbody>
            <tr className="border-black border-b">
              <td className="wrap-anywhere w-1/3 border-black align-top max-sm:block max-sm:w-full max-sm:border-b sm:border-r p-3 max-sm:p-2">
                <div className="mb-4 font-bold">{title} Details</div>
                <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
                  <div className="font-bold">{title} No #</div>
                  <div className="tabular-nums">{invoice.invoiceId}</div>
                </div>
                <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
                  <div className="font-bold">{title} Date</div>
                  <div>{invoice.invoiceDate}</div>
                </div>
                {references.map(([label, value]) =>
                  value?.trim() ? (
                    <div
                      className="mb-2 flex flex-wrap gap-x-4 gap-y-1"
                      key={label}
                    >
                      <div className="font-bold">{label}</div>
                      <div>{value}</div>
                    </div>
                  ) : null
                )}
                {invoice.dueDate && (
                  <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
                    <div className="font-bold">Due Date</div>
                    <div>{invoice.dueDate}</div>
                  </div>
                )}
                {invoice.paymentTerms?.trim() && (
                  <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
                    <div className="font-bold">Payment Terms</div>
                    <div>{invoice.paymentTerms}</div>
                  </div>
                )}
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  <div className="font-bold">Bank Account Number</div>
                  <div>{invoice.bankAccount}</div>
                </div>
              </td>
              <td className="wrap-anywhere w-1/3 border-black align-top max-sm:block max-sm:w-full max-sm:border-b sm:border-r p-3 max-sm:p-2">
                <div className="mb-4 font-bold">Billed By</div>
                <div className="mb-1 font-medium">
                  {invoice.invoiceFrom.company}
                </div>
                <PartyDetails party={invoice.invoiceFrom} />
              </td>
              <td className="wrap-anywhere w-1/3 align-top max-sm:block max-sm:w-full p-3 max-sm:p-2">
                <div className="mb-4 font-bold">Billed To</div>
                <div className="mb-1 font-medium">
                  {invoice.invoiceTo.company}
                </div>
                <PartyDetails party={invoice.invoiceTo} />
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
          {invoice.items.map((item, index) => (
            <DocumentItemRow
              align="center"
              alignTop
              currency={invoice.currency}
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
              amounts.taxRate === null
                ? `Total (${invoice.currency})`
                : "Total incl. SST"
            }
            value={money(amounts.total)}
          />
        </tfoot>
      </table>

      <div className="p-4">
        <span className="font-bold">Total (in words) : </span>
        <span className="capitalize">
          {numberToWords(amounts.total, invoice.currency)}
        </span>
      </div>
    </>
  );
}
