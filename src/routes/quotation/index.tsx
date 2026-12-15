import { createFileRoute } from "@tanstack/react-router";

import { QuotationListPage } from "@/features/quotation/quotation-list-page";

export const Route = createFileRoute("/quotation/")({
  component: QuotationListPage,
});
