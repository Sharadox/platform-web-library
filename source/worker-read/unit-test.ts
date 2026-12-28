import { afterAll, beforeAll, expect, test } from "vitest";
import { sql } from "kysely";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { createAbsence } from "@sharadox/schedule-web-library/absence-create";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readPlatformWorkers } from "@sharadox/platform-web-library/worker-read";
import { createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow();
});
afterAll(() => test_.close());

test("reads every account with a platform Role, its Roles and its absences", async () => {
  const { database } = test_.server;
  expect(await readPlatformWorkers(database)).toEqual([]);
  const account = (identifier: string) =>
    onAccountPath(database, (accounts) => createTestAccount(accounts, identifier));
  const { accountId: rita } = await account("rita");
  const { accountId: joao } = await account("joao");
  const give = (accountId: string, role: string) =>
    sql`insert into account.account_role (account_id, role_id) values (${accountId}, ${test_.roleIds[role]!})`.execute(
      database,
    );
  await give(rita, "workshop");
  await give(rita, "installer");
  await give(joao, "workshop");
  await createAbsence(database, { accountId: rita, startsOn: "2027-02-01", endsOn: "2027-02-05" });
  const workers = await readPlatformWorkers(database);
  expect(workers.find((worker) => worker.accountId === rita)).toEqual({
    accountId: rita,
    roleIds: expect.arrayContaining([test_.roleIds.workshop, test_.roleIds.installer]),
    absences: [{ startsOn: "2027-02-01", endsOn: "2027-02-05" }],
  });
  expect(workers.find((worker) => worker.accountId === joao)).toEqual({
    accountId: joao,
    roleIds: [test_.roleIds.workshop],
    absences: [],
  });
});
