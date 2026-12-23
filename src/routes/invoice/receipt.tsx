import { createFileRoute } from "@tanstack/react-router";

import { ReceiptPage } from "@/features/invoice/receipt-page";

export const Route = createFileRoute("/invoice/receipt")({
  component: ReceiptPage,
});
