import { readAccess } from "@sharadox/account-web-library/access-read";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createPlatformScreen, performPlatformOperation } from "@sharadox/platform-web-library/platform-screen";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";
import type { Access } from "@sharadox/account-web-library/access-read/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

/** The example company, its administration also doing the visits, invoices, approvals, referrals and time. */
const EVERYTHING: PlatformConfiguration = {
  ...EXAMPLE_PLATFORM_CONFIGURATION,
  roles: EXAMPLE_PLATFORM_CONFIGURATION.roles.map((role) =>
    role.identifier === "administration"
      ? {
          ...role,
          actions: {
            ...role.actions,
            appointment: ["create", "read", "write", "delete"],
            invoice: ["create", "read"],
            approval: ["create", "read", "write"],
            referral: ["create", "read", "write"],
            "time-entry": ["create", "read", "write"],
          },
        }
      : role,
  ),
};

/** A real platform for screens' tests: its screens read through the registry on a database in memory. */
export interface RealScreens {
  test: TestPlatformServer;
  /** A screen for an account with these platform Roles (`administration` unless told). */
  screenFor: (identifier: string, roles?: readonly string[], locale?: PlatformLocale) => Promise<PlatformScreen>;
  /** Runs an operation as the owner's office account, answering its result (throws when refused). */
  run: <Result>(name: string, input: object) => Promise<Result>;
  close: () => Promise<void>;
}

/**
 * A test platform server whose screens read the registry's REAL answers (lists paged as `{ items, nextCursor }`),
 * so a screen reading another shape fails its test, as it would in the browser.
 *
 * @example
 * const real = await createRealScreens();
 * const screen = await real.screenFor("office");
 */
export async function createRealScreens(configuration: PlatformConfiguration = EVERYTHING): Promise<RealScreens> {
  const test = await createTestPlatformServer(configuration);
  const registry = createPlatformRegistry(test.server, { roleIds: test.roleIds });
  const accessFor = async (identifier: string, roles: readonly string[]): Promise<Access> => {
    const caller = await test.createCaller(identifier, { roles });
    return (await onAccountPath(test.platform.database, (database) =>
      readAccess(database, {
        token: caller.token,
        applicationIdentifier: test.server.configuration.application.parentIdentifier,
      }),
    ))!;
  };
  const office = await accessFor("office", ["administration"]);
  const screenFor = async (
    identifier: string,
    roles: readonly string[] = ["administration"],
    locale: PlatformLocale = "en",
  ) => {
    const access = identifier === "office" ? office : await accessFor(identifier, roles);
    const perform = (name: string, input: unknown = {}) =>
      performPlatformOperation({ server: test.server, registry, access, name, input });
    return createPlatformScreen({ server: test.server, registry, access, locale, perform });
  };
  const run = async <Result>(name: string, input: object) => {
    const answer = await performPlatformOperation({ server: test.server, registry, access: office, name, input });
    if (!("result" in answer)) throw new Error(`${name}: ${answer.reason}`);
    return answer.result as Result;
  };
  return { test, screenFor, run, close: () => test.close() };
}
