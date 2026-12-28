import {
  everyWayBut,
  PLATFORM_EVERY_WAY,
  PLATFORM_INDEX_ROLE_ACTIONS,
} from "@sharadox/platform-web-library/platform-action";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import type { PlatformRole } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

/** Someone a page is drawn for: the ways their Roles give (the Index Role's always too), and a client Party or not. */
export interface StrictRole {
  actions: PlatformRole["actions"];
  /** Whether the account is linked to a client Party (a client, or staff who is also one). */
  linkedClient: boolean;
}

/** The example company's Role of that identifier. */
const exampleRole = (identifier: string) =>
  EXAMPLE_PLATFORM_CONFIGURATION.roles.find((role) => role.identifier === identifier)!.actions;

/** Luis Pires Decor's workshop Role: the tasks of open jobs, where materials are, and receiving goods. */
const MANUFACTURER: PlatformRole["actions"] = {
  "assigned-task": ["read", "write"],
  "open-job": ["read"],
  stock: ["read"],
  "stock-arrival": ["create", "read"],
};

/**
 * Every kind of account a platform page is drawn for: Luis Pires Decor's Roles (`administrator`, `manager`,
 * `manufacturer`), the office staff of the example company (`administration`), a client, staff who is a client too,
 * and an account with no Role and no client Party (only the Index Role every account has).
 */
export const STRICT_ROLES = {
  administrator: { actions: PLATFORM_EVERY_WAY, linkedClient: false },
  manager: {
    actions: everyWayBut(["staff-access", "platform-setting", "own-work", "own-referral"]),
    linkedClient: false,
  },
  "office staff": { actions: exampleRole("administration"), linkedClient: false },
  manufacturer: { actions: MANUFACTURER, linkedClient: false },
  client: { actions: {}, linkedClient: true },
  "staff linked to a client Party": { actions: MANUFACTURER, linkedClient: true },
  "account without a Role": { actions: {}, linkedClient: false },
} as const satisfies Readonly<Record<string, StrictRole>>;

/** One of `STRICT_ROLES`' names. */
export type StrictRoleName = keyof typeof STRICT_ROLES;

/**
 * The screen as that account has it: `may` answers its Roles' ways and the Index Role's, `linkedClient` its client
 * Party; reads stay the screen's.
 *
 * @example
 * strictScreen(asRole(createFixtureScreen({ results }), "manufacturer"));
 */
export function asRole(screen: PlatformScreen, name: StrictRoleName): PlatformScreen {
  const { actions, linkedClient } = STRICT_ROLES[name] as StrictRole;
  const ways = (action: string) => [
    ...(actions[action] ?? []),
    ...((PLATFORM_INDEX_ROLE_ACTIONS as Record<string, readonly string[]>)[action] ?? []),
  ];
  return {
    ...screen,
    may: async (action, way) => ways(action).includes(way),
    linkedClient: async () => linkedClient,
  };
}
