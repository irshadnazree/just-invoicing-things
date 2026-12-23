import {
  ArrowUUpLeftIcon,
  Button,
  ConfirmDialog,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DownloadIcon,
  EyeIcon,
  Field,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Surface,
  Tag,
  useToast,
} from "@irshadnazree/just-things-ui";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { InvoiceSheet } from "@/features/invoice/components/invoice-sheet";
import {
  cancelInvoice,
  createNote,
  recordEinvoiceId,
  recordReceipt,
  replaceInvoice,
} from "@/features/invoice/lifecycle";
import { findInvoiceById } from "@/features/invoice/storage";
import { useInvoiceStore } from "@/features/invoice/store";
import { documentName } from "@/features/invoice/titles";
import type { InvoiceFormData } from "@/features/invoice/types";
import { DocumentSheet } from "@/shared/components/document/document-sheet";
import { PageHeader } from "@/shared/components/page-header";
import { localDateStamp, openDatePicker } from "@/shared/lib/date-input";

type OpenDialog = "cancel" | "replace" | "payment" | "einvoice" | null;

type DialogFormProps = {
  invoice: InvoiceFormData;
  onClose: () => void;
  onDone: (saved: InvoiceFormData | null) => void;
};

function PaymentDialog({ invoice, onClose, onDone }: DialogFormProps) {
  const [date, setDate] = useState(() => localDateStamp());
  const [method, setMethod] = useState("Bank transfer");

  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open>
      <DialogContent>
        <DialogTitle>Record payment</DialogTitle>
        <DialogBody>
          <div className="flex flex-col gap-4">
            <Field label="Payment date" required>
              <Input
                onClick={openDatePicker}
                onValueChange={setDate}
                required
                type="date"
                value={date}
              />
            </Field>
            <Field label="Payment method" required>
              <Input onValueChange={setMethod} required value={method} />
            </Field>
          </div>
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
          <Button
            disabled={!date || !method.trim()}
            onClick={() =>
              onDone(recordReceipt(invoice.id, { date, method: method.trim() }))
            }
            variant="primary"
          >
            Create receipt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EinvoiceDialog({ invoice, onClose, onDone }: DialogFormProps) {
  const [einvoiceId, setEinvoiceId] = useState(invoice.einvoiceId ?? "");

  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open>
      <DialogContent>
        <DialogTitle>e-Invoice ID</DialogTitle>
        <DialogBody>
          <Field
            description="The ID MyInvois gave this document. It prints on the PDF."
            label="e-Invoice ID"
          >
            <Input
              inputClassName="jt-num"
              onValueChange={setEinvoiceId}
              value={einvoiceId}
            />
          </Field>
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
          <Button
            onClick={() => onDone(recordEinvoiceId(invoice.id, einvoiceId))}
            variant="primary"
          >
            Save ID
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function describe(invoice: InvoiceFormData): string {
  if (invoice.status === "cancelled") {
    return invoice.replacedBy
      ? `Cancelled and replaced by ${invoice.replacedBy}. It stays in your records.`
      : "Cancelled. It stays in your records.";
  }
  if (invoice.receipt) {
    return `Paid on ${invoice.receipt.date}, receipt ${invoice.receipt.number}. It can't be edited.`;
  }
  return invoice.documentType
    ? "Issued, so it can't be edited. To correct it, cancel and replace it."
    : "Issued, so it can't be edited. To correct it, cancel and replace it, or add a credit or debit note.";
}

/** An issued or cancelled document: read-only, with the actions that are still allowed. */
export function LockedInvoiceView({
  invoice,
  onExport,
}: {
  invoice: InvoiceFormData;
  onExport: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const loadInvoice = useInvoiceStore((state) => state.loadInvoice);
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);

  const name = documentName(invoice.documentType);
  const isIssued = invoice.status === "issued";
  const isPayable = isIssued && !invoice.documentType && !invoice.receipt;
  const isCancellable = isIssued && !invoice.receipt;
  const hasMenu = isIssued;
  const close = () => setOpenDialog(null);

  function open(id: string) {
    void router.navigate({ to: "/invoice/$invoice", params: { invoice: id } });
  }

  function report(saved: InvoiceFormData | null): saved is InvoiceFormData {
    close();
    if (!saved) {
      const isStale =
        findInvoiceById(invoice.id)?.updatedAt !== invoice.updatedAt;
      toast.error("Couldn't save the change", {
        description: isStale
          ? "It was changed in another tab. Check it and try again."
          : "The browser refused the write. Its storage may be full.",
      });
      if (isStale) {
        loadInvoice(invoice.id);
      }
      return false;
    }
    return true;
  }

  function reload(saved: InvoiceFormData | null) {
    if (report(saved)) {
      loadInvoice(invoice.id);
    }
  }

  function openDraft(draft: InvoiceFormData | null) {
    if (report(draft)) {
      open(draft.id);
    }
  }

  return (
    <section className="document-preview-page flex flex-col gap-6">
      <PageHeader
        actions={
          <>
            <Button
              aria-label="Export JSON"
              iconOnly
              onClick={onExport}
              title="Export JSON"
            >
              <DownloadIcon size={16} />
            </Button>
            {hasMenu && (
              <Menu>
                <MenuTrigger chevron render={<Button />}>
                  Actions
                </MenuTrigger>
                <MenuContent align="end">
                  {isPayable && (
                    <MenuItem onSelect={() => setOpenDialog("payment")}>
                      Record payment
                    </MenuItem>
                  )}
                  {invoice.receipt && (
                    <MenuItem
                      onSelect={() =>
                        void router.navigate({ to: "/invoice/receipt" })
                      }
                    >
                      View receipt
                    </MenuItem>
                  )}
                  <MenuItem onSelect={() => setOpenDialog("einvoice")}>
                    {invoice.einvoiceId
                      ? "Change e-Invoice ID"
                      : "Add e-Invoice ID"}
                  </MenuItem>
                  {!invoice.documentType && (
                    <>
                      <MenuItem
                        onSelect={() =>
                          openDraft(createNote(invoice.id, "credit-note"))
                        }
                      >
                        New credit note
                      </MenuItem>
                      <MenuItem
                        onSelect={() =>
                          openDraft(createNote(invoice.id, "debit-note"))
                        }
                      >
                        New debit note
                      </MenuItem>
                    </>
                  )}
                  {isCancellable && (
                    <>
                      <MenuSeparator />
                      <MenuItem onSelect={() => setOpenDialog("replace")}>
                        Cancel and replace
                      </MenuItem>
                      <MenuItem
                        destructive
                        onSelect={() => setOpenDialog("cancel")}
                      >
                        Cancel {name.toLowerCase()}
                      </MenuItem>
                    </>
                  )}
                </MenuContent>
              </Menu>
            )}
            <Button
              onClick={() => void router.navigate({ to: "/invoice/preview" })}
              variant="primary"
            >
              <EyeIcon size={16} />
              Preview
            </Button>
          </>
        }
        className="print:hidden"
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
        status={
          <Tag tone={isIssued ? "good" : "bad"}>
            {isIssued ? "Issued" : "Cancelled"}
          </Tag>
        }
        title={name}
      />

      <Surface className="wrap-anywhere print:hidden">
        {describe(invoice)}
      </Surface>

      <DocumentSheet border="thin">
        <InvoiceSheet invoice={invoice} />
      </DocumentSheet>

      <ConfirmDialog
        cancelLabel="Keep it"
        confirmLabel={`Cancel ${name.toLowerCase()}`}
        description="It stays in your records, marked Cancelled, and prints that way. This can't be undone."
        onConfirm={() => reload(cancelInvoice(invoice.id))}
        onCancel={close}
        open={openDialog === "cancel"}
        title={`Cancel ${invoice.invoiceId}?`}
        tone="danger"
      />
      <ConfirmDialog
        cancelLabel="Keep it"
        confirmLabel="Cancel and replace"
        description="This one is marked Cancelled and you get a new draft with the same details and the next number. This can't be undone."
        onConfirm={() => openDraft(replaceInvoice(invoice.id))}
        onCancel={close}
        open={openDialog === "replace"}
        title={`Replace ${invoice.invoiceId}?`}
        tone="danger"
      />
      {openDialog === "payment" && (
        <PaymentDialog invoice={invoice} onClose={close} onDone={reload} />
      )}
      {openDialog === "einvoice" && (
        <EinvoiceDialog invoice={invoice} onClose={close} onDone={reload} />
      )}
    </section>
  );
}
