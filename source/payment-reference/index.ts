import type { PaymentSource } from "@sharadox/payment-web-library/payment/type";

/**
 * What identifies a payment to the person reconciling it: a manual payment's reference as typed, or the provider's
 * payment's id (Stripe's PaymentIntent).
 *
 * @example
 * paymentReference({ type: "manual", reference: "Cash at the shop" }); // "Cash at the shop"
 */
export function paymentReference(source: PaymentSource): string {
  return source.type === "manual" ? source.reference : source.paymentIntentId;
}
