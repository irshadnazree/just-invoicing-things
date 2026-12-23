import type { ReactNode } from "react";

type DocumentSheetProps = {
  /** Outer border of the sheet: 1px for invoices, 2px for quotations */
  border: "thin" | "thick";
  children: ReactNode;
};

/** The white paper a document is printed on, which `styles.css` scopes the print rules to. */
export function DocumentSheet({ border, children }: DocumentSheetProps) {
  return (
    <div className="document-preview-shell w-full overflow-x-auto pr-px font-sans max-sm:text-sm">
      <div
        className={
          border === "thick"
            ? "border-2 border-black bg-white text-black sm:min-w-150"
            : "border border-black bg-white text-black sm:min-w-150"
        }
      >
        {children}
      </div>
    </div>
  );
}
