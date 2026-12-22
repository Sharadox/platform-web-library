import { expect, test, vi } from "vitest";
import { scheduleHandlers } from "@sharadox/platform-web-library/schedule-handler";

test("every schedule section's callback goes to its operation", async () => {
  const perform = vi.fn(async () => ({ result: null }));
  const handlers = scheduleHandlers(perform);
  expect(await handlers.createTeam({ identifier: "fitters", memberIds: ["luis"] })).toBeNull();
  await handlers.updateTeam({ teamId: "team", identifier: "fitters", memberIds: [] });
  await handlers.deleteTeam("team");
  await handlers.createVehicle({ name: "Ford Transit", plate: "02-TU-81" });
  await handlers.updateVehicle({ vehicleId: "van", name: "Ford Transit", plate: "02-TU-81" });
  await handlers.deleteVehicle("van");
  await handlers.createAbsence({ accountId: "vera", startsOn: "2027-08-02", endsOn: "2027-08-13" });
  await handlers.updateAbsence({ absenceId: "absence", startsOn: "2027-08-02", endsOn: "2027-08-06" });
  await handlers.deleteAbsence("absence");
  expect(perform.mock.calls).toEqual([
    ["team-create", { identifier: "fitters", memberIds: ["luis"] }],
    ["team-update", { teamId: "team", identifier: "fitters", memberIds: [] }],
    ["team-delete", { teamId: "team" }],
    ["vehicle-create", { name: "Ford Transit", plate: "02-TU-81" }],
    ["vehicle-update", { vehicleId: "van", name: "Ford Transit", plate: "02-TU-81" }],
    ["vehicle-delete", { vehicleId: "van" }],
    ["absence-create", { accountId: "vera", startsOn: "2027-08-02", endsOn: "2027-08-13" }],
    ["absence-update", { absenceId: "absence", startsOn: "2027-08-02", endsOn: "2027-08-06" }],
    ["absence-delete", { absenceId: "absence" }],
  ]);
});
