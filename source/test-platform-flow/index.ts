import { sql } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { createTestApplication } from "@sharadox/account-web-library/test-application";
import { createMemoryFileStorage } from "@sharadox/file-web-library/memory-file-storage";
import { createMemoryInvoicingProvider } from "@sharadox/invoice-web-library/memory-provider";
import { createParty } from "@sharadox/party-web-library/party-create";
import { writeWorkConfiguration } from "@sharadox/work-web-library/work-configuration-write";
import { createTestQuotationJob } from "@sharadox/work-web-library/test-quotation-job";
import { addTestQuotation } from "@sharadox/work-web-library/test-job-fixture";
import { createJobTasks } from "@sharadox/work-web-library/job-task-create";
import { createReferralCode } from "@sharadox/referral-web-library/referral-code-create";
import type { ReferralValue } from "@sharadox/referral-web-library/referral/type";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { writeWorkTypes } from "@sharadox/platform-web-library/work-type-configuration-write";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformMessage } from "@sharadox/platform-web-library/platform-message/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type {
  TestAcceptedJob,
  TestFlowItem,
  TestPlatformFlow,
  TestPlatformFlowInput,
} from "@sharadox/platform-web-library/test-platform-flow/type";

/**
 * A platform for the flow's tests: `createTestPlatform` with the configuration's Application (owned by an account),
 * its Roles (in the account system and `role_link`), its work configuration and work types written, a server on memory providers,
 * and its flow, keeping every message it sends.
 *
 * @example
 * const test = await createTestPlatformFlow();
 * const job = await createTestAcceptedJob(test, [{ itemType: "curtain", quantity: 2, unitAmount: 10_000 }]);
 * await test.close();
 */
export async function createTestPlatformFlow({
  configuration = EXAMPLE_PLATFORM_CONFIGURATION,
  now,
  flow: input = {},
}: TestPlatformFlowInput = {}): Promise<TestPlatformFlow> {
  const platform = await createTestPlatform();
  const { database } = platform;
  const { accountId: ownerAccountId } = await onAccountPath(database, (account) => createTestAccount(account, "owner"));
  const applicationId = await onAccountPath(database, (account) =>
    createTestApplication(account, ownerAccountId, configuration.application.identifier),
  );
  const roleIds: Record<string, string> = {};
  for (const { identifier } of configuration.roles) {
    const { rows } = await sql<{ id: string }>`
      insert into account.role (application_id, identifier) values (${applicationId}, ${identifier}) returning id
    `.execute(database);
    roleIds[identifier] = rows[0]!.id;
    await database.insertInto("role_link").values({ role_id: rows[0]!.id, identifier }).execute();
  }
  const { taxRates, taskTypes, itemTypes, jobTasks, company } = configuration;
  await writeWorkConfiguration(
    database,
    { taxRates, defaultTaxRate: company.defaultTaxRate, taskTypes, itemTypes, jobTasks },
    { roleIds },
  );
  await writeWorkTypes(database, configuration.workTypes ?? []);
  const server: PlatformServer = {
    database,
    account: platform.server,
    configuration,
    files: { fileStorage: createMemoryFileStorage(), branch: "development" },
    invoicingProvider: createMemoryInvoicingProvider(),
    siteAddress: "https://platform.example.com",
    ...(now ? { now } : {}),
  };
  const messages: PlatformMessage[] = [];
  const flow = createPlatformFlow(server, {
    ...input,
    roleIds,
    send: async (message, transaction) => {
      messages.push(message);
      await input.send?.(message, transaction);
    },
  });
  return { platform, server, flow, ownerAccountId, roleIds, messages, close: () => platform.close() };
}

/**
 * A job of a new client with items of the configuration's item types, its quotation sent and accepted and its tasks
 * made (`createJobTasks`), written directly; the flow isn't told (a test calls `onAccepted` itself).
 *
 * @example
 * const job = await createTestAcceptedJob(test, [{ itemType: "curtain", quantity: 2, unitAmount: 10_000 }]);
 */
