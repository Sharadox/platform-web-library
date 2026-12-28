/**
 * The objects the platform's operations act on, each served under `/api/<object>/`: an operation's name is its object
 * and its verb (`payment-request-checkout-create` → `/api/payment-request/checkout-create`).
 */
export const PLATFORM_OBJECTS = [
  "job",
  "quotation",
  "item",
  "discount",
  "configuration",
  "task",
  "feed",
  "approval",
  "change-order",
  "time-entry",
  "staff",
  "report",
  "stock-item",
  "stock-movement",
  "stock-reservation",
  "warehouse",
  "storage-location",
  "supplier-order",
  "payment-request",
  "payment",
  "invoice",
  "referral-code",
  "commission",
  "referrer-summary",
  "appointment",
  "team",
  "vehicle",
  "absence",
  "lead",
  "reminder",
  "party",
  "work-type",
  "payment-schedule",
  "terms-version",
  "tax-rate",
  "item-type",
  "party-choice",
  "account",
  "document-link",
  "task-type",
  "file",
] as const;

const LONGEST_FIRST = [...PLATFORM_OBJECTS].sort((first, second) => second.length - first.length);

/**
 * Where an operation is served: `/api/<object>/<verb>`, its object the longest of `PLATFORM_OBJECTS` its name starts
 * with. Throws for a name of no known object, or with nothing after it.
 *
 * @example
 * operationPath("payment-request-checkout-create"); // "/api/payment-request/checkout-create"
 */
export function operationPath(name: string): string {
  const object = LONGEST_FIRST.find((known) => name.startsWith(`${known}-`));
  if (object === undefined) throw new Error(`The operation ${name} names no known object`);
  return `/api/${object}/${name.slice(object.length + 1)}`;
}

/**
 * The HTTP methods an operation answers: `GET` and `POST` for a read or a list (its verb ends in `read` or `list`),
 * `POST` alone for the others.
 *
 * @example
 * operationMethods("job-list"); // ["GET", "POST"]
 */
export function operationMethods(name: string): readonly ("GET" | "POST")[] {
  return /-(read|list)$/.test(name) ? ["GET", "POST"] : ["POST"];
}
