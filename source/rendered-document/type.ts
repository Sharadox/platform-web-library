/** A document rendered for one reader: its PDF, the language it is written in, and the name it is sent with. */
export interface RenderedDocument {
  bytes: Uint8Array;
  /** One of the company's locales (`pt`). */
  locale: string;
  /** `Quotation Q-2027-0001.pdf`, in its language. */
  name: string;
}
