import { createFileRoute } from "@tanstack/react-router";

import { InvoiceEditorPage } from "@/features/invoice/invoice-editor-page";

export const Route = createFileRoute("/invoice/$invoice")({
  loader: ({ params: { invoice } }) => ({ invoiceId: invoice }),
  component: RouteComponent,
});

function RouteComponent() {
  const { invoiceId } = Route.useLoaderData();
  return <InvoiceEditorPage invoiceId={invoiceId} />;
}
