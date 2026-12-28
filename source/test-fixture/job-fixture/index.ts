import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * Luis Pires Decor-like data for the Jobs area's tests and fixtures: clients, jobs in every state, one job's items,
 * tasks, totals, quotations, approvals, payments, invoices and time, as the registry's operations answer them.
 */
const euro = (amount: number) => ({ amount, currency: "EUR" });
const at = (iso: string) => new Date(iso);

export const ANA = "01940000-0000-7000-8000-00000000a001";
export const HOTEL = "01940000-0000-7000-8000-00000000a002";
export const RUI = "01940000-0000-7000-8000-00000000a003";
export const ADDRESS = "01940000-0000-7000-8000-00000000ad01";
export const JOB = "01940000-0000-7000-8000-00000000b012";
export const SOFA = "01940000-0000-7000-8000-00000000c001";
export const ARMCHAIR = "01940000-0000-7000-8000-00000000c002";
export const CUSHION = "01940000-0000-7000-8000-00000000c003";

const TYPE = {
  carpentry: "01940000-0000-7000-8000-00000000e001",
  cutting: "01940000-0000-7000-8000-00000000e002",
  sewing: "01940000-0000-7000-8000-00000000e003",
  upholstery: "01940000-0000-7000-8000-00000000e004",
  measuring: "01940000-0000-7000-8000-00000000e005",
  delivery: "01940000-0000-7000-8000-00000000e006",
};
export const TASK_TYPE_NAMES: Record<string, string> = {
  [TYPE.carpentry]: "Carpentry",
  [TYPE.cutting]: "Cutting",
  [TYPE.sewing]: "Sewing",
  [TYPE.upholstery]: "Upholstery",
  [TYPE.measuring]: "Measuring",
  [TYPE.delivery]: "Delivery and Installation",
};

const job = (
  id: string,
  number: string,
  title: string,
  clientPartyId: string,
  state: string,
  extra: Record<string, unknown> = {},
) => ({
  id,
  number,
  title,
  clientPartyId,
  state,
  priority: null,
  startOn: null,
  deadlineOn: null,
  finishEstimateOn: null,
  createdAt: at("2026-12-01T10:00:00Z"),
  ...extra,
});

export const JOBS = {
  draft: [
    job(
      "01940000-0000-7000-8000-00000000b015",
      "1015",
      "Lined curtains for the master bedroom, floor to ceiling, with a pelmet",
      ANA,
      "draft",
    ),
    job("01940000-0000-7000-8000-00000000b016", "1016", "Headboard in linen", RUI, "draft", {
      deadlineOn: "2027-03-01",
    }),
  ],
  quoted: [
    job("01940000-0000-7000-8000-00000000b014", "1014", "Six dining chairs, new seats and backs", HOTEL, "quoted", {
      priority: 1,
    }),
  ],
  accepted: [
    job("01940000-0000-7000-8000-00000000b013", "1013", "Twelve bar stools for the terrace", HOTEL, "accepted", {
      deadlineOn: "2027-04-30",
    }),
  ],
  booked: [
    job("01940000-0000-7000-8000-00000000b011", "1011", "Restore a Louis XV armchair", RUI, "booked", {
      startOn: "2027-02-01",
    }),
  ],
  "in-progress": [
    job(
      JOB,
      "1012",
      "Reupholster the living room's Chesterfield sofa and two armchairs in emerald green velvet",
      ANA,
      "in-progress",
      {
        priority: 2,
        startOn: "2027-01-04",
        deadlineOn: "2027-02-15",
        finishEstimateOn: "2027-02-10",
      },
    ),
  ],
  delivered: [job("01940000-0000-7000-8000-00000000b009", "1009", "Window seat cushion", ANA, "delivered")],
  closed: [job("01940000-0000-7000-8000-00000000b005", "1005", "Ottoman in leather", RUI, "closed")],
  canceled: [job("01940000-0000-7000-8000-00000000b007", "1007", "Roman blinds", HOTEL, "canceled")],
} as Record<string, ReturnType<typeof job>[]>;

