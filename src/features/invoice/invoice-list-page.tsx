import {
  Button,
  ConfirmDialog,
  Input,
  ReceiptIcon,
  Spinner,
  Tag,
  TrashIcon,
} from "@irshadnazree/just-things-ui";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { generateId } from "@/features/invoice/storage";
import { initialFormData, useInvoiceStore } from "@/features/invoice/store";
import { documentName } from "@/features/invoice/titles";
import type {
  InvoiceFormData,
  InvoiceListItem,
} from "@/features/invoice/types";
import EmptyListView from "@/shared/components/history/empty-list-view";
import NoResultSection from "@/shared/components/history/no-result-view";
import TableView from "@/shared/components/history/table-view";
import type { TableColumn } from "@/shared/components/history/table-view";
import { PageHeader } from "@/shared/components/page-header";
import { calculateInvoiceTotal, formatCurrency } from "@/shared/lib/utils";

/** The saved invoices: search, open, duplicate and delete. */
export function InvoiceListPage() {
  const {
    bulkDeleteInvoices,
    deleteInvoice,
    duplicateInvoice,
    getAllInvoices,
    getAllInvoicesAsync,
  } = useInvoiceStore();
  const router = useRouter();

  const [invoices, setInvoices] = useState<Array<InvoiceFormData>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [selectedInvoices, setSelectedInvoices] = useState<Set<string>>(
    new Set()
  );
  const [pendingBulkDelete, setPendingBulkDelete] = useState(false);

  const formattedInvoices = useMemo(
    () =>
      invoices.map((invoice) => {
        return {
          id: invoice.id,
          invoiceId: invoice.invoiceId,
          invoiceFor: invoice.invoiceTo?.company || "Unknown Company",
          invoiceDate: invoice.invoiceDate,
          total: calculateInvoiceTotal(invoice),
          currency: invoice.currency || "RM",
          createdAt: invoice.createdAt,
          updatedAt: invoice.updatedAt,
          documentType: invoice.documentType,
          status: invoice.status,
        } satisfies InvoiceListItem;
      }),
    [invoices]
  );

  const filteredInvoices = useMemo(() => {
    if (!searchTerm) {
      return formattedInvoices;
    }

    const lowerSearchTerm = searchTerm.toLowerCase();
    return formattedInvoices.filter(
      (invoice) =>
        invoice.invoiceFor.toLowerCase().includes(lowerSearchTerm) ||
        invoice.invoiceId.toLowerCase().includes(lowerSearchTerm)
    );
  }, [formattedInvoices, searchTerm]);

  const sortedInvoices = useMemo(
    () =>
      [...filteredInvoices].sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      ),
    [filteredInvoices]
  );

  function handleCreateInvoice() {
    const newInvoice = generateId(initialFormData);

    handleOpenInvoice(newInvoice.id);
  }

  function handleOpenInvoice(id: string) {
    void router.navigate({
      to: "/invoice/$invoice",
      params: { invoice: id },
    });
  }

  const columns: Array<TableColumn<InvoiceListItem>> = [
    {
      key: "invoiceId",
      label: "No.",
      width: "w-36",
      cellClassName: "whitespace-nowrap",
      renderCell: (invoice) => (
        <Button
          className="jt-num max-w-full justify-start"
          onClick={() => handleOpenInvoice(invoice.id)}
          title={invoice.invoiceId || "No ID"}
          variant="link"
        >
          <span className="truncate">{invoice.invoiceId || "No ID"}</span>
        </Button>
      ),
    },
    {
      key: "invoiceDate",
      label: "Date",
      width: "w-32",
      cellClassName: "whitespace-nowrap",
      renderCell: (invoice) => invoice.invoiceDate,
    },
    {
      key: "invoiceFor",
      label: "Client",
      cellClassName: "min-w-0",
      renderCell: (invoice) => (
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate" title={invoice.invoiceFor}>
            {invoice.invoiceFor}
          </span>
          {invoice.documentType && (
            <Tag className="shrink-0">{documentName(invoice.documentType)}</Tag>
          )}
          {invoice.status && (
            <Tag
              className="shrink-0"
              tone={invoice.status === "issued" ? "good" : "bad"}
            >
              {invoice.status === "issued" ? "Issued" : "Cancelled"}
            </Tag>
          )}
        </span>
      ),
    },
    {
      key: "total",
      label: "Total",
      width: "w-40",
      cellClassName: "jt-num whitespace-nowrap",
      numeric: true,
      renderCell: (invoice) => formatCurrency(invoice.total, invoice.currency),
    },
  ];

  // WARNING: A selection can't outlive the search that showed it, or bulk delete could hit hidden rows
  function handleSearch(value: string) {
    setSearchTerm(value);
    setSelectedInvoices(new Set());
  }

  function deleteWarning(ids: Iterable<string>) {
    const idSet = new Set(ids);
    return invoices.some((invoice) => idSet.has(invoice.id) && invoice.status)
      ? "Issued and cancelled invoices are records you must keep for 7 years. Download a backup first. This can't be undone."
      : "This can't be undone.";
  }

  function cancelDelete() {
    setPendingDeleteId(null);
  }

  function confirmDelete() {
    if (pendingDeleteId) {
      deleteInvoice(pendingDeleteId);
      setInvoices(getAllInvoices());
      setPendingDeleteId(null);
    }
  }

  function handleBulkDelete() {
    if (selectedInvoices.size > 0) {
      setPendingBulkDelete(true);
    }
  }

  function cancelBulkDelete() {
    setPendingBulkDelete(false);
  }

  function confirmBulkDelete() {
    bulkDeleteInvoices([...selectedInvoices]);
    setInvoices(getAllInvoices());
    setSelectedInvoices(new Set());
    setPendingBulkDelete(false);
  }

  useEffect(() => {
    const loadInvoices = async () => {
      try {
        const loadedInvoices = await getAllInvoicesAsync();
        setInvoices(loadedInvoices);
      } catch (error) {
        console.error("Failed to load invoices:", error);
        setInvoices([]);
      } finally {
        setIsLoading(false);
      }
    };

    void loadInvoices();
  }, [getAllInvoicesAsync]);

  if (isLoading) {
    return (
      <section className="flex flex-col gap-6">
        <div className="flex min-h-96 items-center justify-center">
          <Spinner label="Loading invoices" size="lg" />
        </div>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-6">
      <ConfirmDialog
        confirmLabel="Delete"
        description={deleteWarning(pendingDeleteId ? [pendingDeleteId] : [])}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
        open={pendingDeleteId !== null}
        title="Delete this invoice?"
        tone="danger"
      />

      <ConfirmDialog
        confirmLabel={`Delete ${selectedInvoices.size}`}
        description={deleteWarning(selectedInvoices)}
        onConfirm={confirmBulkDelete}
        onCancel={cancelBulkDelete}
        open={pendingBulkDelete}
        title={`Delete ${selectedInvoices.size} ${selectedInvoices.size === 1 ? "invoice" : "invoices"}?`}
        tone="danger"
      />

      <PageHeader
        actions={
          <>
            {selectedInvoices.size > 0 && (
              <Button onClick={handleBulkDelete} variant="danger">
                <TrashIcon size={16} />
                Delete {selectedInvoices.size}
              </Button>
            )}
            <Input
              aria-label="Search invoices"
              className="min-w-0 flex-1 sm:w-64 sm:flex-none"
              onValueChange={handleSearch}
              placeholder="Search invoices"
              type="search"
              value={searchTerm}
            />
            {invoices.length > 0 && (
              <Button onClick={handleCreateInvoice} variant="primary">
                <ReceiptIcon size={16} />
                New invoice
              </Button>
            )}
          </>
        }
        title="Invoices"
      />

      {sortedInvoices.length === 0 && searchTerm !== "" && (
        <NoResultSection setSearchTerm={handleSearch} title="invoices" />
      )}
      {invoices.length === 0 && searchTerm === "" && (
        <EmptyListView handleCreate={handleCreateInvoice} title="invoices" />
      )}

      {sortedInvoices.length > 0 && (
        <TableView
          caption={`Showing ${sortedInvoices.length} of ${formattedInvoices.length} invoices`}
          columns={columns}
          duplicateItem={duplicateInvoice}
          getItemLabel={(item) => item.invoiceId || item.id}
          items={sortedInvoices}
          loadItems={getAllInvoicesAsync}
          openItem={handleOpenInvoice}
          setItems={setInvoices}
          setPendingDeleteId={setPendingDeleteId}
          setSelectedItems={setSelectedInvoices}
          selectedItems={selectedInvoices}
        />
      )}
    </section>
  );
}
