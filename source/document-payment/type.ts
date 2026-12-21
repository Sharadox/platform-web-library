/** How to pay or accept: lines (the schedule, where transfers go), and the address to open online with its QR code. */
export interface DocumentPaymentProperties {
  title: string;
  lines: readonly string[];
  online: { text: string; address: string };
}
