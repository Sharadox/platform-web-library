import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";

/** What Make a Quotation answers: null once done (with the draft job's number), or why not. */
export interface LeadQuotationMade {
  answer: ScreenAnswer;
  /** The draft job's number (`LPD-2027-0001`), once made. */
  number?: string;
}
