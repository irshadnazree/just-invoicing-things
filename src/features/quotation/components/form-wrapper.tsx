import LineItemSection from "@/features/quotation/components/line-item-section";
import PaymentSection from "@/features/quotation/components/payment-section";
import ProjectDetailsSection from "@/features/quotation/components/project-details-section";
import TermsSection from "@/features/quotation/components/terms-section";
import {
  useUpdateField,
  useUpdateNestedField,
} from "@/features/quotation/store";

export default function FormWrapper() {
  const updateField = useUpdateField();
  const updateNestedField = useUpdateNestedField();

  return (
    <div className="flex flex-col gap-6">
      <ProjectDetailsSection
        onUpdateField={updateField}
        onUpdateNestedField={updateNestedField}
      />
      <LineItemSection />
      <PaymentSection onUpdateField={updateField} />
      <TermsSection />
    </div>
  );
}
