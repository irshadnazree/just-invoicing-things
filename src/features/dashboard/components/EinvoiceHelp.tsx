import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
  Surface,
} from "@irshadnazree/just-things-ui";

const GUIDELINE_URL =
  "https://www.hasil.gov.my/wp-content/uploads/IRBM-e-Invoice-Guideline.pdf";

/** When a PDF from this app is enough and when LHDN's MyInvois is needed. */
export function EinvoiceHelp() {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="jt-label">E-invoicing</h2>
      <Surface padding="none">
        <Accordion>
          <AccordionItem value="einvoice">
            <AccordionHeader>
              <AccordionTrigger>
                Malaysia e-invoicing (LHDN MyInvois)
              </AccordionTrigger>
            </AccordionHeader>
            <AccordionPanel>
              <div className="jt-prose">
                <ul className="list-disc">
                  <li>
                    <strong>Turnover under RM3 million:</strong> you are
                    currently exempt, so the PDF from this app is your normal
                    invoice. The exemption does not apply if your business has a
                    shareholder that is not an individual, a holding company, or
                    a related company or joint venture with turnover of RM3
                    million or more.
                  </li>
                  <li>
                    <strong>RM3 million or more:</strong> a PDF is not an
                    e-invoice. Submit through LHDN&apos;s MyInvois portal or
                    API. This app does not submit to MyInvois.
                  </li>
                  <li>
                    <strong>Relaxation until 31 December 2027:</strong> this
                    covers businesses up to RM5 million turnover that started on
                    1 January or 1 July 2026. You may give buyers a normal
                    invoice or receipt, even if they ask for an e-invoice, and
                    submit one consolidated e-invoice each month within 7
                    calendar days after the month ends. Some sectors, such as
                    construction contractors and agents, cannot do this.
                  </li>
                  <li>
                    <strong>MyInvois ID:</strong> you can add the ID (UUID) from
                    MyInvois to an invoice and it prints on the PDF. No QR code
                    is printed.
                  </li>
                </ul>
                <p className="jt-muted">
                  General information, not tax advice, based on version 4.8 of
                  the guideline (30 August 2026).{" "}
                  <a
                    className="jt-link"
                    href={GUIDELINE_URL}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Read the LHDN e-Invoice Guideline
                  </a>{" "}
                  for the full rules.
                </p>
              </div>
            </AccordionPanel>
          </AccordionItem>
        </Accordion>
      </Surface>
    </section>
  );
}
