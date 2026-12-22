import type { Blocker, OpenTaskState } from "@sharadox/work-web-library/task-state/type";
import type { FeedEntry, FeedTask } from "@sharadox/work-web-library/feed-order/type";
import type { TimeEntry } from "@sharadox/work-web-library/time-entry/type";
import type { TaskMaterial } from "@sharadox/platform-web-library/task-material-read/type";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";

/** A workshop's task types, by id. */
export const FIXTURE_TASK_TYPES = {
  upholstery: "0190aa00-0000-7000-8000-0000000000a1",
  sewing: "0190aa00-0000-7000-8000-0000000000a2",
  carpentry: "0190aa00-0000-7000-8000-0000000000a3",
  cutting: "0190aa00-0000-7000-8000-0000000000a4",
  measuring: "0190aa00-0000-7000-8000-0000000000a5",
  delivery: "0190aa00-0000-7000-8000-0000000000a6",
} as const;

/** The workshop's work types (what staff make), by id. */
export const FIXTURE_WORK_TYPES = {
  upholstery: "0190aa00-0000-7000-8000-0000000000e1",
  sewing: "0190aa00-0000-7000-8000-0000000000e2",
  carpentry: "0190aa00-0000-7000-8000-0000000000e3",
} as const;

/** The staff with an Account, as `staff-list` answers them. */
export const FIXTURE_STAFF = {
  items: [
    ["Luís Pires", "0190aa00-0000-7000-8000-0000000000f0"],
    ["Nilson Tavares", "0190aa00-0000-7000-8000-0000000000f1"],
    ["Gelson Tavares", "0190aa00-0000-7000-8000-0000000000f2"],
    ["Graça Magalhães", "0190aa00-0000-7000-8000-0000000000f3"],
  ].map(([name, accountId], index) => ({
    id: `staff-${index}`,
    name: name!,
    accountId: accountId!,
    createdAt: new Date("2026-12-01T10:00:00Z"),
  })),
};

const JOBS = {
  hotel: {
    id: "0190aa00-0000-7000-8000-0000000000b1",
    number: "LPD-2027-0012",
    client: "0190aa00-0000-7000-8000-0000000000c1",
  },
  home: {
    id: "0190aa00-0000-7000-8000-0000000000b2",
    number: "LPD-2027-0013",
    client: "0190aa00-0000-7000-8000-0000000000c2",
  },
  villa: {
    id: "0190aa00-0000-7000-8000-0000000000b3",
    number: "LPD-2027-0015",
    client: "0190aa00-0000-7000-8000-0000000000c3",
  },
} as const;

/** The clients' names, by Party id. */
export const FIXTURE_CLIENTS: Record<string, string> = {
  [JOBS.hotel.client]: "Hotel Quinta do Lago Residences, Lda.",
  [JOBS.home.client]: "Maria Fernandes",
  [JOBS.villa.client]: "Villa Vale do Lobo Holiday Rentals",
};

/** One open task in a feed. */
function entry(
  id: string,
  type: keyof typeof FIXTURE_TASK_TYPES,
  job: keyof typeof JOBS,
  itemId: string | null,
  state: OpenTaskState,
  more: { deadline?: string; urgent?: boolean; priority?: number; blockers?: Blocker[] } = {},
): FeedEntry {
  const task: FeedTask = {
    id,
    jobId: JOBS[job].id,
    jobNumber: JOBS[job].number,
    clientId: JOBS[job].client,
    itemId,
    itemPosition: itemId ? 1 : null,
    position: 1,
    taskTypeId: FIXTURE_TASK_TYPES[type],
    roleIds: [],
    assigneeIds: [],
    state,
    jobPriority: 0,
    taskPriority: more.priority ?? 0,
    deadline: more.deadline ?? null,
    acceptedAt: new Date("2026-12-10T10:00:00Z"),
    sentAt: new Date("2026-12-05T10:00:00Z"),
    jobCreatedAt: new Date("2026-12-01T10:00:00Z"),
    availableOn: null,
    blockers: more.blockers ?? [],
    beforeAcceptance: false,
    jobAccepted: true,
  };
  return {
    task,
    priority: more.priority ?? 0,
    deadline: more.deadline ?? null,
    urgent: more.urgent ?? false,
    blockers: more.blockers ?? [],
  };
}

