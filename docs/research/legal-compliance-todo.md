# Legal compliance todo

Action items from [legal-compliance.md](legal-compliance.md) (researched 2026-12-15). The `#n` tags refer to rows in that file's gap analysis. Paths are from the current `src/features` / `src/shared` layout. This is product research, not legal advice.

Any change to documents, fields or behaviour also has to update `public/llms.txt`, the `help` text in `src/agent/agent-api.ts` and the tool `inputSchema` (see AGENTS.md).

## High

### Stop losing records (#1)

The law requires records to be kept for 7 years.

- [x] Remove the silent eviction past 100 documents (`src/shared/lib/storage-helpers.ts:36,58-59`, `STORAGE_LIMIT` in `src/agent/documents.ts:40`). Either remove the cap, or block the save and warn.
- [x] Add a bulk "Back up everything" export and a matching import.
- [x] Show a persistent notice that clearing browser data deletes the records and that 7-year retention is the user's responsibility.
- [x] Request persistent storage with `navigator.storage.persist()`.
- [x] Update the agent docs, which currently describe the drop-oldest behaviour.

### Expand party details (#6)

These fields are needed before the SST work (#2) and e-invoice data (#5).

- [x] Extend `CompanyInfo` (`src/shared/lib/types.ts:1`) with optional address, registration number (BRN/NRIC/passport), TIN, email and phone.
- [x] Add these fields to the invoice and quotation editors, and print only the ones that are filled in.
- [x] Make the existing localStorage data and JSON imports still load after the change.

### Add SST support for registered users (#2, #3)

- [x] Add a seller setting for SST registration number. All tax UI stays hidden until it is filled in, and no rate is ever prefilled (#3).
- [x] Add a tax type and rate per line or per invoice: 8%, 6%, Exempt, or a custom rate. Don't hard-code a single rate, and check for 2026 rate changes first.
- [x] Show the subtotal excluding tax, the tax rate, the tax amount on its own line, and the total including tax.
- [x] Label `reductionAmount` as a discount.

### Show ringgit on foreign-currency invoices (#4)

- [ ] For non-MYR invoices, add an optional exchange-rate field and an "RM equivalent" line. Make both required when SST is enabled. _Not needed: the app only issues ringgit documents._

## Medium

### Invoice numbering and corrections (#7)

- [x] Fix `duplicateInvoice` (`src/features/invoice/store.ts`) so it generates the next number after the highest one in use, not after the source invoice's.
- [x] Warn when an invoice number is already in use.
- [x] Add an "issued" (locked) state so a sent invoice can't be edited silently.
- [x] Add a way to mark an invoice "Cancelled" and replace it.
- [x] Add credit note and debit note document types.

### Receipts (#8)

Required once yearly takings pass RM100k for services or RM150k for goods.

- [x] Add a "Mark as paid → print receipt" flow with its own serial-number series.

### e-Invoicing (MyInvois) explainer (#5)

- [x] Add in-app help: PDF invoices are fine for businesses under RM3m turnover. At or above RM3m they must issue or consolidate e-invoices in MyInvois, and the consolidation relaxation runs until 31 Dec 2027.
- [ ] Later: capture TIN, MSIC and classification codes and export data ready for MyInvois. _Not built. TIN is captured; MSIC codes, classification codes and the export are not._
- [x] Later: add an optional field to print LHDN's e-invoice ID (UUID) or QR code on the PDF. _The UUID is done. No QR code is printed._

### Privacy and hosting (#9, #10)

- [ ] Check in the Cloudflare dashboard whether Workers Logs are on. _Not checked in the dashboard. `cloudflare.config.ts` now turns logs off and that is deployed._
- [x] Decide on Workers Logs: set `observability.enabled = false` in the Cloudflare config, or keep them on and disclose them. _Turned off._
- [x] Add a `/privacy` page in BM and English. It should say documents stay on the device, describe what Cloudflare logs and for how long, warn that browser AI agents can read documents through the WebMCP API, and give a contact.
- [x] Link the privacy page from the footer (`src/shared/components/footer.tsx`).

## Low

- [x] Quotations (#11): add a "Valid until" date and an acceptance block (name, signature, date). Make the default terms describe the deposit as part payment. _Since 2026-12-23 the default also lets the seller keep a reasonable amount if the client cancels (option B in `legal-followup-deposits.md`)._
- [x] Add an optional due date and payment terms to invoices (#14).
- [x] Generate the amount-in-words currency name from the currency code instead of hard-coding it (#13; also queued in ADR 0001).
- [ ] Optionally offer BM labels (#12). _Not built. The law accepts English records._

## Research follow-ups (unverified in the doc)

- [x] Read the Contracts Act 1950 text and the case law on deposits. _See `legal-followup-deposits.md`._
- [x] Get the full list of services added in the 2025 SST expansion, and the 2025–2026 Service Tax Policies.
- [x] Find out how SST treats services sold to overseas clients. _No blanket export exemption was confirmed, so the app never removes tax by itself. See `legal-followup-sst.md`._
- [x] Find out whether the 2026 service tax rate order changes any rate.
- [x] Read the sales tax 5%/10% revision (MoF press release). _Read from the gazetted orders; the press release itself is a scanned image. See `legal-followup-sst.md`._
- [ ] Read the EU VAT invoice rules, if the app will target the EU. _Not done: the app does not target the EU._
- [x] Update the old file paths in `legal-compliance.md` (`src/utils/…`, `src/types/…`, `src/components/…`) to the new layout.
