import { Card } from "@sharadox/interface-web-library/card";
import { TaskStrip } from "@sharadox/platform-web-library/task-strip";

/** A longer chain, as a job page's item shows it: one task after another, more than a desktop row holds. */
const CHAIN = [
  "Measuring Visit",
  "Order Materials",
  "Stripping",
  "Carpentry",
  "Cutting",
  "Sewing",
  "Upholstery",
  "Delivery and Installation",
].map((name, index) => ({
  id: `chain-${index}`,
  name,
  state: index === 0 ? ("finished" as const) : ("blocked" as const),
  requiredTaskIds: index === 0 ? [] : [`chain-${index - 1}`],
}));

/**
 * A sofa's tasks: measuring, then cutting and the frame together, then sewing, upholstery and the delivery; and, in a
 * card as wide as a job page's, a chain of eight that wraps on a desktop.
 */
export default function TaskStripFixture() {
  return (
    <>
      <Card title="Three-Seat Sofa">
        <TaskStrip
          locale="en"
          currentId="sew"
          tasks={[
            { id: "measure", name: "Measuring Visit", state: "finished", requiredTaskIds: [] },
            { id: "cut", name: "Cutting", state: "finished", requiredTaskIds: ["measure"] },
            {
              id: "frame",
              name: "Carpentry: Frame Repair and Regluing",
              state: "started",
              requiredTaskIds: ["measure"],
            },
            { id: "sew", name: "Sewing", state: "ready", requiredTaskIds: ["cut"] },
            { id: "upholster", name: "Upholstery", state: "blocked", requiredTaskIds: ["sew", "frame"] },
            { id: "deliver", name: "Delivery and Installation", state: "scheduled", requiredTaskIds: ["upholster"] },
          ]}
        />
      </Card>
      <div style={{ maxWidth: 860, marginTop: 24 }}>
        <Card title="Corner Sofa">
          <TaskStrip locale="en" tasks={CHAIN} />
        </Card>
      </div>
    </>
  );
}
