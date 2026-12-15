import { Button, EmptyState, Surface } from "@irshadnazree/just-things-ui";
import {
  FileTextIcon,
  PlusIcon,
  ReceiptIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  DocumentListItem,
  DocumentListItemSkeleton,
} from "@/features/dashboard/components/DocumentListItem";
import { StatsCard } from "@/features/dashboard/components/StatsCard";
import { TabFilter } from "@/features/dashboard/components/TabFilter";
import { PageHeader } from "@/shared/components/page-header";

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

/** Counts, recent documents and shortcuts to create an invoice or quotation. */
export function DashboardPage({
  loadDocuments,
}: {
  loadDocuments: LoadDashboardDocuments;
}) {
  const navigate = useNavigate();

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

  const isEmpty = !isLoading && !error && !hasDocuments;

  const newDocumentActions = (
    <>
      <Button onClick={handleNewQuotation}>
        <FileTextIcon size={16} weight="duotone" />
        New quotation
      </Button>
      <Button onClick={handleNewInvoice} variant="primary">
        <ReceiptIcon size={16} weight="duotone" />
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
              <WarningCircleIcon
                className="text-bad"
                size={40}
                weight="duotone"
              />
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
            icon={<PlusIcon size={40} weight="duotone" />}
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
              icon={<ReceiptIcon size={24} weight="duotone" />}
              isLoading={isLoading}
              label="Invoices"
              onClick={handleViewInvoices}
            />
            <StatsCard
              count={quotationCount}
              icon={<FileTextIcon size={24} weight="duotone" />}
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
    </div>
  );
}
