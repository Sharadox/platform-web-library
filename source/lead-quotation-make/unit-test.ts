import { expect, test, vi } from "vitest";
import { makeLeadQuotation } from "@sharadox/platform-web-library/lead-quotation-make";
import { testParty } from "@sharadox/platform-web-library/test-fixture/party-fixture";

const LEAD = "0193f0a0-0000-7000-8000-000000000101";
const JOB = "0193f0a0-0000-7000-8000-000000000201";

/** The site's action answering each operation as given (a refusal: `{ reason }`). */
const performing = (answers: Record<string, unknown>) =>
  vi.fn<(name: string, input?: unknown) => Promise<{ result: unknown } | { reason: string }>>(async (name) => {
    const answer = answers[name];
    return answer && typeof answer === "object" && "reason" in answer
      ? (answer as { reason: string })
      : { result: answer };
  });

test("makes the lead's Party a client, a draft job for it, and records the lead as quoted", async () => {
  const party = testParty({ roles: [] });
  const perform = performing({
    "lead-read": { id: LEAD, partyId: party.id },
    "party-read": party,
    "party-update": null,
    "job-create": { jobId: JOB, number: "LPD-2027-0007" },
    "lead-quote": {},
  });
  expect(await makeLeadQuotation(perform, "pt", LEAD)).toEqual({ answer: null, number: "LPD-2027-0007" });
  expect(perform.mock.calls.map(([name, input]) => [name, input])).toEqual([
    ["lead-read", { leadId: LEAD }],
    ["party-read", { partyId: party.id }],
    ["party-update", { partyId: party.id, roles: ["client"] }],
    ["job-create", { clientPartyId: party.id, title: "Orçamento para Maria Fernandes" }],
    ["lead-quote", { leadId: LEAD, jobId: JOB }],
  ]);
});

test("a Party that is a client already isn't changed", async () => {
  const perform = performing({
    "lead-read": { id: LEAD, partyId: testParty().id },
    "party-read": testParty(),
    "job-create": { jobId: JOB, number: "LPD-2027-0008" },
    "lead-quote": {},
  });
  expect((await makeLeadQuotation(perform, "en", LEAD)).number).toBe("LPD-2027-0008");
  expect(perform.mock.calls.map(([name]) => name)).not.toContain("party-update");
  expect(perform).toHaveBeenCalledWith("job-create", {
    clientPartyId: testParty().id,
    title: "Quotation for Maria Fernandes",
  });
});

test("a lead without a Party can't be quoted yet", async () => {
  const perform = performing({ "lead-read": { id: LEAD, partyId: null } });
  expect(await makeLeadQuotation(perform, "en", LEAD)).toEqual({ answer: { reason: "lead-party-missing" } });
});

test("the first refusal stops it, and is its answer", async () => {
  for (const refused of ["lead-read", "party-read", "party-update", "job-create", "lead-quote"]) {
    const perform = performing({
      "lead-read": { id: LEAD, partyId: testParty().id },
      "party-read": testParty({ roles: ["supplier"] }),
      "party-update": null,
      "job-create": { jobId: JOB, number: "LPD-2027-0009" },
      "lead-quote": {},
      [refused]: { reason: "authorization" },
    });
    expect(await makeLeadQuotation(perform, "en", LEAD)).toEqual({ answer: { reason: "authorization" } });
  }
});