export const PARTIES: Record<string, unknown> = {
  [ANA]: {
    id: ANA,
    name: "Ana Margarida Ferreira dos Santos",
    kind: "person",
    roles: ["client"],
    taxNumber: { countryCode: "PT", value: "123456789" },
    emails: ["administration+ana@sharadox.com"],
    telephones: [],
    addresses: [
      {
        id: ADDRESS,
        line1: "Rua das Amendoeiras, 14",
        postalCode: "8135-107",
        locality: "Almancil",
        countryCode: "PT",
        billing: true,
      },
    ],
    language: "pt",
    accountId: null,
    contactPersons: [],
    companies: [],
    notes: [],
    createdAt: at("2026-11-02T10:00:00Z"),
  },
  [HOTEL]: { id: HOTEL, name: "Hotel Quinta do Lago Terraces", kind: "company", roles: ["client"], addresses: [] },
  [RUI]: { id: RUI, name: "Rui Costa", kind: "person", roles: ["client", "referrer"], addresses: [] },
};

const discount = (id: string, description: string, basisPoints: number | null, amount: number | null) => ({
  id,
  description,
  basisPoints,
  amount: amount === null ? null : euro(amount),
});
const item = (
  id: string,
  position: number,
  itemType: string,
  description: string,
  quantity: number,
  unit: string,
  price: number,
  extra = {},
) => ({
  id,
  jobId: JOB,
  itemType,
  position,
  description,
  quantity,
  unit,
  unitPrice: euro(price),
  taxRate: { identifier: "normal", basisPoints: 2300 },
  priceManual: false,
  canceled: false,
  pendingChange: false,
  labelCode: `7K3M9QX${position}`,
  discounts: [],
  ...extra,
});
export const ITEMS = [
  item(SOFA, 1, "sofa", "Three-seat Chesterfield sofa, buttoned back, new springs and foam", 1, "unit", 145_000, {
    priceManual: true,
    discounts: [discount("01940000-0000-7000-8000-00000000d001", "Loyal client", 500, null)],
  }),
  item(ARMCHAIR, 2, "armchair", "Wing armchair", 2, "unit", 48_000),
  item(CUSHION, 3, "cushion", "Scatter cushions in matching velvet", 4, "unit", 4_500),
];

const task = (
  id: string,
  itemId: string | null,
  type: string,
  position: number,
  state: string,
  extra: Record<string, unknown> = {},
) => ({
  id,
  jobId: JOB,
  itemId,
  taskTypeId: type,
  position,
  afterItems: false,
  state,
  blockers: [],
  availableOn: null,
  startOn: null,
  deadline: null,
  priority: null,
  assigneeIds: [],
  requiredTaskIds: [],
  createdAt: at("2027-01-04T09:00:00Z"),
  ...extra,
});
const T = (number: number) => `01940000-0000-7000-8000-0000000f00${String(number).padStart(2, "0")}`;
export const TASKS = [
  task(T(1), SOFA, TYPE.carpentry, 1, "finished"),
  task(T(2), SOFA, TYPE.cutting, 2, "finished", { requiredTaskIds: [T(1)] }),
  task(T(3), SOFA, TYPE.sewing, 3, "started", { requiredTaskIds: [T(2)] }),
  task(T(4), SOFA, TYPE.upholstery, 4, "blocked", {
    requiredTaskIds: [T(3)],
    blockers: [
      { kind: "dependency", subjectId: T(3), expectedOn: null },
      { kind: "material", subjectId: null, expectedOn: "2027-01-20" },
    ],
  }),
  task(T(5), ARMCHAIR, TYPE.cutting, 1, "ready"),
  task(T(6), ARMCHAIR, TYPE.sewing, 2, "blocked", { requiredTaskIds: [T(5)] }),
  task(T(7), ARMCHAIR, TYPE.upholstery, 3, "blocked", { requiredTaskIds: [T(6)] }),
  task(T(8), CUSHION, TYPE.sewing, 1, "scheduled", { availableOn: "2027-01-25" }),
  task(T(9), null, TYPE.measuring, 1, "finished"),
  task(T(10), null, TYPE.delivery, 2, "blocked", { afterItems: true, requiredTaskIds: [T(9)] }),
];
/** The sofa's upholstery needs velvet still on its way; the armchair's sewing, thread in the workshop. */
export const TASK_MATERIALS = [
  {
    id: "01940000-0000-7000-8000-0000000c0001",
    taskId: T(4),
    itemId: SOFA,
    jobId: JOB,
    stockItemId: "01940000-0000-7000-8000-0000000c1001",
    name: "Velvet, Emerald",
    sku: "VEL-EME-140",
    unit: "meter",
    quantity: 14.5,
    supplierOrderLineId: "01940000-0000-7000-8000-0000000c2001",
    state: "pending",
    expectedOn: "2027-01-20",
    places: [],
  },
  {
    id: "01940000-0000-7000-8000-0000000c0002",
    taskId: T(6),
    itemId: ARMCHAIR,
    jobId: JOB,
    stockItemId: "01940000-0000-7000-8000-0000000c1002",
    name: "Upholstery Thread, Green",
    sku: "THR-GRN",
    unit: "unit",
    quantity: 2,
    supplierOrderLineId: null,
    state: "in-stock",
    expectedOn: null,
    places: [
      {
        storageLocationId: "01940000-0000-7000-8000-0000000c3001",
        warehouseId: "01940000-0000-7000-8000-0000000c4001",
        warehouseIdentifier: "workshop",
        code: "F-03",
        quantity: 12,
      },
    ],
  },
];