export async function createTestAcceptedJob(
  { server: { database } }: TestPlatformFlow,
  items: readonly TestFlowItem[],
): Promise<TestAcceptedJob> {
  const clientPartyId = await createParty(database, { name: "Eva Costa", kind: "person", emails: ["eva@example.com"] });
  const itemTypes = await database.selectFrom("item_type").select(["id", "identifier"]).execute();
  const itemTypeId = (identifier: string) => itemTypes.find((itemType) => itemType.identifier === identifier)!.id;
  const { jobId, itemIds } = await createTestQuotationJob(database, {
    clientPartyId,
    items: items.map(({ itemType, quantity, unitAmount }) => ({
      description: itemType,
      quantity,
      unitAmount,
      itemTypeId: itemTypeId(itemType),
    })),
  });
  const quotationId = await addTestQuotation(database, jobId, ["sent", "accepted"]);
  const taskIds = await createJobTasks(database, jobId);
  return { jobId, quotationId, clientPartyId, itemIds, taskIds };
}

/**
 * Refers a job: a new referrer's code (`ANA2027` unless told) earning `earning` (5% unless told), set on the job by
 * staff (`job_referral` with `job_referral_manual`). Answers the code's id and its referrer.
 *
 * @example
 * const { referralCodeId } = await createTestReferral(test, job.jobId);
 */
export async function createTestReferral(
  { server: { database }, flow }: TestPlatformFlow,
  jobId: string,
  { code = "ANA2027", earning = { basisPoints: 500 } }: { code?: string; earning?: ReferralValue } = {},
): Promise<{ referralCodeId: string; referrerPartyId: string }> {
  const referrerPartyId = await createParty(database, { name: "Ana Reis", kind: "person" });
  const { id: referralCodeId } = await createReferralCode(
    database,
    { referrerPartyId, code, earning },
    flow.options.referral,
  );
  await inTransaction(database, async (transaction) => {
    const { id } = await transaction
      .insertInto("job_referral")
      .values({ job_id: jobId, referral_code_id: referralCodeId })
      .returning("id")
      .executeTakeFirstOrThrow();
    await transaction.insertInto("job_referral_manual").values({ job_referral_id: id }).execute();
  });
  return { referralCodeId, referrerPartyId };
}

/**
 * A new client's address (party-web-library's `address` row), for appointments and warehouses in tests.
 *
 * @example
 * const addressId = await createTestAddress(test);
 */
export async function createTestAddress({ server: { database } }: TestPlatformFlow): Promise<string> {
  const partyId = await createParty(database, {
    name: "Rui Lopes",
    kind: "person",
    addresses: [{ line1: "Rua Nova 2", postalCode: "8135-100", locality: "Almancil", countryCode: "PT" }],
  });
  const { address_id } = await database
    .selectFrom("party_address")
    .select("address_id")
    .where("party_id", "=", partyId)
    .executeTakeFirstOrThrow();
  return address_id;
}

/**
 * `createTestAcceptedJob`, then (after `prepare`, a referral for example) the flow's `onAccepted` in a transaction,
 * as accepting the quotation runs it; the test's flow unless told.
 *
 * @example
 * const job = await acceptTestJob(test, [{ itemType: "curtain", quantity: 2, unitAmount: 10_000 }]);
 */
export async function acceptTestJob(
  test: TestPlatformFlow,
  items: readonly TestFlowItem[],
  { prepare, flow = test.flow }: { prepare?: (job: TestAcceptedJob) => Promise<unknown>; flow?: PlatformFlow } = {},
): Promise<TestAcceptedJob> {
  const job = await createTestAcceptedJob(test, items);
  await prepare?.(job);
  await inTransaction(test.server.database, (transaction) =>
    flow.hooks.onAccepted!(transaction as never, {
      quotationId: job.quotationId,
      jobId: job.jobId,
      taskIds: job.taskIds,
    }),
  );
  return job;
}
