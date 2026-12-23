# SST follow-up research: rates, 2025 expansion, exported services, sales tax

- **Researched:** 2026-12-23
- **Scope:** Follow-up to [legal-compliance.md](./legal-compliance.md) (2026-12-15); that document is not repeated here.
- **Method:** Checked MySST (orders, policies, expansion FAQs) and the gazetted orders (P.U.(A) series) plus MoF's Budget 2027 tax-measures appendix. Source tags: **[P]** primary (government, gazette, Customs), **[S]** secondary, **[U]** unverified. Search/fetch budget: 25 combined; items not reached are marked unverified.
- **What was not checked:** The body of MoF's 1 July 2025 press release is a scanned image with no text layer (title confirmed from the MySST index). Budget 2026 tax measures and any Finance Act 2026 were not separately opened. The consolidated post-2025 First Schedule to the Service Tax Regulations 2018 was not re-read; group letters/items below rely on the 2018 text already covered in `legal-compliance.md` unless quoted.

> **Disclaimer.** Product research, not legal or tax advice.

---

## TL;DR

1. **The headline service tax rates are still 8% default / 6% reduced as at 2026-12-23.** The only 2026 rate changes are (a) rental/leasing moved to the 6% list from 1 Jan 2026 (P.U.(A) 125/2026) and (b) aged-person care was gazetted at 6% from 1 Jan 2027 (P.U.(A) 429/2026, 22 Dec 2026). No change touches the 8% default or IT/consulting rates.
2. **The 1 July 2025 expansion implemented six sectors** (rental/leasing, construction, financial services, private healthcare, private education, beauty services), not the wider initial list. Later 2025–2026 Service Tax Policies reviewed deal with those sectors, health-examination management (from 1 May 2026), electricity, and entertainment; none reviewed changes IT, digital, design, consulting, creative or freelance services or the Group G professional-services regime.
3. **Exported services have no single blanket exemption confirmed here.** Service tax is charged on taxable services "provided in Malaysia"; Malaysia granted a targeted, conditional exemption for construction services supplied to clients outside Malaysia (STP 5/2026). Whether a specific freelance service to an overseas client is taxable depends on its First Schedule item/group; mark this point **UNVERIFIED** and do not auto-zero tax for foreign clients.
4. **The 2025 sales tax revision set 10% default and 5% for goods listed in the First Schedule from 1 July 2025** (P.U.(A) 170/2025, amended the night before by P.U.(A) 199/2025). A 2026 order (P.U.(A) 281/2026, in force 1 Aug 2026) removed headings 89.01 and 89.05–89.08 (ships/boats) from the 5% list. Sales tax does not apply to freelance service invoices.
5. **App impact is small:** keep tax UI gated behind SST registration; offer 8%, 6% (labelled with examples, incl. rental/leasing from 1 Jan 2026) and "Exempt / out of scope" (with a reason such as exported services) plus a custom rate; never default to a rate; keep the RM-equivalent line for foreign-currency tax invoices; no sales-tax field needed for services.

---

## 1. Service tax rates and 2026–2027 changes

### 1.1 Rate structure in force

