import { useNavigate } from "@tanstack/react-router";

import {
  getDepositByCurrency,
  getFinalPaymentByCurrency,
  getSecondPaymentByCurrency,
  getTotalByCurrency,
} from "@/features/quotation/calculations";
import { useQuotationData } from "@/features/quotation/store";
import { DocumentItemRow } from "@/shared/components/document/document-item-row";
import { DocumentPreviewPage } from "@/shared/components/document/document-preview-page";
import { DocumentTotalRow } from "@/shared/components/document/document-total-row";
import { PartyDetails } from "@/shared/components/document/party-details";
import { printWithTitle } from "@/shared/lib/print";
import { formatDecimal, generatePrintFilename } from "@/shared/lib/utils";

function renderPaymentRow(params: {
  label: string;
  value: number;
  currency: string;
  percent?: number;
  isBold?: boolean;
  key: string;
}) {
  return (
    <DocumentTotalRow
      align="left"
      boldLabel={params.isBold}
      boldValue={params.isBold}
      key={params.key}
      label={
        <>
          {params.label}
          {params.percent !== undefined && <span> ({params.percent}%)</span>}
        </>
      }
      value={`${params.currency} ${formatDecimal(params.value, 2)}`}
    />
  );
}

// WARNING: Printed blank on purpose; the client fills it in by hand.
function AcceptanceBlock() {
  return (
    <div className="break-inside-avoid border-black border-t p-3 max-sm:p-2">
      <h3 className="mb-1 font-bold">Acceptance</h3>
      <p className="text-sm">
        I accept this quotation and its terms and conditions.
      </p>
      <div className="mt-10 grid grid-cols-3 gap-6 text-sm">
        {["Name", "Signature", "Date"].map((label) => (
          <div className="border-black border-t pt-1" key={label}>
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

/** The printable quotation for whatever the quotation store holds. */
export function QuotationPreviewPage() {
  const formData = useQuotationData();
  const navigate = useNavigate();

  const totalsByCurrency = getTotalByCurrency(formData.items);
  const depositsByCurrency = getDepositByCurrency(
    formData.paymentType,
    formData.depositPercent,
    totalsByCurrency
  );
  const secondPaymentsByCurrency = getSecondPaymentByCurrency(
    formData.hasSecondPayment,
    formData.secondPaymentPercent,
    totalsByCurrency
  );
  const finalPaymentsByCurrency = getFinalPaymentByCurrency(
    totalsByCurrency,
    depositsByCurrency,
    secondPaymentsByCurrency
  );
  const currencies = Object.keys(totalsByCurrency);

  function goBack() {
    void navigate({
      to: "/quotation/$quotation",
      params: { quotation: formData.id || "new" },
    });
  }

  function printQuotation() {
    printWithTitle(
      generatePrintFilename(
        formData.quotationFrom.company || "",
        formData.quotationFor.company || "",
        formData.quotationId || ""
      )
    );
  }

  function calculateFinalPaymentPercent() {
    if (formData.paymentType === "Recurring payment") {
      return formData.hasSecondPayment
        ? 100 - formData.secondPaymentPercent
        : 100;
    }
    if (formData.hasSecondPayment) {
      return 100 - formData.depositPercent - formData.secondPaymentPercent;
    }
    return 100 - formData.depositPercent;
  }

  function renderCurrencyFooter(currency: string) {
    const finalPaymentPercent = calculateFinalPaymentPercent();
    const rows = [
      renderPaymentRow({
        label: "Total",
        value: totalsByCurrency[currency],
        currency,
        isBold: true,
        key: `total-${currency}`,
      }),
    ];

    if (formData.paymentType !== "Recurring payment") {
      rows.push(
        renderPaymentRow({
          label: "Deposit",
          value: depositsByCurrency[currency] ?? 0,
          currency,
          percent: formData.depositPercent,
          key: `deposit-${currency}`,
        })
      );
    }

    if (formData.hasSecondPayment) {
      rows.push(
        renderPaymentRow({
          label: "Second Payment",
          value: secondPaymentsByCurrency[currency] ?? 0,
          currency,
          percent: formData.secondPaymentPercent,
          key: `second-${currency}`,
        })
      );
    }

    rows.push(
      renderPaymentRow({
        label: "Final Payment",
        value: finalPaymentsByCurrency[currency] ?? 0,
        currency,
        percent: finalPaymentPercent,
        key: `final-${currency}`,
      })
    );

    return rows;
  }

  return (
    <DocumentPreviewPage
      border="thick"
      createLabel="Create quotation"
      emptyDescription="Open a quotation from the list, or create a new one to see it here."
      hasDocument={formData.id !== ""}
      onBack={goBack}
      onPrint={printQuotation}
      title="Quotation preview"
    >
      <div className="border-black border-b-2 p-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="wrap-anywhere font-bold text-2xl">
            {formData.projectTitle || "Quotation"}
          </h2>
          <div className="flex gap-2">
            <span className="self-center text-black/60">
              {formData.paymentType}
            </span>
          </div>
        </div>
      </div>

      <div className="border-black border-b-2">
        <table className="wrap-anywhere w-full table-fixed">
          <tbody>
            <tr className="border-black border-b">
              <td className="border-black border-r p-3 max-sm:p-2 align-top">
                <div className="text-sm">
                  <strong>Quotation No #</strong>
                </div>
                <div className="tabular-nums">{formData.quotationId}</div>
              </td>
              <td className="border-black p-3 max-sm:p-2 align-top">
                <div className="text-sm">
                  <strong>Quotation Date</strong>
                </div>
                <div>{formData.quotationDate}</div>
                {formData.validUntil && (
                  <>
                    <div className="mt-2 text-sm">
                      <strong>Valid Until</strong>
                    </div>
                    <div>{formData.validUntil}</div>
                  </>
                )}
              </td>
            </tr>
            <tr>
              <td className="border-black border-r p-3 max-sm:p-2 align-top">
                <div className="text-sm">
                  <strong>Quotation From</strong>
                </div>
                <div>{formData.quotationFrom.company}</div>
                <PartyDetails party={formData.quotationFrom} />
              </td>
              <td className="p-3 max-sm:p-2 align-top">
                <div className="text-sm">
                  <strong>Quotation For</strong>
                </div>
                <div>{formData.quotationFor.company}</div>
                <PartyDetails party={formData.quotationFor} />
              </td>
            </tr>
            <tr className="border-black border-t">
              <td className="p-3 max-sm:p-2" colSpan={2}>
                <div className="text-sm">
                  <strong>Bank Account Number</strong>
                </div>
                <div>{formData.bankAccount}</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <table className="w-full">
        <thead>
          <tr className="border-black border-b-2">
            <th className="w-10 border-black border-r p-3 max-sm:p-2 text-left" />
            <th className="border-black border-r p-3 max-sm:p-2 text-left">
              Item
            </th>
            <th className="w-32 border-black border-r p-3 text-center max-sm:hidden">
              Quantity <br />
              (Work Day)
            </th>
            <th className="w-32 border-black border-r p-3 text-left max-sm:hidden">
              Rate
            </th>
            <th className="w-32 max-sm:w-auto p-3 max-sm:p-2 text-left">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {formData.items.map((item, index) => (
            <DocumentItemRow
              align="left"
              currency={formData.currency}
              details="inside"
              index={index}
              item={item}
              key={`item-${index}-${item.name}`}
              name="bold"
            />
          ))}
        </tbody>
        <tfoot>
          {currencies.flatMap((currency) => renderCurrencyFooter(currency))}
        </tfoot>
      </table>

      <div className="p-3 max-sm:p-2">
        <h3 className="mb-2 font-bold">Terms and Conditions</h3>
        <ol className="wrap-anywhere space-y-1">
          {formData.terms.map((term, index) => (
            <li className="text-sm" key={`term-${index}`}>
              {index + 1}. {term}
            </li>
          ))}
        </ol>
      </div>

      <AcceptanceBlock />
    </DocumentPreviewPage>
  );
}
