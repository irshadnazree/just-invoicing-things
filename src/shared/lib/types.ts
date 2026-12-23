/** A party to a document. Only the name is always present; the rest prints when filled in. */
export type CompanyInfo = {
  company: string;
  address?: string;
  /** Business registration (BRN), NRIC or passport number */
  registrationNumber?: string;
  /** Tax identification number issued by LHDN */
  tin?: string;
  email?: string;
  phone?: string;
  /** SST registration number, on the billing party of an invoice only */
  sstNumber?: string;
};
