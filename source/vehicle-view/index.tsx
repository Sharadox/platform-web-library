"use client";
import { useMemo } from "react";
import { VehicleSection } from "@sharadox/schedule-web-library/vehicle-section";
import { scheduleHandlers } from "@sharadox/platform-web-library/schedule-handler";
import type { VehicleViewProperties } from "@sharadox/platform-web-library/vehicle-view/type";

/**
 * The Schedule page's Vehicles: schedule-web-library's section (each van's name and plate, retired ones shown so),
 * Add Vehicle, Edit and Delete (a vehicle that had visits is retired instead), each through its operation.
 *
 * @example
 * <VehicleView locale="en" vehicles={vehicles} perform={screen.perform} />
 */
export function VehicleView({ locale, vehicles, perform }: VehicleViewProperties) {
  const handlers = useMemo(() => scheduleHandlers(perform, locale), [perform, locale]);
  return (
    <VehicleSection
      hideTitle
      locale={locale}
      vehicles={vehicles}
      onCreate={handlers.createVehicle}
      onUpdate={handlers.updateVehicle}
      onDelete={handlers.deleteVehicle}
    />
  );
}
