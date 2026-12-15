import LineItemSection from "@/features/invoice/components/line-item-section";
import ProjectDetailsSection from "@/features/invoice/components/project-details-section";
import SummarySection from "@/features/invoice/components/summary-section";
import {
  useInvoiceUpdateField,
  useInvoiceUpdateNestedField,
} from "@/features/invoice/store";

export default function FormWrapper() {
  const updateField = useInvoiceUpdateField();
  const updateNestedField = useInvoiceUpdateNestedField();

  return (
    <div className="flex flex-col gap-6">
      <ProjectDetailsSection
        onUpdateField={updateField}
        onUpdateNestedField={updateNestedField}
      />
      <LineItemSection />
      <SummarySection onUpdateField={updateField} />
    </div>
  );
}
