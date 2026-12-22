import { PartyListView } from "@sharadox/platform-web-library/party-list-view";
import { testParties } from "@sharadox/platform-web-library/test-fixture/party-fixture";

const perform = async () => ({ result: { items: [], nextCursor: null } });

/** Suppliers in Portuguese, an empty list, and one the account may not read. */
export default function PartyListViewFixture() {
  return (
    <>
      <PartyListView
        locale="pt"
        role="supplier"
        caption="Fornecedores"
        allowed={Promise.resolve(true)}
        parties={Promise.resolve({ items: testParties("supplier"), nextCursor: null })}
        perform={perform}
      />
      <PartyListView
        locale="pt"
        role="client"
        caption="Clientes"
        allowed={Promise.resolve(true)}
        parties={Promise.resolve({ items: [], nextCursor: null })}
        perform={perform}
      />
      <PartyListView
        locale="pt"
        role="referrer"
        caption="Referenciadores"
        allowed={Promise.resolve(false)}
        parties={Promise.resolve({ items: [], nextCursor: null })}
        perform={perform}
      />
    </>
  );
}
