import { platformAreas } from "@sharadox/platform-web-library/platform-area";
import { PlatformShell } from "@sharadox/platform-web-library/platform-shell";
import { ScanResultPage } from "@sharadox/platform-web-library/scan-result-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { FIXTURE_FEED, FIXTURE_TASK_TYPES } from "@sharadox/platform-web-library/test-fixture/feed-data";

const JOB = FIXTURE_FEED.feed.now[0]!.task.jobId;
const ITEM = {
  id: "item-sofa",
  jobId: JOB,
  itemType: "sofa",
  position: 1,
  description: "Three-seat sofa reupholstered in natural Belgian linen with contrast piping",
  quantity: 1,
  unit: "unit",
  unitPrice: null,
  taxRate: null,
  priceManual: false,
  canceled: false,
  pendingChange: false,
  labelCode: "7K3MQXZ9",
  discounts: [],
};
const task = (id: string, type: keyof typeof FIXTURE_TASK_TYPES, state: string, requiredTaskIds: string[]) => ({
  id,
  jobId: JOB,
  itemId: "item-sofa",
  taskTypeId: FIXTURE_TASK_TYPES[type],
  state,
  requiredTaskIds,
});
const screen = createFixtureScreen({
  words: { "platform.item_type.sofa": "Sofa" },
  results: {
    "item-label-read": ITEM,
    "feed-read": FIXTURE_FEED,
    "task-list": {
      items: [
        task("task-measuring-sofa", "measuring", "finished", []),
        task("task-cutting-sofa", "cutting", "finished", ["task-measuring-sofa"]),
        task("task-carpentry-sofa", "carpentry", "finished", ["task-measuring-sofa"]),
        task("task-upholstery", "upholstery", "started", ["task-cutting-sofa", "task-carpentry-sofa"]),
        task("task-delivery-sofa", "delivery", "blocked", ["task-upholstery"]),
      ],
      nextCursor: null,
    },
  },
});

/** A scanned sofa: its card, the person's task on it (Finish) and its tasks in order. */
export default function ScanResultPageFixture() {
  return (
    <PlatformShell locale="en" areas={platformAreas({ locale: "en", allowed: ["feed", "scan", "stock"] })}>
      <ScanResultPage screen={screen} code="7K3MQXZ9" />
    </PlatformShell>
  );
}
