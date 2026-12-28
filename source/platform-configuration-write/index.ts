import type { Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { writeItemTypeMaterials } from "@sharadox/platform-web-library/item-type-material-write";
import { writeNumberingStart } from "@sharadox/platform-web-library/numbering-start-write";
import { writePaymentSchedule } from "@sharadox/platform-web-library/payment-schedule-write";
import { writePlatformWorkConfiguration } from "@sharadox/platform-web-library/platform-work-configuration-write";
import { writeVehicles } from "@sharadox/platform-web-library/vehicle-configuration-write";
import { writeWarehouses } from "@sharadox/platform-web-library/warehouse-configuration-write";
import { writeWorkTypes } from "@sharadox/platform-web-library/work-type-configuration-write";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Writes the rows a company's configuration declares, all or nothing: the work's configuration (tax rates, task
 * types, item types, job tasks: `writePlatformWorkConfiguration`) with the item types' usual materials
 * (`writeItemTypeMaterials`), the work types (`writeWorkTypes`), the warehouses and storage locations
 * (`writeWarehouses`), the vehicles when it declares them (`writeVehicles`), the payment schedule
 * (`writePaymentSchedule`) and where running counts carry on from (`writeNumberingStart`). What staff edited
 * (`configuration_edited`) stays as it is; what is left out is deleted, or retired while still used. `roleIds` gives the
 * Roles' ids by identifier (`role_link`). `preparePlatform` runs it on every deploy, and `resetPlatform` after
 * forgetting the staff's edits. Writing the same configuration again changes nothing.
 *
 * @example
 * await writePlatformConfiguration(database, server.configuration, roleIds);
 */
export function writePlatformConfiguration(
  database: Kysely<PlatformDatabase>,
  configuration: PlatformConfiguration,
  roleIds: Readonly<Record<string, string>>,
): Promise<void> {
  return inTransaction(database, async (transaction) => {
    await writePlatformWorkConfiguration(transaction, configuration, roleIds);
    await writeItemTypeMaterials(transaction, configuration.itemTypes);
    await writeWorkTypes(transaction, configuration.workTypes ?? []);
    await writeWarehouses(transaction, configuration.warehouses);
    if (configuration.vehicles) await writeVehicles(transaction, configuration.vehicles);
    await writePaymentSchedule(transaction, configuration.paymentSchedule);
    await writeNumberingStart(transaction, configuration);
  });
}