/** What happened to the job (`job-history-read`), newest first. */
export const HISTORY = [
  {
    event: "task-started",
    subjectId: T(3),
    at: at("2027-01-06T14:30:00Z"),
    by: "staff-nilson",
    byName: "Nilson Tavares",
  },
  { event: "quotation-accepted", subjectId: JOB, at: at("2027-01-03T10:00:00Z"), by: null, byName: null },
  { event: "quotation-sent", subjectId: JOB, at: at("2027-01-02T09:15:00Z"), by: "staff-luis", byName: "Luís Pires" },
  { event: "job-created", subjectId: JOB, at: at("2027-01-01T09:00:00Z"), by: "staff-luis", byName: "Luís Pires" },
];

export const SOFA_TASKS = TASKS.filter((one) => one.itemId === SOFA).map((one) => one.id);

const line = (
  itemId: string,
  position: number,
  description: string,
  quantity: string,
  unit: number,
  amount: number,
  discountAmount: number,
  jobDiscount: number,
) => {
  const total = amount - discountAmount - jobDiscount;
  const tax = Math.round((total * 2300) / 12_300);
  return {
    itemId,
    position,
    description,
    quantity,
    taxBasisPoints: 2300,
    unitAmount: euro(unit),
    discounts: discountAmount
      ? [
          {
            description: "Loyal client",
            amount: euro(discountAmount),
            discountId: "01940000-0000-7000-8000-00000000d001",
            basisPoints: 500,
          },
        ]
      : [],
    amount: euro(amount),
    discount: euro(discountAmount),
    jobDiscount: euro(jobDiscount),
    net: euro(total - tax),
    tax: euro(tax),
    total: euro(total),
  };
};
const LINES = [
  line(
    SOFA,
    1,
    "Three-seat Chesterfield sofa, buttoned back, new springs and foam",
    "1",
    145_000,
    145_000,
    7_250,
    6_888,
  ),
  line(ARMCHAIR, 2, "Wing armchair", "2", 48_000, 96_000, 0, 4_800),
  line(CUSHION, 3, "Scatter cushions in matching velvet", "4", 4_500, 18_000, 0, 900),
];
const sum = (key: "amount" | "discount" | "jobDiscount" | "net" | "tax" | "total") =>
  euro(LINES.reduce((total, one) => total + one[key].amount, 0));
