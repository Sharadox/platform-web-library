import { expect, test } from "vitest";
import { checkPlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration-check";
import { OWNER_ROLE_CONFIGURATION } from "@sharadox/platform-web-library/test-owner-role-configuration";

test("adds the owner's three Roles to the example, a configuration that checks", () => {
  expect(OWNER_ROLE_CONFIGURATION.roles.map((role) => role.identifier)).toEqual(
    expect.arrayContaining(["administrator", "manager", "manufacturer"]),
  );
  expect(OWNER_ROLE_CONFIGURATION.roles.find((role) => role.identifier === "manager")!.actions["staff-access"]).toBe(
    undefined,
  );
  expect(() => checkPlatformConfiguration(OWNER_ROLE_CONFIGURATION)).not.toThrow();
});
