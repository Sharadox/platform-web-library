import { ClientAccountView } from "@sharadox/platform-web-library/client-account-view";
import { testParty } from "@sharadox/platform-web-library/test-fixture/party-fixture";

const perform = async () => ({ result: null });

/** Not linked (with Link an Account), then linked (with Unlink). */
export default function ClientAccountViewFixture() {
  return (
    <>
      <ClientAccountView
        locale="en"
        party={Promise.resolve(testParty())}
        writable={Promise.resolve(true)}
        perform={perform}
      />
      <ClientAccountView
        locale="en"
        party={Promise.resolve(testParty({ accountId: "0193f0a0-0000-7000-8000-0000000000d1" }))}
        writable={Promise.resolve(true)}
        perform={perform}
      />
    </>
  );
}