export const TOTALS = {
  jobId: JOB,
  currency: "EUR",
  pricesIncludeTax: true,
  lines: LINES,
  discounts: [
    {
      description: "Referral RUICOSTA (5%)",
      amount: sum("jobDiscount"),
      discountId: "01940000-0000-7000-8000-00000000d002",
      basisPoints: 500,
    },
  ],
  amount: sum("amount"),
  discount: sum("discount"),
  jobDiscount: sum("jobDiscount"),
  net: sum("net"),
  tax: sum("tax"),
  total: sum("total"),
  taxes: [{ basisPoints: 2300, net: sum("net"), tax: sum("tax"), total: sum("total") }],
};

export const JOB_DETAIL = {
  ...JOBS["in-progress"]![0]!,
  addressId: ADDRESS,
  canceledReason: null,
  notes: [],
  discounts: [discount("01940000-0000-7000-8000-00000000d002", "Referral RUICOSTA (5%)", 500, null)],
  counts: { items: 3, tasks: 10, openTasks: 7, quotations: 2 },
};

const QUOTATION = (id: string, version: number, state: string) => ({
  id,
  jobId: JOB,
  clientPartyId: ANA,
  version,
  number: `2027/${10 + version}`,
  validUntil: "2027-01-31",
  state,
  total: sum("total"),
  createdAt: at(`2026-12-1${version}T10:00:00Z`),
});
export const QUOTATIONS = [
  QUOTATION("01940000-0000-7000-8000-0000000a0002", 2, "accepted"),
  QUOTATION("01940000-0000-7000-8000-0000000a0001", 1, "withdrawn"),
];

export const APPROVALS = [
  {
    id: "01940000-0000-7000-8000-0000000ab001",
    jobId: JOB,
    title: "Emerald green velvet, sample 14 from the Lisbon supplier",
    kind: "material",
    state: "approved",
    changeOrderId: null,
    createdAt: at("2026-12-20T10:00:00Z"),
  },
  {
    id: "01940000-0000-7000-8000-0000000ab002",
    jobId: JOB,
    title: "Change Order 1: a matching footstool",
    kind: "change-order",
    state: "sent",
    changeOrderId: "01940000-0000-7000-8000-0000000cc001",
    createdAt: at("2027-01-08T10:00:00Z"),
  },
  {
    id: "01940000-0000-7000-8000-0000000ab003",
    jobId: JOB,
    title: "Piping in dark green",
    kind: "design",
    state: "draft",
    changeOrderId: null,
    createdAt: at("2027-01-09T10:00:00Z"),
  },
];
export const CHANGE_ORDER = {
  id: "01940000-0000-7000-8000-0000000cc001",
  jobId: JOB,
  number: 1,
  approvalId: APPROVALS[1]!.id,
  title: "A matching footstool",
  state: "sent",
  applied: false,
  addedItems: [],
  removedItems: [],
  repricedItems: [],
  totalBefore: sum("total"),
  totalAfter: euro(sum("total").amount + 32_000),
  difference: euro(32_000),
};

