import { afterAll, beforeAll, expect, test } from "vitest";
import { sql } from "kysely";
import { exportAccount } from "@sharadox/account-web-library/account-export";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { insertFile } from "@sharadox/file-web-library/file-record";
import { createMoney } from "@sharadox/money-web-library/money";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { onAccountPath, ACCOUNT_SEARCH_PATH, PLATFORM_SEARCH_PATH } from "@sharadox/platform-web-library/account-path";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { platformExportContribution } from "@sharadox/platform-web-library/platform-export-contribution";
import { preparePlatform } from "@sharadox/platform-web-library/platform-prepare";
import { PLATFORM_SEED_CLIENT_EMAIL } from "@sharadox/platform-web-library/platform-seed";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let subject: TestPlatformServer;
let accountId: string;
let partyId: string;

beforeAll(async () => {
  subject = await createTestPlatformServer();
  await preparePlatform(subject.server);
  const { database } = subject.platform;
  const platformServer = subject.server;
  accountId = (await onAccountPath(database, (account) => createTestAccount(account, "ana"))).accountId;
  ({ party_id: partyId } = await database
    .selectFrom("party_email")
    .select("party_id")
    .where("address", "=", PLATFORM_SEED_CLIENT_EMAIL)
    .executeTakeFirstOrThrow());
  await database.insertInto("party_account").values({ party_id: partyId, account_id: accountId }).execute();
  const options = createPlatformOptions(platformServer);
  await createPaymentRequest(
    database,
    { payerPartyId: partyId, dueDate: "2027-01-10", amount: createMoney(25_000, "EUR") },
    options.payment,
  );
  const [job] = await database.selectFrom("job").select("id").execute();
  for (const [name, staffOnly] of [
    ["Sofa.pdf", false],
    ["Cost.pdf", true],
  ] as const) {
    const file = await insertFile(options.file, {
      thing: "photo",
      contentType: "application/pdf",
      byteSize: 4,
      originalName: name,
    });
    await database.insertInto("file_job").values({ file_id: file.fileId, job_id: job!.id }).execute();
    if (staffOnly) await database.insertInto("file_staff_only").values({ file_id: file.fileId }).execute();
  }
  const own = await insertFile(options.file, {
    thing: "document",
    contentType: "application/pdf",
    byteSize: 4,
    originalName: "Card.pdf",
  });
  await database.insertInto("file_party").values({ file_id: own.fileId, party_id: partyId }).execute();
});
afterAll(() => subject.close());

test("gives the account's client data: the party, its jobs, quotations, payments, invoices, codes and the files it may read", async () => {
  const contribution = platformExportContribution(subject.server);
  expect(contribution.applicationIdentifier).toBe("example-platform");
  const data = (await contribution.read({ accountId, now: Date.now() })) as Record<string, unknown[]> & {
    party: { id: string; name: string };
  };
  expect(data.party).toMatchObject({ id: partyId, name: "Ana Silva" });
  expect(data.jobs).toEqual([expect.objectContaining({ title: "Living Room Curtains" })]);
  expect(data.quotations).toEqual([]);
  expect(data.paymentRequests).toEqual([expect.objectContaining({ amount: createMoney(25_000, "EUR") })]);
  expect(data.payments).toEqual([]);
  expect(data.invoices).toEqual([]);
  expect(data.referralCodes).toEqual([]);
  expect(data.files!.map((file) => (file as { originalName: string }).originalName).sort()).toEqual([
    "Card.pdf",
    "Sofa.pdf",
  ]);
  expect(JSON.stringify(data)).not.toContain("development/platform/");
});

test("an account with no client gets nothing but says so", async () => {
  const other = await onAccountPath(subject.platform.database, (account) => createTestAccount(account, "eva"));
  const read = await platformExportContribution(subject.server).read({
    accountId: other.accountId,
    now: Date.now(),
  });
  expect(read).toEqual({
    party: null,
    jobs: [],
    quotations: [],
    paymentRequests: [],
    payments: [],
    invoices: [],
    referralCodes: [],
    files: [],
  });
});

test("goes into the account's download, whatever the path the download runs on", async () => {
  await sql`select set_config('search_path', ${ACCOUNT_SEARCH_PATH}, false)`.execute(subject.platform.database);
  const download = await exportAccount(subject.platform.database as never, {
    keyring: subject.server.account.keyring,
    accountId,
    contributions: [platformExportContribution(subject.server)],
  });
  await sql`select set_config('search_path', ${PLATFORM_SEARCH_PATH}, false)`.execute(subject.platform.database);
  expect(download!.contributions).toEqual([
    {
      applicationIdentifier: "example-platform",
      data: expect.objectContaining({ party: expect.objectContaining({ id: partyId }) }),
    },
  ]);
});
