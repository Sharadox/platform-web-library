import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import { SCHEDULE_WORDS } from "@sharadox/schedule-web-library/schedule-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

/**
 * The schedule library's Teams, Vehicles and Absences sections' callbacks bound to the platform's operations (through
 * the site's server action), each answering as the sections take it (`ScreenAnswer`; a refusal the schedule's words
 * don't know already in words in `locale`).
 *
 * @example
 * const handlers = scheduleHandlers(perform, "en");
 * <VehicleSection … onCreate={handlers.createVehicle} onUpdate={handlers.updateVehicle} onDelete={handlers.deleteVehicle} />
 */
export function scheduleHandlers(perform: PlatformPerform, locale: PlatformLocale) {
  const run = (name: string, input: object): Promise<ScreenAnswer> =>
    explainScreenAnswer(perform(name, input), locale, SCHEDULE_WORDS.refusal);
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
