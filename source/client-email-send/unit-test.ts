import { afterAll, beforeAll, expect, test } from "vitest";
import { disableCommunication } from "@sharadox/account-web-library/communication-disabled";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { createParty } from "@sharadox/party-web-library/party-create";
import { linkParty } from "@sharadox/party-web-library/party-link";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { sendClientEmail } from "@sharadox/platform-web-library/client-email-send";
import { readDocumentLink } from "@sharadox/platform-web-library/document-link-read";
import { createTestEmailSender } from "@sharadox/platform-web-library/test-email-sender";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
let server: PlatformServer;
const { sender, messages } = createTestEmailSender();
beforeAll(async () => {
  platform = await createTestPlatformFlow({ now: () => new Date("2027-01-01T10:00:00Z") });
  server = { ...platform.server, email: { sender, from: "communications@web.example.com" } };
});
afterAll(() => platform.close());

test("sends to the party's main email from the company, replies to its address, with a link that opens the thing for 60 days", async () => {
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const attachment = { filename: "Quotation.pdf", contentType: "application/pdf", content: new Uint8Array([37, 80]) };
  expect(
    await sendClientEmail(server, server.database, {
      identifier: "quotation-sent",
      partyId: job.clientPartyId,
      locale: "en",
      values: { number: "Q-1" },
      page: { path: `quotation/${job.quotationId}`, link: { type: "quotation", subjectId: job.quotationId } },
      attachments: [attachment],
    }),
  ).toBe(true);
  const message = messages.at(-1)!;
  expect(message).toMatchObject({
    from: { name: "Example Workshop", address: "communications@web.example.com" },
    to: { name: "Eva Costa", address: "eva@example.com" },
    replyTo: "contact@example.com",
    subject: "Your Quotation · Q-1",
    attachments: [attachment],
  });
  const token = /\?link=([A-Za-z0-9_-]+)/.exec(message.text!)![1]!;
  expect(message.text).toContain(`https://platform.example.com/en/quotation/${job.quotationId}?link=${token}`);
  expect(await readDocumentLink(server.database, token, new Date("2027-03-01T09:59:59Z"))).toMatchObject({
    type: "quotation",
    subjectId: job.quotationId,
  });
  expect(await readDocumentLink(server.database, token, new Date("2027-03-02T10:00:00Z"))).toBeNull();
});

test("leads to a page without a link, or to an address of its own", async () => {
  const partyId = await createParty(server.database, { name: "Rui Sá", kind: "person", emails: ["rui@example.com"] });
  await sendClientEmail(server, server.database, {
    identifier: "your-work-is-here",
    partyId,
    locale: "pt",
    values: {},
    page: { path: "work" },
  });
  expect(messages.at(-1)!.text).toContain("Ver o Seu Trabalho: https://platform.example.com/pt/work\n");
  await sendClientEmail(server, server.database, {
    identifier: "review-request",
    partyId,
    locale: "en",
    values: {},
    page: { address: "https://g.page/r/example/review" },
  });
  expect(messages.at(-1)!.text).toContain("Leave a Review: https://g.page/r/example/review");
  const { now, ...clockless } = server;
  void now;
  await sendClientEmail(clockless, server.database, {
    identifier: "lead-follow-up",
    partyId,
    locale: "en",
    values: {},
    rows: [{ label: "Request", value: "Curtains" }],
    page: { path: "work" },
  });
  expect(messages.at(-1)!.text).toContain("Request: Curtains");
});

test("sends nothing without a sender, without an email, or when the person turned an optional one off", async () => {
  const before = messages.length;
  const email = { identifier: "review-request", locale: "en", values: {}, optional: true } as const;
  const noEmail = await createParty(server.database, { name: "Sem Email", kind: "person" });
  expect(await sendClientEmail(server, server.database, { ...email, partyId: noEmail })).toBe(false);
  const linked = await createParty(server.database, { name: "Ana", kind: "person", emails: ["ana-off@example.com"] });
  expect(await sendClientEmail(platform.server, server.database, { ...email, partyId: linked })).toBe(false);
  const { accountId, contactId } = await onAccountPath(server.database, (account) =>
    createTestAccount(account, "ana-off"),
  );
  await linkParty(server.database, { partyId: linked, accountId });
  expect(await sendClientEmail(server, server.database, { ...email, partyId: linked })).toBe(true);
  await onAccountPath(server.database, (account) =>
    disableCommunication(account, { accountId, identifier: "review-request", type: "contact", contactId }),
  );
  expect(await sendClientEmail(server, server.database, { ...email, partyId: linked })).toBe(false);
  // Documents can't be turned off.
  expect(
    await sendClientEmail(server, server.database, {
      ...email,
      identifier: "job-delivered",
      optional: false,
      partyId: linked,
    }),
  ).toBe(true);
  expect(messages.length).toBe(before + 2);
});
