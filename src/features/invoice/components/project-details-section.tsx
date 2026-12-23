import { Field, Input } from "@irshadnazree/just-things-ui";
import { memo } from "react";

import { isInvoiceNumberTaken } from "@/features/invoice/storage";
import { useInvoiceData } from "@/features/invoice/store";
import type { InvoiceStore } from "@/features/invoice/types";
import { SectionHeading } from "@/shared/components/page-header";
import { PartyFields } from "@/shared/components/party-fields";
import { openDatePicker } from "@/shared/lib/date-input";

type ProjectDetailsSectionProps = {
  onUpdateField: InvoiceStore["updateField"];
  onUpdateNestedField: InvoiceStore["updateNestedField"];
};

function ProjectDetailsSectionComponent({
  onUpdateField,
  onUpdateNestedField,
}: ProjectDetailsSectionProps) {
  const formData = useInvoiceData();
  const { invoiceId, invoiceDate, bankAccount, invoiceFrom, invoiceTo } =
    formData;

  return (
    <>
      <section className="flex flex-col gap-4">
        <SectionHeading>Invoice details</SectionHeading>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Field
            error={
              isInvoiceNumberTaken(invoiceId, formData.id)
                ? "Another invoice already uses this number. Each invoice needs its own."
                : undefined
            }
            label="Invoice no."
            required
          >
            <Input
              required
              inputClassName="jt-num"
              onValueChange={(value) => onUpdateField("invoiceId", value)}
              value={invoiceId}
            />
          </Field>
          <Field label="Invoice date">
            <Input
              onClick={openDatePicker}
              onValueChange={(value) => onUpdateField("invoiceDate", value)}
              type="date"
              value={invoiceDate}
            />
          </Field>
          <Field label="Due date (optional)">
            <Input
              onClick={openDatePicker}
              onValueChange={(value) => onUpdateField("dueDate", value)}
              type="date"
              value={formData.dueDate ?? ""}
            />
          </Field>
          <Field label="Payment terms (optional)">
            <Input
              onValueChange={(value) => onUpdateField("paymentTerms", value)}
              placeholder="e.g. Payment within 14 days"
              value={formData.paymentTerms ?? ""}
            />
          </Field>
          <Field className="xl:col-span-2" label="Bank account number">
            <Input
              inputClassName="jt-num"
              onValueChange={(value) => onUpdateField("bankAccount", value)}
              value={bankAccount}
            />
          </Field>
        </div>
      </section>
      <section className="flex flex-col gap-4">
        <SectionHeading>Billing</SectionHeading>
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
          <PartyFields
            label="Billed by"
            onChange={(field, value) =>
              onUpdateNestedField("invoiceFrom", field, value)
            }
            party={invoiceFrom}
            withSstNumber
          />
          <PartyFields
            label="Billed to"
            onChange={(field, value) =>
              onUpdateNestedField("invoiceTo", field, value)
            }
            party={invoiceTo}
          />
        </div>
      </section>
    </>
  );
}

export default memo(ProjectDetailsSectionComponent);
