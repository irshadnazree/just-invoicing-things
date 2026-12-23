import {
  Button,
  DownloadIcon,
  EmptyState,
  FileTextIcon,
  PlusIcon,
  ReceiptIcon,
  Surface,
  UploadIcon,
  useToast,
  WarningCircleIcon,
} from "@irshadnazree/just-things-ui";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";

import {
  DocumentListItem,
  DocumentListItemSkeleton,
} from "@/features/dashboard/components/DocumentListItem";
import { EinvoiceHelp } from "@/features/dashboard/components/EinvoiceHelp";
import { StatsCard } from "@/features/dashboard/components/StatsCard";
import { TabFilter } from "@/features/dashboard/components/TabFilter";
import { PageHeader } from "@/shared/components/page-header";
import type { RestoreResult } from "@/shared/lib/backup";
import { readJsonFile } from "@/shared/lib/utils";

/** A saved invoice or quotation as the dashboard lists it. */
export type DashboardDocument = {
  client: string;
  currency: string;
  date: string;
  documentId: string;
  id: string;
  total: number;
  type: "invoice" | "quotation";
  updatedAt: string;
  /** What to call it when that isn't just its type, such as "Credit note" */
  typeName?: string;
  status?: "issued" | "cancelled";
};

const TABS = [
  { id: "all", label: "All" },
  { id: "invoices", label: "Invoices" },
  { id: "quotations", label: "Quotations" },
] as const;

type TabId = (typeof TABS)[number]["id"];

/** Loads every saved invoice and quotation, already mapped for the dashboard. */
export type LoadDashboardDocuments = () => Promise<{
  invoices: Array<DashboardDocument>;
  quotations: Array<DashboardDocument>;
}>;

/** Whole-app backup: download every document as one file, or merge one back in. */
export type DashboardBackup = {
  /** Downloads the backup file and returns how many documents it holds */
  download: () => number;
  /** Merges a parsed backup file into storage; throws with a message for the user */
  restore: (data: unknown) => RestoreResult;
};

