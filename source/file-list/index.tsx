"use client";
import { useState } from "react";
import type { MouseEvent } from "react";
import { newTab } from "@sharadox/web-library/navigation/new-tab";
import { FileLink } from "@sharadox/platform-web-library/file-link";
import { Button } from "@sharadox/interface-web-library/button";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { ImageViewer } from "@sharadox/platform-web-library/image-viewer";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import { localeTag } from "@sharadox/work-web-library/work-words";
import styles from "./index.module.scss";
import type { FileListProperties, PlatformFile } from "@sharadox/platform-web-library/file-list/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * A file's size the locale's way, in bytes, kilobytes or megabytes (of 1024).
 *
 * @example
 * writeByteSize(2_480_000, "pt"); // "2,4 MB"
 */
export function writeByteSize(bytes: number, locale: PlatformLocale): string {
  const [value, unit, digits] =
    bytes < 1024
      ? [bytes, "byte", 0]
      : bytes < 1024 ** 2
        ? [bytes / 1024, "kilobyte", 0]
        : [bytes / 1024 ** 2, "megabyte", 1];
  return new Intl.NumberFormat(localeTag(locale), {
    style: "unit",
    unit,
    unitDisplay: "short",
    maximumFractionDigits: digits,
  }).format(value);
}

const isImage = (file: PlatformFile) => file.contentType.startsWith("image/");

/**
 * A thing's files, one card each: a thumbnail for images (opening the `ImageViewer`, which moves among the images
 * only) or the kind of document, the name and size, Staff Only for what the client never sees, Open (a new tab), and
 * the buttons `actions` gives. An empty state when there is none. Generic: a job's, an item's or a task's files. With
 * `readAddress` (`file-read`), Open and the viewer read a fresh address when used, as a listed one lasts a minute and
 * a page may stay open longer.
 *
 * @example
 * <FileList locale="en" caption="Files and Photos" files={files} actions={(file) => <Button>Remove</Button>} />
 */
export function FileList({ locale, caption, files, actions, empty, readAddress }: FileListProperties) {
  const images = files.filter(isImage);
  const [viewed, setViewed] = useState<number | null>(null);
  // The addresses read again when an image was viewed (the listed ones last a minute).
  const [fresh, setFresh] = useState<Readonly<Record<string, string>>>({});
  const view = async (index: number | null) => {
    setViewed(index);
    const image = index === null ? undefined : images[index];
    if (!image || !readAddress) return;
    const address = await readAddress(image);
    if (address) setFresh((current) => ({ ...current, [image.id]: address }));
  };
  /** Open with `readAddress`: a tab at once (so no pop-up blocker stops it), sent to the address read now. */
  const openFresh = async (event: MouseEvent, file: PlatformFile) => {
    event.preventDefault();
    const tab = window.open("about:blank", "_blank");
    const address = (await readAddress!(file)) ?? file.address;
    if (!tab) return;
    tab.opener = null;
    tab.location.href = address;
  };
  if (files.length === 0)
    return (
      empty ?? (
        <EmptyState
          compact
          icon="image"
          title={say(JOB_WORDS.file.none, locale)}
          description={say(JOB_WORDS.file.noneText, locale)}
        />
      )
    );
  return (
    <>
      <ul aria-label={caption} className={styles.list}>
        {files.map((file) => (
          <li key={file.id} className={styles.file}>
            {isImage(file) ? (
              <button
                type="button"
                className={styles.thumbnail}
                aria-label={`${say(JOB_WORDS.file.view, locale)} ${file.name}`}
                onClick={() => void view(images.indexOf(file))}
              >
                {/* A short-lived signed address: no image optimizer may cache it. */}
                <img src={file.previewAddress ?? file.address} alt="" loading="lazy" />
              </button>
            ) : (
              <span className={styles.kind}>{say(JOB_WORDS.file.document, locale)}</span>
            )}
            <div className={styles.words}>
              <span className={styles.name}>{file.name}</span>
              <div className={styles.meta}>
                {file.byteSize !== undefined && <span>{writeByteSize(file.byteSize, locale)}</span>}
                {file.staffOnly && (
                  <StatusBadge tone="warning" icon="lock">
                    {say(JOB_WORDS.file.staffOnly, locale)}
                  </StatusBadge>
                )}
              </div>
            </div>
            <div className={styles.actions}>
              <Button
                look="secondary"
                icon="external"
                href={file.address}
                // Never prefetched: a stored file's address answers with a redirect to storage.
                link={FileLink}
                arrow={false}
                aria-label={`${say(JOB_WORDS.file.open, locale)} ${file.name}`}
                {...newTab(file.address)}
                {...(readAddress ? { onClick: (event: MouseEvent) => void openFresh(event, file) } : {})}
              >
                {say(JOB_WORDS.file.open, locale)}
              </Button>
              {actions?.(file)}
            </div>
          </li>
        ))}
      </ul>
      <ImageViewer
        locale={locale}
        images={images.map((image) => ({
          key: image.id,
          name: image.name,
          address: fresh[image.id] ?? image.address,
          ...(image.staffOnly ? { staffOnly: true } : {}),
        }))}
        index={viewed}
        onIndexChange={(index) => void view(index)}
      />
    </>
  );
}
