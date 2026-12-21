import { Button } from "@sharadox/interface-web-library/button";
import { storageLocationPath } from "@sharadox/platform-web-library/storage-location-path";
import { TaskCard } from "@sharadox/platform-web-library/task-card";

/** A started task with everything, a blocked one waiting for the supplier, and a client's view of one. */
export default function TaskCardFixture() {
  return (
    <>
      <TaskCard
        locale="en"
        id="upholstery"
        name="Upholstery"
        state="started"
        job={{ number: "LPD-2027-0012", href: "/en/job/job-1" }}
        client="Hotel Quinta do Lago Residences, Lda."
        item="Three-seat sofa reupholstered in natural Belgian linen with contrast piping"
        photo={
          <svg viewBox="0 0 72 72" role="img" aria-label="The sofa">
            <rect width="72" height="72" fill="#d9cbb3" />
            <rect x="10" y="30" width="52" height="22" rx="6" fill="#8a6f4e" />
          </svg>
        }
        deadline="2027-01-15"
        urgent
        priority={2}
        materials={[
          {
            name: "Natural Belgian Linen, Heavyweight",
            quantity: "14.5 m",
            state: "arrived",
            warehouse: "Workshop",
            code: "F-03",
            href: storageLocationPath("en", "7K3MQXZ9"),
          },
        ]}
        actions={
          <>
            <Button>Finish</Button>
            <Button look="secondary">Log Time</Button>
          </>
        }
      />
      <TaskCard
        locale="en"
        id="sewing"
        name="Sewing"
        state="blocked"
        job={{ number: "LPD-2027-0013" }}
        client="Maria Fernandes"
        item="Pair of lined curtains for the living room"
        blockers={[{ kind: "material", subject: "Velvet, Emerald", expectedOn: "2027-01-20" }]}
        materials={[{ name: "Velvet, Emerald", quantity: "6 m", state: "pending", expectedOn: "2027-01-20" }]}
      />
      <TaskCard
        locale="en"
        id="installation"
        name="Installation"
        state="blocked"
        audience="client"
        item="Pair of lined curtains for the living room"
        blockers={[{ kind: "approval" }, { kind: "payment" }]}
      />
    </>
  );
}
