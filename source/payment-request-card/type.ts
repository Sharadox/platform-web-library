import type { Money } from "@sharadox/money-web-library/money/type";
import type { OnlinePaymentMethod, PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * A payment request as the registry answers it: its amounts null for a caller without `price:read` (the registry
 * hides prices), everything else as payment-web-library's `PaymentRequest`.
 */
export type ShownPaymentRequest =
  | PaymentRequest
  | (Omit<PaymentRequest, "amount" | "paid" | "refunded" | "owed" | "kind"> & {
      amount: null;
      paid: Money | null;
      refunded: Money | null;
      owed: Money | null;
      kind: { type: "fixed" } | { type: "percentage"; basisPoints: number; baseAmount: Money | null };
    });

/** What a staff account may do on the card (`payment-request:write` Mark Sent, `payment-request:delete` Cancel). */
export interface PaymentRequestCardAllowed {
  send: boolean;
  cancel: boolean;
}

export interface PaymentRequestCardProperties {
  locale: PlatformLocale;
  /**
   * The request, or its promise (`payment-request-read`): the card shows at once, its values streaming in. Absent,
   * the card's skeletons (a list's fallback while its requests are on their way).
   */
  request?: Promise<ShownPaymentRequest> | ShownPaymentRequest;
  /** The site's server action. */
  perform: PlatformPerform;
  /** `staff` (Mark Sent, Cancel Request, as `allowed` says) or `client` (Pay, for the request's payer). */
  mode: "staff" | "client";
  /** Its title in Title Case ("2027-0001 · Maria Fernandes"); "Payment Request <number>" unless told. */
  title?: string;
  /** Staff: what the account may do, or its promise (from `screen.may`); nothing unless told. */
  allowed?: Promise<PaymentRequestCardAllowed> | PaymentRequestCardAllowed;
  /** Client: the methods offered, the first the main one; card unless told (see the README). */
  methods?: readonly OnlinePaymentMethod[];
  /** Client: where the provider's page comes back to; the page the card is on unless told. */
  returnAddress?: string;
  /** Client: goes to the provider's page (`window.location.assign` unless told). */
  navigate?: (url: string) => void;
}
