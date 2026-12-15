# 0001: Keep browser printing for PDFs

- Status: Accepted
- Date: 2026-12-09

## Context

The invoice and quotation previews produce PDFs through `window.print()` and the `@media print` rules in `src/styles.css`. Two alternatives were evaluated:

- **`@ui-sdk/core` / `@ui-sdk/react`**: headless behaviour primitives (focus, keyboard, dialogs). They have no PDF rendering, so they cannot replace the print flow.
- **[pdfcn](https://www.pdfcn.dev/)**: shadcn-style copy-in PDF components built on Forme (`@formepdf/react`, MIT) or Takumi (license not stated). Both render to PDF bytes in the browser or on Cloudflare Workers via WASM.

## Decision

Keep browser printing and improve it instead of adopting pdfcn.

pdfcn would add a 7.66 MB WASM renderer (Forme), a second styling system outside `just-things-ui` and `--jt-*` tokens, a manually synced theme (palette, Geist TTF, radii), and an AGENTS.md exception. The current documents are simple bordered tables that print reliably, so that cost is not justified yet.

## Revisit when

Any of these become true:

- PDFs must be generated without a browser (emailing or attaching invoices server side).
- Printing on mobile, especially iOS Safari, is a real pain point.
- Output must be identical across browsers.

If revisited, the preferred shape is pdfcn's Forme base, isolated in `src/shared/components/pdf/`, lazy-loaded on the preview routes, with the preview showing the real PDF in an iframe and a "Download PDF" action.

## Known improvements to the current setup

Done (2026-12-15):

1. The `@media print` rules in `src/styles.css` are unlayered, so they beat Tailwind utilities without `!important`, and everything that resizes the document is scoped to `.document-preview-shell`.
2. `printWithTitle` (`src/shared/lib/print.ts`) sets the PDF file name through `document.title` and restores it on `afterprint` instead of after a 100 ms `setTimeout`.
3. `numberToWords(amount, currency)` (`src/features/invoice/format.ts`) adds the currency words from a lookup and spells the cents, e.g. "… Ringgit And Forty Nine Sen Only".
4. The `&nbsp;` spacer rows are gone; the invoice uses padding instead.
5. Long documents paginate cleanly: rows don't split, the table header repeats on each page, the totals print once at the end (the `tfoot` no longer repeats on every page), the site footer is hidden, and every page carries a "Page n of m" footer. Checked with a 22-item invoice and quotation printed through Chrome (4 pages each).

Done (2026-12-15, later):

6. The parts the two printed documents share live in `src/shared/components/document/`: `DocumentPreviewPage` (header with back and print buttons, empty state, `.document-preview-shell` and the bordered sheet), `DocumentItemRow` (one items table row) and `DocumentTotalRow` (a label/value footer row). Their deliberate differences are props: the sheet border (1px invoice, 2px quotation), the rate/amount alignment (centred vs left), top-aligned cells and the "1." number, the item name style, and indented vs `list-inside` details. The header blocks and the table heads differ in layout, so they stay in `src/features/invoice/invoice-preview-page.tsx` and `src/features/quotation/quotation-preview-page.tsx`.
