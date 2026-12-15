import {
  useInvoiceAddItem,
  useInvoiceAddItemDetail,
  useInvoiceCurrency,
  useInvoiceDuplicateItem,
  useInvoiceItems,
  useInvoiceRemoveItem,
  useInvoiceRemoveItemDetail,
  useInvoiceUpdateItem,
  useInvoiceUpdateItemDetail,
} from "@/features/invoice/store";
import { LineItemEditor } from "@/shared/components/line-item-editor";

export default function LineItemSection() {
  const currency = useInvoiceCurrency();
  const items = useInvoiceItems();
  const addItem = useInvoiceAddItem();
  const duplicateItem = useInvoiceDuplicateItem();
  const removeItem = useInvoiceRemoveItem();
  const updateItem = useInvoiceUpdateItem();
  const addItemDetail = useInvoiceAddItemDetail();
  const removeItemDetail = useInvoiceRemoveItemDetail();
  const updateItemDetail = useInvoiceUpdateItemDetail();

  return (
    <LineItemEditor
      currency={currency}
      items={items}
      onAddItem={addItem}
      onAddItemDetail={addItemDetail}
      onDuplicateItem={duplicateItem}
      onRemoveItem={removeItem}
      onRemoveItemDetail={removeItemDetail}
      onUpdateCode={(index, value) => updateItem(index, "code", value)}
      onUpdateItem={updateItem}
      onUpdateItemDetail={updateItemDetail}
    />
  );
}
