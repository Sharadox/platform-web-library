import { ClientJobList } from "@sharadox/platform-web-library/client-job-list";
import { testClientJobs } from "@sharadox/platform-web-library/test-fixture/client-job-fixture";

const perform = async () => ({ result: { items: [], nextCursor: null } });
const client = "0193f0a0-0000-7000-8000-0000000000a1";

/** A client's jobs in Portuguese, then a client without any. */
export default function ClientJobListFixture() {
  return (
    <>
      <ClientJobList
        locale="pt"
        clientPartyId={client}
        allowed={Promise.resolve(true)}
        jobs={Promise.resolve({ items: testClientJobs(), nextCursor: null })}
        perform={perform}
      />
      <ClientJobList
        locale="pt"
        clientPartyId={client}
        allowed={Promise.resolve(true)}
        jobs={Promise.resolve({ items: [], nextCursor: null })}
        perform={perform}
      />
    </>
  );
}
