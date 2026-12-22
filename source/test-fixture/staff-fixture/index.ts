import type { Team } from "@sharadox/schedule-web-library/schedule/type";
import type { StaffMemberWithCosts, WorkTypeSummary } from "@sharadox/platform-web-library/staff-view/type";

const member = (number: number, name: string, accountId: string | null, costs: [number, string][]) => {
  const id = `0193f0a0-0000-7000-8000-00000000050${number}`;
  return {
    id,
    name,
    accountId,
    createdAt: new Date("2027-01-02T10:00:00Z"),
    hourlyCosts: costs.map(([amount, effectiveFrom], index) => ({
      id: `0193f0a0-0000-7000-8000-0000000005${number}${index}`,
      staffMemberId: id,
      amount: { amount, currency: "EUR" },
      effectiveFrom,
    })),
  };
};

/**
 * For tests and fixtures: a small workshop's staff with their hourly costs (`staff-read` of each), one not linked
 * to an Account yet.
 *
 * @example
 * const staff = testStaff();
 */
export function testStaff(): StaffMemberWithCosts[] {
  return [
    member(1, "Gelson Tavares", "0193f0a0-0000-7000-8000-000000000601", [[1_200, "2027-01-01"]]),
    member(2, "Graça Magalhães", "0193f0a0-0000-7000-8000-000000000602", [
      [1_300, "2027-01-01"],
      [1_400, "2027-03-01"],
    ]),
    member(3, "Nilson Tavares", "0193f0a0-0000-7000-8000-000000000603", [[1_800, "2027-01-01"]]),
    member(4, "Seasonal Helper From the Summer Fair", null, []),
  ];
}

/**
 * For tests and fixtures: the fitters' team (`team-list`).
 *
 * @example
 * const teams = testTeams();
 */
export function testTeams(): Team[] {
  return [
    {
      id: "0193f0a0-0000-7000-8000-000000000701",
      identifier: "fitters",
      memberIds: ["0193f0a0-0000-7000-8000-000000000601", "0193f0a0-0000-7000-8000-000000000603"],
    },
  ];
}

/**
 * For tests and fixtures: the work types (`work-type-list`), Gelson and Nilson upholstering and doing carpentry,
 * Graça sewing.
 *
 * @example
 * const workTypes = testWorkTypes();
 */
export function testWorkTypes(): WorkTypeSummary[] {
  const [gelson, graca, nilson] = testStaff().map(({ id }) => id);
  return [
    {
      id: "0193f0a0-0000-7000-8000-000000000801",
      identifier: "carpentry",
      taskTypes: ["carpentry"],
      staffMemberIds: [gelson!, nilson!],
    },
    {
      id: "0193f0a0-0000-7000-8000-000000000802",
      identifier: "sewing",
      taskTypes: ["sewing"],
      staffMemberIds: [graca!],
    },
    {
      id: "0193f0a0-0000-7000-8000-000000000803",
      identifier: "upholstery",
      taskTypes: ["upholstery"],
      staffMemberIds: [gelson!, nilson!],
    },
  ];
}
