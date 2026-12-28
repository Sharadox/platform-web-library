import { ClientDetailView } from "@sharadox/platform-web-library/client-detail-view";
import { testParty } from "@sharadox/platform-web-library/test-fixture/party-fixture";

/** A company's details in Portuguese. */
export default function ClientDetailViewFixture() {
  return (
    <ClientDetailView
      locale="pt"
      party={Promise.resolve(
        testParty({ name: "Tecidos e Passamanarias do Algarve, Lda.", kind: "company", roles: ["supplier", "client"] }),
      )}
      perform={async () => ({ result: null })}
    />
  );
}
