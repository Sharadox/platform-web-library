/** How a company's documents are drawn: the font family registered for them and the colors of bars and stripes. */
export interface DocumentLook {
  fontFamily: string;
  barColor: string;
  /** The bars' text: white on the bar. */
  barTextColor: string;
  stripeColor: string;
}
