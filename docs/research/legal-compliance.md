# Legal compliance research: quotations and invoices for Malaysian freelancers and SMEs

- **Researched:** 2026-12-15
- **Scope:** What `just-invoicing-things` (TanStack Start on Cloudflare Workers, localStorage only, browser print-to-PDF, RM/USD) needs to comply with Malaysian law, plus a short secondary look at UK/EU invoice rules.
- **Method:** Claims are traced to the body that owns them (LHDN/IRBM, RMCD/MySST, AGC/Federal Gazette, the PDP Commissioner, SSM, Cloudflare, HMRC). Where a primary source could not be reached or read, the claim is marked **UNVERIFIED**.

> **Snapshot.** The app's state is described as it was on 2026-12-15. File paths were updated on 2026-12-23. What has changed since is tracked in [legal-compliance-todo.md](legal-compliance-todo.md), with follow-up research on [SST](legal-followup-sst.md) and [quotations and deposits](legal-followup-deposits.md).

> **Disclaimer.** This is product research, not legal or tax advice. Laws, gazette orders and LHDN guidelines in this area change several times a year. Before relying on any point here, check the current version of the cited source or ask a licensed tax agent or advocate & solicitor.

---

## TL;DR

1. **The app's invoices are not legally complete for SST-registered users.** Service Tax Regulations 2018 reg 10 requires the registered person's address and ID number, the tax rate, the tax amount shown separately, totals excluding and including tax, and an RM conversion for foreign-currency invoices. The app has no fields for any of these: `CompanyInfo` is just `{ company }`, and there are no tax, address or ID fields.
2. **Non-registered users must never show an SST amount.** Service Tax Act 2018 s.21(2) bars it, and under s.28 any amount shown as tax is recoverable from the issuer. Any tax feature has to be gated behind an "I am SST-registered" setting with a registration number.
3. **Most of the app's users are exempt from e-invoicing for now.** Under LHDN e-Invoice Guideline v4.8 §1.6.1(e), taxpayers with annual turnover under RM3 million are currently exempt and can keep issuing normal invoices and receipts. Above RM3 million, a PDF from this app is _not_ an e-invoice; the user must submit through MyInvois. The up-to-RM5m phase is in an interim relaxation period until **31 December 2027**, which allows monthly consolidated e-invoices.
4. **Records must be kept for 7 years** (ITA 1967 s.82; Service Tax Act s.24; Companies Act 2016 s.245). The app **silently deletes the oldest document once a list passes 100** (`src/shared/lib/storage-helpers.ts`), keeps everything only in one browser's localStorage, and has no bulk backup. This is the most serious gap, and it affects every user.
5. **PDPA exposure is small but real.** The operator never receives invoice content, so it is not a controller or processor of that data. It may still process visitor IP addresses through Cloudflare Workers Logs. Each user is a data controller for their own clients' personal data. The app needs a short bilingual (BM/EN) privacy notice: data stays on the device, which Cloudflare logs exist, and the fact that browser AI agents can read documents through the WebMCP API.
6. **Quotations** need a validity or expiry date and acceptance wording to work cleanly as contractual offers. Deposit terms should read as part payment, not a penalty. The Contracts Act 1950 itself could not be fetched, so this section is **UNVERIFIED** against the Act's text.

---

## Gap analysis

Priority key: **High** means legal exposure for many users or silent data loss. **Medium** means required for a subset of users, or strong good practice. **Low** means polish.

