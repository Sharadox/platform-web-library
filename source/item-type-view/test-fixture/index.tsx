import { ItemTypeView } from "@sharadox/platform-web-library/item-type-view";
import {
  CONFIGURATION_FIXTURE_WORDS,
  testWorkConfiguration,
} from "@sharadox/platform-web-library/test-fixture/configuration-fixture";

/** Read-only, a price hidden (null): what an account without `configuration:write` and `price:read` sees. */
export default function ItemTypeViewFixture() {
  const configuration = testWorkConfiguration();
  (configuration.itemTypes[1] as { basePrice: unknown }).basePrice = null;
  return (
    <ItemTypeView
      locale="en"
      words={CONFIGURATION_FIXTURE_WORDS}
      currency="EUR"
      configuration={Promise.resolve(configuration)}
      writable={Promise.resolve(false)}
      perform={async () => ({ result: null })}
    />
  );
}
