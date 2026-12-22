import { ItemPage } from "@sharadox/platform-web-library/item-page";
import { createJobScreen, JOB, SOFA } from "../../test-fixture/job-fixture";

const screen = createJobScreen({ wait: 300 });

/** A manager's view of the sofa: a price typed by staff with a discount, four tasks waiting on each other, its label. */
export default function ItemPageFixture() {
  return (
    <ItemPage
      screen={screen}
      jobId={JOB}
      itemId={SOFA}
      currency="EUR"
      siteAddress="https://platform.luispiresdecor.com"
    />
  );
}
