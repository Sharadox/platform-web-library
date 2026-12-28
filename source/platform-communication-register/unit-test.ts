import { afterAll, beforeAll, expect, test } from "vitest";
import { listCommunicationSettings } from "@sharadox/account-web-library/communication-disabled";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { joinTestApplication } from "@sharadox/account-web-library/test-application";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { PLATFORM_OPTIONAL_EMAILS } from "@sharadox/platform-web-library/email-words";
import { registerPlatformCommunications } from "@sharadox/platform-web-library/platform-communication-register";
import { readPlatformApplicationId } from "@sharadox/platform-web-library/platform-application-read";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let subject: TestPlatformServer;
beforeAll(async () => {
  subject = await createTestPlatformServer();
});
afterAll(() => subject.close());

test("shows every optional email in a client's Communications settings, by Email only, once", async () => {
  const { database } = subject.server;
  await registerPlatformCommunications(database);
  await registerPlatformCommunications(database);
  const applicationId = await readPlatformApplicationId(subject.server);
  const settings = await onAccountPath(database, async (account) => {
    const { accountId } = await createTestAccount(account, "client-settings");
    await joinTestApplication(account, { accountId, applicationId });
    return listCommunicationSettings(account, { keyring: subject.server.account.keyring, accountId, applicationId });
  });
  const optional = settings.items.filter((item) =>
    (PLATFORM_OPTIONAL_EMAILS as readonly string[]).includes(item.identifier),
  );
  expect(optional.map((item) => item.identifier).sort()).toEqual([...PLATFORM_OPTIONAL_EMAILS].sort());
  for (const item of optional)
    expect(item).toMatchObject({
      required: false,
      application: null,
      contacts: [{ address: "client-settings@example.com", enabled: true }],
    });
});