const REQUEST = (id: string, number: string, amount: number, state: string, paid: number) => ({
  id,
  payerPartyId: ANA,
  number,
  amount: euro(amount),
  dueDate: "2027-01-10",
  kind: { type: "percentage", basisPoints: 5000, baseAmount: sum("total") },
  scheduleStepId: null,
  gates: [],
  state,
  paid: euro(paid),
  refunded: euro(0),
  owed: euro(amount - paid),
  inProgress: false,
  fileId: null,
  recordedDraft: null,
  createdAt: at("2026-12-15T10:00:00Z"),
  sentAt: at("2026-12-15T10:00:00Z"),
  canceledAt: null,
  canceledReason: null,
});
export const PAYMENT_REQUESTS = [
  REQUEST(
    "01940000-0000-7000-8000-0000000ee001",
    "2027/1",
    Math.round(sum("total").amount / 2),
    "paid",
    Math.round(sum("total").amount / 2),
  ),
  REQUEST(
    "01940000-0000-7000-8000-0000000ee002",
    "2027/2",
    sum("total").amount - Math.round(sum("total").amount / 2),
    "draft",
    0,
  ),
];
export const PAYMENTS = [
  {
    id: "01940000-0000-7000-8000-0000000ef001",
    payerPartyId: ANA,
    amount: PAYMENT_REQUESTS[0]!.amount,
    receivedAt: at("2026-12-16T15:00:00Z"),
    method: "mb-way",
    source: { type: "manual", reference: "MB WAY 912 345 678" },
    allocations: [
      {
        id: "01940000-0000-7000-8000-0000000ef101",
        paymentRequestId: PAYMENT_REQUESTS[0]!.id,
        amount: PAYMENT_REQUESTS[0]!.amount,
        refunded: euro(0),
      },
    ],
    refunded: euro(0),
    unallocated: euro(0),
    refunds: [],
    disputes: [],
  },
];
export const INVOICES = [
  {
    id: "01940000-0000-7000-8000-0000000fa001",
    kind: "invoice-receipt",
    state: "sent",
    origin: "memory",
    providerIdentifier: "FR 2027/1",
    customerPartyId: ANA,
    total: PAYMENT_REQUESTS[0]!.amount,
    tax: euro(Math.round((PAYMENT_REQUESTS[0]!.amount.amount * 2300) / 12_300)),
    issuedOn: "2026-12-16",
    number: "FR 2027/1",
    atcud: "JFQ2L3-1",
    externalId: null,
    permalinkToken: null,
    fileId: null,
    recordedDraft: null,
    creditedInvoiceId: null,
    paidInvoiceId: null,
    credited: euro(0),
    creditState: "none",
    canceledReason: null,
    createdAt: at("2026-12-16T15:00:00Z"),
  },
];
/** The job's visits (`job-appointment-list`): the measuring visit done, the delivery waiting for the client's choice. */
export const APPOINTMENTS = [
  {
    taskIds: [T(9)],
    appointment: {
      id: "01940000-0000-7000-8000-0000000ab001",
      state: "done",
      startsAt: at("2026-12-09T10:00:00Z"),
      endsAt: at("2026-12-09T11:00:00Z"),
      addressId: ADDRESS,
      teamIds: [],
      accountIds: [],
      vehicleIds: [],
      slots: [],
      canceledReason: null,
      createdAt: at("2026-12-05T10:00:00Z"),
      confirmedAt: at("2026-12-06T10:00:00Z"),
      doneAt: at("2026-12-09T11:00:00Z"),
      canceledAt: null,
      sequence: 2,
    },
  },
  {
    taskIds: [T(10)],
    appointment: {
      id: "01940000-0000-7000-8000-0000000ab002",
      state: "tentative",
      startsAt: at("2027-02-01T09:00:00Z"),
      endsAt: at("2027-02-01T12:00:00Z"),
      addressId: ADDRESS,
      teamIds: [],
      accountIds: [],
      vehicleIds: [],
      slots: [
        {
          id: "01940000-0000-7000-8000-0000000ab101",
          startsAt: at("2027-02-01T09:00:00Z"),
          endsAt: at("2027-02-01T12:00:00Z"),
          chosen: false,
        },
        {
          id: "01940000-0000-7000-8000-0000000ab102",
          startsAt: at("2027-02-02T14:00:00Z"),
          endsAt: at("2027-02-02T17:00:00Z"),
          chosen: false,
        },
      ],
      canceledReason: null,
      createdAt: at("2026-12-20T10:00:00Z"),
      confirmedAt: null,
      doneAt: null,
      canceledAt: null,
      sequence: 1,
    },
  },
];

/** The job's referral (`job-referral-read`): Rui's code, typed as a coupon, and the commission it earns him. */
export const REFERRAL = {
  referralCodeId: "01940000-0000-7000-8000-0000000cc001",
  arrived: "coupon",
  code: {
    id: "01940000-0000-7000-8000-0000000cc001",
    referrerPartyId: RUI,
    code: "RUI2027",
    ways: ["link", "coupon"],
    discount: { basisPoints: 500 },
    earning: { basisPoints: 500 },
    expiryDate: null,
    useLimit: null,
    state: "active",
    createdAt: at("2026-11-01T10:00:00Z"),
    disabledAt: null,
  },
  commission: {
    id: "01940000-0000-7000-8000-0000000cd001",
    referralCodeId: "01940000-0000-7000-8000-0000000cc001",
    referrerPartyId: RUI,
    code: "RUI2027",
    earning: { basisPoints: 500 },
    baseAmount: euro(400_000),
    amount: euro(20_000),
    state: "pending",
    commissionPayoutId: null,
    createdAt: at("2026-12-15T10:00:00Z"),
    earnedAt: null,
    canceledAt: null,
    canceledReason: null,
  },
};