function plural(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function describeRestore({ added, updated, unchanged, kept }: RestoreResult) {
  const parts = [`${added} added`, `${updated} updated`];
  if (unchanged > 0) {
    parts.push(`${unchanged} already up to date`);
  }
  if (kept > 0) {
    parts.push(`${plural(kept, "issued invoice")} here kept as is`);
  }
  return parts.join(", ");
}

/** Counts, recent documents and shortcuts to create an invoice or quotation. */
export function DashboardPage({
  loadDocuments,
  backup,
}: {
  loadDocuments: LoadDashboardDocuments;
  backup: DashboardBackup;
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const restoreInputRef = useRef<HTMLInputElement>(null);

  const [invoices, setInvoices] = useState<Array<DashboardDocument>>([]);
  const [quotations, setQuotations] = useState<Array<DashboardDocument>>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>("all");

  const loadData = useCallback(
    () =>
      loadDocuments()
        .then((documents) => {
          setInvoices(documents.invoices);
          setQuotations(documents.quotations);
        })
        .catch((error: unknown) => {
          console.error("Failed to load dashboard data:", error);
          setInvoices([]);
          setQuotations([]);
          setError("Failed to load your documents. Please try again.");
        })
        .finally(() => {
          setIsLoading(false);
        }),
    [loadDocuments]
  );

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const allDocuments = useMemo(
    () =>
      [...invoices, ...quotations].sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      ),
    [invoices, quotations]
  );

  const filteredDocuments = useMemo(() => {
    switch (activeTab) {
      case "invoices":
        return allDocuments.filter((doc) => doc.type === "invoice");
      case "quotations":
        return allDocuments.filter((doc) => doc.type === "quotation");
      default:
        return allDocuments;
    }
  }, [allDocuments, activeTab]);

  const recentDocuments = useMemo(
    () => filteredDocuments.slice(0, 5),
    [filteredDocuments]
  );

  const invoiceCount = invoices.length;
  const quotationCount = quotations.length;
  const hasDocuments = invoiceCount > 0 || quotationCount > 0;

  const handleNewInvoice = () => {
    void navigate({ to: "/invoice/$invoice", params: { invoice: "new" } });
  };

  const handleNewQuotation = () => {
    void navigate({
      to: "/quotation/$quotation",
      params: { quotation: "new" },
    });
  };

  const handleViewInvoices = () => {
    void navigate({ to: "/invoice" });
  };

  const handleViewQuotations = () => {
    void navigate({ to: "/quotation" });
  };

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    void loadData();
  };

  const handleDownloadBackup = () => {
    try {
      const count = backup.download();
      toast.success("Backup downloaded", {
        description: `${plural(count, "document")}. Keep the file somewhere safe, away from this browser.`,
      });
    } catch (downloadError) {
      console.error("Failed to create backup:", downloadError);
      toast.error("Couldn't create the backup");
    }
  };

  const handleRestoreFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    try {
      const result = backup.restore(await readJsonFile(file));
      toast.success("Backup restored", {
        description: describeRestore(result),
      });
      setError(null);
      void loadData();
    } catch (restoreError) {
      toast.error("Couldn't restore the backup", {
        description:
          restoreError instanceof Error
            ? restoreError.message
            : "The file could not be read.",
      });
    }
  };

  const isEmpty = !isLoading && !error && !hasDocuments;

  const newDocumentActions = (
    <>
      <Button onClick={handleNewQuotation}>
        <FileTextIcon size={16} />
        New quotation
      </Button>
      <Button onClick={handleNewInvoice} variant="primary">
        <ReceiptIcon size={16} />
        New invoice
      </Button>
    </>
  );

  return (
    <div className="flex flex-col gap-8">
      <PageHeader actions={!isEmpty && newDocumentActions} title="Dashboard" />

      {!isLoading && error && (
        <Surface variant="dashed">
          <EmptyState
            actions={
              <Button onClick={handleRetry} variant="primary">
                Try again
              </Button>
            }
            description={error}
            icon={
              <span className="text-bad">
                <WarningCircleIcon size={40} />
              </span>
            }
            title="Unable to load the dashboard"
          />
        </Surface>
      )}

      {isEmpty && (
        <Surface variant="dashed">
          <EmptyState
            actions={newDocumentActions}
            description="Create your first invoice or quotation to get started."
            icon={<PlusIcon size={40} />}
            title="Welcome"
          />
        </Surface>
      )}

      {(isLoading || (!error && hasDocuments)) && (
        <section className="flex flex-col gap-3">
          <h2 className="jt-label">Overview</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatsCard
              count={invoiceCount}
              icon={<ReceiptIcon size={24} />}
              isLoading={isLoading}
              label="Invoices"
              onClick={handleViewInvoices}
            />
            <StatsCard
              count={quotationCount}
              icon={<FileTextIcon size={24} />}
              isLoading={isLoading}
              label="Quotations"
              onClick={handleViewQuotations}
            />
          </div>
        </section>
      )}

      {(isLoading || (!error && hasDocuments)) && (
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="jt-label">Recent documents</h2>
            <TabFilter
              activeTab={activeTab}
              onTabChange={setActiveTab}
              tabs={TABS}
            />
          </div>

          <div className="flex flex-col gap-2">
            {isLoading ? (
              <>
                <DocumentListItemSkeleton />
                <DocumentListItemSkeleton />
                <DocumentListItemSkeleton />
                <DocumentListItemSkeleton />
                <DocumentListItemSkeleton />
              </>
            ) : recentDocuments.length > 0 ? (
              recentDocuments.map((doc) => (
                <DocumentListItem
                  client={doc.client}
                  currency={doc.currency}
                  date={doc.date}
                  documentId={doc.documentId}
                  id={doc.id}
                  key={`${doc.type}-${doc.id}`}
                  total={doc.total}
                  type={doc.type}
                  updatedAt={doc.updatedAt}
                  typeName={doc.typeName}
                  status={doc.status}
                />
              ))
            ) : (
              <Surface className="jt-muted py-10 text-center" variant="dashed">
                No {activeTab === "all" ? "documents" : activeTab} yet.
              </Surface>
            )}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="jt-label">Backup</h2>
        <Surface className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="jt-muted text-sm">
            Your documents are stored only in this browser, and clearing its
            data deletes them. Invoices and business records must be kept for 7
            years, so download a backup regularly and keep it somewhere safe.
            Restoring adds the documents from a backup without deleting any.
          </p>
          <div className="flex shrink-0 gap-2">
            <Button onClick={() => restoreInputRef.current?.click()}>
              <UploadIcon size={16} />
              Restore
            </Button>
            <input
              accept="application/json,.json"
              aria-label="Restore from a backup file"
              className="hidden"
              onChange={(event) => void handleRestoreFile(event)}
              ref={restoreInputRef}
              type="file"
            />
            <Button
              disabled={isLoading || !hasDocuments}
              onClick={handleDownloadBackup}
              variant="primary"
            >
              <DownloadIcon size={16} />
              Download backup
            </Button>
          </div>
        </Surface>
      </section>

      <EinvoiceHelp />
    </div>
  );
}
