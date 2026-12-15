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

If revisited, the preferred shape is pdfcn's Forme base, isolated in `src/components/pdf/`, lazy-loaded on the preview routes, with the preview showing the real PDF in an iframe and a "Download PDF" action.

## Known improvements to the current setup

1. `@media print` in `src/styles.css` globally overrides Tailwind utilities (`.p-3`, `.p-6`, `.w-10`, `.w-32`, `.border-*`, `.text-sm`) with `!important`. Scope print rules to a document wrapper class or use `print:` variants.
2. The preview routes restore `document.title` with a 100 ms `setTimeout`. Use the `afterprint` event.
3. The amount-in-words suffix is hardcoded to "Ringgit Only" or "Dollars Only". Move it into `numberToWords` (`src/utils/format`) with a currency lookup and test it.
4. Replace the `&nbsp;` spacer rows with padding or margins.
5. Extract the shared document parts (header block, items table, totals) used by `src/routes/invoice/preview.tsx` and `src/routes/quotation/preview.tsx` into `src/components/document/`.
6. Verify that 2–3 page documents paginate cleanly, and consider a page footer such as "Invoice #123 · page 1/2".
