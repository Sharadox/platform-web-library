import { ImageViewer } from "@sharadox/platform-web-library/image-viewer";

/** A picture drawn in place, so the harness needs no network. */
const picture = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="${color}"/></svg>`)}`;

/** The viewer open on the second of three photos, one hidden from the client. */
export default function ImageViewerFixture() {
  return (
    <ImageViewer
      locale="en"
      images={[
        { key: "a", name: "Before.jpg", address: picture("#8a6d4b") },
        { key: "b", name: "Fabric sample 14, emerald green velvet.png", address: picture("#1f5f4a"), staffOnly: true },
        { key: "c", name: "After.jpg", address: picture("#3b3b3b") },
      ]}
      index={1}
      onIndexChange={() => {}}
    />
  );
}
