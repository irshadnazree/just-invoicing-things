import {
  useAddItem,
  useAddItemDetail,
  useDuplicateItem,
  useQuotationItems,
  useQuotationPaymentConfig,
  useRemoveItem,
  useRemoveItemDetail,
  useUpdateItem,
  useUpdateItemDetail,
} from "@/features/quotation/store";
import { LineItemEditor } from "@/shared/components/line-item-editor";

export default function LineItemSection() {
  const { currency } = useQuotationPaymentConfig();
  const items = useQuotationItems();
  const addItem = useAddItem();
  const duplicateItem = useDuplicateItem();
  const removeItem = useRemoveItem();
  const updateItem = useUpdateItem();
  const addItemDetail = useAddItemDetail();
  const removeItemDetail = useRemoveItemDetail();
  const updateItemDetail = useUpdateItemDetail();

  return (
    <LineItemEditor
      currency={currency}
      items={items}
      onAddItem={addItem}
      onAddItemDetail={addItemDetail}
      onDuplicateItem={duplicateItem}
      onRemoveItem={removeItem}
      onRemoveItemDetail={removeItemDetail}
      onUpdateItem={updateItem}
      onUpdateItemDetail={updateItemDetail}
    />
  );
}
