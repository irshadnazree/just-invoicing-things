import {
  Button,
  Field,
  Input,
  NumberField,
  Select,
  Surface,
} from "@irshadnazree/just-things-ui";
import { CopyIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";

import { SectionHeading } from "@/shared/components/page-header";
import { formatCurrency } from "@/shared/lib/utils";

// WARNING: Show cents, but never round what's stored: Base UI rounds to maximumFractionDigits on blur
const MONEY_FORMAT = { minimumFractionDigits: 2, maximumFractionDigits: 20 };
const EXACT_FORMAT = { maximumFractionDigits: 20 };

/** A line item as the editor reads it. `code` is only shown when `onUpdateCode` is given. */
export type EditableLineItem = {
  name: string;
  details: Array<string>;
  quantity: number;
  rate: number;
  currency: string;
  code?: string;
};

/** Matches the stores' generic `updateItem` for the fields every document shares. */
export type UpdateLineItem = {
  (index: number, field: "name" | "currency", value: string): void;
  (index: number, field: "quantity" | "rate", value: number): void;
};

type LineItemEditorProps = {
  items: Array<EditableLineItem>;
  /** The document currency, used when an item has none of its own */
  currency: string;
  onAddItem: () => void;
  onDuplicateItem: (index: number) => void;
  onRemoveItem: (index: number) => void;
  onUpdateItem: UpdateLineItem;
  onAddItemDetail: (itemIndex: number) => void;
  onRemoveItemDetail: (itemIndex: number, detailIndex: number) => void;
  onUpdateItemDetail: (
    itemIndex: number,
    detailIndex: number,
    value: string
  ) => void;
  /** Adds a "Code" field to every item, as the invoice does */
  onUpdateCode?: (index: number, value: string) => void;
};

/** The "Line items" editor section shared by invoices and quotations. */
export function LineItemEditor({
  items,
  currency,
  onAddItem: addItem,
  onDuplicateItem: duplicateItem,
  onRemoveItem: removeItem,
  onUpdateItem: updateItem,
  onAddItemDetail: addItemDetail,
  onRemoveItemDetail: removeItemDetail,
  onUpdateItemDetail: updateItemDetail,
  onUpdateCode: updateCode,
}: LineItemEditorProps) {
  return (
    <section className="flex flex-col gap-4">
      <SectionHeading
        action={
          items.length > 0 && (
            <Button onClick={() => addItem()} size="sm" variant="link">
              <PlusIcon size={14} weight="bold" />
              Add item
            </Button>
          )
        }
      >
        Line items
      </SectionHeading>
      <div className="flex flex-col gap-4">
        {items.length === 0 && (
          <Surface
            className="flex flex-col items-center justify-center"
            variant="dashed"
          >
            <Button onClick={() => addItem()} size="sm">
              <PlusIcon size={14} weight="bold" />
              Add a line item
            </Button>
          </Surface>
        )}
        {items.map((item, itemIndex) => {
          const itemNumber = itemIndex + 1;
          const itemCurrency = item.currency || currency || "RM";

          return (
            <Surface
              className="flex flex-col gap-4"
              key={`item-${itemNumber}`}
              render={<article aria-label={`Item ${itemNumber}`} />}
            >
              <div className="flex items-center justify-between">
                <h3 className="jt-label">Item {itemNumber}</h3>
                <div className="flex items-center gap-1">
                  <Button
                    aria-label={`Duplicate item ${itemNumber}`}
                    iconOnly
                    onClick={() => duplicateItem(itemIndex)}
                    size="sm"
                    title="Duplicate"
                    variant="ghost"
                  >
                    <CopyIcon size={14} />
                  </Button>
                  <Button
                    aria-label={`Remove item ${itemNumber}`}
                    iconOnly
                    onClick={() => removeItem(itemIndex)}
                    size="sm"
                    title="Remove"
                    variant="ghost"
                  >
                    <TrashIcon size={14} />
                  </Button>
                </div>
              </div>

              <div
                className={
                  updateCode
                    ? "grid grid-cols-2 gap-4 md:grid-cols-5"
                    : "grid grid-cols-2 gap-4 md:grid-cols-4"
                }
              >
                <Field
                  className={
                    updateCode
                      ? "col-span-2 xl:col-span-3"
                      : "col-span-2 md:col-span-4"
                  }
                  label="Item name"
                >
                  <Input
                    onValueChange={(value) =>
                      updateItem(itemIndex, "name", value)
                    }
                    value={item.name}
                  />
                </Field>
                {updateCode && (
                  <Field label="Code">
                    <Input
                      inputClassName="jt-num"
                      onValueChange={(value) => updateCode(itemIndex, value)}
                      value={item.code}
                    />
                  </Field>
                )}
                <Field label="Quantity">
                  <NumberField
                    format={EXACT_FORMAT}
                    onValueChange={(value) =>
                      updateItem(itemIndex, "quantity", value ?? 0)
                    }
                    value={item.quantity || 0}
                  />
                </Field>
                <Field label="Rate">
                  <NumberField
                    format={MONEY_FORMAT}
                    onValueChange={(value) =>
                      updateItem(itemIndex, "rate", value ?? 0)
                    }
                    value={item.rate || 0}
                  />
                </Field>
                <Field label="Currency">
                  <Select
                    items={[
                      { value: "RM", label: "MYR" },
                      { value: "USD", label: "USD" },
                    ]}
                    onValueChange={(value) => {
                      if (value !== null) {
                        updateItem(itemIndex, "currency", value);
                      }
                    }}
                    value={itemCurrency}
                  />
                </Field>
                <Field label="Amount">
                  <Input
                    inputClassName="jt-num"
                    readOnly
                    value={formatCurrency(
                      item.quantity * item.rate || 0,
                      itemCurrency
                    )}
                  />
                </Field>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <h4 className="jt-label">Details</h4>
                  <Button
                    onClick={() => addItemDetail(itemIndex)}
                    size="sm"
                    variant="link"
                  >
                    <PlusIcon size={14} weight="bold" />
                    Add detail
                  </Button>
                </div>
                {item.details.map((detail, detailIndex) => (
                  <div
                    className="flex items-center gap-2"
                    key={`detail-${itemIndex}-${detailIndex}`}
                  >
                    <Input
                      aria-label={`Item ${itemNumber} detail ${detailIndex + 1}`}
                      className="flex-1"
                      onValueChange={(value) =>
                        updateItemDetail(itemIndex, detailIndex, value)
                      }
                      placeholder="Enter detail"
                      value={detail}
                    />
                    <Button
                      aria-label={`Remove detail ${detailIndex + 1}`}
                      iconOnly
                      onClick={() => removeItemDetail(itemIndex, detailIndex)}
                      size="sm"
                      title="Remove detail"
                      variant="ghost"
                    >
                      <TrashIcon size={14} />
                    </Button>
                  </div>
                ))}
              </div>
            </Surface>
          );
        })}
      </div>
    </section>
  );
}
