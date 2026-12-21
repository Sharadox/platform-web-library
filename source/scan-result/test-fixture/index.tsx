import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { ScanResult } from "@sharadox/platform-web-library/scan-result";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";

const { perform } = createFixtureScreen();
const NOTHING = Promise.resolve(null);
const NO_TASKS = Promise.resolve([]);
const ALLOWED = Promise.resolve(true);

/** A scanned shelf with what is on it, and a code naming nothing, each in its section as the page has it. */
export default function ScanResultFixture() {
  return (
    <>
      <PlatformSection id="location" title="A Shelf" loading="Loading…" unavailable="This part couldn't be loaded.">
        <ScanResult
          locale="en"
          perform={perform}
          words={{ "platform.warehouse.workshop": "Workshop" }}
          feed={NOTHING}
          tasks={NO_TASKS}
          mayWork={ALLOWED}
          target={Promise.resolve({
            kind: "location",
            location: {
              id: "location-f-03",
              warehouseId: "warehouse-workshop",
              warehouseIdentifier: "workshop",
              code: "F-03",
              position: 3,
              labelCode: "7K3MQXZ9",
              items: [
                {
                  stockItemId: "linen",
                  name: "Natural Belgian Linen, Heavyweight Upholstery Grade",
                  sku: "FAB-LIN-NAT-280",
                  unit: "meter",
                  quantity: 42.5,
                },
                {
                  stockItemId: "foam",
                  name: "High-Resilience Foam",
                  sku: "FOAM-HR-40",
                  unit: "square-meter",
                  quantity: 6,
                },
                {
                  stockItemId: "nails",
                  name: "Brass Upholstery Nails",
                  sku: "NAIL-BR-11",
                  unit: "piece",
                  quantity: 1200,
                },
              ],
            },
          })}
        />
      </PlatformSection>
      <PlatformSection
        id="none"
        title="A Code Naming Nothing"
        loading="Loading…"
        unavailable="This part couldn't be loaded."
      >
        <ScanResult
          locale="en"
          perform={perform}
          words={{}}
          feed={NOTHING}
          tasks={NO_TASKS}
          mayWork={ALLOWED}
          target={Promise.resolve({ kind: "none", code: "ZZZZZZZZ" })}
        />
      </PlatformSection>
    </>
  );
}
