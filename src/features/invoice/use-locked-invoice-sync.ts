import { useEffect } from "react";

import { invoiceBackupCollection } from "@/features/invoice/storage";
import { useInvoiceStore } from "@/features/invoice/store";

/**
 * Swaps the open invoice for the stored one once that is issued, cancelled or paid in another
 * tab, so no page keeps showing or printing an editable copy of a locked document.
 */
export function useLockedInvoiceSync() {
  const id = useInvoiceStore((state) => state.formData.id);
  const syncLockedInvoice = useInvoiceStore((state) => state.syncLockedInvoice);

  useEffect(() => {
    syncLockedInvoice();

    function handleStorage(event: StorageEvent) {
      if (event.key === null || event.key === invoiceBackupCollection.key) {
        syncLockedInvoice();
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [id, syncLockedInvoice]);
}
