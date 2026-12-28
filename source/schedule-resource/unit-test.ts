import { expect, test } from "vitest";
import { scheduleResources } from "@sharadox/platform-web-library/schedule-resource";

test("the names of what visits book, and the calendar's filters: teams by the configuration, staff with an Account, the fleet", () => {
  const resources = scheduleResources({
    words: { "platform.team.fitters": "Fitters" },
    teams: [{ id: "team", identifier: "fitters", memberIds: ["luis"] }],
    staff: [
      { id: "staff-1", name: "Luís Pires", accountId: "luis" },
      { id: "staff-2", name: "Someone Without an Account", accountId: null },
    ],
    vehicles: [
      { id: "van", name: "Ford Transit", plate: "02-TU-81", retired: false },
      { id: "old", name: "Old Van", plate: "00-AA-00", retired: true },
    ],
  });
  expect(resources).toEqual({
    names: {
      teams: { team: "Fitters" },
      people: { luis: "Luís Pires" },
      vehicles: { van: "Ford Transit · 02-TU-81", old: "Old Van · 00-AA-00" },
    },
    teams: [{ id: "team", label: "Fitters", memberIds: ["luis"] }],
    people: [{ id: "luis", label: "Luís Pires" }],
    vehicles: [{ id: "van", label: "Ford Transit · 02-TU-81" }],
  });
});
