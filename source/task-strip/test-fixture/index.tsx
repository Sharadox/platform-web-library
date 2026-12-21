import { Card } from "@sharadox/interface-web-library/card";
import { TaskStrip } from "@sharadox/platform-web-library/task-strip";

/** A sofa's tasks: measuring, then cutting and the frame together, then sewing, upholstery and the delivery. */
export default function TaskStripFixture() {
  return (
    <Card title="Three-Seat Sofa">
      <TaskStrip
        locale="en"
        currentId="sew"
        tasks={[
          { id: "measure", name: "Measuring Visit", state: "finished", requiredTaskIds: [] },
          { id: "cut", name: "Cutting", state: "finished", requiredTaskIds: ["measure"] },
          { id: "frame", name: "Carpentry: Frame Repair and Regluing", state: "started", requiredTaskIds: ["measure"] },
          { id: "sew", name: "Sewing", state: "ready", requiredTaskIds: ["cut"] },
          { id: "upholster", name: "Upholstery", state: "blocked", requiredTaskIds: ["sew", "frame"] },
          { id: "deliver", name: "Delivery and Installation", state: "scheduled", requiredTaskIds: ["upholster"] },
        ]}
      />
    </Card>
  );
}
