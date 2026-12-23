import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
  Field,
  Input,
  Textarea,
} from "@irshadnazree/just-things-ui";

import type { CompanyInfo } from "@/shared/lib/types";

const DETAIL_FIELDS = [
  {
    key: "registrationNumber",
    label: "Registration no. (BRN, NRIC or passport)",
  },
  { key: "tin", label: "Tax identification no. (TIN)" },
  { key: "email", label: "Email", type: "email" },
  { key: "phone", label: "Phone", type: "tel" },
] as const;

type PartyKey = keyof CompanyInfo;

type PartyFieldsProps = {
  /** Label of the name field, e.g. "Billed by" */
  label: string;
  party: CompanyInfo;
  onChange: (field: PartyKey, value: string) => void;
};

/** A party's name, with its optional address, ID numbers and contact details folded away. */
export function PartyFields({ label, party, onChange }: PartyFieldsProps) {
  const filled = [
    party.address,
    ...DETAIL_FIELDS.map((field) => party[field.key]),
  ].filter((value) => value?.trim()).length;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Field label={label}>
        <Input
          onValueChange={(value) => onChange("company", value)}
          value={party.company}
        />
      </Field>
      <Accordion>
        <AccordionItem value="details">
          <AccordionHeader>
            <AccordionTrigger>
              {label} details{filled > 0 ? ` (${filled} filled)` : ""}
            </AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field className="sm:col-span-2" label="Address">
                <Textarea
                  onChange={(event) => onChange("address", event.target.value)}
                  rows={3}
                  value={party.address ?? ""}
                />
              </Field>
              {DETAIL_FIELDS.map((field) => (
                <Field key={field.key} label={field.label}>
                  <Input
                    onValueChange={(value) => onChange(field.key, value)}
                    type={"type" in field ? field.type : "text"}
                    value={party[field.key] ?? ""}
                  />
                </Field>
              ))}
            </div>
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
