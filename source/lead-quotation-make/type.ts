import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";

/** What Make a Quotation answers: null once done (with the draft job's id), or why not. */
export interface LeadQuotationMade {
  answer: ScreenAnswer;
  /** The draft job's id, once made: its page is `/<locale>/job/<jobId>`. */
  jobId?: string;
}
