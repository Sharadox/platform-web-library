import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

/**
 * The schedule library's Teams, Vehicles and Absences sections' callbacks bound to the platform's operations (through
 * the site's server action), each answering as the sections take it (`ScreenAnswer`).
 *
 * @example
 * const handlers = scheduleHandlers(perform);
 * <VehicleSection … onCreate={handlers.createVehicle} onUpdate={handlers.updateVehicle} onDelete={handlers.deleteVehicle} />
 */
export function scheduleHandlers(perform: PlatformPerform) {
  const run = (name: string, input: object): Promise<ScreenAnswer> => toScreenAnswer(perform(name, input));
  return {
    createTeam: (team: { identifier: string; memberIds: string[] }) => run("team-create", team),
    updateTeam: (team: { teamId: string; identifier: string; memberIds: string[] }) => run("team-update", team),
    deleteTeam: (teamId: string) => run("team-delete", { teamId }),
    createVehicle: (vehicle: { name: string; plate: string }) => run("vehicle-create", vehicle),
    updateVehicle: (vehicle: { vehicleId: string; name: string; plate: string }) => run("vehicle-update", vehicle),
    deleteVehicle: (vehicleId: string) => run("vehicle-delete", { vehicleId }),
    createAbsence: (absence: { accountId: string; startsOn: string; endsOn: string }) => run("absence-create", absence),
    updateAbsence: (absence: { absenceId: string; startsOn: string; endsOn: string }) => run("absence-update", absence),
    deleteAbsence: (absenceId: string) => run("absence-delete", { absenceId }),
  };
}
