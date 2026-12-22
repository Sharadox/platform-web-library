/** What a document link opens: one quotation, payment request, approval or appointment. */
export type DocumentLinkType = "quotation" | "payment-request" | "approval" | "appointment";

/** A link to make: the thing it opens and when it stops opening it. */
export interface DocumentLinkCreate {
  type: DocumentLinkType;
  subjectId: string;
  expiresAt: Date;
}
