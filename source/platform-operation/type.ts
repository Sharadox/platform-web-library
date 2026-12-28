import type { Kysely } from "kysely";
import type { z } from "zod";
import type { Way } from "@sharadox/account-web-library/way/type";
import type { OperationContext } from "@sharadox/work-web-library/operation-context/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** Who calls, as the platform knows them from their Access (never from the input). */
export interface PlatformCaller {
  accountId: string;
  /** The caller's Roles in the platform's Application (ids in the account system). */
  roleIds: readonly string[];
}

/**
 * How an access alternative narrows who may call: `assigned` (the task is assigned to the caller or is of a task type
 * one of the caller's Roles performs), `own` (the thing belongs to the caller: their Parties' work, payments,
 * invoices and referrals through `party_account`, or their own staff member's time) or `party-role` (the Party is
 * a client, supplier or referrer, as the Action is). `apply` answers the input the operation runs with (a list
 * narrowed to the caller's own), or null when the caller may not.
 */
export interface PlatformScope<Input = unknown> {
  name: "assigned" | "own" | "party-role" | "open-job" | "file";
  apply: (database: Kysely<PlatformDatabase>, input: Input, caller: PlatformCaller) => Promise<Input | null>;
}

/** One way of a platform Action that allows an operation, narrowed by a scope when it has one. */
export interface PlatformAccess<Input = unknown> {
  action: string;
  way: Way;
  scope?: PlatformScope<Input>;
}

/** What an operation runs with: the database (or a transaction), the parsed input and the trusted context. */
export interface PlatformOperationRun<Input> {
  database: Kysely<PlatformDatabase>;
  input: Input;
  context: OperationContext;
}

/**
 * One operation of the platform's registry, declared once and served as `/api/<object>/<verb>` (`path`), as a
 * server action, in the OpenAPI document and in `llms.txt`: its name (`<object>-<verb>`), what it does, its input and
 * output schemas (zod), the access alternatives that allow it (any one is enough), whether its output holds prices
 * (shown only with `price:read`, or to the client whose work it is), and what runs it.
 */
export interface PlatformOperation<Input extends z.ZodType = z.ZodType, Output extends z.ZodType = z.ZodType> {
  name: string;
  /** `/api/<object>/<verb>`. */
  path: string;
  /** `GET` and `POST` for reads and lists, `POST` alone for the others. */
  methods: readonly ("GET" | "POST")[];
  description: string;
  input: Input;
  output: Output;
  access: readonly PlatformAccess<z.infer<Input>>[];
  /** Whether its output holds prices, made null without `price:read` (`redactPrices`). */
  prices: boolean;
  /**
   * Opened by an email's link (`?link=<token>` in its input) instead of an Access: no access alternatives, served
   * without an Access, the token its only authority (`document-link-operation`).
   */
  link?: true;
  run: (run: PlatformOperationRun<z.infer<Input>>) => Promise<z.infer<Output>>;
}

/** Every operation of the platform, in order, and each by its name and by its path. */
export interface PlatformRegistry {
  operations: readonly PlatformOperation[];
  byName: ReadonlyMap<string, PlatformOperation>;
  byPath: ReadonlyMap<string, PlatformOperation>;
}
