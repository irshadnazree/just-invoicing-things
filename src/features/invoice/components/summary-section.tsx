import {
  Field,
  NumberField,
  Select,
  Surface,
} from "@irshadnazree/just-things-ui";
import { useState } from "react";

import { numberToWords } from "@/features/invoice/format";
import {
  useInvoiceCurrency,
  useInvoiceFrom,
  useInvoiceItems,
  useInvoiceReduction,
  useInvoiceStore,
  useInvoiceTaxExempt,
  useInvoiceTaxRate,
} from "@/features/invoice/store";
import type { InvoiceStore } from "@/features/invoice/types";
import { SectionHeading } from "@/shared/components/page-header";
import { formatCurrency, getInvoiceAmounts } from "@/shared/lib/utils";

type SummarySectionProps = {
  onUpdateField: InvoiceStore["updateField"];
};

// WARNING: Show cents, but never round what's stored: Base UI rounds to maximumFractionDigits on blur
const MONEY_FORMAT = { minimumFractionDigits: 2, maximumFractionDigits: 20 };
const RATE_FORMAT = { maximumFractionDigits: 20 };

const TAX_OPTIONS = [
  { value: "none", label: "No SST on this invoice" },
  { value: "8", label: "8%" },
  { value: "6", label: "6%" },
  { value: "custom", label: "Custom rate" },
  { value: "exempt", label: "Exempt" },
];

function TaxFields({ onUpdateField }: SummarySectionProps) {
  const taxRate = useInvoiceTaxRate();
  const taxExempt = useInvoiceTaxExempt();
  const [choseCustom, setChoseCustom] = useState(false);

  const isPreset = taxRate === 8 || taxRate === 6;
  const isCustom =
    !taxExempt && (choseCustom || (taxRate !== undefined && !isPreset));
  let selected = "none";
  if (taxExempt) {
    selected = "exempt";
  } else if (isCustom) {
    selected = "custom";
  } else if (isPreset) {
    selected = String(taxRate);
  }

  function handleSelect(value: string | null) {
    if (value === null) {
      return;
    }
    setChoseCustom(value === "custom");
    onUpdateField("taxExempt", value === "exempt");
    if (value !== "custom") {
      const rate = Number(value);
      onUpdateField("taxRate", Number.isNaN(rate) ? undefined : rate);
    }
  }

  return (
    <>
      <Field label="SST">
        <Select
          items={TAX_OPTIONS}
          onValueChange={handleSelect}
          value={selected}
        />
      </Field>
      {isCustom && (
        <Field label="SST rate">
          <NumberField
            format={RATE_FORMAT}
            max={100}
            min={0}
            onValueChange={(value) => {
              setChoseCustom(true);
              onUpdateField("taxRate", value ?? undefined);
            }}
            suffix="%"
            value={taxRate ?? null}
          />
        </Field>
      )}
    </>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="jt-muted">{label}</span>
      <span className="jt-num">{value}</span>
    </div>
  );
}

export default function SummarySection({ onUpdateField }: SummarySectionProps) {
  const currency = useInvoiceCurrency();
  const reductionAmount = useInvoiceReduction();
  const items = useInvoiceItems();
  const documentId = useInvoiceStore((state) => state.formData.id);
  const invoiceFrom = useInvoiceFrom();
  const taxRate = useInvoiceTaxRate();
  const taxExempt = useInvoiceTaxExempt();

  const amounts = getInvoiceAmounts({
    items,
    reductionAmount,
    taxRate,
    taxExempt,
    invoiceFrom,
  });
  const money = (value: number) => formatCurrency(value, currency);

  return (
    <section className="flex flex-col gap-4">
      <SectionHeading>Summary</SectionHeading>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Field label="Discount">
          <NumberField
            format={MONEY_FORMAT}
            min={0}
            onValueChange={(value) =>
              onUpdateField("reductionAmount", value ?? 0)
            }
            value={reductionAmount}
          />
        </Field>
        {invoiceFrom.sstNumber?.trim() && (
          <TaxFields key={documentId} onUpdateField={onUpdateField} />
        )}

        <Surface className="flex flex-col gap-2 xl:col-span-2">
          <SummaryRow label="Subtotal" value={money(amounts.subtotal)} />
          <SummaryRow label="Discount" value={`(${money(amounts.discount)})`} />
          {amounts.showsTax && (
            <>
              <SummaryRow
                label="Total excluding SST"
                value={money(amounts.excludingTax)}
              />
              <SummaryRow
                label={amounts.taxExempt ? "SST" : `SST (${amounts.taxRate}%)`}
                value={amounts.taxExempt ? "Exempt" : money(amounts.tax)}
              />
            </>
          )}
          <div className="flex justify-between gap-4 border-line border-t pt-2 font-semibold text-lg">
            <span>
              Total ({currency}
              {amounts.taxRate === null ? "" : ", including SST"})
            </span>
            <span className="jt-num">{money(amounts.total)}</span>
          </div>
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
            <span className="jt-muted">Total in words</span>
            <span className="capitalize">
              {numberToWords(amounts.total, currency)}
            </span>
          </div>
        </Surface>
      </div>
    </section>
  );
}
