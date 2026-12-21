import { createAccess } from "@sharadox/account-web-library/access-create";
import { setUpAccountApplication } from "@sharadox/account-web-library/account-application";
import { listActions } from "@sharadox/account-web-library/action";
import { addAccountRole, findOrCreateRole } from "@sharadox/account-web-library/role";
import { setUpSubApplication } from "@sharadox/account-web-library/sub-application-set-up";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { createMemoryFileStorage } from "@sharadox/file-web-library/memory-file-storage";
import { createMemoryInvoicingProvider } from "@sharadox/invoice-web-library/memory-provider";
import { createMemoryPaymentProvider } from "@sharadox/payment-web-library/memory-payment-provider";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { PLATFORM_ACTIONS, PLATFORM_INDEX_ROLE } from "@sharadox/platform-web-library/platform-action";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type {
  TestPlatformCallerOptions,
  TestPlatformServer,
} from "@sharadox/platform-web-library/test-platform-server/type";

/**
 * A platform server for tests, set up as `preparePlatform` would: `createTestPlatform()`'s database, the account
 * system's Application (`example`) with its owner, the platform's sub-Application with `PLATFORM_ACTIONS` and the
 * configuration's Roles (the example's unless given), memory providers and files, and `createCaller` to make an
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
  const setUp = await onAccount(async (account) => {
    const { accountId: ownerAccountId } = await createTestAccount(account.database, "owner");
    const parent = await setUpAccountApplication(account, { ownerAccountId });
    const { applicationId } = await setUpSubApplication(account, {
      identifier: configuration.application.identifier,
      parentIdentifier: configuration.application.parentIdentifier,
      actions: [...PLATFORM_ACTIONS],
      roles: [PLATFORM_INDEX_ROLE, ...configuration.roles].map((role) => ({
        identifier: role.identifier,
        actions: Object.fromEntries(Object.entries(role.actions).map(([action, ways]) => [action, [...ways!]])),
      })),
    });
    const roleIds: Record<string, string> = {};
    for (const role of [PLATFORM_INDEX_ROLE, ...configuration.roles])
      roleIds[role.identifier] = await findOrCreateRole(account.database, {
        applicationId,
        identifier: role.identifier,
      });
    for (const roleIdentifier of configuration.ownerRoles)
      await addAccountRole(account.database, {
        actorAccountId: ownerAccountId,
        applicationId,
        roleIdentifier,
        accountId: ownerAccountId,
      });
    const { items: actions } = await listActions(account.database, { applicationId });
    return { ownerAccountId, parentApplicationId: parent.applicationId, applicationId, roleIds, actions };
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
