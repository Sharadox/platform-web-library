import { everyWayBut, PLATFORM_EVERY_WAY } from "@sharadox/platform-web-library/platform-action";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";

/**
 * The example configuration with the owner's three Roles beside its own (2026-12-21): `administrator` (every way),
 * `manager` (everything but system administration and a client's or referrer's own things) and `manufacturer` (the
 * tasks they work on, open jobs, stock seen and arrivals recorded), for tests that call as those people do.
 *
 * @example
 * const test = await createTestPlatformServer(OWNER_ROLE_CONFIGURATION);
 * const { token } = await test.createCaller("nilson", { roles: ["manufacturer"] });
 */
export const OWNER_ROLE_CONFIGURATION: PlatformConfiguration = {
  ...EXAMPLE_PLATFORM_CONFIGURATION,
  roles: [
    ...EXAMPLE_PLATFORM_CONFIGURATION.roles,
    { identifier: "administrator", actions: PLATFORM_EVERY_WAY },
    { identifier: "manager", actions: everyWayBut(["staff-access", "platform-setting", "own-work", "own-referral"]) },
    {
      identifier: "manufacturer",
      actions: {
        "assigned-task": ["read", "write"],
        "open-job": ["read"],
        stock: ["read"],
        "stock-arrival": ["create", "read"],
      },
    },
  ],
};
