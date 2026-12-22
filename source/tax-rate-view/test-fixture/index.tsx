import { TaxRateView } from "@sharadox/platform-web-library/tax-rate-view";
import { testWorkConfiguration } from "@sharadox/platform-web-library/test-fixture/configuration-fixture";

/** Tax rates in Portuguese, with Add Tax Rate. */
export default function TaxRateViewFixture() {
  return (
    <TaxRateView
      locale="pt"
      words={{ "platform.tax_rate.standard-23": "Normal", "platform.tax_rate.reduced-6": "Reduzida" }}
      configuration={Promise.resolve(testWorkConfiguration())}
      writable={Promise.resolve(true)}
      perform={async () => ({ result: null })}
    />
  );
}
