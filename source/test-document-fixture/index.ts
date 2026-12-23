import { createMoney } from "@sharadox/money-web-library/money";
import type { Party } from "@sharadox/party-web-library/party/type";
import type { PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { Quotation } from "@sharadox/work-web-library/quotation-read/type";

const euro = (cents: number) => createMoney(cents, "EUR");
const zero = euro(0);

/**
 * A quotation for documents' tests, as work-web-library reads it: a sofa with its own discount and 2.5 m of
 * cushions, 5% off the whole by a referral, at 23%.
 *
 * @example
 * writeQuotationDocument({ quotation: TEST_QUOTATION, client: TEST_CLIENT, … });
 */
export const TEST_QUOTATION: Quotation = {
  id: "01940000-0000-7000-8000-000000000001",
  jobId: "01940000-0000-7000-8000-000000000002",
  clientPartyId: "01940000-0000-7000-8000-000000000003",
  version: 1,
  number: "Q-2026-0001",
  validUntil: "2027-01-20",
  state: "draft",
  createdAt: new Date("2026-12-21T10:00:00Z"),
  amount: euro(100_000),
  discount: euro(5_000),
  jobDiscount: euro(4_750),
  net: euro(73_374),
  tax: euro(16_876),
  total: euro(90_250),
  lines: [
    {
      id: "l1",
      position: 0,
      itemId: "i1",
      description: "Sofa, three seats",
      quantity: "1",
      unit: "piece",
      unitAmount: euro(80_000),
      amount: euro(80_000),
      discounts: [{ description: "Opening offer", amount: euro(5_000) }],
      discount: euro(5_000),
      jobDiscount: euro(3_750),
      net: euro(57_927),
      taxBasisPoints: 2300,
      tax: euro(13_323),
      total: euro(71_250),
    },
    {
      id: "l2",
      position: 1,
      itemId: "i2",
      description: "Cushions",
      quantity: "2.5",
      unit: "meter",
      unitAmount: euro(8_000),
      amount: euro(20_000),
      discounts: [],
      discount: zero,
      jobDiscount: euro(1_000),
      net: euro(15_447),
      taxBasisPoints: 2300,
      tax: euro(3_553),
      total: euro(19_000),
    },
  ],
  discounts: [{ description: "Referral RUICOSTA", amount: euro(4_750) }],
  taxes: [{ basisPoints: 2300, net: euro(73_374), tax: euro(16_876), total: euro(90_250) }],
  file: null,
  terms: {
    termsVersionId: "t",
    identifier: "2026-12-placeholder",
    localeIdentifier: "pt",
    sha256: "a".repeat(64),
    fileId: "f",
  },
  facts: { sentAt: null, acceptedAt: null, declinedAt: null, withdrawnAt: null, expiredAt: null },
  declineReason: null,
  viewedCount: 0,
  lastViewedAt: null,
  acceptance: null,
};

/**
 * The test quotation's client, as party-web-library reads it.
 *
 * @example
 * writeQuotationDocument({ quotation: TEST_QUOTATION, client: TEST_CLIENT, … });
 */
export const TEST_CLIENT: Party = {
  id: TEST_QUOTATION.clientPartyId,
  name: "Ana Silva",
  kind: "person",
  roles: ["client"],
  taxNumber: { countryCode: "PT", value: "123456789" },
  emails: ["ana@example.com"],
  telephones: ["+351 912 345 678"],
  addresses: [
    { id: "a1", line1: "Rua Nova 2", postalCode: "8135-100", locality: "Almancil", countryCode: "PT", billing: false },
  ],
  language: "pt",
  accountId: null,
  contactPersons: [],
  companies: [],
  notes: [],
  createdAt: new Date("2026-12-01T10:00:00Z"),
};

/**
 * A payment request for documents' tests, as payment-web-library reads it: the 50% deposit of the test quotation,
 * €100 of it already paid.
 *
 * @example
 * writePaymentRequestDocument({ request: TEST_PAYMENT_REQUEST, payer: TEST_CLIENT, … });
 */
export const TEST_PAYMENT_REQUEST: PaymentRequest = {
  id: "01940000-0000-7000-8000-000000000010",
  payerPartyId: TEST_CLIENT.id,
  number: "2026-0007",
  amount: euro(45_125),
  dueDate: "2026-12-28",
  kind: { type: "percentage", basisPoints: 5000, baseAmount: euro(90_250) },
  scheduleStepId: "01940000-0000-7000-8000-000000000011",
  gates: ["start"],
  state: "partly-paid",
  paid: euro(10_000),
  refunded: euro(0),
  owed: euro(35_125),
  inProgress: false,
  fileId: null,
  createdAt: new Date("2026-12-21T10:00:00Z"),
  sentAt: new Date("2026-12-21T10:05:00Z"),
  canceledAt: null,
  canceledReason: null,
};
