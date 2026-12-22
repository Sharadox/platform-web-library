import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import type { ScheduleResourceInput, ScheduleResources } from "@sharadox/platform-web-library/schedule-resource/type";

/**
 * The schedule's teams (named by the configuration, `platform.team.<identifier>`), people (the staff linked to an
 * Account, by their name) and vehicles ("Ford Transit · 02-TU-81"): their names by id, for appointment cards, and the
 * calendar's filters (retired vehicles left out).
 *
 * @example
 * const { names, teams, people, vehicles } = scheduleResources({ words, teams, staff, vehicles });
 */
export function scheduleResources({ words, teams, staff, vehicles }: ScheduleResourceInput): ScheduleResources {
  const teamName = configurationWord(words, "team");
  const vehicleName = (vehicle: ScheduleResourceInput["vehicles"][number]) => `${vehicle.name} · ${vehicle.plate}`;
  const people = staff.flatMap((member) => (member.accountId ? [{ id: member.accountId, label: member.name }] : []));
  return {
    names: {
      teams: Object.fromEntries(teams.map((team) => [team.id, teamName(team.identifier)])),
      people: Object.fromEntries(people.map((person) => [person.id, person.label])),
      vehicles: Object.fromEntries(vehicles.map((vehicle) => [vehicle.id, vehicleName(vehicle)])),
    },
    teams: teams.map((team) => ({ id: team.id, label: teamName(team.identifier), memberIds: team.memberIds })),
    people,
    vehicles: vehicles
      .filter((vehicle) => !vehicle.retired)
      .map((vehicle) => ({ id: vehicle.id, label: vehicleName(vehicle) })),
  };
}
