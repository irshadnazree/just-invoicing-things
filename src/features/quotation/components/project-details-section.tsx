import { Field, Input, Select } from "@irshadnazree/just-things-ui";
import { memo } from "react";

import { useQuotationData } from "@/features/quotation/store";
import type { QuotationStore } from "@/features/quotation/types";
import { SectionHeading } from "@/shared/components/page-header";
import { PartyFields } from "@/shared/components/party-fields";
import { openDatePicker } from "@/shared/lib/date-input";

type ProjectDetailsSectionProps = {
  onUpdateField: QuotationStore["updateField"];
  onUpdateNestedField: QuotationStore["updateNestedField"];
};

function ProjectDetailsSectionComponent({
  onUpdateField,
  onUpdateNestedField,
}: ProjectDetailsSectionProps) {
  const formData = useQuotationData();
  const {
    projectTitle,
    quotationId,
    quotationDate,
    paymentType,
    bankAccount,
    quotationFrom,
    quotationFor,
  } = formData;

  return (
    <>
      <section className="flex flex-col gap-4">
        <SectionHeading>Project details</SectionHeading>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Field className="xl:col-span-2" label="Project title" required>
            <Input
              required
              onValueChange={(value) => onUpdateField("projectTitle", value)}
              value={projectTitle}
            />
          </Field>
          <Field label="Quotation no." required>
            <Input
              required
              inputClassName="jt-num"
              onValueChange={(value) => onUpdateField("quotationId", value)}
              value={quotationId}
            />
          </Field>
          <Field label="Quotation date">
            <Input
              onClick={openDatePicker}
              onValueChange={(value) => onUpdateField("quotationDate", value)}
              type="date"
              value={quotationDate}
            />
          </Field>
          <Field label="Valid until (optional)">
            <Input
              min={quotationDate}
              onClick={openDatePicker}
              onValueChange={(value) => onUpdateField("validUntil", value)}
              type="date"
              value={formData.validUntil ?? ""}
            />
          </Field>
          <Field label="Payment type">
            <Select
              items={[
                { value: "One-time payment", label: "One-time payment" },
                { value: "Recurring payment", label: "Recurring payment" },
              ]}
              onValueChange={(value) => {
                if (value !== null) {
                  onUpdateField("paymentType", value);
                }
              }}
              value={paymentType}
            />
          </Field>
          <Field label="Bank account number">
            <Input
              inputClassName="jt-num"
              onValueChange={(value) => onUpdateField("bankAccount", value)}
              value={bankAccount}
            />
          </Field>
        </div>
      </section>
      <section className="flex flex-col gap-4">
        <SectionHeading>Client</SectionHeading>
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
          <PartyFields
            label="Quotation from"
            onChange={(field, value) =>
              onUpdateNestedField("quotationFrom", field, value)
            }
            party={quotationFrom}
          />
          <PartyFields
            label="Quotation for"
            onChange={(field, value) =>
              onUpdateNestedField("quotationFor", field, value)
            }
            party={quotationFor}
          />
        </div>
      </section>
    </>
  );
}

export default memo(ProjectDetailsSectionComponent);
