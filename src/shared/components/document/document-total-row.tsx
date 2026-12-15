import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

type DocumentTotalRowProps = {
  label: ReactNode;
  value: ReactNode;
  /** Horizontal alignment of the label and value cells */
  align: "center" | "left";
  boldLabel?: boolean;
  boldValue?: boolean;
};

/**
 * A label and value row in a printed document's items table footer, under the rate and
 * amount columns. Expects the five-column items table.
 */
export function DocumentTotalRow({
  label,
  value,
  align,
  boldLabel = false,
  boldValue = false,
}: DocumentTotalRowProps) {
  const textAlign = align === "center" ? "text-center" : "text-left";

  return (
    <tr className="border-black border-b">
      <td />
      <td className="max-sm:hidden" colSpan={2} />
      <td
        className={cn(
          "whitespace-nowrap border-black border-x p-3 max-sm:p-2",
          textAlign,
          boldLabel && "font-bold"
        )}
      >
        {label}
      </td>
      <td
        className={cn(
          "whitespace-nowrap p-3 max-sm:p-2 tabular-nums",
          textAlign,
          boldValue && "font-bold"
        )}
      >
        {value}
      </td>
    </tr>
  );
}
