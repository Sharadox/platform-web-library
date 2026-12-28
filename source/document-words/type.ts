/** Every word the platform's documents print, in one language: Title Case for labels and headings, sentences for the rest. */
export interface DocumentWords {
  /** The language tag dates and amounts are written in (`pt-PT`, `en-GB`). */
  locale: string;
  quotation: string;
  paymentRequest: string;
  /** An invoice-receipt's name, for its PDF attached to an email (`Fatura-Recibo`). */
  invoiceReceipt: string;
  /** A credit note's name, for its PDF attached to an email (`Nota de Crédito`). */
  creditNote: string;
  workshopSheet: string;
  labels: string;
  terms: string;
  website: string;
  email: string;
  telephone: string;
  address: string;
  taxNumber: string;
  iban: string;
  bank: string;
  name: string;
  date: string;
  clientTaxNumber: string;
  item: string;
  quantity: string;
  price: string;
  total: string;
  discount: string;
  netTotal: string;
  /** A tax rate's line: `VAT (23%)`. */
  tax: (rate: string) => string;
  totalWithTax: string;
  validUntil: string;
  payment: string;
  /** When a payment schedule's step is asked. */
  moment: { acceptance: string; "before-delivery": string; "on-delivery": string };
  transfer: (iban: string) => string;
  onlineQuotation: string;
  onlinePayment: string;
  /** The terms' version and the SHA-256 of their PDF, which an acceptance proves. */
  termsVersion: (version: string, sha256: string) => string;
  /** A terms PDF's own version line (its SHA-256 is of the PDF itself). */
  version: (version: string) => string;
  job: string;
  amount: string;
  paid: string;
  owed: string;
  dueDate: string;
  reference: string;
  tasks: string;
  materials: string;
  location: string;
  done: string;
  start: string;
  deadline: string;
  registry: string;
  shareCapital: string;
  /** The page number in the footer. */
  page: (page: number, total: number) => string;
}
