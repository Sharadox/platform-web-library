import { afterAll, beforeAll, expect, test } from "vitest";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { createTestApplication } from "@sharadox/account-web-library/test-application";
import { findOrCreateRole } from "@sharadox/account-web-library/role";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { writeRoleLinks } from "@sharadox/platform-web-library/role-link-write";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
let ids: Record<string, string>;
const links = () =>
  platform.database
    .selectFrom("role_link")
    .select(["identifier", "role_id", "last_updated_at"])
    .orderBy("identifier")
    .execute();
const retired = () => platform.database.selectFrom("configuration_retired").select(["table_name", "row_id"]).execute();

beforeAll(async () => {
  platform = await createTestPlatform();
  ids = await onAccountPath(platform.database, async (database) => {
    const owner = await createTestAccount(database, "owner");
    const applicationId = await createTestApplication(database, owner.accountId, "example-platform");
    return {
      workshop: await findOrCreateRole(database, { applicationId, identifier: "workshop" }),
      sales: await findOrCreateRole(database, { applicationId, identifier: "sales" }),
    };
  });
});
afterAll(() => platform.close());

test("links each declared Role identifier to its Role; again, it changes nothing", async () => {
  await writeRoleLinks(platform.database, ids);
  await writeRoleLinks(platform.database, ids);
  expect(await links()).toEqual([
    { identifier: "sales", role_id: ids.sales, last_updated_at: null },
    { identifier: "workshop", role_id: ids.workshop, last_updated_at: null },
  ]);
});

test("keeps a Role left out linked but retired, until it is declared again", async () => {
  await writeRoleLinks(platform.database, { workshop: ids.workshop! });
  const sales = await platform.database
    .selectFrom("role_link")
    .select("id")
    .where("identifier", "=", "sales")
    .executeTakeFirstOrThrow();
  expect(await retired()).toEqual([{ table_name: "role_link", row_id: sales.id }]);
  await writeRoleLinks(platform.database, ids);
  expect(await retired()).toEqual([]);
});

test("links an identifier again when its Role was made anew", async () => {
  // A Role's identifier is unique across every Application: the old Role renamed, a new one made with its name.
  const sales = await onAccountPath(platform.database, async (database) => {
    const { application_id: applicationId } = await database
      .updateTable("role")
      .set({ identifier: "sales-old" })
      .where("id", "=", ids.sales!)
      .returning("application_id")
      .executeTakeFirstOrThrow();
    return findOrCreateRole(database, { applicationId, identifier: "sales" });
  });
  await writeRoleLinks(platform.database, { ...ids, sales });
  expect((await links()).map((link) => [link.identifier, link.role_id])).toEqual([
    ["sales", sales],
    ["workshop", ids.workshop],
  ]);
});