| #   | Requirement (source)                                                                                                                                                                                                                                    | Current state in the app                                                                                                                                                                                                                                               | Suggested change                                                                                                                                                                                                                                                                                                                                              | Priority                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| 1   | Keep records for 7 years, readily accessible and convertible into writing (ITA s.82(1)(a), s.82(7); Service Tax Act s.24; Companies Act s.245(3))                                                                                                       | `saveItemToArray` drops everything past 100 per list (`src/shared/lib/storage-helpers.ts`; `STORAGE_LIMIT` in `src/agent/documents.ts`). Data exists only in one browser's localStorage. Export is per document only (`src/features/invoice/invoice-editor-page.tsx`). | Remove the cap, or block saving and warn instead of evicting. Add a bulk "Back up everything" export and import. Show a clear, persistent notice that clearing browser data deletes records and that the law requires 7 years of retention. Consider `navigator.storage.persist()`.                                                                           | **High**                                            |
| 2   | SST invoice particulars for registered persons: name, address and ID number of the registered person, tax rate, separate tax amount, totals excluding and including tax (Service Tax Regs 2018 reg 10(1)(c), (f), (g); Sales Tax Regs 2018 reg 7)       | No address, no registration or ID number, no tax fields (`src/shared/lib/types.ts`, `src/features/invoice/types.ts`)                                                                                                                                                   | Add an optional seller profile: address, BRN or NRIC, SST registration number. Add per-line or per-invoice tax type and rate (8%, 6%, exempt), the tax amount, and subtotal, tax and total rows.                                                                                                                                                              | **High** (for SST-registered users)                 |
| 3   | Non-registered persons must not show an amount purporting to be service or sales tax (Service Tax Act s.21(2), s.28; Sales Tax Act s.21)                                                                                                                | No tax fields, so the app is compliant today by omission                                                                                                                                                                                                               | When tax is added, only enable it once an SST registration number is entered. Otherwise hide all tax UI. Never prefill a default rate.                                                                                                                                                                                                                        | **High** (as a design constraint)                   |
| 4   | Foreign-currency SST invoices must also show the amount in ringgit at the prevailing selling rate (Service Tax Regs reg 10(1)(h)). An e-invoice needs an exchange rate where applicable (e-Invoice Guideline v4.8 App. 1; Specific Guideline v4.9 §13). | USD invoices show only USD. There is no exchange-rate field.                                                                                                                                                                                                           | For non-MYR invoices, add an optional exchange-rate field and an "RM equivalent" line, which registered users must fill in.                                                                                                                                                                                                                                   | **High** for registered users, **Medium** otherwise |
| 5   | e-Invoicing (ITA s.82C; e-Invoice Guideline v4.8 §1.5–1.6; Specific Guideline v4.9 §16)                                                                                                                                                                 | PDF only; no MyInvois integration                                                                                                                                                                                                                                      | Add an in-app explainer: PDF invoices are fine for exempt users (under RM3m) and as the buyer's "normal receipt"; users at or above RM3m must issue or consolidate e-invoices in MyInvois. Later, optionally capture TIN, MSIC and classification codes and export MyInvois-ready data. Optionally add a field to print an LHDN UUID or QR code onto the PDF. | **Medium**                                          |
| 6   | Buyer and seller identification and address (SST reg 10 for the seller; Sales Tax reg 7 for the buyer's name and address; e-Invoice App. 1 for both parties' TIN, BRN or NRIC and address)                                                              | Buyer and seller are a single "company" string                                                                                                                                                                                                                         | Expand `CompanyInfo` with optional address, registration number (BRN/NRIC/passport), TIN, email and phone. Print only the fields that are filled in.                                                                                                                                                                                                          | **High** (needed for #2 and #5)                     |
| 7   | Unique, sequential invoice serial numbers; corrections by credit or debit note, not by altering an issued invoice (SST reg 10(1)(a), reg 11; MySST "Issuing Invoices" page; ITA s.82C(8) and Guideline §2.3.6 for e-invoices)                           | Numbers are free text. `duplicateInvoice` derives the next number from the _source_ invoice (`src/features/invoice/store.ts`), which can collide with an existing number. Issued invoices stay editable.                                                               | Warn on duplicate numbers. Generate from the highest number already used. Add an "issued" or locked state. Add "Cancelled" marking and credit/debit note document types.                                                                                                                                                                                      | **Medium**                                          |
| 8   | Serially numbered receipts for every sum received once gross takings exceed RM100k (services) or RM150k (goods), unless an e-invoice is issued (ITA s.82(1)(b), s.82(2A))                                                                               | No receipt document                                                                                                                                                                                                                                                    | Add a "Receipt" or "Mark as paid, then print receipt" flow with its own serial series.                                                                                                                                                                                                                                                                        | **Medium**                                          |
| 9   | Privacy notice in BM and English where personal data is collected (PDPA s.7, s.7(3)); disclosure of any processor logs                                                                                                                                  | No privacy notice; the footer only shows "© {YEAR} Ruxera Digital" (`src/shared/components/footer.tsx`)                                                                                                                                                                | Add a bilingual `/privacy` page covering: documents stay on the device; what Cloudflare logs (IP, URL, user-agent) and for how long; that browser AI agents can read documents through the WebMCP API; contact details. Link it from the footer.                                                                                                              | **Medium**                                          |
| 10  | Cloudflare Workers Logs can store client IPs for up to 7 days (Cloudflare Workers Logs docs)                                                                                                                                                            | `cloudflare.config.ts` sets no `observability` key. Whether logs are on is unknown, because new Workers default to on.                                                                                                                                                 | Decide explicitly: set `observability.enabled = false`, or keep it on and disclose it in the privacy notice. Check the dashboard state.                                                                                                                                                                                                                       | **Medium**                                          |
| 11  | Quotation as a contractual offer: validity period, acceptance mechanism, deposit wording (Contracts Act 1950; **UNVERIFIED**)                                                                                                                           | `QuotationFormData` has `terms`, `depositPercent` and `paymentType`, but no validity or expiry date and no acceptance block                                                                                                                                            | Add a "Valid until" date, an acceptance block (name, signature, date) and default terms that describe the deposit as part payment of the price.                                                                                                                                                                                                               | **Low–Medium**                                      |
| 12  | Records in BM or English (Service Tax Act s.24; PR 5/2000)                                                                                                                                                                                              | The UI and PDF are English                                                                                                                                                                                                                                             | No change. Keep English labels; optionally offer BM labels.                                                                                                                                                                                                                                                                                                   | **Low**                                             |
| 13  | Amount in words                                                                                                                                                                                                                                         | Hard-codes "Ringgit Only" or "Dollars Only" (`src/features/invoice/invoice-preview-page.tsx`, `src/features/invoice/components/summary-section.tsx`)                                                                                                                   | Drive it from the currency code, as already queued in ADR 0001. This is not a legal requirement in any source checked.                                                                                                                                                                                                                                        | **Low**                                             |
| 14  | Payment terms and due date (optional e-invoice fields; UK requires a supply date)                                                                                                                                                                       | None                                                                                                                                                                                                                                                                   | Add an optional due date and payment terms.                                                                                                                                                                                                                                                                                                                   | **Low**                                             |

---

## 1. Invoice contents under the SST regime

### 1.1 Who must charge SST

- **Service tax** is charged "on any taxable services provided in Malaysia by a registered person in carrying on his business" ([Service Tax Act 2018 (Act 807)](https://mysst.customs.gov.my/wp-content/uploads/2025/03/Service-Tax-Act-2018.pdf), s.7). The Minister prescribes taxable services and thresholds by regulation (s.8). Act 807 has been amended by, among others, the Service Tax (Amendment) Act 2024, Act A1719 (Royal Assent 11 Sep 2024, gazetted 25 Sep 2024).
- **Registration threshold for freelancers:** Group G "Professionals" in the First Schedule to the [Service Tax Regulations 2018, P.U.(A) 214/2018](https://mysst.customs.gov.my/wp-content/uploads/2025/03/Service-Tax-Regulations-2018.pdf) makes a provider liable to register once taxable services exceed **RM500,000** over 12 months. The listed services include "consultancy services including professional consultancy services" (item (g)) and "all types of information technology services" (item (h)). The copy read is the 2018 gazette text; the list has been amended since, including by the 2025 scope expansion below. Check the current consolidated First Schedule before relying on a particular service.
- **2025 expansion:** the Service Tax (Amendment) Regulations 2025 (P.U.(A) 172/2025) widened the taxable scope from 1 July 2025. P.U.(A) 201/2025 (30 Jun 2025, in force 1 Jul 2025; [PDF](https://mysst.customs.gov.my/wp-content/uploads/2025/07/5-PUA-201.2025.pdf)) then raised the threshold from RM500,000 to **RM1,000,000** for Group H items 2–4 and Group K (rental and leasing). The 2025 list of newly taxable services (rental and leasing, construction, financial, private healthcare, education, beauty and so on) is summarised on MySST's ["Expansion of Service Tax Scope 2025"](https://mysst.customs.gov.my/expansion-of-service-tax-scope-2025/) page. That page's details were not read in full: **UNVERIFIED in detail**. RMCD has issued Service Tax Policies 1/2025–8/2025 and 1/2026–7/2026 on these sectors ([list](https://mysst.customs.gov.my/service-tax-policy/)), which were not read.
- **Rates:**
  - From 1 July 2025 the service tax rate is **8%** on all taxable services, except **6%** for food and beverage, telecommunications, vehicle parking, logistics, healthcare, traditional and complementary medicine, allied health, construction work and education services (First Schedule). Credit and charge cards carry a fixed RM25 per card per year (Second Schedule). Source: Service Tax (Rate of Tax) (Amendment) Order 2025, P.U.(A) 173/2025, gazetted 9 Jun 2025, in force 1 Jul 2025, paras 3–4. The copy was read from a link on MySST's [SST Orders page](https://mysst.customs.gov.my/sst-orders/), which points to an R2-hosted file.
  - The previous step to 8% from 1 March 2024 (with 6% kept for F&B, telecoms, parking and logistics) came from P.U.(A) 64/2024 ([PDF](https://mysst.customs.gov.my/wp-content/uploads/2025/03/PERINTAH-CUKAI-PERKHIDMATAN-KADAR-CUKAI-PINDAAN-2024.pdf), 26 Feb 2024).
  - MySST lists a 2026 rate amendment order by title, but it was not opened. **Check for 2026 changes before hard-coding any rate.**
- **Sales tax** applies to registered manufacturers of taxable goods ([Sales Tax Act 2018 (Act 806)](https://mysst.customs.gov.my/wp-content/uploads/2025/03/Sales-Tax-Act-2018.pdf)). It is mostly irrelevant to freelancers, but relevant to SMEs that manufacture. The 2025 sales-tax rate revision (5%/10% bands) is described in an MoF press release that was **not fetched (UNVERIFIED)**.

**Implication:** most freelancers using this app will be **below the RM500k threshold and not registered**. For them, the invoice must not show SST at all (see 1.3). The app should not hard-code rates; it should offer 8%, 6% and Exempt/Not applicable as choices, plus a custom rate.

### 1.2 Required particulars on an SST invoice (registered persons)

Service Tax Act s.21(1) requires every registered person who provides taxable services to issue an invoice containing the prescribed particulars, in BM or English. Service Tax Regulations 2018 **reg 10(1)** prescribes:

| reg 10(1) | Particular                                                                                                                                                      | App today                                    |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| (a)       | Invoice serial number                                                                                                                                           | `invoiceId` (free text) ✓                    |
| (b)       | Date of issue                                                                                                                                                   | `invoiceDate` ✓                              |
| (c)       | Name, **address** and **identification number** of the registered person                                                                                        | Name only ✗                                  |
| (d)       | Description sufficient to identify the taxable service                                                                                                          | Line `name` and `details` ✓                  |
| (e)       | Any discount offered                                                                                                                                            | `reductionAmount` ✓ (label it as a discount) |
| (f)       | Total amount payable **excluding** service tax, the **rate**, and the **service tax amount shown separately**                                                   | ✗                                            |
| (g)       | Total amount payable **including** service tax                                                                                                                  | ✗                                            |
| (h)       | Amounts in foreign currency must also be expressed in **ringgit at the selling rate of exchange prevailing in Malaysia** when the taxable services are provided | ✗                                            |

- Reg 10(2) lets the Director General waive particulars. Reg 11 covers credit notes and debit notes.
- Service Tax Act s.22 allows computer-generated and electronic invoices, so a PDF is an acceptable medium.
- MySST's ["Issuing Invoices"](https://mysst.customs.gov.my/issuing-invoices/) page adds two operational rules: an issued invoice must not be altered, and an incorrect invoice should be marked **"CANCELLED"** and replaced.

**Sales Tax Regulations 2018 reg 7** (P.U.(A) 203/2018) has a similar list for registered manufacturers. It adds the **purchaser's name and address** and the type and quantity of goods.

### 1.3 Non-registered businesses

- Service Tax Act s.21(2): "No invoice showing an amount which purports to be service tax shall be issued" for non-taxable services or by a person who is not registered. Contravention is an offence (s.21(4)).
- Under s.28(2)–(3), any amount shown on an invoice as service tax is **recoverable as a debt from the issuer**, even if the issuer is not registered.
- Sales Tax Act s.21 has the parallel rule for sales tax.

So the **current invoice (no tax fields) is legally appropriate for non-registered users**. The design rule for any future tax feature: hidden unless the user declares an SST registration number.

### 1.4 Currency conversion

- **SST:** see reg 10(1)(h) above. Ringgit at the _selling_ rate prevailing in Malaysia when the service is provided.
- **e-Invoice:** currency code is mandatory and the exchange rate is mandatory "where applicable" ([e-Invoice Guideline v4.8](https://www.hasil.gov.my/wp-content/uploads/IRBM-e-Invoice-Guideline.pdf), Appendix 1). The [Specific Guideline v4.9](https://www.hasil.gov.my/wp-content/uploads/IRBM-e-Invoice-Specific-Guideline.pdf) §13 says to follow RMCD or IRBM rules on exchange rates where they apply, and otherwise the taxpayer's internal policy. The rate is required where the invoice must be converted into RM.
- **Income tax:** foreign-currency income is reported in RM. The ITA conversion rules were not researched here.

---

## 2. LHDN e-Invoicing (MyInvois)

### 2.1 Legal basis

- ITA 1967 **s.82C**, inserted by Act 851 with effect from 1 Jan 2024, creates the duty to issue e-invoices. Key subsections:
  - s.82C(3): the e-invoice is transmitted to and validated by the Director General.
  - s.82C(4): an e-invoice is construed as the invoice required under any other written law.
  - s.82C(6) covers self-billed e-invoices, (7) covers consolidated e-invoices, and (8) covers substitution within 72 hours.
- **s.120(1)(d):** contravening s.82C(1), (6) or (7) is an offence, with a fine of RM200–RM20,000, up to 6 months' imprisonment, or both.
- Source: [Income Tax Act 1967, AGC online version as at 1 January 2026](https://www.hasil.gov.my/wp-content/uploads/Income-Tax-Act-1967-online-version-as-at-1-January-2026.pdf).

### 2.2 Timeline and thresholds

Source: e-Invoice Guideline **v4.8** (published 30 Aug 2026; replaces v4.7 of 7 Jul 2026), §1.5 Table 1.1.

| Annual turnover or revenue (FY2022 audited accounts or YA2022 return) | Mandatory from                        |
| --------------------------------------------------------------------- | ------------------------------------- |
| > RM100m                                                              | 1 Aug 2024                            |
| > RM25m – RM100m                                                      | 1 Jan 2025                            |
| > RM5m – RM25m                                                        | 1 Jul 2025                            |
| Up to RM5m (and not exempt; see 2.3)                                  | 1 Jan 2026 (with relaxation; see 2.5) |

- **New businesses:**
  - Businesses that commenced in 2023–2025 with turnover of RM3m or more start on 1 Jul 2026.
  - Businesses commencing from 2026 start on 1 Jul 2026 or on commencement.
  - Where first-year turnover is below RM3m, the business starts on 1 January of the second year after the year its turnover reaches RM3m (Guideline v4.8 §1.5).
- Voluntary early adoption is allowed.

### 2.3 Exemptions (are freelancers in scope?)

- "e-Invoice applies to all persons in Malaysia" (Guideline v4.8 §1.3), subject to the exemptions in **§1.6.1**, which currently include:
  - (b) an "Individual who is not conducting business"
  - (e) "**Taxpayers with an annual turnover or revenue of less than RM3,000,000**"
- §1.6.10: the RM3m exemption applies to every category of taxpayer, including individuals, partnerships and companies. It does **not** apply where the business has a non-individual shareholder, holding company, or related company or joint venture with turnover of RM3m or more. §1.6.5: entities owned by exempt persons are not exempt themselves.
- §1.6.2: exempt persons need not issue e-invoices. Their "receipts / any existing documents issued" serve as proof of expense for the buyer.
- §1.6.3: suppliers selling _to_ exempt persons must still issue e-invoices.

**Answer:** a typical freelancer or small business with **under RM3m in turnover is currently exempt**. A PDF invoice from this app is acceptable as their normal invoice. Users above RM3m are in scope, and so are users below RM3m who are part of a larger group.

### 2.4 What an e-invoice contains

Guideline v4.8 **Appendix 1** lists 55 data fields. The ones this app lacks and that are mandatory:

- **Parties:** supplier and buyer TIN; BRN, MyKad or passport number; SST registration number (if registered); address; contact number. Also the supplier's 5-digit **MSIC code** and business activity description.
- **Document:** e-invoice version, type, code or number, date **and time**, and the issuer's **digital signature**. For credit, debit and refund notes, a reference to the original e-invoice.
- **Lines:** classification code, description, unit price, tax type, tax rate (where applicable), tax amount, and exemption details (if applicable).
- **Totals:** subtotal, total excluding tax, total including tax, total payable. Currency code, plus the exchange rate where applicable.
- **Optional** fields the app already partly has: quantity, discount amount, supplier bank account, payment terms, prepayment details, billing period.

The Specific Guideline v4.9 Appendix 1 gives **general TINs** for counterparties without one: `EI00000000010` (general public, or consolidated), `EI00000000020` (foreign buyer), `EI00000000030` (foreign supplier).

### 2.5 Consolidation and the 2026–2027 relaxation

- **Consolidated e-invoices** (Specific Guideline v4.9 §3.3, §3.6.1–3.6.2): when the buyer does not need an e-invoice, the supplier gives a **normal receipt or invoice**. The supplier then submits a monthly consolidated e-invoice within **7 calendar days after the month ends**.
- From 1 Jan 2026, any single transaction over **RM10,000** cannot be consolidated (Table 3.6, item 7). Some sectors are excluded from consolidation altogether, such as construction contractors and agents.
- **Interim relaxation period** (Specific Guideline v4.9 §16, Table 16.1): for taxpayers in the up-to-RM5m phase (implementation dates 1 Jan 2026 and 1 Jul 2026), the relaxation runs **until 31 December 2027**. During it, a taxpayer may:
  - consolidate **all** transactions, including those over RM10,000 and the sectors otherwise excluded from consolidation (§16.2(a)),
  - use free-text descriptions, and
  - decline to issue individual e-invoices even when a buyer asks (§16.2).
- Re-checked on 23 December 2026 against **v4.10** (published 16 December 2026): §3.7 (the exclusions, now Table 3.6 item 7 for RM10,000) and §16 say the same. v4.10 changes only §14.4–14.9 (e-commerce).
- §16.3: no prosecution under s.120 during the period if those conditions are met.
- An **e-Invoice Special Voluntary Disclosure Programme** runs from 7 Jul 2026 to 31 Dec 2027 (§17).

### 2.6 What this means for a PDF-only app

1. **Exempt users (under RM3m, standalone):** the PDF is their invoice. No action is needed beyond the SST and record-keeping points.
2. **In-scope users under the relaxation (until 31 Dec 2027):**
   - They may keep giving buyers the PDF as the "normal receipt or invoice".
   - They must still submit a monthly consolidated e-invoice in MyInvois covering those sales.
   - The app could help by exporting a monthly summary: totals per month, per currency and per tax type.
3. **In-scope users after the relaxation:**
   - Buyers who ask for an e-invoice must get a validated one through the MyInvois Portal or API. The PDF cannot substitute for it.
   - Validated e-invoices carry a UUID and a QR code, and the supplier shares the validated e-invoice or its visual representation (Guideline v4.8 §2.3.5).
   - An app integration would need server-side MyInvois API calls with the taxpayer's credentials and a digital certificate. That conflicts with the app's no-server, no-accounts design.
   - A lighter option: let the user paste the LHDN UUID and validation link into the invoice so the printed PDF shows them.
4. **Cancellation and changes:** a validated e-invoice can be rejected or cancelled within **72 hours**. After that, corrections go through credit, debit or refund notes (Guideline v4.8 §2.3.6). The same pattern is good practice for the app's PDFs (gap #7).
5. **IRBM stores validated e-invoices**, but taxpayers must still keep their own records (Guideline v4.8 §2.3.7).

---

## 3. Record keeping

| Source                                                                                                                                                              | Rule                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ITA 1967 s.82(1)(a), s.82A                                                                                                                                          | Anyone carrying on a business, or anyone filing a return, keeps sufficient records for **7 years** from the end of the year to which the income relates                                                                                                                                                             |
| ITA s.82(1)(b)                                                                                                                                                      | Once gross takings exceed **RM150,000 (goods)** or **RM100,000 (services)**, issue a **serially numbered printed receipt** for every sum received and keep the duplicates. s.82(2A): this is not needed where an e-invoice is issued. s.82(2B): receipts are still required where consolidated e-invoices are used. |
| ITA s.82(6), (7), (8), (9)                                                                                                                                          | Entries within 60 days. Electronic records must be "readily accessible" and convertible into writing. Records are kept **in Malaysia** unless the DG approves otherwise. "Records" include invoices.                                                                                                                |
| [Public Ruling 5/2000](https://www.hasil.gov.my/wp-content/uploads/KU52000_1.pdf) (individuals and partnerships, BM)                                                | Practical guidance: entries within 60 days, serially numbered receipts, records in BM or English. **It still says 6 years, which is outdated against the 7 years in the current Act.**                                                                                                                              |
| Service Tax Act 2018 s.24                                                                                                                                           | Registered persons keep records for **7 years**, in BM or English, in Malaysia. Electronic records must be accessible and convertible into writing. Offence: up to RM50,000 or 3 years.                                                                                                                             |
| Sales Tax Act 2018 (records duty)                                                                                                                                   | The same 7-year rule for registered manufacturers. The exact section number was not confirmed.                                                                                                                                                                                                                      |
| [Companies Act 2016](https://www.ssm.com.my/Pages/Legal_Framework/Document/Companies%20Act%202016_as%20at%2031%20January%202025.pdf) s.245 (text as at 31 Jan 2025) | Companies keep accounting records that explain their transactions, with entries within 60 days, for **7 years** after the transactions are completed (s.245(3)). Fine up to RM500,000 or 3 years (s.245(9)).                                                                                                        |

### Implications for localStorage

- The app is _the place the user keeps their invoices_ unless they file the PDFs somewhere else. Today it:
  - **silently drops the oldest document** once a list passes 100 (`src/shared/lib/storage-helpers.ts`; documented in `src/agent/documents.ts`),
  - loses everything when site data is cleared, the browser profile is reset, or the browser evicts storage,
  - offers only one-document-at-a-time JSON export.
- The law puts the retention duty on the **user**, not the app. But a tool that deletes records without a warning works directly against that duty. Fix the cap first (gap #1), then add:
  - a bulk backup and restore,
  - a visible "your records live only in this browser; keep PDFs or a backup for 7 years" notice,
  - optionally `navigator.storage.persist()`.
- "Records kept in Malaysia" (ITA s.82(8)) is met when a Malaysian user's own device holds the data. If a sync or cloud feature is ever added, the storage location becomes a question.

---

## 4. Personal data protection (PDPA 2010 and the 2024 amendments)

Sources:

- [Personal Data Protection Act 2010 (Act 709), BM reprint as at 15 Sep 2026](https://www.pdp.gov.my/wp-content/uploads/2026/10/Akta-709-cetakan-semula-2026-BM.pdf), incorporating the **Personal Data Protection (Amendment) Act 2024, Act A1727**.
- Commencement order P.U.(B) 522/2024 ([PDF](https://www.pdp.gov.my/wp-content/uploads/2024/12/PENETAPAN-TARIKH-PERMULAAN-KUAT-KUASA.pdf)): A1727 ss.7, 11, 13 and 14 took effect on **1 Jan 2025**; ss.2–5, 8, 10 and 12 on **1 Apr 2025**; ss.6 and 9 on **1 Jun 2025**.

### 4.1 What changed in 2024–2025

- "Data user" became **"data controller"** (_pengawal data_).
- **Data processors** must comply with the Security Principle directly (s.5(1A), s.9(2)). The penalty for breaching the Principles rose to **RM1,000,000 or 3 years** (s.5(2)).
- **Biometric data** is now sensitive personal data (s.4).
- **DPO** (s.12A): controllers and processors must appoint a data protection officer and notify the Commissioner. The [DPO Guideline v1.0](https://www.pdp.gov.my/wp-content/uploads/2025/08/GP_DPO_BM.pdf) (25 Feb 2025) §4.2 limits the duty to processing of personal data of more than 20,000 data subjects, of sensitive personal data (including financial data) of more than 10,000 data subjects, or to regular and systematic monitoring.
- **Breach notification** (s.12B):
  - Controllers notify the Commissioner as soon as practicable, and affected data subjects without undue delay where significant harm is likely. Offence: up to RM250,000 or 2 years.
  - The [Data Breach Notification Guideline v1.0](https://www.pdp.gov.my/wp-content/uploads/2025/08/GP_DBN_BM.pdf) (25 Feb 2025) sets **72 hours** to notify the Commissioner and **7 days** after that to notify data subjects.
  - Processors inform the controller (§12).
- **Data portability** (s.43A): on the data subject's request, subject to technical feasibility.
- **Cross-border transfer** (s.129): the whitelist approach was replaced. The details were not reviewed.

### 4.2 Does a client-side-only app trigger the Act?

- **Scope:** the Act applies to processing of personal data in respect of **commercial transactions** by a person established in Malaysia, or a person using equipment in Malaysia (s.2). It does not apply to data processed outside Malaysia unless the data is intended for further processing in Malaysia (s.3). Personal data relates to an identifiable _individual_ (s.4).
- **Invoice content:**
  - The operator (Ruxera Digital) **never receives** invoice or quotation content. It is stored and rendered in the user's browser, and URLs carry only an internal document id (`/invoice/$invoice`). So the operator is neither a controller nor a processor of that data.
  - The app's own copy ("Everything is saved only in your browser", `src/routes/__root.tsx`) must stay true. Adding sync, error reporting with payloads, or analytics that capture form fields would change this analysis.
- **The user is a controller.** A freelancer who records an individual client's name, address or IC number is processing personal data in a commercial transaction. The personal/household exemption (s.45(1)) does not cover business use. The app can help users meet their duties, but the duties are theirs:
  - JSON export supports portability.
  - Making it easy to delete a client's documents supports the retention principle (s.10), within tax-retention limits.
- **WebMCP agent API:** `window.justInvoicingThings` and the `document.modelContext` tools (`src/agent/`) let any AI agent or extension the user runs in that browser read and write documents. This is the user's choice, not a transfer by the operator. It is worth stating plainly in the privacy notice and the agent help text.
- **Visitor data the operator _does_ process:** Cloudflare request logs (see 4.3).
  - Whether an IP address alone is "personal data" under PDPA, which is tied to commercial transactions and an identifiable individual, is **not settled in any source read**.
  - Treat it as personal data to be safe: Cloudflare's DPA does.
  - The operator would then be a controller of minimal log data. The DPO and breach thresholds are very unlikely to be met, but the Notice and Choice Principle (s.7) still applies.
- **Cookies:** there is no analytics, tracking or advertising code. The only cookie handling is a legacy script that _deletes_ an old `_preferred-theme` cookie (`src/routes/__root.tsx`). `web-vitals` is a devDependency only, with no reporting in `src/`. Cloudflare may still set strictly necessary security cookies such as `__cf_bm` or `cf_clearance` when bot or challenge features are on ([Cloudflare Cookie Policy](https://www.cloudflare.com/cookie-policy/), updated 24 Nov 2026).

### 4.3 Cloudflare logs

- **Workers Logs** ([docs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)):
  - New Workers have observability **enabled by default**. Otherwise it is turned on with the `observability` setting.
  - Logs capture the request URL, method and headers; only cookie, authorization and similar key headers are redacted. "Logs can retain client IP addresses in headers such as `cf-connecting-ip`".
  - Maximum retention is **7 days**.
  - Real-time logs (`tail`) are not stored.
  - This repo's `cloudflare.config.ts` sets **no `observability` key**, so the live state has to be checked in the dashboard.
- **Roles:** under the [Cloudflare Customer DPA](https://www.cloudflare.com/cloudflare-customer-dpa/) (header shows Version 6.4, effective 3 Apr 2026; the page showed conflicting version labels), the customer is the controller and Cloudflare the processor for Customer Logs, which may contain IP addresses. Cloudflare's [Privacy Policy](https://www.cloudflare.com/privacypolicy/) (effective 4 Nov 2025) says it has "no direct relationship with End Users" of customer sites.

### 4.4 Privacy notice contents

PDPA s.7(1) lists what a notice must cover:

- (a) a description of the data
- (b) the purpose
- (c) the source
- (d) the right to request access and correction, with contact details
- (e) the classes of third parties it is disclosed to
- (f) the choices and means to limit processing
- (g) whether providing the data is obligatory
- (h) the consequences of not providing it

s.7(3) requires the notice in **BM and English**. The PDP Commissioner's [Quick Guide to Privacy Notice](https://www.pdp.gov.my/wp-content/uploads/2025/01/A-Quick-Guide-to-PRIVACY-NOTICE.pdf) is an image-only PDF and was not read (**UNVERIFIED**). A one-page notice for this app would say:

1. Documents are stored only in your browser; we do not receive them.
2. Cloudflare logs (IP, URL, user-agent; up to 7 days) for security and operations, if enabled.
3. AI agents you connect to this page can read and change your documents through the agent API.
4. Clearing site data deletes your documents. Keep backups for tax purposes.
5. Contact details for questions.

---

## 5. Quotations and the Contracts Act 1950 — **UNVERIFIED**

The Contracts Act 1950 (Act 136) on [LOM](https://lom.agc.gov.my/) and the Federal Court eJudgment portal could not be reached, so nothing in this section is checked against primary text. Background points to confirm:

- **Offer and acceptance.** A quotation usually functions as an offer (or an invitation to treat, depending on wording). A contract forms when the customer's acceptance is communicated and is absolute and unqualified (Act 136, roughly ss.2–7). An offer lapses after the time it prescribes, or after a reasonable time (around s.6).
  - **App change:** add a "Valid until" date and an acceptance block (name, signature, date) or an "accepted by email/PO" line.
- **Terms.** Payment terms, scope, revisions, IP transfer and late-payment terms should be on the quotation if they are meant to bind. The app's free-form `terms` array covers this. Default templates would help.
- **Deposits.** Under Malaysian law, a deposit forfeited on breach may be scrutinised under s.75 (penalty / reasonable compensation). The Federal Court's decision in _Cubic Electronics Sdn Bhd v Mars Telecommunications Sdn Bhd_ [2019] (citation not verified) is commonly cited on this point.
  - **App change:** default wording should describe the deposit as part payment of the price for work starting, and avoid "non-refundable" boilerplate unless the user chooses it.
- **No statutory form.** Nothing read requires a particular quotation format. Quotations are not tax documents, so SST and e-invoice particulars do not apply to them.

---

## 6. USD and international clients

- **SST:**
  - Service tax is charged on taxable services **provided in Malaysia** (Service Tax Act s.7).
  - Several Group G items exclude work connected with goods, land or matters **outside Malaysia**. Consultancy (item (g)) excludes consultancy "in connection with goods or land situated outside Malaysia" or other matters outside Malaysia. Management, architectural and legal services carry similar exclusions (Service Tax Regs 2018 First Schedule, 2018 text).
  - Whether a particular cross-border service is taxable depends on the item and on RMCD's current policy on exported services, which was **not verified** (MySST guides were not reachable at the URLs tried).
  - Non-registered freelancers charge no SST in any case.
  - For registered users, the app should support an "Exempt / out of scope" tax line with a short reason, rather than assuming 0%.
- **Foreign currency on SST invoices:** RM equivalent at the selling rate (reg 10(1)(h)). See 1.4.
- **e-Invoice with foreign buyers** (Specific Guideline v4.9 §10.5):
  - In-scope Malaysian sellers must issue an e-invoice to foreign buyers too.
  - Missing buyer details can be entered as "NA", and the general TIN `EI00000000020` is used.
  - The seller may share the visual representation with the buyer.
  - Exempt users (under RM3m) are unaffected.
- **Amount in words:** the PDF hard-codes "Dollars Only" for USD (gap #13). This is harmless legally, but wrong for any other dollar currency if more are added.

---

## 7. UK and EU invoice particulars (secondary)

Relevant only if users invoice UK or EU _VAT-registered_ businesses **as** VAT-registered suppliers there. A Malaysian freelancer billing a UK or EU client does not issue a UK or EU VAT invoice.

- **UK** ([VAT Notice 700](https://www.gov.uk/guidance/vat-guide-notice-700), updated 25 Nov 2026):
  - A full VAT invoice (§16.3.1) needs a unique sequential number, invoice date, time of supply, supplier name, address and VAT number, customer name and address, description, quantity and price, rate and VAT per line, total excluding VAT, and the total VAT in **sterling**.
  - Simplified invoices are allowed for £250 or less (§16.6.1).
  - Foreign-currency VAT must be converted to sterling (§16.4).
  - No VAT invoice is needed for non-VAT-registered customers (§16.2.1).
  - Records are kept for 6 years ([Notice 700/21](https://www.gov.uk/guidance/record-keeping-for-vat-notice-70021) §2.4).
  - Non-VAT invoices: gov.uk ["Invoicing and taking payment from customers"](https://www.gov.uk/invoicing-and-taking-payment-from-customers/invoices-what-they-must-include) lists a unique ID, company name, address and contact, customer name and address, description, supply date, invoice date, amounts, and the total.
- **EU:**
  - Council Directive 2006/112/EC Art. 226 lists full VAT invoice particulars, including sequential number, VAT IDs, and the "Reverse charge" mention for B2B cross-border services. Art. 230 allows any currency provided the VAT is stated in the member state's currency.
  - The ViDA package (2025) phases in mandatory e-invoicing for intra-EU B2B from 2030.
  - **UNVERIFIED:** EUR-Lex returned no content.

**App takeaway:** the same additions that SST compliance needs (party addresses, tax IDs, tax-rate and amount fields, converted tax totals, a supply date) would also cover UK and EU basics. Nothing extra is needed now.

---

## Unverified or open items

- The Contracts Act 1950 text and the _Cubic Electronics_ citation (section 5).
- The current consolidated First Schedule to the Service Tax Regulations after the 2025 expansion. Service Tax Policies 1/2025–7/2026. The RMCD position on exported services.
- Any 2026 Service Tax (Rate of Tax) amendment, and the 2025 sales tax rate revision (MoF press release not fetched).
- The exact records section of the Sales Tax Act 2018.
- The PDP Commissioner's privacy-notice quick guide (image-only PDF).
- Whether Workers Logs are currently enabled for the `just-invoicing-things` Worker (check the dashboard).
- EU Directive 2006/112/EC Art. 226/230 and ViDA.

---

## Sources

**LHDN / IRBM**

- e-Invoice Guideline, **v4.8**, published 30 Aug 2026 — https://www.hasil.gov.my/wp-content/uploads/IRBM-e-Invoice-Guideline.pdf
- e-Invoice Specific Guideline, **v4.9**, published 7 Sep 2026 — https://www.hasil.gov.my/wp-content/uploads/IRBM-e-Invoice-Specific-Guideline.pdf
- Income Tax Act 1967 (Act 53), online version as at 1 Jan 2026 — https://www.hasil.gov.my/wp-content/uploads/Income-Tax-Act-1967-online-version-as-at-1-January-2026.pdf (ss.82, 82A, 82C, 120)
- Public Ruling No. 5/2000, record keeping for individuals and partnerships (BM) — https://www.hasil.gov.my/wp-content/uploads/KU52000_1.pdf

**RMCD / MySST**

- Service Tax Act 2018 (Act 807) — https://mysst.customs.gov.my/wp-content/uploads/2025/03/Service-Tax-Act-2018.pdf (ss.7, 8, 21, 22, 24, 28)
- Service Tax (Amendment) Act 2024, Act A1719 — via https://mysst.customs.gov.my/sst-act/
- Service Tax Regulations 2018, P.U.(A) 214/2018 — https://mysst.customs.gov.my/wp-content/uploads/2025/03/Service-Tax-Regulations-2018.pdf (reg 10, reg 11, First Schedule Group G)
- P.U.(A) 201/2025, amendment to the Service Tax (Amendment) Regulations 2025, in force 1 Jul 2025 — https://mysst.customs.gov.my/wp-content/uploads/2025/07/5-PUA-201.2025.pdf
- Service Tax (Rate of Tax) (Amendment) Order 2024, P.U.(A) 64/2024 — https://mysst.customs.gov.my/wp-content/uploads/2025/03/PERINTAH-CUKAI-PERKHIDMATAN-KADAR-CUKAI-PINDAAN-2024.pdf
- Service Tax (Rate of Tax) (Amendment) Order 2025, P.U.(A) 173/2025 — linked from https://mysst.customs.gov.my/sst-orders/
- Sales Tax Act 2018 (Act 806) — https://mysst.customs.gov.my/wp-content/uploads/2025/03/Sales-Tax-Act-2018.pdf (s.21)
- Sales Tax Regulations 2018, P.U.(A) 203/2018 (reg 7) — via https://mysst.customs.gov.my/sst-regulations/
- MySST "Issuing Invoices" — https://mysst.customs.gov.my/issuing-invoices/
- MySST Service Tax Policy index — https://mysst.customs.gov.my/service-tax-policy/

**SSM**

- Companies Act 2016, as at 31 Jan 2025 — https://www.ssm.com.my/Pages/Legal_Framework/Document/Companies%20Act%202016_as%20at%2031%20January%202025.pdf (s.245)

**PDP Commissioner (JPDP)**

- Akta 709, reprint as at 15 Sep 2026 (BM) — https://www.pdp.gov.my/wp-content/uploads/2026/10/Akta-709-cetakan-semula-2026-BM.pdf
- P.U.(B) 522/2024, commencement of Act A1727 — https://www.pdp.gov.my/wp-content/uploads/2024/12/PENETAPAN-TARIKH-PERMULAAN-KUAT-KUASA.pdf
- Data Breach Notification Guideline v1.0 (25 Feb 2025) — https://www.pdp.gov.my/wp-content/uploads/2025/08/GP_DBN_BM.pdf
- Data Protection Officer Guideline v1.0 (25 Feb 2025) — https://www.pdp.gov.my/wp-content/uploads/2025/08/GP_DPO_BM.pdf
- A Quick Guide to Privacy Notice (not read) — https://www.pdp.gov.my/wp-content/uploads/2025/01/A-Quick-Guide-to-PRIVACY-NOTICE.pdf

**Cloudflare**

- Workers Logs — https://developers.cloudflare.com/workers/observability/logs/workers-logs/
- Customer DPA (v6.4, effective 3 Apr 2026) — https://www.cloudflare.com/cloudflare-customer-dpa/
- Privacy Policy (effective 4 Nov 2025) — https://www.cloudflare.com/privacypolicy/
- Cookie Policy (updated 24 Nov 2026) — https://www.cloudflare.com/cookie-policy/

**UK (HMRC / gov.uk)**

- VAT Notice 700 (updated 25 Nov 2026) — https://www.gov.uk/guidance/vat-guide-notice-700
- VAT Notice 700/21 — https://www.gov.uk/guidance/record-keeping-for-vat-notice-70021
- Invoices: what they must include — https://www.gov.uk/invoicing-and-taking-payment-from-customers/invoices-what-they-must-include

**Code reviewed (read-only)**

`src/routes/__root.tsx`, `package.json`, `cloudflare.config.ts`, `vite.config.ts`, `src/features/{invoice,quotation}/types.ts`, `src/shared/lib/types.ts`, `src/shared/lib/storage-helpers.ts`, `src/features/invoice/store.ts`, `src/agent/{agent-api,documents,webmcp}.ts`, `src/shared/lib/utils.ts`, `src/features/invoice/invoice-preview-page.tsx`, `src/shared/components/footer.tsx`, `docs/adr/0001-pdf-via-browser-print.md`.
