import { cn, formatDecimal } from "@/shared/lib/utils";

/** The fields of a line item that a printed document shows. */
export type DocumentLineItem = {
  name: string;
  details: Array<string>;
  quantity: number;
  rate: number;
  currency: string;
};

type DocumentItemRowProps = {
  item: DocumentLineItem;
  index: number;
  /** The document currency, used when the item has none of its own */
  currency: string;
  /** Horizontal alignment of the rate and amount cells */
  align: "center" | "left";
  /** Top-aligns every cell instead of centring them vertically */
  alignTop?: boolean;
  /** Printed after the item number, e.g. "." */
  numberSuffix?: string;
  /**
   * `block`: the name on its own line with a gap below.
   * `bold`: a semibold inline name, so the details follow without a gap.
   */
  name: "block" | "bold";
  /** `indented` indents the bullets; `inside` keeps them inside the cell's text edge */
  details: "indented" | "inside";
};

/**
 * One row of a printed document's items table: number, name with the mobile
 * quantity × rate line and details, then quantity, rate and amount.
 */
export function DocumentItemRow({
  item,
  index,
  currency,
  align,
  alignTop = false,
  numberSuffix = "",
  name,
  details,
}: DocumentItemRowProps) {
  const itemCurrency = item.currency || currency;
  const moneyAlign = align === "center" ? "text-center" : "text-left";
  const verticalAlign = alignTop ? "align-top" : undefined;

  return (
    <tr className="border-black border-b">
      <td
        className={cn(
          "border-black border-r p-3 max-sm:p-2 text-center",
          verticalAlign
        )}
      >
        {index + 1}
        {numberSuffix}
      </td>
      <td
        className={cn(
          "wrap-anywhere border-black border-r p-3 max-sm:p-2",
          verticalAlign
        )}
      >
        <span className={name === "bold" ? "mb-2 font-semibold" : "mb-2 block"}>
          {item.name}
        </span>
        <span className="mb-2 block tabular-nums sm:hidden">
          {item.quantity} × {itemCurrency} {item.rate}
        </span>
        {item.details.length > 0 && (
          <ul
            className={
              details === "inside"
                ? "list-inside list-disc space-y-1 text-sm"
                : "ml-4 list-disc space-y-1 text-sm"
            }
          >
            {item.details.map((detail, idx) => (
              <li key={`detail-${index}-${idx}-${detail}`}>{detail}</li>
            ))}
          </ul>
        )}
      </td>
      <td
        className={cn(
          "border-black border-r p-3 text-center max-sm:hidden",
          verticalAlign
        )}
      >
        {item.quantity}
      </td>
      <td
        className={cn(
          "border-black border-r p-3 tabular-nums max-sm:hidden",
          moneyAlign,
          verticalAlign
        )}
      >
        {itemCurrency} {item.rate}
      </td>
      <td
        className={cn(
          "whitespace-nowrap p-3 max-sm:p-2 tabular-nums",
          moneyAlign,
          verticalAlign
        )}
      >
        {itemCurrency} {formatDecimal(item.quantity * item.rate, 2)}
      </td>
    </tr>
  );
}
