"use client";
import { Suspense, use, useState } from "react";
import { SectionAction } from "@sharadox/interface-web-library/section";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { Select } from "@sharadox/interface-web-library/select";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { FileDrop } from "@sharadox/file-web-library/file-drop";
import { FileList } from "@sharadox/platform-web-library/file-list";
import { isRefusal } from "@sharadox/platform-web-library/platform-screen-answer";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import styles from "./index.module.scss";
import type { StoredFile } from "@sharadox/file-web-library/file-record/type";
import type { UploadCompleted } from "@sharadox/file-web-library/upload-complete/type";
import type { UploadCreated } from "@sharadox/file-web-library/upload-create/type";
import type { UploadAddress } from "@sharadox/file-web-library/file-storage/type";
import type { PlatformFile } from "@sharadox/platform-web-library/file-list/type";
import type { WorkFileGroup, WorkFileSectionProperties } from "@sharadox/platform-web-library/work-file-section/type";

/** Photos: what a browser shows and iPhones' HEIC, never SVG. */
const PHOTOS = "image/jpeg,image/png,image/heic,image/heif,image/webp,image/avif,image/gif";
/** A piece takes photos; the job and an approval, PDFs too. */
const acceptOf = (group: WorkFileGroup) => (group.thing === "item" ? PHOTOS : `${PHOTOS},application/pdf`);
const WORDS = WORK_AREA_WORDS.file;
const REFUSALS = WORDS.refusal;

/** A refusal's reason as the words know it: the platform's `upload-size` is `size`; `file-limit` stays. */
const reasonOf = (reason: string) => reason.replace(/^upload-/, "");

/** The section once its files are in. */
function LoadedFiles({ locale, perform, groups, send }: WorkFileSectionProperties) {
  const given = use(groups);
  const [added, setAdded] = useState<Record<string, PlatformFile[]>>({});
  const [adding, setAdding] = useState(false);
  const [chosen, setChosen] = useState(`${given[0]!.thing}:${given[0]!.thingId}`);
  const target = given.find((group) => `${group.thing}:${group.thingId}` === chosen)!;
  const where = { thing: target.thing, thingId: target.thingId };

  const createUpload = async (announcement: {
    declaredType: string;
    fileName: string;
    byteSize: number;
  }): Promise<UploadCreated> => {
    const answer = await perform("file-upload-create", {
      ...where,
      fileName: announcement.fileName,
      contentType: announcement.declaredType,
      byteSize: announcement.byteSize,
    });
    if (isRefusal(answer)) return { created: false, reason: answer.reason as never };
    const { uploadId, address, expiresAt } = answer.result as {
      uploadId: string;
      address: UploadAddress;
      expiresAt: Date;
    };
    return { created: true, uploadId, address, expiresAt };
  };
  const completeUpload = async (uploadId: string): Promise<UploadCompleted> => {
    const answer = await perform("file-upload-complete", { uploadId, ...where });
    if (isRefusal(answer)) return { completed: false, reason: answer.reason as never };
    // Only what the operation answers: the file's id, type, size and name (FileDrop hands it back untouched).
    return { completed: true, file: answer.result as StoredFile };
  };
  // Open and the viewer read the address again when used: a listed one lasts a minute.
  const readAddress = async ({ id }: { id: string }) => {
    const answer = await perform("file-read", { fileId: id });
    return isRefusal(answer) ? null : (answer.result as { address: string }).address;
  };
  // A stored file shows at once in its group, with an address to show it; one whose address can't be read yet shows
  // when the page is read again.
  const show = async (file: StoredFile, key: string) => {
    const answer = await perform("file-read", { fileId: file.fileId });
    if (isRefusal(answer)) return;
    const shown: PlatformFile = {
      id: file.fileId,
      name: file.originalName!,
      contentType: file.contentType,
      byteSize: file.byteSize,
      address: (answer.result as { address: string }).address,
    };
    setAdded((current) => ({ ...current, [key]: [...(current[key] ?? []), shown] }));
  };

  return (
    <div className={styles.section}>
      <SectionAction>
        {!adding && (
          <Button look="secondary" icon="plus" onClick={() => setAdding(true)}>
            {say(WORDS.add, locale)}
          </Button>
        )}
      </SectionAction>
      {adding && (
        <Card>
          <div className={styles.form}>
            <Select
              label={say(WORDS.for, locale)}
              options={given.map((group) => ({ value: `${group.thing}:${group.thingId}`, label: group.title }))}
              value={chosen}
              onChange={setChosen}
            />
            <FileDrop
              accept={acceptOf(target)}
              multiple
              words={{
                title: say(WORDS.add, locale),
                hint: say(target.thing === "item" ? WORDS.photoHint : WORDS.hint, locale),
                choose: say(WORDS.choose, locale),
                done: say(WORDS.done, locale),
                failed: say(WORDS.failed, locale),
                explain: (reason) => {
                  const known = reasonOf(reason);
                  return say(
                    Object.hasOwn(REFUSALS, known) ? REFUSALS[known as keyof typeof REFUSALS] : WORDS.failed,
                    locale,
                  );
                },
              }}
              createUpload={createUpload}
              completeUpload={completeUpload}
              onUploaded={(file) => void show(file, chosen)}
              {...(send ? { send } : {})}
            />
            <div className={styles.buttons}>
              <Button look="secondary" onClick={() => setAdding(false)}>
                {say(WORDS.close, locale)}
              </Button>
            </div>
          </div>
        </Card>
      )}
      {given.map((group, index) => {
        const key = `${group.thing}:${group.thingId}`;
        const files = [...group.files, ...(added[key] ?? [])];
        // The job's files always show (an empty state when none); a piece's or an approval's only when it has some.
        if (index > 0 && files.length === 0) return null;
        return (
          <div key={key} className={styles.group}>
            {given.length > 1 && <h3 className={styles.title}>{group.title}</h3>}
            <FileList locale={locale} caption={group.title} files={files} readAddress={readAddress} />
          </div>
        );
      })}
    </div>
  );
}

/**
 * A client's Files section on their job's page: the job's photos and documents, then each piece's and each
 * approval's that has some (`FileList`: thumbnails opening the viewer, Open), and Add Files, which opens the form only
 * when pressed: what the files are for (the job, a piece or an approval) and file-web-library's `FileDrop`, which
 * sends each file straight to the storage (`file-upload-create`, the bytes, `file-upload-complete`, all through the
 * site's action with the client's `own-work` Access) with its progress, and a notification for each result, a
 * refusal explained (too large, not a photo or PDF, 50 files already…). A stored file shows in its group at once.
 * A piece takes photos; the job and approvals PDFs too; never SVG. Clients can't remove or hide files here.
 *
 * @example
 * <WorkFileSection locale="pt" perform={screen.perform} groups={readWorkFiles(screen, { jobId, items, approvals })} />
 */
export function WorkFileSection(properties: WorkFileSectionProperties) {
  return (
    <Suspense
      fallback={
        <Card>
          <Skeleton label={say(PLATFORM_WORDS.common.loading, properties.locale)} shape="card" />
        </Card>
      }
    >
      <LoadedFiles {...properties} />
    </Suspense>
  );
}
