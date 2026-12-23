# Agent notes

## Driving the app as an agent

Create, read and update quotations and invoices through the page API instead of filling in the editor. Full reference: [`public/llms.txt`](public/llms.txt) (served at `https://finance.ruxera.com/llms.txt`).

- Every page installs `window.justInvoicingThings` (`list`, `get`, `createInvoice`, `createQuotation`, `update`, `open`, `help`, `version`) and registers the WebMCP tools `list_documents`, `get_document` (both read-only), `create_invoice`, `create_quotation`, `update_document` and `open_document` on `document.modelContext` (or the legacy `navigator.modelContext`).
- Input is validated with zod before anything is saved; unknown fields are rejected. Numbers (`INV-YYYY-NNN`, `QUO-YYYY-NNN`) and dates are generated when omitted, exactly as the editor does.
- Issued and cancelled invoices are read-only: `update` throws for them, and only the app's own actions (`src/features/invoice/lifecycle.ts`) issue, cancel, replace, credit, debit or receipt a document. Restoring a backup obeys the same rule (`canReplaceInvoice` in `src/features/invoice/storage.ts`). A new field that may change after issue must be exempted there, or restores will refuse it.
- Documents live only in localStorage, with no per-list cap: nothing is evicted, and a full storage makes the save fail (records must be kept for 7 years; see `docs/research/legal-compliance.md`).
- To make a PDF, call `open(kind, id, "preview")` and print the page (`window.print()`, or CDP `Page.printToPDF` headlessly). The preview routes render whatever the store holds, so loading `/invoice/preview` directly shows nothing.
- Code: `src/agent/documents.ts` (schemas, create/update/list/get, totals), `src/agent/agent-api.ts` (`window.justInvoicingThings`, WebMCP tool definitions, navigation), `src/agent/webmcp.ts` (registration that never throws). `src/routes/__root.tsx` installs it.
- **Keep the docs in step:** a new tool, method, input field or behaviour change must update `public/llms.txt`, the `help` text in `src/agent/agent-api.ts`, the tool's `inputSchema`, and this section in the same commit.

## Layout

- `src/routes/`: file-based routes (TanStack Router). Keep them thin: define the route and render a feature page; the dashboard route also maps invoices and quotations into `DashboardDocument`s.
- `src/features/<feature>/`: one folder per product area (`dashboard`, `invoice`, `privacy`, `quotation`) with its pages, store, types, storage and logic side by side, plus a `components/` subfolder for its editor sections.
- `src/shared/components/`: UI used by more than one feature: navbar, footer, page header, save status, not-found page, `use-navigation-warning`, the list views in `history/`, the `LineItemEditor`, and the printed-document parts in `document/` (`DocumentPreviewPage`, `DocumentItemRow`, `DocumentTotalRow`).
- `src/shared/lib/`: non-UI helpers used by more than one feature: `utils` (`cn`, currency formatting, totals, JSON export, print file names), `print`, `date-input`, `id-helpers`, `storage-helpers`, `backup` (whole-app backup file and merge-restore; each feature's `storage.ts` exports its `BackupCollection`) and `types`.
- `src/agent/`: the scripting API and WebMCP tools.
- Tests live in a `__tests__/` folder next to the code they cover.
- Dependency direction: `routes/` → `features/*` → `shared/`, and `agent/` → `features/*` + `shared/`. Features never import each other, and `shared/` imports neither features nor `agent/`. When a module gains a second feature as a user, move it into `shared/`.

## UI components (`@irshadnazree/just-things-ui`)

- **Default to `@irshadnazree/just-things-ui` for all UI components.** Always check its exports (`node_modules/@irshadnazree/just-things-ui/dist/index.d.ts` or `README.md`) and use package components (`AppHeader`, `AppHeaderBadge`, `Button`, `Input`, `Textarea`, `Select`, `NumberField`, `Checkbox`, `Switch`, `Slider`, `SegmentedControl`, `ChipGroup`, `Field`, `Surface`, `Glass`, `Tag`, `Table`, `Dialog`, `ConfirmDialog`, `Sheet`, `EmptyState`, `Progress`, `Spinner`, `Loader`, `Tooltip`, `Accordion`, `Menu`, `SideNav`, `ToastProvider`/`useToast`, `ThemeToggle`) instead of creating new local UI primitives or custom controls.
- **If no usable component exists, stop and tell the user.** Do not build a new custom UI component or local primitive in this repo when `@irshadnazree/just-things-ui` lacks a needed control, surface, overlay, or capability — let the user know what is missing so it can be added to `just-things-ui` first.
- **Composition and styling boundaries:** Local components under `src/features/*/` and `src/shared/components/` should only compose `@irshadnazree/just-things-ui` components for domain workflows. Use Tailwind and app CSS only for layout and arrangement (grid, flex, spacing, widths, positioning) with `--jt-*` theme tokens — never restyle package components, use raw colors, or add inline styles (enforced by `@shadcn/lint` in `oxlint.config.ts`).

## Checks and conventions

- Run `bun run check` (`oxlint .` + `oxfmt --check .`) and `bun run test` before committing (`bun run fix` auto-fixes lint and formatting; run `bun run build` when changing Vite, Cloudflare, or route config).
- Linting uses `oxlint` with `@cloudflare/oxlint-config`, `@interfere/landmines` (`landmines/no-comments: error` disallows casual inline `//` comments — use JSDoc `/** ... */` or `// WARNING: ...` only where genuinely warranted), and `@shadcn/lint`.
- `src/routeTree.gen.ts` is generated by `@tanstack/router-plugin` — do not edit it by hand.

## Decisions

- PDF output uses browser printing, not a PDF library. See `docs/adr/0001-pdf-via-browser-print.md` for the rationale, when to revisit pdfcn, and the queued print-flow improvements.
- The privacy notice (`src/features/privacy/privacy-page.tsx`, English and Bahasa Malaysia) describes what the app and Cloudflare do with data. Anything that sends data off the device (analytics, sync, error reporting), turns Workers Logs on, or adds a way to read documents must update both languages in the same commit.
