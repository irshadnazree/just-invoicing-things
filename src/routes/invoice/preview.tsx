import { createFileRoute } from "@tanstack/react-router";

import { InvoicePreviewPage } from "@/features/invoice/invoice-preview-page";

export const Route = createFileRoute("/invoice/preview")({
  component: InvoicePreviewPage,
});
