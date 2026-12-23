import {
  ArrowUUpLeftIcon,
  Button,
  CheckIcon,
  ConfirmDialog,
  DownloadIcon,
  EyeIcon,
  UploadIcon,
  useToast,
} from "@irshadnazree/just-things-ui";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import FormWrapper from "@/features/invoice/components/form-wrapper";
import { issueInvoice } from "@/features/invoice/lifecycle";
import { LockedInvoiceView } from "@/features/invoice/locked-invoice-view";
import {
  isInvoiceNumberTaken,
  isInvoiceValid,
} from "@/features/invoice/storage";
import { useInvoiceStore } from "@/features/invoice/store";
import { documentName } from "@/features/invoice/titles";
import type { InvoiceFormData } from "@/features/invoice/types";
import { useLockedInvoiceSync } from "@/features/invoice/use-locked-invoice-sync";
import { PageHeader } from "@/shared/components/page-header";
import { SaveStatus } from "@/shared/components/save-status";
import { useNavigationWarning } from "@/shared/components/use-navigation-warning";
import { exportJSON, readJsonFile } from "@/shared/lib/utils";

function describeSaveFailure(): string {
  const { status } = useInvoiceStore.getState().formData;
  if (status) {
    return `It was already ${status} in another tab. Your last edits weren't saved.`;
  }
  return "The browser refused the write. Its storage may be full.";
}

