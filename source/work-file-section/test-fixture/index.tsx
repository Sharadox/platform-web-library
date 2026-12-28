import { WorkFileSection } from "@sharadox/platform-web-library/work-file-section";

/** A picture drawn in place, so the harness needs no network. */
const picture = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="${color}"/></svg>`)}`;

/** Maria's living room job: her photo of the room and plan, the sofa's photo, and Add Files. */
export default function WorkFileSectionFixture() {
  return (
    <WorkFileSection
      locale="en"
      perform={async () => ({ reason: "fixture" })}
      groups={Promise.resolve([
        {
          thing: "job",
          thingId: "job-1",
          title: "This Job",
          files: [
            {
              id: "f1",
              name: "Living room, the wall for the curtains.jpg",
              contentType: "image/jpeg",
              byteSize: 3_120_000,
              address: picture("#8a6d4b"),
            },
            {
              id: "f2",
              name: "Floor plan.pdf",
              contentType: "application/pdf",
              byteSize: 412_000,
              address: "https://files.example.com/f2.pdf",
            },
          ],
        },
        {
          thing: "item",
          thingId: "item-1",
          title: "Three-Seater Sofa, Reupholstered in Sand Linen With Piped Cushions",
          files: [
            {
              id: "f3",
              name: "Sofa today.heic",
              contentType: "image/jpeg",
              byteSize: 2_480_000,
              address: picture("#1f5f4a"),
            },
          ],
        },
        { thing: "item", thingId: "item-2", title: "Linen Curtains, Pinch Pleat", files: [] },
        { thing: "approval", thingId: "approval-1", title: "Linen Fabric for the Scatter Cushions", files: [] },
      ])}
    />
  );
}
