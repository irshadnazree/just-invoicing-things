# Just an Invoicing Generator

A quotation and invoice generator built with TanStack Start, React, and TypeScript. Create, manage, preview, and print professional quotations and invoices; everything is saved in your browser.

## Features

- **Quotation & Invoice Management**: Create, edit, duplicate, and delete quotations and invoices
- **Rich Form Builder**: Dynamic line items with details, quantities, and rates, in Malaysian ringgit (RM)
- **Payment Options**: Support for deposit payments, recurring payments, and second payment options
- **Preview & Print**: Professional preview with optimized print styling for A4 format
- **History & Search**: View all quotations with search and filter capabilities
- **Bulk Operations**: Select and delete multiple quotations at once
- **Dark/Light Theme**: Toggle between light and dark themes
- **Local Storage**: All quotations are saved locally in your browser
- **Responsive Design**: Works seamlessly on desktop and mobile devices

## For AI agents

Agents should not fill in the forms. Every page exposes `window.justInvoicingThings` (and WebMCP tools in browsers that support them) to create, update and open quotations and invoices in one call, for example `await justInvoicingThings.createInvoice({ invoiceTo: "Client", items: [{ name: "Design", rate: 2500 }] }, { open: "preview" })`. See [`/llms.txt`](https://finance.ruxera.com/llms.txt) for the full reference and [AGENTS.md](AGENTS.md) for working on the code.

## Tech Stack

- **Framework**: [TanStack Start](https://tanstack.com/start) (React with SSR)
- **Routing**: [TanStack Router](https://tanstack.com/router) (file-based routing)
- **State Management**: [Zustand](https://zustand-demo.pmnd.rs/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Icons**: [Phosphor](https://phosphoricons.com/) bold icons from `@irshadnazree/just-things-ui`
- **Deployment**: Cloudflare Workers
- **Linting/Formatting**: Oxlint and oxfmt

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- Bun (v1.4.2 or higher)

### Installation

```bash
bun install
```

### Development

Start the development server:

```bash
bun run dev
```

The application will be available at `http://localhost:5503`

### Building for Production

Build the application:

```bash
bun run build
```

Preview the production build:

```bash
bun run preview
```

### Deployment

Deploy to Cloudflare Workers:

```bash
bun run deploy
```

## Project Structure

```
src/
├── routes/             # File-based routes; thin wrappers around feature pages
│   ├── __root.tsx      # Root layout, installs the agent API
│   ├── index.tsx       # Dashboard
│   ├── invoice/        # /invoice list, /invoice/$invoice editor, /invoice/preview
│   └── quotation/      # /quotation list, /quotation/$quotation editor, /quotation/preview
├── features/
│   ├── dashboard/      # Dashboard page and its cards
│   ├── invoice/        # Invoice pages, editor sections, store, types, storage
│   └── quotation/      # Quotation pages, editor sections, store, types, storage, payment maths
├── shared/
│   ├── components/     # Navbar, footer, page header, list views, line item editor,
│   │                   # document/ (printed document parts)
│   └── lib/            # Formatting, printing, ids, localStorage helpers
├── agent/              # window.justInvoicingThings and WebMCP tools
├── router.tsx
└── styles.css
```

## Usage

### Creating a New Quotation

1. Click "New Quotation" on the home page or navigate to `/quotation`
2. Fill in the quotation details:
   - Company information (from/to)
   - Project title
   - Payment type (One-time payment or Recurring payment)
   - Bank account details
   - Line items with quantities and rates
   - Terms and conditions
3. Click "Preview" to see the formatted quotation
4. Use "Print" to generate a PDF or print the quotation

### Managing Quotations

- **View History**: Navigate to `/quotation` (or `/invoice`) to see all saved documents
- **Search**: Use the search bar to filter quotations by project title, client, or quotation ID
- **Edit**: Click the edit icon on any quotation in the history
- **Duplicate**: Click the copy icon to create a duplicate quotation
- **Delete**: Click the trash icon to delete a quotation (with confirmation)
- **Bulk Delete**: Select multiple quotations and use the bulk delete button

### Payment Types

- **Deposit Payment**: Requires a deposit percentage, with optional second payment
- **Recurring Payment**: No deposit required, supports optional second payment

## Development

### Testing

Run tests:

```bash
bun run test
```

### Code Quality

This project lints with Oxlint and formats with oxfmt. Linting uses `@cloudflare/oxlint-config` (type-aware, via `tsrs`), `@interfere/landmines` (recommended rules plus `no-comments`) and `@shadcn/lint`, configured in `oxlint.config.ts`. Formatting is configured in `.oxfmtrc.json`.

```bash
bun run check   # lint + format check
bun run fix     # autofix + format
```

### Type Generation

Generate Cloudflare Workers types:

```bash
bun run cf-typegen
```

## License

The source is public at https://github.com/irshadnazree/just-invoicing-things. No license file has been added yet.
