import type { Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { createVehicle } from "@sharadox/schedule-web-library/vehicle-create";
import { deleteVehicle } from "@sharadox/schedule-web-library/vehicle-delete";
import { listVehicles } from "@sharadox/schedule-web-library/vehicle-list";
import { normalizeVehicle } from "@sharadox/schedule-web-library/vehicle-normalize";
import { updateVehicle } from "@sharadox/schedule-web-library/vehicle-update";
import { readEditedRows } from "@sharadox/platform-web-library/configuration-edited-read";
import type { PlatformVehicle } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Keeps schedule-web-library's fleet in step with the configuration's `vehicles`, all or nothing, each vehicle by its
 * plate (in capitals, as the fleet keeps it): made when missing, renamed when its name changed, and brought back when
 * it was retired. A vehicle left out is taken out of the fleet as the Schedule area does (`deleteVehicle`: deleted
 * when no appointment ever booked it, else retired). A vehicle staff edited (`configuration_edited`) is never
 * changed, retired or deleted. Writing the same vehicles again changes nothing.
 *
 * @example
 * await writeVehicles(database, [{ plate: "02-TU-81", name: "Ford Transit 340 L2 2.0 H2" }]);
 */
export function writeVehicles(database: Kysely<PlatformDatabase>, vehicles: readonly PlatformVehicle[]): Promise<void> {
  return inTransaction(database, async (transaction) => {
    const edited = await readEditedRows(transaction, "vehicle");
    const existing = new Map(
      (await listVehicles(transaction, { includeRetired: true })).map((vehicle) => [vehicle.plate, vehicle]),
    );
    const declared = new Set<string>();
    for (const vehicle of vehicles) {
      const wanted = normalizeVehicle(vehicle);
      declared.add(wanted.plate);
      const current = existing.get(wanted.plate);
      if (!current) {
        await createVehicle(transaction, wanted);
        continue;
      }
      if (edited.has(current.id)) continue;
      if (current.name !== wanted.name) await updateVehicle(transaction, { vehicleId: current.id, ...wanted });
      if (current.retired)
        await transaction.deleteFrom("vehicle_retired").where("vehicle_id", "=", current.id).execute();
    }
    for (const [plate, current] of existing)
      if (!declared.has(plate) && !current.retired && !edited.has(current.id))
        await deleteVehicle(transaction, current.id);
  });
}
