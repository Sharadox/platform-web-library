"use client";
import { Button } from "@sharadox/interface-web-library/button";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { KeyboardEvent } from "react";
import type { ImageViewerProperties } from "@sharadox/platform-web-library/image-viewer/type";

/**
 * Images one at a time in a dialog in the middle of the screen: the image as large as fits, its name as the
 * dialog's title, where it is ("2 of 5"), Staff Only when hidden from the client, and Previous and Next (also the
 * arrow keys) going round. The parent keeps which image is open (`index`, null when closed).
 *
 * @example
 * const [index, setIndex] = useState<number | null>(null);
 * <ImageViewer locale="en" images={photos} index={index} onIndexChange={setIndex} />
 */
export function ImageViewer({ locale, images, index, onIndexChange }: ImageViewerProperties) {
  const shown = index === null ? undefined : images[index];
  const move = (by: number) => onIndexChange((index! + by + images.length) % images.length);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") move(1);
    else if (event.key === "ArrowLeft") move(-1);
  };
  return (
    <Dialog
      open={shown !== undefined}
      onClose={() => onIndexChange(null)}
      title={shown?.name ?? ""}
      closeLabel={say(JOB_WORDS.file.close, locale)}
    >
      {shown && (
        <div className={styles.viewer} onKeyDown={onKeyDown}>
          {/* A short-lived signed address, already the size it was uploaded at: no image optimizer may cache it. */}
          <img className={styles.image} src={shown.address} alt={shown.name} />
          <div className={styles.bar}>
            {images.length > 1 && (
              <Button look="secondary" icon="chevron-left" onClick={() => move(-1)}>
                {say(JOB_WORDS.file.previous, locale)}
              </Button>
            )}
            <span className={styles.place}>
              {index! + 1} {say(JOB_WORDS.file.of, locale)} {images.length}
            </span>
            {shown.staffOnly && (
              <StatusBadge tone="warning" icon="lock">
                {say(JOB_WORDS.file.staffOnly, locale)}
              </StatusBadge>
            )}
            {images.length > 1 && (
              <Button look="secondary" icon="chevron-right" onClick={() => move(1)}>
                {say(JOB_WORDS.file.next, locale)}
              </Button>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
