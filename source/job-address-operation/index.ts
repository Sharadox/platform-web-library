import type { Kysely } from "kysely";
import { z } from "zod";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { normalizeAddress } from "@sharadox/party-web-library/address-normalize";
import { readParty } from "@sharadox/party-web-library/party-read";
import { updateParty } from "@sharadox/party-web-library/party-update";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import { updateJob } from "@sharadox/work-web-library/job-update";
import type { PartyAddress } from "@sharadox/party-web-library/party/type";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

type Database = Kysely<PlatformDatabase>;

const text = (maximum: number) => z.string().max(maximum);
const address = z.object({
  line1: text(200),
  line2: text(200).optional(),
  postalCode: text(20),
  locality: text(100),
  countryCode: text(4),
});

/** The address typed, added to the job's client (its others kept, each with its row) and set as the job's. */
async function addJobAddress(
  database: Database,
  { jobId, address: typed }: { jobId: string; address: z.infer<typeof address> },
) {
  return inTransaction(database, async (transaction) => {
    const job = await transaction
      .selectFrom("job")
      .select("client_party_id")
      .where("id", "=", jobId)
      .executeTakeFirst();
    if (!job) throw new WorkRefusal("job-missing", { jobId });
    const parties = transaction as unknown as Kysely<PartyDatabase>;
    const wanted = normalizeAddress(typed);
    const same = (one: PartyAddress) =>
      one.line1 === wanted.line1 &&
      one.line2 === wanted.line2 &&
      one.postalCode === wanted.postalCode &&
      one.locality === wanted.locality &&
      one.countryCode === wanted.countryCode;
    const { addresses } = (await readParty(parties, job.client_party_id))!;
    let addressId = addresses.find(same)?.id;
    if (addressId === undefined) {
      // Each kept as it reads, so it keeps its row (its id is the party library's to keep).
      const kept = addresses.map(({ line1, line2, postalCode, locality, countryCode, billing }) => ({
        line1,
        ...(line2 ? { line2 } : {}),
        postalCode,
        locality,
        countryCode,
        billing,
      }));
      await updateParty(parties, { partyId: job.client_party_id, addresses: [...kept, wanted] });
      ({ id: addressId } = (await readParty(parties, job.client_party_id))!.addresses.find(same)!);
    }
    await updateJob(transaction as never, { jobId, addressId });
    return { addressId };
  });
}

/**
 * The platform's operation that gives a job an address typed by hand (`job-address-add`): it joins the job's
 * client's addresses (the client's others stay, each keeping its row; one that reads the same as one the client has
 * is that one) and becomes the job's, so visits go there. Picking one of the client's addresses is work-web-library's
 * `job-update` with its `addressId`. Refusals: `job-missing`, party-web-library's `address-invalid`, and
 * `job-update`'s (`job-canceled`, `job-closed`).
 *
 * Each is `{ name, way, description, input, output, run }`, as the domain libraries' operations, for the registry.
 *
 * @example
 * const operations = createJobAddressOperations();
 * const { addressId } = await operations["job-address-add"].run(database, { jobId, address });
 */
export function createJobAddressOperations() {
  return {
    "job-address-add": {
      name: "job-address-add",
      way: "write" as const,
      description:
        "Gives a job an address typed by hand: it joins the job's client's addresses (the others stay; one that reads the same as one the client has is that one) and becomes the job's, where its visits go. To use one of the client's addresses, `job-update` with its `addressId`. Refusals: job-missing, address-invalid, job-canceled, job-closed.",
      input: z.object({ jobId: z.uuid(), address }),
      output: z.object({ addressId: z.uuid() }),
      run: (database: Database, input: { jobId: string; address: z.infer<typeof address> }) =>
        addJobAddress(database, input),
    },
  };
}
