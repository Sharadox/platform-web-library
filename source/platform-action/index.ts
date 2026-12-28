import type { AccountAction } from "@sharadox/account-web-library/account-application/type";
import type { Way } from "@sharadox/account-web-library/way/type";
import { WAYS } from "@sharadox/account-web-library/way";
import type { PlatformConfiguration, PlatformRole } from "@sharadox/platform-web-library/platform-configuration/type";

/** Writes an Action's ways: each listed way, those ending in `!` needing an Authentication in the last 10 minutes. */
const action = (identifier: string, ways: string): AccountAction => ({
  identifier,
  ways: Object.fromEntries(
    ways.split(" ").map((way) => [way.replace("!", ""), { requiresAuthentication: way.endsWith("!") }]),
  ) as AccountAction["ways"],
});

/**
 * The platform's Actions (nouns) and their ways, declared in the account system by `preparePlatform`: what a Role
 * permits or prohibits. Refunds (`payment:delete`), credit notes (`invoice:delete`), payouts (`referral:write`),
 * staff, staff access, technical settings and configuration changes need a fresh Authentication. Besides each
 * object's own Action: `assigned-task` (the tasks one works on: their states, notes and one's own time), `open-job`
 * (jobs accepted and not yet complete, with their items and tasks), `stock-arrival` (receiving goods, nothing else of
 * stock), `stock-use` (a material one's own task takes from stock), `staff-access` (linking staff to Accounts) and
 * `platform-setting` (the technical settings), the last two being system administration.
 */
export const PLATFORM_ACTIONS: readonly AccountAction[] = [
  action("job", "create read write delete"),
  action("quotation", "create read write delete"),
  action("item", "create read write delete"),
  action("task", "create read write delete"),
  action("assigned-task", "read write"),
  action("open-job", "read"),
  action("priority", "write"),
  action("price", "read write"),
  action("client", "create read write delete"),
  action("supplier", "create read write delete"),
  action("stock", "create read write delete"),
  action("stock-arrival", "create read"),
  action("stock-use", "write"),
  action("supplier-order", "create read write delete"),
  action("payment-request", "create read write delete"),
  action("payment", "create read delete!"),
  action("invoice", "create read delete!"),
  action("referral", "create read write! delete"),
  action("appointment", "create read write delete"),
  action("lead", "create read write delete"),
  action("approval", "create read write delete"),
  action("time-entry", "create read write delete"),
  action("report", "read"),
  action("configuration", "read write!"),
  action("staff", "read write!"),
  action("staff-access", "read write!"),
  action("platform-setting", "read write!"),
  action("own-work", "read write"),
  action("own-referral", "create read"),
];

/**
 * Every way of every platform Action, as a Role's `actions`: the administrator's ("can do everything").
 *
 * @example
 * const administrator: PlatformRole = { identifier: "administrator", actions: PLATFORM_EVERY_WAY };
 */
export const PLATFORM_EVERY_WAY: PlatformRole["actions"] = Object.fromEntries(
  PLATFORM_ACTIONS.map(({ identifier, ways }) => [identifier, WAYS.filter((way) => ways[way])]),
);

/**
 * Every way of the platform's Actions but those listed (`"staff-access"` for all its ways, `"payment:delete"` for one),
 * as a Role's `actions`: a Role that does everything but some things (a manager, without system administration).
 *
 * @example
 * everyWayBut(["staff-access", "platform-setting", "own-work", "own-referral"]);
 */
export function everyWayBut(left: readonly string[]): PlatformRole["actions"] {
  const out = new Set(left);
  return Object.fromEntries(
    PLATFORM_ACTIONS.filter(({ identifier }) => !out.has(identifier)).map(({ identifier, ways }) => [
      identifier,
      WAYS.filter((way) => ways[way] && !out.has(`${identifier}:${way}`)),
    ]),
  );
}

/** The Index Role's Actions, every account's: its own work and its own referrals, scoped to its Parties. */
export const PLATFORM_INDEX_ROLE_ACTIONS: PlatformRole["actions"] = {
  "own-work": ["read", "write"] satisfies Way[],
  "own-referral": ["create", "read"] satisfies Way[],
};

/**
 * The Index Role every account has in the platform (`<rolePrefix>-index`, as a Role's identifier is unique across
 * every Application): its own work and its own referrals, scoped to its Parties.
 *
 * @example
 * platformIndexRole(configuration); // { identifier: "platform-index", actions: { "own-work": […], … } }
 */
export function platformIndexRole(configuration: Pick<PlatformConfiguration, "application">): PlatformRole {
  return { identifier: `${configuration.application.rolePrefix}-index`, actions: PLATFORM_INDEX_ROLE_ACTIONS };
}

/**
 * The Ban Role's identifier in the platform (`<rolePrefix>-ban`), which the account system sets up itself.
 *
 * @example
 * platformBanRole(configuration); // "platform-ban"
 */
export function platformBanRole(configuration: Pick<PlatformConfiguration, "application">): string {
  return `${configuration.application.rolePrefix}-ban`;
}
