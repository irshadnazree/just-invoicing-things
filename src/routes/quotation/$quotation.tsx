import { createFileRoute } from "@tanstack/react-router";

import { QuotationEditorPage } from "@/features/quotation/quotation-editor-page";

export const Route = createFileRoute("/quotation/$quotation")({
  loader: ({ params: { quotation } }) => ({ quotationId: quotation }),
  component: RouteComponent,
});

function RouteComponent() {
  const { quotationId } = Route.useLoaderData();
  return <QuotationEditorPage quotationId={quotationId} />;
}
