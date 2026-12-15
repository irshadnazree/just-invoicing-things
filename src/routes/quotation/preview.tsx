import { createFileRoute } from "@tanstack/react-router";

import { QuotationPreviewPage } from "@/features/quotation/quotation-preview-page";

export const Route = createFileRoute("/quotation/preview")({
  component: QuotationPreviewPage,
});
