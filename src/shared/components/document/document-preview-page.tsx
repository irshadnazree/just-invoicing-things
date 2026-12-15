import { Button, EmptyState, Surface } from "@irshadnazree/just-things-ui";
import { ArrowUUpLeftIcon, PrinterIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import { PageHeader } from "@/shared/components/page-header";

type DocumentPreviewPageProps = {
  /** Page title, e.g. "Invoice preview" */
  title: string;
  /** Label of the empty state's button, e.g. "Create invoice" */
  createLabel: string;
  /** Empty state text shown when the store holds no document */
  emptyDescription: string;
  hasDocument: boolean;
  onBack: () => void;
  onPrint: () => void;
  /** Outer border of the printed sheet: 1px for invoices, 2px for quotations */
  border: "thin" | "thick";
  /** The printed document's content */
  children: ReactNode;
};

/**
 * The preview page around a printed document: a header with back and print buttons that is
 * hidden in print, an empty state, and the `.document-preview-shell` that `styles.css`
 * scopes the print rules to.
 */
export function DocumentPreviewPage({
  title,
  createLabel,
  emptyDescription,
  hasDocument,
  onBack,
  onPrint,
  border,
  children,
}: DocumentPreviewPageProps) {
  return (
    <section className="document-preview-page flex flex-col gap-5">
      <PageHeader
        actions={
          hasDocument && (
            <Button onClick={onPrint} variant="primary">
              <PrinterIcon size={16} weight="bold" />
              Print / PDF
            </Button>
          )
        }
        className="print:hidden"
        leading={
          <Button
            aria-label="Back to the editor"
            iconOnly
            onClick={onBack}
            variant="ghost"
          >
            <ArrowUUpLeftIcon size={16} weight="bold" />
          </Button>
        }
        title={title}
      />

      {!hasDocument && (
        <Surface variant="dashed">
          <EmptyState
            actions={
              <Button onClick={onBack} variant="primary">
                {createLabel}
              </Button>
            }
            description={emptyDescription}
            title="Nothing to preview yet"
          />
        </Surface>
      )}

      {hasDocument && (
        <div className="document-preview-shell w-full overflow-x-auto pr-px font-sans max-sm:text-sm">
          <div
            className={
              border === "thick"
                ? "border-2 border-black bg-white text-black sm:min-w-150"
                : "border border-black bg-white text-black sm:min-w-150"
            }
          >
            {children}
          </div>
        </div>
      )}
    </section>
  );
}
