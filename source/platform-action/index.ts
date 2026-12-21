import type { AccountAction } from "@sharadox/account-web-library/account-application/type";
import type { Way } from "@sharadox/account-web-library/way/type";
import type { PlatformRole } from "@sharadox/platform-web-library/platform-configuration/type";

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
 * staff and configuration changes need a fresh Authentication.
 */
export const PLATFORM_ACTIONS: readonly AccountAction[] = [
  action("job", "create read write delete"),
  action("quotation", "create read write delete"),
  action("item", "create read write delete"),
  action("task", "create read write delete"),
  action("assigned-task", "read write"),
  action("priority", "write"),
  action("price", "read write"),
  action("client", "create read write delete"),
  action("supplier", "create read write delete"),
  action("stock", "create read write delete"),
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
  action("own-work", "read write"),
  action("own-referral", "create read"),
];

/** The Index Role every account has in the platform: its own work and its own referrals, scoped to its Parties. */
export const PLATFORM_INDEX_ROLE: PlatformRole = {
  identifier: "index",
  actions: { "own-work": ["read", "write"] satisfies Way[], "own-referral": ["create", "read"] satisfies Way[] },
};