/** Creates or edits the invoice `invoiceId` ("new" for a fresh one), autosaving as it goes. */
export function InvoiceEditorPage({ invoiceId }: { invoiceId: string }) {
  const router = useRouter();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasPendingSave = useRef(false);
  const [savedFormData, setSavedFormData] = useState<InvoiceFormData | null>(
    null
  );
  const [isConfirmingIssue, setIsConfirmingIssue] = useState(false);

  const { formData, importJSON, loadInvoice, initializeInvoice, saveInvoice } =
    useInvoiceStore();

  const isSaving =
    Boolean(formData.id) &&
    isInvoiceValid(formData) &&
    savedFormData !== formData;

  const hasUnsavedChanges = Boolean(
    formData.id &&
    formData.id !== "" &&
    !isInvoiceValid(formData) &&
    ([formData.invoiceFrom, formData.invoiceTo].some((party) =>
      Object.values(party).some(
        (value) => typeof value === "string" && value.trim() !== ""
      )
    ) ||
      formData.bankAccount.trim() !== "" ||
      formData.reductionAmount !== 0 ||
      formData.items.length > 0)
  );

  const {
    isDialogOpen,
    confirmNavigation,
    cancelNavigation,
    title,
    description,
    confirmLabel,
    cancelLabel,
  } = useNavigationWarning({
    enabled: hasUnsavedChanges,
    allowedPaths: ["/invoice/preview"],
    title: "Unsaved changes",
    description:
      "You have started filling out this invoice but haven't saved it yet. If you leave now, your progress will be lost.",
    confirmLabel: "Leave",
    cancelLabel: "Stay",
  });

  useEffect(() => {
    // WARNING: Persist the previous invoice's last edits before replacing it in the store
    if (hasPendingSave.current) {
      hasPendingSave.current = false;
      saveInvoice();
    }
    if (invoiceId === "new") {
      initializeInvoice();
    } else {
      // WARNING: An unsaved draft is only in memory, so keep it rather than reloading from storage
      if (useInvoiceStore.getState().formData.id === invoiceId) {
        return;
      }
      const loaded = loadInvoice(invoiceId);
      if (!loaded) {
        initializeInvoice();
        void router.navigate({
          to: "/invoice/$invoice",
          params: { invoice: "new" },
        });
      }
    }
  }, [invoiceId, loadInvoice, initializeInvoice, router, saveInvoice]);

  useLockedInvoiceSync();

  useEffect(() => {
    if (!formData.id || formData.status || !isInvoiceValid(formData)) {
      return;
    }

    hasPendingSave.current = true;

    const timeoutId = setTimeout(() => {
      hasPendingSave.current = false;
      const success = saveInvoice();
      setSavedFormData(formData);

      if (!success) {
        toast.error("Failed to save invoice", {
          description: describeSaveFailure(),
        });
      }
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [formData, saveInvoice, toast]);

  // WARNING: Leaving within the debounce window would otherwise drop the last edits
  useEffect(
    () => () => {
      if (hasPendingSave.current) {
        hasPendingSave.current = false;
        saveInvoice();
      }
    },
    [saveInvoice]
  );

  function handleIssue() {
    setIsConfirmingIssue(false);
    hasPendingSave.current = false;
    const { id, invoiceId: number } = formData;
    if (!saveInvoice() || !issueInvoice(id)) {
      toast.error("Couldn't mark it as issued", {
        description: isInvoiceNumberTaken(number, id)
          ? `Another document already uses ${number}.`
          : describeSaveFailure(),
      });
      return;
    }
    loadInvoice(id);
    void router.navigate({
      to: "/invoice/$invoice",
      params: { invoice: id },
      replace: true,
    });
  }

  const handleExportJSON = () => {
    const exportData = {
      ...formData,
      items: formData.items.map((item) => ({
        ...item,
        amount: item.quantity * item.rate,
      })),
    };
    exportJSON(exportData, `invoice-${formData.invoiceId}.json`);
  };

  const handleImportJSON = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      const jsonData = await readJsonFile(file);
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- imported JSON is trusted to be an export from this app
      importJSON(jsonData as Parameters<typeof importJSON>[0]);

      event.target.value = "";
    } catch (error) {
      console.error(
        "Failed to import JSON file. Please check the file format.",
        error
      );
    }
  };

  if (formData.status) {
    return <LockedInvoiceView invoice={formData} onExport={handleExportJSON} />;
  }

  const name = documentName(formData.documentType);
  const canIssue =
    isInvoiceValid(formData) &&
    !isInvoiceNumberTaken(formData.invoiceId, formData.id);

  return (
    <section className="flex flex-col gap-6">
      <PageHeader
        actions={
          <>
            <Button
              aria-label="Import JSON"
              iconOnly
              onClick={() => fileInputRef.current?.click()}
              title="Import JSON"
            >
              <UploadIcon size={16} />
            </Button>
            <input
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => void handleImportJSON(event)}
              ref={fileInputRef}
              tabIndex={-1}
              type="file"
            />
            <Button
              aria-label="Export JSON"
              iconOnly
              onClick={handleExportJSON}
              title="Export JSON"
            >
              <DownloadIcon size={16} />
            </Button>
            {canIssue && (
              <Button onClick={() => setIsConfirmingIssue(true)}>
                <CheckIcon size={16} />
                Mark as issued
              </Button>
            )}
            {formData.id && formData.id !== "" && (
              <Button
                onClick={() => void router.navigate({ to: "/invoice/preview" })}
                variant="primary"
              >
                <EyeIcon size={16} />
                Preview
              </Button>
            )}
          </>
        }
        leading={
          <Button
            aria-label="Back to invoices"
            iconOnly
            onClick={() => void router.navigate({ to: "/invoice" })}
            variant="ghost"
          >
            <ArrowUUpLeftIcon size={16} />
          </Button>
        }
        status={<SaveStatus saving={isSaving} />}
        title={`${invoiceId === "new" ? "Create" : "Edit"} ${name.toLowerCase()}`}
      />
      <FormWrapper />

      <ConfirmDialog
        confirmLabel="Mark as issued"
        description={
          formData.documentType
            ? "You won't be able to edit it afterwards. To correct it, you cancel and replace it."
            : "You won't be able to edit it afterwards. To correct it, you cancel and replace it, or add a credit or debit note."
        }
        onConfirm={handleIssue}
        onCancel={() => setIsConfirmingIssue(false)}
        open={isConfirmingIssue}
        title={`Mark ${formData.invoiceId} as issued?`}
      />

      <ConfirmDialog
        cancelLabel={cancelLabel}
        confirmLabel={confirmLabel}
        description={description}
        onConfirm={confirmNavigation}
        onCancel={cancelNavigation}
        open={isDialogOpen}
        title={title}
        tone="danger"
      />
    </section>
  );
}
