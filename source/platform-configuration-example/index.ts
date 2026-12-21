import { createMoney } from "@sharadox/money-web-library/money";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";

/**
 * A small configuration for tests and examples: a workshop making curtains and cushions, with a sales and a workshop
 * Role, an installer, one warehouse, a 50/50 payment schedule (the deposit unblocking the start, the rest the
 * delivery) and Lisbon's clock. Companies write their own in their client library.
 */
export const EXAMPLE_PLATFORM_CONFIGURATION: PlatformConfiguration = {
  application: { identifier: "example-platform", parentIdentifier: "example" },
  company: {
    name: "Example Workshop",
    taxNumber: "501964843",
    address: { line1: "Rua do Comércio 1", postalCode: "8135-000", locality: "Almancil", countryCode: "PT" },
    timeZone: "Europe/Lisbon",
    currency: "EUR",
    locales: ["pt", "en"],
    pricesIncludeTax: true,
    defaultTaxRate: "standard-23",
  },
  taxRates: [
    { identifier: "standard-23", basisPoints: 2300 },
    { identifier: "reduced-6", basisPoints: 600 },
  ],
  roles: [
    {
      identifier: "administration",
      actions: {
        job: ["create", "read", "write", "delete"],
        quotation: ["create", "read", "write", "delete"],
        item: ["create", "read", "write", "delete"],
        task: ["create", "read", "write", "delete"],
        price: ["read", "write"],
        client: ["create", "read", "write", "delete"],
        "payment-request": ["create", "read", "write", "delete"],
        payment: ["create", "read", "delete"],
        configuration: ["read", "write"],
        staff: ["read", "write"],
      },
    },
    {
      identifier: "workshop",
      actions: { "assigned-task": ["read", "write"], item: ["read"], job: ["read"], stock: ["read"] },
    },
    { identifier: "installer", actions: { "assigned-task": ["read", "write"], appointment: ["read", "write"] } },
  ],
  ownerRoles: ["administration"],
  taskTypes: [
    { identifier: "cutting", roles: ["workshop"], durationMinutes: 120, labor: true },
    { identifier: "sewing", roles: ["workshop"], durationMinutes: 240, labor: true },
    {
      identifier: "installation",
      roles: ["installer"],
      durationMinutes: 180,
      visit: true,
      labor: true,
      gate: "delivery",
    },
  ],
  itemTypes: [
    {
      identifier: "curtain",
      basePrice: createMoney(12_000, "EUR"),
      unit: "meter",
      withdrawal: "excluded-personalized",
      tasks: [
        { key: "cutting", taskType: "cutting" },
        { key: "sewing", taskType: "sewing", after: ["cutting"] },
      ],
      materials: [{ stockItem: "LIN-NAT", required: true }],
    },
    { identifier: "cushion", unit: "unit", withdrawal: "service", tasks: [{ key: "sewing", taskType: "sewing" }] },
  ],
  jobTasks: [{ key: "installation", taskType: "installation", after: "items-done", optional: true }],
  warehouses: [{ identifier: "workshop", locations: ["A-01", "A-02", "F-01"] }],
  paymentSchedule: [
    { key: "deposit", basisPoints: 5000, when: "acceptance", gate: "start" },
    { key: "remaining", basisPoints: 5000, when: "before-delivery", gate: "delivery" },
  ],
  paymentMethods: () => ["card"],
  quotation: {
    validityDays: 30,
    followUpDays: [3, 10],
    expiringDaysBefore: 3,
    numbering: {
      job: { prefix: "EX-", yearly: true, digits: 4 },
      quotation: { prefix: "Q-", yearly: true, digits: 4 },
    },
  },
  feed: { deadlineWindowDays: 7, showUpcomingDays: 14 },
  reminders: {
    paymentDays: [3, 7, 14],
    approvalDays: [2, 5],
    appointmentHoursBefore: 24,
    reviewDaysAfterDelivery: 3,
    quietHours: ["21:00", "09:00"],
    quietWeekdays: ["sunday"],
  },
  referral: {
    defaultWays: ["link", "coupon"],
    defaultDiscount: { basisPoints: 500 },
    defaultEarning: { basisPoints: 500 },
    linkParameter: "referral",
    linkRememberDays: 90,
    earnedWhen: "paid-in-full",
    payout: ["cash", "credit"],
    withholdingBasisPoints: 2300,
    selfService: false,
  },
  invoicing: { issueOn: "payment" },
  scheduling: {
    workdays: ["monday", "tuesday", "wednesday", "thursday", "friday"],
    hours: ["09:00", "18:00"],
    slotMinutes: 120,
    slotsOffered: 3,
  },
  previewAccounts: [
    {
      name: "Workshop",
      identifier: "workshop",
      email: "administration+workshop@sharadox.com",
      roles: ["workshop"],
    },
  ],
  words: {
    en: { "platform.task_type.cutting": "Cutting", "platform.task_type.sewing": "Sewing" },
    pt: { "platform.task_type.cutting": "Corte", "platform.task_type.sewing": "Costura" },
  },
};
