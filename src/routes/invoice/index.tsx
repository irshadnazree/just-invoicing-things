import { createFileRoute } from "@tanstack/react-router";

import { InvoiceListPage } from "@/features/invoice/invoice-list-page";

export const Route = createFileRoute("/invoice/")({
  component: InvoiceListPage,
});
