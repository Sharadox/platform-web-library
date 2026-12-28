import { afterAll, beforeAll, expect, test } from "vitest";
import { createLead } from "@sharadox/lead-web-library/lead-create";
import { addLeadFollowUp } from "@sharadox/lead-web-library/lead-follow-up-add";
import { createParty } from "@sharadox/party-web-library/party-create";
import { readPartyEmail } from "@sharadox/platform-web-library/party-email-read";
import { createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow();
});
afterAll(() => platform.close());

test("tells a client their work is here, and follows up a lead, leading to the company's site", async () => {
  const { server } = platform;
  const { database } = server;
  const partyId = await createParty(database, {
    name: "Rui Sá",
    kind: "person",
    emails: ["rui@example.com"],
    language: "en",
  });
  expect(
    await readPartyEmail(server, database, {
      identifier: "your-work-is-here",
      audience: "client",
      subjectId: partyId,
      jobId: null,
    }),
  ).toEqual({ identifier: "your-work-is-here", partyId, locale: "en", values: {}, page: { path: "work" } });
  const lead = await createLead(database, { source: "contact-form", messageText: "Cortinados.", partyId });
  const followUp = await addLeadFollowUp(database, {
    leadId: lead.id,
    dueAt: new Date("2027-01-08T10:00:00Z"),
    noteText: "Ligar.",
  });
  expect(
    await readPartyEmail(server, database, {
      identifier: "lead-follow-up",
      audience: "client",
      subjectId: followUp.id,
      jobId: null,
    }),
  ).toEqual({
    identifier: "lead-follow-up",
    partyId,
    locale: "en",
    values: {},
    page: { address: "https://example.com" },
    optional: true,
  });
  const linked = {
    ...server,
    configuration: {
      ...server.configuration,
      documents: { ...server.configuration.documents, website: "https://example.org" },
    },
  };
  expect(
    await readPartyEmail(linked, database, {
      identifier: "lead-follow-up",
      audience: "client",
      subjectId: followUp.id,
      jobId: null,
    }),
  ).toMatchObject({ page: { address: "https://example.org" } });
  const anonymous = await createLead(database, { source: "manual", messageText: "Por telefone." });
  const anonymousFollowUp = await addLeadFollowUp(database, {
    leadId: anonymous.id,
    dueAt: new Date("2027-01-08T10:00:00Z"),
    noteText: "Ligar.",
  });
  expect(
    await readPartyEmail(server, database, {
      identifier: "lead-follow-up",
      audience: "client",
      subjectId: anonymousFollowUp.id,
      jobId: null,
    }),
  ).toBeNull();
});
