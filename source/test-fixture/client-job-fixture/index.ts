import type { JobSummary } from "@sharadox/work-web-library/job-select/type";

/**
 * For fixtures: a client's jobs as `job-list` answers them, newest first.
 *
 * @example
 * const jobs = testClientJobs();
 */
export function testClientJobs(): JobSummary[] {
  const job = (number: string, title: string, changes: Partial<JobSummary>): JobSummary => ({
    id: `0193f0a0-0000-7000-8000-00000000${number.slice(-4)}`,
    number,
    title,
    clientPartyId: "0193f0a0-0000-7000-8000-0000000000a1",
    state: "draft",
    priority: null,
    startOn: null,
    deadlineOn: null,
    finishEstimateOn: null,
    createdAt: new Date("2027-01-04T10:00:00Z"),
    ...changes,
  });
  return [
    job("LPD-2027-0012", "Sofá de três lugares e cortinas de linho da sala, com medição e instalação em casa", {
      state: "in-progress",
      deadlineOn: "2027-02-15",
    }),
    job("LPD-2027-0004", "Cabeceira estofada do quarto principal", { state: "delivered" }),
  ];
}
