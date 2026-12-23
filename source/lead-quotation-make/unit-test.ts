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
  expect(await makeLeadQuotation(perform, "pt", LEAD)).toEqual({ answer: null, jobId: JOB });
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
  expect((await makeLeadQuotation(perform, "en", LEAD)).jobId).toBe(JOB);
  expect(perform.mock.calls.map(([name]) => name)).not.toContain("party-update");
  expect(perform).toHaveBeenCalledWith("job-create", {
    clientPartyId: testParty().id,
    title: "Quotation for Maria Fernandes",
  });
});

const BOOKING = "Nome: Ana Silva\nEmail: Ana.Silva@example.com\nPedidos: Sofás\n\nPlease call me.";

test("a booking's lead without a Party: the client with its Email is found and linked, then quoted", async () => {
  const party = testParty({ id: "0193f0a0-0000-7000-8000-000000000301", name: "Ana Silva" });
  const perform = performing({
    "lead-read": { id: LEAD, partyId: null, messageText: BOOKING },
    "party-list": {
      items: [
        { id: "0193f0a0-0000-7000-8000-000000000398", email: null },
        { id: "0193f0a0-0000-7000-8000-000000000399", email: "ana@example.com" },
        { id: party.id, email: "ana.silva@example.com" },
      ],
      nextCursor: null,
    },
    "lead-update": null,
    "party-read": party,
    "job-create": { jobId: JOB, number: "LPD-2027-0010" },
    "lead-quote": {},
  });
  const choose = vi.fn();
  expect(await makeLeadQuotation(perform, "en", LEAD, choose)).toEqual({ answer: null, jobId: JOB });
  expect(choose).not.toHaveBeenCalled();
  expect(perform).toHaveBeenCalledWith("party-list", { search: "Ana.Silva@example.com" });
  expect(perform).toHaveBeenCalledWith("lead-update", { leadId: LEAD, partyId: party.id });
  expect(perform).toHaveBeenCalledWith("job-create", { clientPartyId: party.id, title: "Quotation for Ana Silva" });
});

test("no client with its Email: the person chooses one or makes one from the lead's name and Email", async () => {
  const party = testParty({ id: "0193f0a0-0000-7000-8000-000000000302", name: "Ana Silva" });
  const perform = performing({
    "lead-read": { id: LEAD, partyId: null, messageText: BOOKING },
    "party-list": { items: [], nextCursor: null },
    "lead-update": null,
    "party-read": party,
    "job-create": { jobId: JOB, number: "LPD-2027-0011" },
    "lead-quote": {},
  });
  const choose = vi.fn(async () => party.id);
  expect(await makeLeadQuotation(perform, "en", LEAD, choose)).toEqual({ answer: null, jobId: JOB });
  expect(choose).toHaveBeenCalledWith({ name: "Ana Silva", email: "Ana.Silva@example.com", telephone: null });
  expect(perform).toHaveBeenCalledWith("lead-update", { leadId: LEAD, partyId: party.id });
});

test("a lead without a Party nor a choice can't be quoted yet; one without an Email asks at once", async () => {
  const lead = { "lead-read": { id: LEAD, partyId: null, messageText: "Call about curtains." } };
  const perform = performing(lead);
  expect(await makeLeadQuotation(perform, "en", LEAD)).toEqual({ answer: { reason: "lead-party-missing" } });
  const choose = vi.fn(async () => null);
  expect(await makeLeadQuotation(perform, "en", LEAD, choose)).toEqual({ answer: { reason: "lead-party-missing" } });
  expect(choose).toHaveBeenCalledWith({ name: null, email: null, telephone: null });
  expect(perform.mock.calls.map(([name]) => name)).not.toContain("party-list");
});

test("the client's search or the lead's link refused stops it", async () => {
  for (const refused of ["party-list", "lead-update"]) {
    const perform = performing({
      "lead-read": { id: LEAD, partyId: null, messageText: BOOKING },
      "party-list": { items: [], nextCursor: null },
      "lead-update": null,
      [refused]: { reason: "authorization" },
    });
    const answer = await makeLeadQuotation(perform, "en", LEAD, async () => testParty().id);
    expect(answer).toEqual({ answer: { reason: "authorization" } });
  }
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
