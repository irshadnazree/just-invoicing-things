import { Button, EmptyState, Surface } from "@irshadnazree/just-things-ui";
import { FileXIcon } from "@phosphor-icons/react";
import { Link, useLocation } from "@tanstack/react-router";

/** Shown for any path that is not a known route (the router's `defaultNotFoundComponent`). */
export function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <div className="flex grow items-center justify-center py-12">
      <Surface className="w-full max-w-xl" padding="none">
        <EmptyState
          actions={
            <>
              <Button render={<Link to="/" />} variant="primary">
                Dashboard
              </Button>
              <Button render={<Link to="/quotation" />} variant="secondary">
                Quotations
              </Button>
            </>
          }
          description={
            <>
              Nothing lives at <code className="jt-code">{pathname}</code>. Head
              back to your documents instead.
            </>
          }
          footer={
            <Link className="jt-link" to="/invoice">
              Or open your invoices
            </Link>
          }
          icon={<FileXIcon size={44} />}
          title="Page not found"
          titleAs="h1"
        />
      </Surface>
    </div>
  );
}