const ENTRY = (id: string, taskId: string, name: string, startedAt: string, minutes: number, extra = {}) => ({
  id,
  taskId,
  jobId: JOB,
  staffMemberId: `01940000-0000-7000-8000-0000000ff${name.length}00`,
  staffMemberName: name,
  startedAt: at(startedAt),
  endedAt: at(new Date(at(startedAt).getTime() + minutes * 60_000).toISOString()),
  minutes,
  running: false,
  manual: false,
  labor: true,
  ...extra,
});
export const TIME = [
  ENTRY("01940000-0000-7000-8000-0000000fb001", T(1), "Luís Pires", "2027-01-04T09:00:00Z", 210),
  ENTRY("01940000-0000-7000-8000-0000000fb002", T(2), "Nilson Tavares", "2027-01-05T09:00:00Z", 135),
  ENTRY("01940000-0000-7000-8000-0000000fb003", T(3), "Graça Magalhães", "2027-01-06T09:30:00Z", 95, {
    running: true,
    endedAt: null,
  }),
  ENTRY("01940000-0000-7000-8000-0000000fb004", T(9), "Vera Santos", "2026-12-28T14:00:00Z", 60, {
    manual: true,
    labor: false,
  }),
];

export const CONFIGURATION = {
  taxRates: [{ identifier: "normal", basisPoints: 2300 }],
  taskTypes: [],
  itemTypes: [
    { identifier: "sofa", withdrawal: "excluded-personalized", tasks: [] },
    { identifier: "armchair", withdrawal: "excluded-personalized", tasks: [] },
    { identifier: "cushion", withdrawal: "excluded-personalized", tasks: [] },
  ],
  jobTasks: [],
  defaultTaxRate: "normal",
};
export const WORDS = {
  "platform.item_type.sofa": "Sofa",
  "platform.item_type.armchair": "Armchair",
  "platform.item_type.cushion": "Cushion",
};

