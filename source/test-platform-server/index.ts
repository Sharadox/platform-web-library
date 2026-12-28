import { createAccess } from "@sharadox/account-web-library/access-create";
import { setUpAccountApplication } from "@sharadox/account-web-library/account-application";
import { listActions } from "@sharadox/account-web-library/action";
import { addAccountRole } from "@sharadox/account-web-library/role";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { createMemoryFileStorage } from "@sharadox/file-web-library/memory-file-storage";
import { createMemoryInvoicingProvider } from "@sharadox/invoice-web-library/memory-provider";
import { createMemoryPaymentProvider } from "@sharadox/payment-web-library/memory-payment-provider";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { preparePlatform } from "@sharadox/platform-web-library/platform-prepare";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type {
  TestPlatformCallerOptions,
  TestPlatformServer,
} from "@sharadox/platform-web-library/test-platform-server/type";

/**
 * A platform server for tests: `createTestPlatform()`'s database, the account system's Application (`example`) with
 * its owner, then `preparePlatform` (the platform's sub-Application with `PLATFORM_ACTIONS` and the configuration's
 * Roles, the example's unless given; the work's configuration, warehouses and payment schedule; as on production,
 * without preview accounts or seed), memory providers and files, and `createCaller` to make an
 * account with platform Roles and sign it in (a person's sign-in of the parent by default, as the session cookie
 * holds; an artificial-intelligence or Application Access of the platform itself, as a Bearer token is).
 *
 * @example
 * const test = await createTestPlatformServer();
 * const { token } = await test.createCaller("rita", { roles: ["workshop"] });
 * await test.close();
 */
export async function createTestPlatformServer(
  configuration: PlatformConfiguration = EXAMPLE_PLATFORM_CONFIGURATION,
): Promise<TestPlatformServer> {
  const platform = await createTestPlatform();
  const { database } = platform;
  const onAccount = <Result>(work: (server: typeof platform.server) => Promise<Result>) =>
    onAccountPath(database, (accountDatabase) => work({ ...platform.server, database: accountDatabase }));
  const { ownerAccountId, parentApplicationId } = await onAccount(async (account) => {
    const { accountId } = await createTestAccount(account.database, "owner");
    const parent = await setUpAccountApplication(account, { ownerAccountId: accountId });
    return { ownerAccountId: accountId, parentApplicationId: parent.applicationId };
  });
  const server: PlatformServer = {
    database,
    account: platform.server,
    configuration,
    files: { fileStorage: createMemoryFileStorage(), branch: "development" },
    paymentProvider: createMemoryPaymentProvider(),
    invoicingProvider: createMemoryInvoicingProvider(),
    siteAddress: "https://platform.example.com",
  };
  // Prepared as production is (no preview accounts, no seed), so each test makes only what it needs.
  const production = { ...platform.server.application, branch: "index" };
  const { applicationId, roleIds } = await preparePlatform({
    ...server,
    account: { ...platform.server, application: production },
  });
  const { items: actions } = await onAccountPath(database, (account) => listActions(account, { applicationId }));
  const setUp = { ownerAccountId, parentApplicationId, applicationId, roleIds, actions };
  const createCaller = (identifier: string, options: TestPlatformCallerOptions = {}) =>
    onAccount(async (account) => {
      const { accountId } = await createTestAccount(account.database, identifier, {
        applicationIdentifier: account.application.identifier,
      });
      for (const roleIdentifier of options.roles ?? [])
        await addAccountRole(account.database, {
          actorAccountId: setUp.ownerAccountId,
          applicationId: setUp.applicationId,
          roleIdentifier,
          accountId,
        });
      const type = options.type ?? "human";
      const authorizations = options.authorizations?.map(({ action, way }) => ({
        actionId: setUp.actions.find((defined) => defined.identifier === action)!.id,
        way,
      }));
      const created = await createAccess(account.database, {
        type,
        accountId,
        applicationId: type === "human" ? setUp.parentApplicationId : setUp.applicationId,
        authorizations,
        authenticatedAt: options.authenticatedAt ?? null,
      });
      return { accountId, accessId: created.accessId, token: created.token };
    });
  return {
    platform,
    server,
    ownerAccountId: setUp.ownerAccountId,
    applicationId: setUp.applicationId,
    roleIds: setUp.roleIds,
    createCaller,
    close: platform.close,
  };
}
