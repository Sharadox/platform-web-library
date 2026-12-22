import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { FileList } from "@sharadox/platform-web-library/file-list";

/** A picture drawn in place, so the harness needs no network. */
const picture = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="${color}"/></svg>`)}`;

/** An item's photos and documents, one hidden from the client, with Remove; and an empty list. */
export default function FileListFixture() {
  return (
    <>
      <Card title="Files and Photos">
        <FileList
          locale="en"
          caption="Files and Photos"
          files={[
            {
              id: "f1",
              name: "Chesterfield sofa before reupholstering, front and left side.jpg",
              contentType: "image/jpeg",
              byteSize: 2_480_000,
              address: picture("#8a6d4b"),
            },
            {
              id: "f2",
              name: "Fabric sample 14.png",
              contentType: "image/png",
              byteSize: 820_000,
              address: picture("#1f5f4a"),
              staffOnly: true,
            },
            {
              id: "f3",
              name: "Measurements.pdf",
              contentType: "application/pdf",
              byteSize: 64_000,
              address: "https://files.example.com/f3.pdf",
            },
          ]}
          actions={() => (
            <Button look="plain" icon="trash">
              Remove
            </Button>
          )}
        />
      </Card>
      <Card title="Nothing Yet">
        <FileList locale="en" caption="No Files" files={[]} />
      </Card>
    </>
  );
}