/** Every read the Jobs area makes, answered from the data above (a job list by its state, search or client). */
export function jobResults(): Record<string, unknown | ((input: unknown) => unknown)> {
  const all = Object.values(JOBS).flat();
  return {
    "job-list": (input: unknown) => {
      const { state, search, clientPartyId } = input as { state?: string; search?: string; clientPartyId?: string };
      const items = all.filter(
        (one) =>
          (state === undefined || one.state === state) &&
          (clientPartyId === undefined || one.clientPartyId === clientPartyId) &&
          (search === undefined || `${one.number} ${one.title}`.toLowerCase().includes(search.toLowerCase())),
      );
      return { items, nextCursor: null };
    },
    "job-read": JOB_DETAIL,
    "item-list": { items: ITEMS, nextCursor: null },
    "item-read": (input: unknown) => ITEMS.find((one) => one.id === (input as { itemId: string }).itemId),
    "task-list": (input: unknown) => {
      const { itemId } = input as { itemId?: string };
      return { items: TASKS.filter((one) => itemId === undefined || one.itemId === itemId), nextCursor: null };
    },
    "feed-read": {
      feed: { now: [], next: [], onHold: [], assignedToOthers: [] },
      names: { taskTypes: TASK_TYPE_NAMES, items: {} },
    },
    "job-total-read": TOTALS,
    "party-read": (input: unknown) => {
      const party = PARTIES[(input as { partyId: string }).partyId];
      if (!party) throw new Error("party-missing");
      return party;
    },
    "party-list": (input: unknown) => {
      const { search } = input as { search?: string };
      const items = Object.values(PARTIES)
        .map((party) => party as { id: string; name: string; emails?: string[] })
        .filter((party) => search === undefined || party.name.toLowerCase().includes(search.toLowerCase()))
        .map((party) => ({
          id: party.id,
          name: party.name,
          kind: "person",
          roles: ["client"],
          email: party.emails?.[0] ?? null,
          linked: false,
        }));
      return { items, nextCursor: null };
    },
    "configuration-read": CONFIGURATION,
    "quotation-list": { items: QUOTATIONS, nextCursor: null },
    "approval-list": { items: APPROVALS, nextCursor: null },
    "approval-read": (input: unknown) => {
      const approval = APPROVALS.find((one) => one.id === (input as { approvalId: string }).approvalId)!;
      return {
        ...approval,
        description: approval.kind === "material" ? "The fabric for the seat, the back and the arms." : null,
        rejected: null,
      };
    },
    "change-order-read": CHANGE_ORDER,
    "payment-request-list": { items: PAYMENT_REQUESTS, nextCursor: null },
    "payment-list": { items: PAYMENTS, nextCursor: null },
    "invoice-list": { items: INVOICES, nextCursor: null },
    "time-entry-list": { items: TIME, nextCursor: null },
    "job-payment-request-list": {
      items: PAYMENT_REQUESTS.map((request) => ({ request, moment: null })),
      nextCursor: null,
    },
    "job-invoice-list": {
      items: INVOICES.map((invoice) => ({ ...invoice, lines: [], failures: [] })),
      nextCursor: null,
    },
    "job-appointment-list": { items: APPOINTMENTS, nextCursor: null },
    "job-referral-read": REFERRAL,
    "task-material-list": { items: TASK_MATERIALS, nextCursor: null },
    "job-history-read": HISTORY,
  };
}

export interface JobScreenOptions {
  locale?: PlatformLocale;
  /** Reads to answer differently (a hidden price, a refusal: a function that throws). */
  results?: Record<string, unknown | ((input: unknown) => unknown)>;
  /** The ways the account may not do (`price:write`). */
  denied?: readonly string[];
  /** What changes answer, by operation (`job-create` → `{ jobId, number }`); null otherwise. */
  changes?: Record<string, unknown>;
  /** How long changes take (0 in unit tests; a moment in fixtures, so a loader shows). */
  wait?: number;
}

/**
 * A `PlatformScreen` for the Jobs area's tests and fixtures: reads answer `jobResults()` (and `results`), and so does
 * the action for the reads screens make in the browser; changes answer `changes`, and are recorded in `performed`.
 *
 * @example
 * const screen = createJobScreen({ denied: ["price:read"] });
 */
export function createJobScreen({
  locale = "en",
  results = {},
  denied = [],
  changes = {},
  wait = 0,
}: JobScreenOptions = {}) {
  const answers = { ...jobResults(), ...results };
  const performed: { name: string; input: unknown }[] = [];
  // Every read's name, in order, to see what a page asks.
  const reads: string[] = [];
  const answer = (name: string, input: unknown) => {
    const found = answers[name];
    return typeof found === "function" ? (found as (input: unknown) => unknown)(input) : found;
  };
  const screen: PlatformScreen & { performed: typeof performed; reads: typeof reads } = {
    locale,
    words: WORDS,
    performed,
    reads,
    read: async <Result>(name: string, input: unknown = {}) => {
      reads.push(name);
      if (!Object.hasOwn(answers, name)) throw new Error(`${name}: no fixture result`);
      return answer(name, input) as Result;
    },
    perform: async (name, input = {}) => {
      performed.push({ name, input });
      if (Object.hasOwn(answers, name)) {
        try {
          return { result: answer(name, input) };
        } catch (error) {
          return { reason: (error as Error).message };
        }
      }
      if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
      const change = changes[name];
      return change && typeof change === "object" && "reason" in change
        ? (change as { reason: string })
        : { result: change ?? null };
    },
    may: async (action, way) => !denied.includes(`${action}:${way}`),
    linkedClient: async () => false,
  };
  return screen;
}