- **P.U.(A) 173/2025** (gazetted 9 Jun 2025, in force 1 Jul 2025) sets the default and reduced rates. It replaces paragraph 3 of the Service Tax (Rate of Tax) Order 2018:
  - "Kadar cukai perkhidmatan yang hendak dikenakan dan dilevikan atas semua perkhidmatan ditetapkan pada lapan peratus..." ("the rate ... on all services is fixed at eight per cent") — 8% default.
  - "(2) Walau apa pun subperenggan (1), kadar cukai perkhidmatan ... atas perkhidmatan bercukai yang dinyatakan— (a) dalam Jadual Pertama ditetapkan pada enam peratus ...; dan (b) dalam Jadual Kedua ditetapkan pada kadar yang dinyatakan dalam ruang (3)." — 6% for services listed in the First Schedule of the Rate Order; Second Schedule items (credit/charge cards, RM25/card/year per `legal-compliance.md`) at the listed amount.
  - Source: [P.U.(A) 173/2025](https://pub-359af8e1f79c472292a7e44ec60f3027.r2.dev/SST%20Orders/Perintah-CP-Kadar-CukaiPindaan-2025.pdf) **[P]**.
- The 6% list at 1 July 2025 was: food and beverage, telecommunications, vehicle parking, logistics, healthcare, traditional and complementary medicine, allied health, construction work and education services (from `legal-compliance.md`, citing the same order). **Not re-verified against the consolidated Schedule in this pass.**

### 1.2 What 2026 changed

- **P.U.(A) 125/2026, Service Tax (Rate of Tax) (Amendment) Order 2026** (gazetted 13 Mar 2026) inserts item 14 into the First Schedule of the Rate Order:
  - "2. ... Perintah Cukai Perkhidmatan (Kadar Cukai) 2018 ... dipinda dalam Jadual Pertama dengan memasukkan selepas butiran 13 ... '14. Penyediaan perkhidmatan sewaan atau pajakan'."
  - "(2) This Order is deemed to have come into operation on 1 January 2026."
  - Effect: **rental or leasing services are on the 6% list from 1 Jan 2026** (previously 8%).
  - Source: [P.U.(A) 125/2026](https://pub-359af8e1f79c472292a7e44ec60f3027.r2.dev/SST%20Orders/Perintah%20Cukai%20Perkhidmatan%20%28Kadar%20Cukai%29%28Pindaan%29%202026.pdf) **[P]**.
  - Secondary confirmation that the cut was first announced as a 2% exemption and then formalised by this order: chihoong.com, "rate was cut from 8% to 6% from 1 January 2026. It first operated as a 2% exemption and was then formalised by the Service Tax (Rate of Tax) (Amendment) Order 2026" ([link](https://chihoong.com/post/sst-malaysia-changes)) **[S]**.
- **P.U.(A) 429/2026, Service Tax (Rate of Tax) (Amendment) (No. 2) Order 2026** (gazetted 22 Dec 2026) inserts item 15:
  - "2. ... dalam Jadual Pertama dengan memasukkan selepas butiran 14 ... '15. Provision of aged person care services'."
  - "(2) This Order comes into operation on 1 January 2027."
  - Effect: **aged-person care services on the 6% list from 1 Jan 2027**.
  - Source: [P.U.(A) 429/2026](https://lom.agc.gov.my/ilims/upload/portal/akta/outputp/3891730/PUA%20429_2026.pdf) **[P]**.
- **Budget 2027** (tabled 9 Oct 2026) Appendix 34:
  - "The service-tax rate is 8% with a registration threshold of RM500,000."
  - "ii. The service tax rate for elderly care services be reduced from 8% to 6%; and"
  - "Up to RM96,000 per person — Service tax exemption ... Exceeding RM96,000 per person — ... subject to service tax at 6%." Effective "From 1 January 2027." Also proposes the service be "removed from Group C and introduced as a new item under Group I, First Schedule, Service Tax Regulations 2018. The registration threshold for elderly care centres remains at RM500,000".
  - Source: [Ministry of Finance, Budget 2027 Tax Measures, Appendix 34](https://live-fd.investmalaysia.gov.my/media/xwljytji/ministry-of-finance-budget-2027-tax-measures.pdf) **[P]** (secondary host: Invest Malaysia mirror of MoF document).
  - The gazetted order P.U.(A) 429/2026 implements only the 6% rate; the RM96,000 exemption and the Group C→Group I move were **not** confirmed in gazetted regulations (**unverified**).
- **Other 2026 orders on MySST:** the SST Orders list shows no other Service Tax (Rate of Tax) amendment; other 2026 orders concern designated/special areas and sales tax ([MySST SST Orders](https://mysst.customs.gov.my/sst-orders/)) **[P]**.
- **Finance Act 2026 / Budget 2026:** not reviewed within the fetch budget. No rate-changing Budget 2026 or Finance Act 2026 measure is reflected on the MySST rate-order list (**unverified** beyond that list).

### 1.3 Rates in force on 2026-12-23

| Service tax                                      | Rate                                          | Notes                                                                                                                                                               |
| ------------------------------------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| General default                                  | **8%**                                        | P.U.(A) 173/2025 para 3(1)                                                                                                                                          |
| Reduced-rate list (First Schedule of Rate Order) | **6%**                                        | F&B, telecoms, parking, logistics, healthcare, traditional/complementary medicine, allied health, construction, education, and **rental/leasing (from 1 Jan 2026)** |
| Aged-person care                                 | **6% from 1 Jan 2027** (8% until 31 Dec 2026) | P.U.(A) 429/2026 + Budget 2027                                                                                                                                      |
| Credit/charge cards                              | RM25/card/year                                | Second Schedule                                                                                                                                                     |

---

## 2. 1 July 2025 expansion and 2025–2026 Service Tax Policies

### 2.1 Sectors added from 1 July 2025

MySST's Expansion FAQ and press-release index list the implemented scope expansion under these service categories:

- **Rental or leasing services** — "Rental Or Leasing Services" ([MySST Expansion FAQ](https://mysst.customs.gov.my/faq-expansion-of-service-tax-scope-2025/)) **[P]**.
- **Construction work services** — "Construction work Services" (same page) **[P]**. STP 2/2026 refers to "Group L, First Schedule of Service Tax Regulations 2018" for construction work services ([STP 2/2026](https://pub-359af8e1f79c472292a7e44ec60f3027.r2.dev/Service%20Tax%20Policy/EN/SERVICE%20TAX%20POLICY%20NO.%202_2026.pdf)) **[P]**.
- **Private education services** — "Private Education Services" (FAQ page) **[P]**.
- **Private healthcare services** — "Private Healthcare Services"; "the scope of healthcare services ... provided to non-citizens by any private healthcare facility ... is subject to service tax" (FAQ page) **[P]**.
- **Financial services** — FAQ/EMM PDF "FAQs - FINANCIAL SERVICE" listed on the expansion FAQ page **[P]**.
- **Beauty services** — expansion FAQ PDF titled "FAQ PERKHIDMATAN JAGAAN KESIHATAN & PERKHIDMATAN KECANTIKAN" (healthcare & beauty services) indexed on the FAQ page **[P]**.
- MySST's Expansion press-release page lists "Targeted Revision of Sales Tax Rate and Expansion of Service Tax Scope effective 1 July 2025" ([page](https://mysst.customs.gov.my/expansion-scope-press-release/)) **[P]**; the PDF body is a scan without a text layer, so its detailed wording is **not quoted**.
- Group letters have changed with the expansion (healthcare appears at "Item 14, Group I" in the FAQ; construction at "Group L" in STP 2/2026). The detailed item text of P.U.(A) 172/2025 was not downloaded in this pass; rely on the consolidated First Schedule before naming items.

### 2.2 Thresholds

- From `legal-compliance.md`: P.U.(A) 201/2025 raised the threshold from RM500,000 to **RM1,000,000** for Group H items 2–4 and rental/leasing group (cited there as [P.U.(A) 201/2025](https://mysst.customs.gov.my/wp-content/uploads/2025/07/5-PUA-201.2025.pdf)) — **not re-read here**.
- Elderly care (inside wellness centres) was at RM500,000: "The service-tax rate is 8% with a registration threshold of RM500,000" (Budget 2027 Appendix 34) **[P]**.

### 2.3 2025–2026 Service Tax Policies relevant to IT / digital / design / consulting / creative / freelance

From the MySST policy index ([Service Tax Policy list](https://mysst.customs.gov.my/service-tax-policy/)) **[P]** and the policies opened:

- 2025 policies: 1/2025 Financial; 2/2025 Rental or Leasing; 3/2025 Construction Works; 4/2025 Education; 5/2025 & 6/2025 Private Healthcare; 7/2025 Construction Works; 8/2025 Rental or Leasing (with multiple amendments). **No 2025 policy title concerns IT, digital, design, consulting, creative or general freelance services** (titles read from the index; bodies except those below not read).
- **STP 1/2026** (4 May 2026) — "SERVICE TAX TREATMENT ON HEALTH EXAMINATION MANAGEMENT SERVICES": providers "shall be registered ... under the Management Services category not later than 30 April 2026 and charge service tax ... starting 1 May 2026"; exemption granted for 1 Sep 2018–30 Apr 2026 ([STP 1/2026](https://pub-359af8e1f79c472292a7e44ec60f3027.r2.dev/Service%20Tax%20Policy/EN/STP%20No.1.2026.pdf)) **[P]**. This is a management-services subcategory, not general consulting/IT.
- **STP 2/2026** (18 Jun 2026) — exemption for "construction works services carried out on residential buildings that have been completed", with effect from 1 July 2025 **[P]**.
- **STP 5/2026** (8 Sep 2026) — "SERVICE TAX FACILITY ON CONSTRUCTION WORK SERVICES FOR OFFSHORE AND ONSHORE FACILITIES, AND SHIP-TO-FLOATING STRUCTURE CONVERSION SERVICES PROVIDED TO CUSTOMERS OUTSIDE MALAYSIA", effective 1 July 2025 **[P]**.
- Other 2026 index entries: 3/2026 and its amendment (not read), 4/2026 and 7/2026 Rental or Leasing, 6/2026 and amendment "Penghantaran dan Pengagihan Elektrik" (electricity supply and distribution), 8/2026 construction/renovation/funeral management, 9/2026 and amendment "Taman Hiburan" (amusement parks) — titles from the index **[P]**; bodies not read.
- **Net:** nothing reviewed adds, removes or exempts IT, digital, design, consulting or creative services in 2025–2026, and nothing reviewed changes their rate (8%) or their Group G threshold/registration basis from `legal-compliance.md`. This is a **negative finding limited to sources opened**; the consolidated First Schedule after P.U.(A) 172/2025 was not re-read (**unverified** for exact current item wording).

---

## 3. Services supplied to overseas clients (exported services)

- **Charging provision:** service tax is charged on taxable services "provided in Malaysia" by a registered person in carrying on business ([Service Tax Act 2018](https://mysst.customs.gov.my/wp-content/uploads/2025/03/Service-Tax-Act-2018.pdf), s.7, as quoted in `legal-compliance.md`) **[P]**.
- **Item-specific carve-outs:** `legal-compliance.md` §6 notes that several Group G items exclude work connected with goods, land or matters outside Malaysia (e.g. consultancy, management, architectural, legal). Exact current wording was **not re-verified** here.
- **No general export exemption found in the sources opened.** The Service Tax (Persons Exempted From Payment of Tax) Order 2018 downloaded in this pass returned no "export"/"luar Malaysia"/"outside Malaysia" exemption in text search **[P]** (absence of evidence, not proof of no rule). Secondary sources conflict: one says "Services exported to foreign clients are exempt from Service Tax if: 1. The service is provided to a person outside Malaysia 2. The service is not directly connected with..." ([wageasy](https://wageasy.notchip.com/malaysia-sst-guide-freelancers)) **[S]**, while another says "A taxable service stays taxable for a foreign client (RMCD), except legal, consultancy and management services relating to goods,..." ([blync](https://blync.app/invoicing/malaysia)) **[S]**. **Mark the general export-of-services treatment UNVERIFIED.**
- **Targeted export relief exists by policy, with conditions:** STP 5/2026 exempts construction services to clients outside Malaysia from 1 July 2025 subject to conditions including "(a) The service provider is a service tax registered person under Group L, First Schedule, Service Tax Regulations 2018; (b) Each contract shall be made in writing, signed with the client outside Malaysia, and duly stamped with stamp duty by the Inland Revenue Board (LHDN)" ([STP 5/2026](https://pub-359af8e1f79c472292a7e44ec60f3027.r2.dev/Service%20Tax%20Policy/EN/2.%20SERVICE%20TAX%20POLICY%20NO.5_2026.pdf)) **[P]**. This shows relief is sector-specific and conditional, not automatic.
- **What the invoice must show:**
  - If the supply is **taxable** to a registered person: the reg 10(1) particulars from `legal-compliance.md`, including rate and separately shown service tax, totals excluding/including tax, and for foreign-currency invoices the RM equivalent at the prevailing selling rate (reg 10(1)(h)) **[P]** (Act/Regs as cited there).
  - If the supply is **exempt or out of scope**: no service tax may be shown as charged; Service Tax Act s.21(2) prohibits an invoice "showing an amount which purports to be service tax" for non-taxable services or by a non-registered person (as covered in `legal-compliance.md`) **[P]**. No specific wording (e.g. "Export of services – exempt") was found mandated in a source opened here — **unverified** as a requirement, so treat any such wording as good practice only.
  - For non-registered freelancers: no SST on any invoice regardless of client location (s.21(2)) **[P]**.

---

## 4. 2025 sales tax 5% / 10% revision

- **Sales Tax (Rate of Sales Tax) Order 2025, P.U.(A) 170/2025** (gazetted 9 Jun 2025, "comes into operation on 1 July 2025"):
  - "2. (1) The rate of sales tax which shall be charged and levied is fixed at ten per cent on all taxable goods except— (a) taxable goods which are included in any exemption order made under section 35 of the Act..."
  - "(3) Notwithstanding subparagraph (1), the rate of sales tax ... on taxable goods stated— (a) in the First Schedule is fixed at the rate of five per cent; and (b) in the Second Schedule is fixed at the rate stated in column (4)."
  - "4. The Sales Tax (Rate of Tax) Order 2022 [P.U. (A) 176/2022] is revoked."
  - Source: [P.U.(A) 170/2025](https://pub-359af8e1f79c472292a7e44ec60f3027.r2.dev/SST%20Orders/1-PUA%20170_2025.pdf) **[P]**.
- **P.U.(A) 199/2025** (30 Jun 2025, in force 1 July 2025) amended the First Schedule list of 5% goods and the transition rules, e.g. goods that ceased to be exempt are not taxed if "an invoice has been issued ... before the commencement date of this Order" ([P.U.(A) 199/2025](https://mysst.customs.gov.my/wp-content/uploads/2025/07/2-PUA-199.2025.pdf), para 3 and substituted para 3(2)) **[P]**.
- **P.U.(A) 281/2026, Sales Tax (Rate of Sales Tax) (Amendment) Order 2026** (gazetted 31 Jul 2026, in force **1 Aug 2026**) amends the 2025 Order's First Schedule "by deleting heading 89.01 ... 89.05 ... 89.06 ... 89.07 ... and ... 89.08" (ships/boats) ([P.U.(A) 281/2026](https://pub-359af8e1f79c472292a7e44ec60f3027.r2.dev/SST%20Orders/PUA%20281%20PERINTAH%20CUKAI%20JUALAN%20%28KADAR%20CUKAI%20JUALAN%29%20%28PINDAAN%29%202026.pdf)) **[P]**.
- **MoF/RMCD press release** titled "Targeted Revision of Sales Tax Rate and Expansion of Service Tax Scope effective 1 July 2025" is listed on [MySST](https://mysst.customs.gov.my/expansion-scope-press-release/) **[P title only]**; the PDF is a scan with no extractable text, so its body is **not verified**. Sales tax applies to registered manufacturers of taxable goods (Act 806), not to service invoices (**from `legal-compliance.md`**).

---

## 5. What this means for the invoicing app (short)

1. **Rate presets:** keep 8% (standard) and 6% (reduced), plus "Exempt / out of scope" and a custom rate. Label 6% with examples including **rental/leasing (from 1 Jan 2026)**; no preset for aged care unless the app serves care providers (6% from 1 Jan 2027). Do not hard-code sector→rate mapping.
2. **No 2026 rate change to IT/consulting/creative freelancers:** no new fields or rate presets are needed for them beyond the SST registration-gated tax block already recommended in `legal-compliance.md`.
3. **Overseas clients:** add an "Exempt / out of scope — exported services" reason option (and optionally print the reason); do **not** automatically treat foreign clients as exempt or 0%, and keep the RM-equivalent line for any foreign-currency invoice that does show service tax.
4. **Sales tax:** out of scope for service invoices; only relevant if the app later supports goods/manufacturing invoices (5% vs 10% bands, with effective-date awareness for invoices dated around rate changes).
5. **Wording:** a short in-app note that rates shown are presets, that the user is responsible for picking the right rate/classification, and that showing SST without registration is prohibited (s.21(2)) is enough; no export-specific invoice wording is legally mandated in the sources reviewed.

---

## Unverified / open items

- Consolidated First Schedule after P.U.(A) 172/2025 (exact item text/group letters for IT, consultancy, design and other professional services; exact 6% list).
- General export-of-services exemption/rules beyond targeted sector policies (STP 5/2026); conflicting secondary sources.
- Body of MoF's 1 July 2025 press release (scanned, no text layer).
- Budget 2026 / Finance Act 2026 SST measures (not reviewed; no rate change reflected in MySST rate orders).
- Gazetted regulations for the Budget 2027 RM96,000 aged-care exemption and Group C→Group I move (only the 6% rate order P.U.(A) 429/2026 was confirmed).
- STP 3/2026, 5/2025, 6/2025, 7/2025, 8/2025 and their amendments (titles/index only; not read in full).
