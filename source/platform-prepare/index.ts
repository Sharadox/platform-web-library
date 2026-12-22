import { setUpSubApplication } from "@sharadox/account-web-library/sub-application-set-up";
import { findOrCreateRole } from "@sharadox/account-web-library/role";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { PLATFORM_ACTIONS, platformIndexRole } from "@sharadox/platform-web-library/platform-action";
import { checkPlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration-check";
import { prepareTermsVersions } from "@sharadox/platform-web-library/terms-version-prepare";
import { registerPlatformCommunications } from "@sharadox/platform-web-library/platform-communication-register";
import { writePaymentSchedule } from "@sharadox/platform-web-library/payment-schedule-write";
import { seedPlatform } from "@sharadox/platform-web-library/platform-seed";
import { writePlatformWorkConfiguration } from "@sharadox/platform-web-library/platform-work-configuration-write";
import { writeNumberingStart } from "@sharadox/platform-web-library/numbering-start-write";
import { writeRoleLinks } from "@sharadox/platform-web-library/role-link-write";
import { writeWarehouses } from "@sharadox/platform-web-library/warehouse-configuration-write";
import { writeVehicles } from "@sharadox/platform-web-library/vehicle-configuration-write";
import { writeItemTypeMaterials } from "@sharadox/platform-web-library/item-type-material-write";
import { writeWorkTypes } from "@sharadox/platform-web-library/work-type-configuration-write";
import type { SubApplicationRole } from "@sharadox/account-web-library/sub-application-set-up/type";
import type { PlatformRole } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformPrepared } from "@sharadox/platform-web-library/platform-prepare/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** The account system's English, which every Application speaks: the other locales are its languages. */
const ENGLISH = "en";

/** A configured Role as the account system takes it (only the Actions it lists). */
const subApplicationRole = (role: PlatformRole): SubApplicationRole => ({
  identifier: role.identifier,
  actions: Object.fromEntries(
    Object.entries(role.actions).filter(([, ways]) => ways !== undefined),
  ) as SubApplicationRole["actions"],
});

/**
 * Keeps the database in step with the company's configuration, all or nothing; run it on every deploy, after the
 * migrations (`migrateAccountSystem`, `migratePlatform`), and from the account seed's reset. It checks the
 * configuration first (`checkPlatformConfiguration`), then:
 *
 * - sets the platform up in the account system (`setUpSubApplication`, through `onAccountPath`): its Application under
 *   its parent, `PLATFORM_ACTIONS`, the configuration's Roles and its Index Role (`platformIndexRole`,
 *   `<rolePrefix>-index`; its Ban Role is `<rolePrefix>-ban`), its languages and, off
 *   production, the `previewAccounts` with their Roles; and gives the Application's owner the `ownerRoles`;
 * - links the Roles' identifiers to their ids (`role_link`);
 * - writes the work's configuration (`writePlatformWorkConfiguration`), the work types (`writeWorkTypes`), the
 *   warehouses and storage locations
 *   (`writeWarehouses`), the vehicles when it declares them (`writeVehicles`), the payment schedule
 *   (`writePaymentSchedule`) and where running counts carry on from (`writeNumberingStart`), leaving what staff edited
 *   (`configuration_edited`) as it is and marking retired (`configuration_retired`) what is left out but still used;
 * - records the current terms in each language with their PDF (`prepareTermsVersions`), once per version;
 * - registers the emails a client may turn off as Communications by Email (`registerPlatformCommunications`);
 * - off production (the account server's branch not `index`), writes the development seed once (`seedPlatform`).
 *
 * Running it again changes nothing.
 *
 * @example
 * const { applicationId, roleIds } = await preparePlatform(server);
 */
export async function preparePlatform(server: PlatformServer): Promise<PlatformPrepared> {
  const { configuration } = server;
  checkPlatformConfiguration(configuration);
  return inTransaction(server.database, async (database) => {
    const roles = [platformIndexRole(configuration), ...configuration.roles];
    const prepared = await onAccountPath(database, async (account) => {
      const { applicationId } = await setUpSubApplication(
        { ...server.account, database: account },
        {
          identifier: configuration.application.identifier,
          parentIdentifier: configuration.application.parentIdentifier,
          rolePrefix: configuration.application.rolePrefix,
          actions: PLATFORM_ACTIONS,
          roles: roles.map(subApplicationRole),
          languages: configuration.company.locales.filter((locale) => locale !== ENGLISH),
          ...(configuration.previewAccounts ? { previewAccounts: configuration.previewAccounts } : {}),
        },
      );
      const roleIds: Record<string, string> = {};
      for (const role of roles)
        roleIds[role.identifier] = await findOrCreateRole(account, { applicationId, identifier: role.identifier });
      const { owner_account_id: ownerAccountId } = await account
        .selectFrom("application")
        .select("owner_account_id")
        .where("id", "=", applicationId)
        .executeTakeFirstOrThrow();
      for (const role of configuration.ownerRoles)
        await account
          .insertInto("account_role")
          .values({ account_id: ownerAccountId, role_id: roleIds[role]! })
          .onConflict((conflict) => conflict.columns(["account_id", "role_id"]).doNothing())
          .execute();
      return { applicationId, ownerAccountId, roleIds };
    });
    await writeRoleLinks(database, prepared.roleIds);
    await writePlatformWorkConfiguration(database, configuration, prepared.roleIds);
    await writeItemTypeMaterials(database, configuration.itemTypes);
    await writeWorkTypes(database, configuration.workTypes ?? []);
    await writeWarehouses(database, configuration.warehouses);
    if (configuration.vehicles) await writeVehicles(database, configuration.vehicles);
    await writePaymentSchedule(database, configuration.paymentSchedule);
    await writeNumberingStart(database, configuration);
    await prepareTermsVersions({ ...server, database });
    await registerPlatformCommunications(database);
    const seeded = server.account.application.branch !== "index" && (await seedPlatform({ ...server, database }));
    return { ...prepared, seeded };
  });
}
