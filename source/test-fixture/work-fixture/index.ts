import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
import type { PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { Approval, ApprovalSummary } from "@sharadox/work-web-library/approval/type";
import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { Job, JobSummary } from "@sharadox/work-web-library/job-select/type";
import type { QuotationSummary } from "@sharadox/work-web-library/quotation-list/type";
import type { Quotation } from "@sharadox/work-web-library/quotation-read/type";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import { INVOICES } from "../finance-data";

/**
 * A client's own work for the client pages' fixtures and tests, as Luis Pires Decor's would look (made-up prices, in
 * euros): Maria Fernandes's living room (a sofa reupholstered, curtains made), a booked headboard, dining chairs being
 * quoted, a closed armchair and a canceled cushion order, with their quotations, payments, approvals and invoices.
 */
const euro = (amount: number) => ({ amount, currency: "EUR" });
const at = (day: string) => new Date(`${day}T10:00:00Z`);
const id = (number: number) => `018f0000-0000-7000-8000-${String(number).padStart(12, "0")}`;

export const CLIENT_PARTY_ID = id(1);

const summary = (fields: Partial<JobSummary> & Pick<JobSummary, "id" | "number" | "title" | "state">): JobSummary => ({
  clientPartyId: CLIENT_PARTY_ID,
  priority: null,
  startOn: null,
  deadlineOn: null,
  finishEstimateOn: null,
  createdAt: at("2026-11-20"),
  ...fields,
});

export const WORK_JOBS: JobSummary[] = [
  summary({
    id: id(101),
    number: "1024",
    title: "Living Room: Reupholstered Three-Seater Sofa and Made-to-Measure Linen Curtains",
    state: "in-progress",
    startOn: "2027-01-04",
    finishEstimateOn: "2027-02-12",
  }),
  summary({ id: id(102), number: "1031", title: "Upholstered Headboard", state: "booked", startOn: "2027-01-18" }),
  summary({ id: id(103), number: "1040", title: "Dining Chairs", state: "quoted" }),
  summary({ id: id(104), number: "0987", title: "Wingback Armchair in Green Velvet", state: "closed" }),
  summary({ id: id(105), number: "0990", title: "Garden Cushions", state: "canceled" }),
];

export const WORK_JOB: Job = {
  ...WORK_JOBS[0]!,
  addressId: id(901),
  canceledReason: null,
  notes: [],
  discounts: [],
  counts: { items: 3, tasks: 9, openTasks: 5, quotations: 2 },
};

const item = (fields: Partial<Item> & Pick<Item, "id" | "description" | "position">): Item => ({
  jobId: WORK_JOB.id,
  itemType: "sofa-reupholstery",
  quantity: 1,
  unit: "unit",
  unitPrice: euro(95000),
  taxRate: { identifier: "normal", basisPoints: 2300 },
  priceManual: false,
  canceled: false,
  pendingChange: false,
  labelCode: null,
  discounts: [],
  ...fields,
});

export const WORK_ITEMS: Item[] = [
  item({ id: id(201), position: 0, description: "Three-Seater Sofa, Reupholstered in Sand Linen With Piped Cushions" }),
  item({
    id: id(202),
    position: 1,
    itemType: "curtain",
    description: "Linen Curtains, Pinch Pleat",
    quantity: 4.2,
    unit: "meter",
  }),
  item({ id: id(203), position: 2, itemType: "cushion", description: "Scatter Cushions", quantity: 4 }),
];

/** The task types' names by id, for the strips. */
export const WORK_TASK_TYPES: Record<string, string> = {
  [id(301)]: "Strip Old Fabric",
  [id(302)]: "Upholstery",
  [id(303)]: "Sewing",
  [id(304)]: "Installation",
};

const task = (
  fields: Partial<TaskSummary> & Pick<TaskSummary, "id" | "itemId" | "taskTypeId" | "position" | "state">,
): TaskSummary => ({
  jobId: WORK_JOB.id,
  afterItems: false,
  blockers: [],
  availableOn: null,
  startOn: null,
  deadline: null,
  priority: null,
  assigneeIds: [],
  requiredTaskIds: [],
  createdAt: at("2026-12-01"),
  ...fields,
});

export const WORK_TASKS: TaskSummary[] = [
  task({ id: id(401), itemId: id(201), taskTypeId: id(301), position: 0, state: "finished" }),
  task({
    id: id(402),
    itemId: id(201),
    taskTypeId: id(302),
    position: 1,
    state: "blocked",
    requiredTaskIds: [id(401)],
    blockers: [{ kind: "material", subjectId: id(801), expectedOn: "2027-01-20" }],
  }),
  task({ id: id(403), itemId: id(202), taskTypeId: id(303), position: 0, state: "finished" }),
  task({
    id: id(404),
    itemId: id(202),
    taskTypeId: id(304),
    position: 1,
    state: "blocked",
    requiredTaskIds: [id(403)],
    blockers: [{ kind: "appointment", subjectId: id(701), expectedOn: null }],
  }),
  task({
    id: id(405),
    itemId: id(203),
    taskTypeId: id(303),
    position: 0,
    state: "blocked",
    blockers: [{ kind: "approval", subjectId: id(501), expectedOn: null }],
  }),
];

const quotationSummary = (
  fields: Partial<QuotationSummary> & Pick<QuotationSummary, "id" | "number" | "state">,
): QuotationSummary => ({
  jobId: WORK_JOB.id,
  clientPartyId: CLIENT_PARTY_ID,
  version: 1,
  validUntil: "2027-01-31",
  total: euro(178_900),
  createdAt: at("2026-12-01"),
  ...fields,
});

export const WORK_QUOTATIONS: QuotationSummary[] = [
  quotationSummary({ id: id(601), number: "Q-2027-0003", state: "sent", jobId: id(103), total: euro(64_000) }),
  quotationSummary({ id: id(602), number: "Q-2026-0118", state: "accepted", version: 2 }),
  quotationSummary({ id: id(603), number: "Q-2026-0118", state: "withdrawn" }),
];

/** The sent quotation for the dining chairs, as `quotation-read` gives it. */
export const WORK_QUOTATION: Quotation = {
  ...WORK_QUOTATIONS[0]!,
  amount: euro(70_000),
  discount: euro(6_000),
  jobDiscount: euro(0),
  net: euro(52_033),
  tax: euro(11_967),
  total: euro(64_000),
  lines: [
    {
      id: id(611),
      position: 0,
      itemId: id(621),
      description: "Dining Chairs, Seats Reupholstered in Washable Bouclé, Natural",
      quantity: "6",
      unit: "piece",
      unitAmount: euro(9_500),
      amount: euro(57_000),
      discounts: [{ description: "Six or More Chairs", amount: euro(6_000) }],
      discount: euro(6_000),
      jobDiscount: euro(0),
      net: euro(41_463),
      taxBasisPoints: 2300,
      tax: euro(9_537),
      total: euro(51_000),
    },
    {
      id: id(612),
      position: 1,
      itemId: id(622),
      description: "Collection and Delivery",
      quantity: "1",
      unit: "piece",
      unitAmount: euro(13_000),
      amount: euro(13_000),
      discounts: [],
      discount: euro(0),
      jobDiscount: euro(0),
      net: euro(10_570),
      taxBasisPoints: 2300,
      tax: euro(2_430),
      total: euro(13_000),
    },
  ],
  discounts: [],
  taxes: [{ basisPoints: 2300, net: euro(52_033), tax: euro(11_967), total: euro(64_000) }],
  file: { fileId: id(631), sha256: "a".repeat(64) },
  terms: {
    termsVersionId: id(641),
    identifier: "2026-workshop",
    localeIdentifier: "en",
    sha256: "b".repeat(64),
    fileId: id(642),
  },
  facts: { sentAt: at("2026-12-20"), acceptedAt: null, declinedAt: null, withdrawnAt: null, expiredAt: null },
  declineReason: null,
  viewedCount: 1,
  lastViewedAt: at("2026-12-21"),
  acceptance: null,
};

const request = (fields: Partial<PaymentRequest> & Pick<PaymentRequest, "id" | "number">): PaymentRequest => ({
  payerPartyId: CLIENT_PARTY_ID,
  amount: euro(89_450),
  dueDate: "2027-01-08",
  kind: { type: "percentage", basisPoints: 5000, baseAmount: euro(178_900) },
  scheduleStepId: null,
  gates: ["start"],
  state: "sent",
  paid: euro(0),
  refunded: euro(0),
  owed: euro(89_450),
  inProgress: false,
  fileId: null,
  createdAt: at("2026-12-01"),
  sentAt: at("2026-12-01"),
  canceledAt: null,
  canceledReason: null,
  ...fields,
});

export const WORK_REQUESTS: PaymentRequest[] = [
  request({ id: id(701), number: "2026-0052", state: "paid", paid: euro(89_450), owed: euro(0) }),
  request({ id: id(702), number: "2027-0004", gates: ["delivery"], dueDate: "2027-02-12" }),
  request({
    id: id(703),
    number: "2027-0006",
    amount: euro(15_000),
    owed: euro(15_000),
    kind: { type: "fixed" },
    gates: [],
    dueDate: "2026-12-18",
    state: "overdue",
  }),
];

export const WORK_APPROVALS: ApprovalSummary[] = [
  {
    id: id(501),
    jobId: WORK_JOB.id,
    title: "Linen Fabric for the Scatter Cushions: Sand or Oat",
    kind: "material",
    state: "sent",
    changeOrderId: null,
    createdAt: at("2026-12-19"),
  },
];

export const WORK_APPROVAL: Approval = {
  ...WORK_APPROVALS[0]!,
  description:
    "We have two linens that match the sofa: Sand (the same as the sofa) and Oat (a shade lighter). Both are washable at 30 °C. Tell us which you prefer, or reject both with a comment and we will bring more samples.",
  itemIds: [id(203)],
  blockedTaskIds: [id(405)],
  sentAt: at("2026-12-19"),
  approvedAt: null,
  rejectedAt: null,
  withdrawnAt: null,
  approved: null,
  rejected: null,
};

export const WORK_INVOICES: InvoiceSummary[] = INVOICES.slice(0, 2).map((invoice) => ({
  ...invoice,
  customerPartyId: CLIENT_PARTY_ID,
}));

/** The job's visits (`job-appointment-list`): the installation, times offered for the client to choose. */
export const WORK_APPOINTMENTS = [
  {
    taskIds: [id(406)],
    appointment: {
      id: id(801),
      state: "tentative" as const,
      startsAt: new Date("2027-02-01T09:00:00Z"),
      endsAt: new Date("2027-02-01T12:00:00Z"),
      addressId: id(901),
      teamIds: [],
      accountIds: [],
      vehicleIds: [],
      slots: [
        {
          id: id(811),
          startsAt: new Date("2027-02-01T09:00:00Z"),
          endsAt: new Date("2027-02-01T12:00:00Z"),
          chosen: false,
        },
        {
          id: id(812),
          startsAt: new Date("2027-02-02T14:00:00Z"),
          endsAt: new Date("2027-02-02T17:00:00Z"),
          chosen: false,
        },
      ],
      canceledReason: null,
      createdAt: at("2026-12-20"),
      confirmedAt: null,
      doneAt: null,
      canceledAt: null,
      sequence: 1,
    },
  },
];
