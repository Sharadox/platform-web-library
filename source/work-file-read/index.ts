import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import type { PlatformFile } from "@sharadox/platform-web-library/file-list/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { WorkFileOwners } from "@sharadox/platform-web-library/work-file-read/type";
import type { WorkFileGroup, WorkFileThing } from "@sharadox/platform-web-library/work-file-section/type";

/** A file as `file-list` answers it. */
interface ListedFile {
  fileId: string;
  contentType: string;
  byteSize: number;
  originalName: string | null;
}

/**
 * The files of a client's job as its Files section shows them: the job's own first ("This Job"), then each piece's and
 * each approval's, each file with a short-lived address to show it (`file-read`); a file without its name is called
 * an image or a document. Through the screen's reads, so the client sees only what `own-work` lets them (never what
 * staff keep from them).
 *
 * @example
 * const groups = readWorkFiles(screen, { jobId, items, approvals });
 */
export async function readWorkFiles(
  screen: Pick<PlatformScreen, "locale" | "read">,
  { jobId, items, approvals }: WorkFileOwners,
): Promise<WorkFileGroup[]> {
  const { locale } = screen;
  const owners: { thing: WorkFileThing; thingId: string; title: string }[] = [
    { thing: "job", thingId: jobId, title: say(WORK_AREA_WORDS.file.job, locale) },
    ...items.map((item) => ({ thing: "item" as const, thingId: item.id, title: item.description })),
    ...approvals.map((approval) => ({ thing: "approval" as const, thingId: approval.id, title: approval.title })),
  ];
  return readWorkFileGroups(screen, owners);
}

/**
 * Some things' files as the client's Files sections show them (`readWorkFiles` reads a job's): each thing's group with
 * its files and a short-lived address for each (`file-list`, `file-read`, as `own-work` lets the client).
 *
 * @example
 * const groups = readWorkFileGroups(screen, [{ thing: "approval", thingId: approval.id, title: approval.title }]);
 */
export async function readWorkFileGroups(
  screen: Pick<PlatformScreen, "locale" | "read">,
  owners: readonly { thing: WorkFileThing; thingId: string; title: string }[],
): Promise<WorkFileGroup[]> {
  const { locale } = screen;
  return Promise.all(
    owners.map(async (owner) => {
      const { items: listed } = await screen.read<{ items: ListedFile[] }>("file-list", {
        thing: owner.thing,
        thingId: owner.thingId,
      });
      const files = await Promise.all(
        listed.map(async (file): Promise<PlatformFile> => {
          const { address } = await screen.read<{ address: string }>("file-read", { fileId: file.fileId });
          const unnamed = file.contentType.startsWith("image/") ? JOB_WORDS.file.image : JOB_WORDS.file.document;
          return {
            id: file.fileId,
            name: file.originalName ?? say(unnamed, locale),
            contentType: file.contentType,
            byteSize: file.byteSize,
            address,
          };
        }),
      );
      return { ...owner, files };
    }),
  );
}
