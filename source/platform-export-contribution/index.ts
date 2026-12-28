import { sql, type Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { readFiles } from "@sharadox/file-web-library/file-record";
import { readAccountParty } from "@sharadox/party-web-library/account-party-read";
import { readParty } from "@sharadox/party-web-library/party-read";
import { listJobs } from "@sharadox/work-web-library/job-list";
import { listQuotations } from "@sharadox/work-web-library/quotation-list";
import { listPaymentRequests } from "@sharadox/payment-web-library/payment-request-list";
import { listPayments } from "@sharadox/payment-web-library/payment-list";
import { listInvoices } from "@sharadox/invoice-web-library/invoice-list";
import { listReferralCodes } from "@sharadox/referral-web-library/referral-code-list";
import { PLATFORM_SEARCH_PATH } from "@sharadox/platform-web-library/account-path";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import type { StoredFile } from "@sharadox/file-web-library/file-record/type";
import type { AccountExportContribution } from "@sharadox/account-web-library/account-export/type";
import type { Page, PageInput } from "@sharadox/interface-web-library/page/type";
import type { PlatformExport } from "@sharadox/platform-web-library/platform-export-contribution/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** Every item of a paged list, page after page. */
async function readAll<Item>(list: (page: PageInput) => Promise<Page<Item>>): Promise<Item[]> {
  const items: Item[] = [];
  let cursor: string | null = null;
  do {
    const page: Page<Item> = await list({ cursor });
    items.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor !== null);
  return items;
}

/** A stored file's details without its storage key, which never leaves the server. */
function withoutKey(file: StoredFile): Omit<StoredFile, "key"> {
  const details: Partial<StoredFile> = { ...file };
  delete details.key;
  return details as Omit<StoredFile, "key">;
}

/** The empty download of an account the platform knows nothing about. */
const NOTHING: PlatformExport = {
  party: null,
  jobs: [],
  quotations: [],
  paymentRequests: [],
  payments: [],
  invoices: [],
  referralCodes: [],
  files: [],
};

/**
 * The platform's part of an account's data download (GDPR articles 15 and 20), for account-web-library's
 * `exportAccount` `contributions`, under the platform's Application identifier: the client linked to the account (its
 * party), its jobs, quotations, payment requests, payments, invoices and referral codes, and the files it may read
 * (its own and its jobs', never staff-only ones; their details, never their storage keys). Nothing but `party: null`
 * for an account with no client. It reads on the platform's own path, in its own transaction, whatever path the
 * download runs on.
 *
 * @example
 * const data = await exportAccount(database, { accountId, contributions: [platformExportContribution(server)] });
 */
export function platformExportContribution(server: PlatformServer): AccountExportContribution {
  return {
    applicationIdentifier: server.configuration.application.identifier,
    read: ({ accountId, now }) =>
      inTransaction(server.database, async (database): Promise<PlatformExport> => {
        const { rows } = await sql<{ path: string }>`select current_setting('search_path') as path`.execute(database);
        await sql`select set_config('search_path', ${PLATFORM_SEARCH_PATH}, true)`.execute(database);
        const data = await readExport(server, database, accountId, now);
        await sql`select set_config('search_path', ${rows[0]!.path}, true)`.execute(database);
        return data;
      }),
  };
}

/** The account's client and everything about it, on the platform's path. */
async function readExport(
  server: PlatformServer,
  database: Kysely<PlatformDatabase>,
  accountId: string,
  now: number,
): Promise<PlatformExport> {
  const partyId = await readAccountParty(database, accountId);
  if (partyId === null) return NOTHING;
  const options = createPlatformOptions({ ...server, database, now: () => new Date(now) });
  const { currency } = server.configuration.company;
  const files = await database
    .selectFrom("file_party")
    .select("file_id")
    .where("party_id", "=", partyId)
    .union(
      database
        .selectFrom("file_job")
        .innerJoin("job", "job.id", "file_job.job_id")
        .select("file_job.file_id")
        .where("job.client_party_id", "=", partyId),
    )
    .execute();
  const staffOnly = new Set(
    (await database.selectFrom("file_staff_only").select("file_id").execute()).map((row) => row.file_id),
  );
  const readable = files.map((row) => row.file_id).filter((fileId) => !staffOnly.has(fileId));
  return {
    party: await readParty(database, partyId),
    jobs: await readAll((page) => listJobs(database, { clientPartyId: partyId, ...page }, options.work)),
    quotations: await readAll((page) => listQuotations(database, { clientPartyId: partyId, ...page }, { currency })),
    paymentRequests: await readAll((page) =>
      listPaymentRequests(database, { payerPartyId: partyId, ...page }, options.payment),
    ),
    payments: await readAll((page) => listPayments(database, { payerPartyId: partyId, ...page }, { currency })),
    invoices: await readAll((page) => listInvoices(database, { customerPartyId: partyId, ...page }, currency)),
    referralCodes: await readAll((page) =>
      listReferralCodes(database, { referrerPartyId: partyId, ...page }, options.referral),
    ),
    files: (await readFiles({ ...options.file, database }, { fileIds: readable })).map(withoutKey),
  };
}
