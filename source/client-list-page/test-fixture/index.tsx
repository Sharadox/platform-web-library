import { ClientListPage } from "@sharadox/platform-web-library/client-list-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { testParties } from "@sharadox/platform-web-library/test-fixture/party-fixture";

/** The Clients area for a manager: every list, with a search. */
export default function ClientListPageFixture() {
  const screen = createFixtureScreen({
    results: {
      "party-list": (input: unknown) => ({
        items: testParties((input as { role: "client" }).role),
        nextCursor: null,
      }),
    },
  });
  return <ClientListPage screen={screen} search="algarve" />;
}