/** A workshop person's feed on a busy morning, with long names that must wrap. */
export const FIXTURE_FEED: PlatformFeed = {
  feed: {
    now: [
      entry("task-upholstery", "upholstery", "hotel", "item-sofa", "started", {
        deadline: "2027-01-08",
        urgent: true,
        priority: 2,
      }),
      entry("task-sewing", "sewing", "home", "item-curtains", "ready", { deadline: "2027-01-20" }),
      entry("task-carpentry", "carpentry", "villa", "item-headboard", "ready"),
    ],
    next: [
      entry("task-cushions", "upholstery", "home", "item-armchair", "blocked", {
        blockers: [{ kind: "material", subjectId: "line-1", expectedOn: "2027-01-12" }],
      }),
      entry("task-delivery", "delivery", "hotel", null, "blocked", {
        blockers: [
          { kind: "dependency", subjectId: "task-upholstery", expectedOn: null },
          { kind: "payment", subjectId: "request-1", expectedOn: null },
        ],
      }),
    ],
    onHold: [entry("task-cutting", "cutting", "villa", "item-cushions", "on-hold", { priority: -1 })],
    assignedToOthers: [entry("task-measuring", "measuring", "villa", null, "ready")],
  },
  names: {
    taskTypes: {
      [FIXTURE_TASK_TYPES.upholstery]: "Upholstery",
      [FIXTURE_TASK_TYPES.sewing]: "Sewing",
      [FIXTURE_TASK_TYPES.carpentry]: "Carpentry",
      [FIXTURE_TASK_TYPES.cutting]: "Cutting",
      [FIXTURE_TASK_TYPES.measuring]: "Measuring Visit",
      [FIXTURE_TASK_TYPES.delivery]: "Delivery and Installation",
    },
    workTypes: {
      [FIXTURE_WORK_TYPES.upholstery]: "Upholstery",
      [FIXTURE_WORK_TYPES.sewing]: "Sewing",
      [FIXTURE_WORK_TYPES.carpentry]: "Carpentry",
    },
    items: {
      "item-sofa": "Three-seat sofa reupholstered in natural Belgian linen with contrast piping",
      "item-curtains": "Pair of lined curtains for the living room, floor to ceiling",
      "item-headboard": "Upholstered headboard, king size",
      "item-armchair": "Wingback armchair in emerald velvet",
      "item-cushions": "Six scatter cushions with zips",
    },
  },
  // Nilson's own work types: Upholstery and Carpentry.
  workTypeIds: [FIXTURE_WORK_TYPES.upholstery, FIXTURE_WORK_TYPES.carpentry],
};

/** The feed's tasks' materials (`task-material-list`): linen in the workshop for the sofa, velvet still on its way. */
export const FIXTURE_TASK_MATERIALS: TaskMaterial[] = [
  {
    id: "material-linen",
    taskId: "task-upholstery",
    itemId: "item-sofa",
    jobId: JOBS.hotel.id,
    stockItemId: "stock-linen",
    name: "Belgian Linen, Natural",
    sku: "LIN-NAT-280",
    unit: "meter",
    quantity: 14.5,
    supplierOrderLineId: null,
    state: "in-stock",
    expectedOn: null,
    places: [
      {
        storageLocationId: "location-f-03",
        warehouseId: "warehouse-workshop",
        warehouseIdentifier: "workshop",
        code: "F-03",
        quantity: 42,
      },
    ],
  },
  {
    id: "material-velvet",
    taskId: "task-cushions",
    itemId: "item-armchair",
    jobId: JOBS.home.id,
    stockItemId: "stock-velvet",
    name: "Velvet, Emerald",
    sku: "VEL-EME-140",
    unit: "meter",
    quantity: 6,
    supplierOrderLineId: "line-1",
    state: "pending",
    expectedOn: "2027-01-12",
    places: [],
  },
];

/** `work-type-list`'s answer for the workshop. */
export const FIXTURE_WORK_TYPE_LIST = Object.entries(FIXTURE_WORK_TYPES).map(([identifier, id]) => ({
  id,
  identifier,
  taskTypes: [identifier],
  staffMemberIds: [],
}));

/** When the running timer started, and a fixed moment after it (1:42:13), so pictures never change. */
export const FIXTURE_TIMER_STARTED = new Date("2027-01-04T09:00:00Z");
export const fixtureNow = () => FIXTURE_TIMER_STARTED.getTime() + 6_133_000;

/** Nilson's running timer on the sofa's upholstery. */
export const FIXTURE_RUNNING_ENTRY: TimeEntry = {
  id: "entry-1",
  taskId: "task-upholstery",
  jobId: JOBS.hotel.id,
  staffMemberId: "staff-nilson",
  staffMemberName: "Nilson Tavares",
  startedAt: FIXTURE_TIMER_STARTED,
  endedAt: null,
  minutes: 102,
  running: true,
  manual: false,
  labor: true,
};
