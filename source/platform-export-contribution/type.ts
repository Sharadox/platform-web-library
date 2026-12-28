import type { readParty } from "@sharadox/party-web-library/party-read";
import type { listJobs } from "@sharadox/work-web-library/job-list";
import type { listQuotations } from "@sharadox/work-web-library/quotation-list";
import type { listPaymentRequests } from "@sharadox/payment-web-library/payment-request-list";
import type { listPayments } from "@sharadox/payment-web-library/payment-list";
import type { listInvoices } from "@sharadox/invoice-web-library/invoice-list";
import type { listReferralCodes } from "@sharadox/referral-web-library/referral-code-list";
import type { StoredFile } from "@sharadox/file-web-library/file-record/type";

/** The items of a list function's pages. */
type Items<List extends (...parameters: never[]) => Promise<{ items: unknown[] }>> = Awaited<ReturnType<List>>["items"];

/** What the platform keeps about an account, in its data download: everything about the client linked to it. */
export interface PlatformExport {
  /** The account's client (null: it has none, so the platform keeps nothing about it). */
  party: Awaited<ReturnType<typeof readParty>>;
  jobs: Items<typeof listJobs>;
  quotations: Items<typeof listQuotations>;
  paymentRequests: Items<typeof listPaymentRequests>;
  payments: Items<typeof listPayments>;
  invoices: Items<typeof listInvoices>;
  /** Its codes as a referrer. */
  referralCodes: Items<typeof listReferralCodes>;
  /** The files it may read (its own and its jobs', never staff-only ones), without their storage keys. */
  files: Omit<StoredFile, "key">[];
}
