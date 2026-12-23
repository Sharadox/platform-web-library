import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
import type { Payment, PaymentRequest } from "@sharadox/payment-web-library/payment/type";

/** Luis Pires Decor-like Finance data for the screens' fixtures and tests (made-up prices, in euros). */
const euro = (amount: number) => ({ amount, currency: "EUR" });
const at = (day: string) => new Date(`${day}T10:00:00Z`);

export const PARTY = {
  maria: "018f0000-0000-7000-8000-00000000a001",
  hotel: "018f0000-0000-7000-8000-00000000a002",
  rui: "018f0000-0000-7000-8000-00000000a003",
} as const;

export const PARTY_NAMES: Record<string, string> = {
  [PARTY.maria]: "Maria Fernandes",
  [PARTY.hotel]: "Hotel Quinta do Lago Residences and Gardens, Sociedade Unipessoal",
  [PARTY.rui]: "Rui Costa",
};

const request = (fields: Partial<PaymentRequest> & Pick<PaymentRequest, "id" | "number">): PaymentRequest => ({
  payerPartyId: PARTY.maria,
  amount: euro(64000),
  dueDate: "2026-12-30",
  kind: { type: "percentage", basisPoints: 5000, baseAmount: euro(128000) },
  scheduleStepId: null,
  gates: ["start"],
  state: "sent",
  paid: euro(0),
  refunded: euro(0),
  owed: euro(64000),
  inProgress: false,
  fileId: null,
  createdAt: at("2026-12-01"),
  sentAt: at("2026-12-01"),
  canceledAt: null,
  canceledReason: null,
  ...fields,
});

export const OVERDUE_REQUEST = request({
  id: "018f0000-0000-7000-8000-00000000b001",
  number: "2026-0041",
  payerPartyId: PARTY.hotel,
  amount: euro(486000),
  owed: euro(486000),
  kind: { type: "percentage", basisPoints: 5000, baseAmount: euro(972000) },
  dueDate: "2026-12-10",
  state: "overdue",
});
export const PARTLY_PAID_REQUEST = request({
  id: "018f0000-0000-7000-8000-00000000b002",
  number: "2026-0044",
  gates: ["delivery"],
  state: "partly-paid",
  paid: euro(20000),
  owed: euro(44000),
});
export const SENT_REQUEST = request({
  id: "018f0000-0000-7000-8000-00000000b003",
  number: "2026-0047",
  payerPartyId: PARTY.rui,
  amount: euro(18500),
  owed: euro(18500),
  kind: { type: "fixed" },
  gates: [],
  inProgress: true,
  dueDate: "2027-01-05",
});

export const PAYMENTS: Payment[] = [
  {
    id: "018f0000-0000-7000-8000-00000000c001",
    payerPartyId: PARTY.maria,
    amount: euro(20000),
    receivedAt: at("2026-12-18"),
    method: "bank-transfer",
    source: { type: "manual", reference: "Transfer TRF 2026-12-18 Millennium BCP" },
    allocations: [
      {
        id: "018f0000-0000-7000-8000-00000000c101",
        paymentRequestId: PARTLY_PAID_REQUEST.id,
        amount: euro(20000),
        refunded: euro(0),
      },
    ],
    refunded: euro(0),
    unallocated: euro(0),
    refunds: [],
    disputes: [],
  },
  {
    id: "018f0000-0000-7000-8000-00000000c002",
    payerPartyId: PARTY.hotel,
    amount: euro(152000),
    receivedAt: at("2026-12-02"),
    method: "card",
    source: { type: "stripe", paymentIntentId: "pi_1", checkoutSessionId: "cs_1" },
    allocations: [
      {
        id: "018f0000-0000-7000-8000-00000000c102",
        paymentRequestId: OVERDUE_REQUEST.id,
        amount: euro(152000),
        refunded: euro(12000),
      },
    ],
    refunded: euro(12000),
    unallocated: euro(0),
    refunds: [
      {
        id: "018f0000-0000-7000-8000-00000000c201",
        paymentId: "018f0000-0000-7000-8000-00000000c002",
        amount: euro(12000),
        reason: "Two cushions came back: the fabric's color didn't match the sample the client had approved.",
        state: "succeeded",
        stripeRefundId: "re_1",
        createdAt: at("2026-12-12"),
      },
    ],
    disputes: [
      {
        id: "018f0000-0000-7000-8000-00000000c301",
        paymentId: "018f0000-0000-7000-8000-00000000c002",
        stripeDisputeId: "dp_1",
        amount: euro(30000),
        state: "open",
        createdAt: at("2026-12-15"),
      },
    ],
  },
];

const invoice = (fields: Partial<InvoiceSummary> & Pick<InvoiceSummary, "id">): InvoiceSummary => ({
  kind: "invoice-receipt",
  state: "issued",
  origin: "invoice-express",
  providerIdentifier: "invoice-express",
  customerPartyId: PARTY.maria,
  total: euro(20000),
  tax: euro(3740),
  issuedOn: "2026-12-18",
  number: "FR 2026/112",
  atcud: "JJ37GTBF-112",
  externalId: "112",
  permalinkToken: null,
  fileId: "018f0000-0000-7000-8000-00000000d901",
  recordedDraft: null,
  creditedInvoiceId: null,
  paidInvoiceId: null,
  credited: euro(0),
  creditState: "none",
  canceledReason: null,
  createdAt: at("2026-12-18"),
  ...fields,
});

export const INVOICES: InvoiceSummary[] = [
  invoice({ id: "018f0000-0000-7000-8000-00000000d001", state: "sent" }),
  invoice({
    id: "018f0000-0000-7000-8000-00000000d002",
    customerPartyId: PARTY.hotel,
    total: euro(152000),
    tax: euro(28423),
    issuedOn: "2026-12-02",
    number: "FR 2026/104",
    atcud: "JJ37GTBF-104",
    credited: euro(12000),
    creditState: "partial",
  }),
  invoice({
    id: "018f0000-0000-7000-8000-00000000d003",
    kind: "credit-note",
    customerPartyId: PARTY.hotel,
    total: euro(12000),
    tax: euro(2244),
    issuedOn: "2026-12-12",
    number: "NC 2026/7",
    atcud: "JJ37GTBG-7",
    creditedInvoiceId: "018f0000-0000-7000-8000-00000000d002",
  }),
];

export const DRAFT_INVOICES: InvoiceSummary[] = [
  invoice({
    id: "018f0000-0000-7000-8000-00000000d004",
    state: "draft",
    origin: "draft",
    customerPartyId: PARTY.rui,
    total: euro(18500),
    tax: euro(3459),
    issuedOn: "2026-12-21",
    number: null,
    atcud: null,
    externalId: null,
    fileId: null,
    recordedDraft: null,
  }),
];

/** A draft planned while the company makes its documents elsewhere (the `recorded` provider): one to record. */
export const RECORDED_DRAFT_INVOICE: InvoiceSummary = {
  ...DRAFT_INVOICES[0]!,
  id: "018f0000-0000-7000-8000-00000000d005",
  customerPartyId: PARTY.maria,
  providerIdentifier: "recorded",
};
