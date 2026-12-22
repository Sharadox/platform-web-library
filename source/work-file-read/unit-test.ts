import { expect, test } from "vitest";
import { readWorkFiles } from "@sharadox/platform-web-library/work-file-read";
import { createFixtureScreen } from "../test-fixture/screen-fixture";
import { WORK_APPROVALS, WORK_ITEMS, WORK_JOB } from "../test-fixture/work-fixture";

const file = (fileId: string, contentType: string, originalName: string | null) => ({
  fileId,
  contentType,
  byteSize: 2048,
  originalName,
  staffOnly: false,
  createdAt: new Date("2026-12-20T10:00:00Z"),
});

test("the job's, each piece's and each approval's files, each with an address to show it", async () => {
  const lists: unknown[] = [];
  const screen = createFixtureScreen({
    results: {
      "file-list": (input: unknown) => {
        lists.push(input);
        const { thing } = input as { thing: string };
        if (thing === "job")
          return { items: [file("f1", "image/jpeg", "window.jpg"), file("f2", "application/pdf", null)] };
        if (thing === "approval") return { items: [file("f3", "image/png", "oat.png")] };
        return { items: [] };
      },
      "file-read": (input: unknown) => ({ address: `https://bucket.invalid/${(input as { fileId: string }).fileId}` }),
    },
  });
  const groups = await readWorkFiles(screen, { jobId: WORK_JOB.id, items: WORK_ITEMS, approvals: WORK_APPROVALS });
  expect(lists).toEqual([
    { thing: "job", thingId: WORK_JOB.id },
    ...WORK_ITEMS.map((item) => ({ thing: "item", thingId: item.id })),
    { thing: "approval", thingId: WORK_APPROVALS[0]!.id },
  ]);
  expect(groups.map(({ thing, thingId, title }) => ({ thing, thingId, title }))).toEqual([
    { thing: "job", thingId: WORK_JOB.id, title: "This Job" },
    ...WORK_ITEMS.map((item) => ({ thing: "item", thingId: item.id, title: item.description })),
    { thing: "approval", thingId: WORK_APPROVALS[0]!.id, title: WORK_APPROVALS[0]!.title },
  ]);
  expect(groups[0]!.files).toEqual([
    { id: "f1", name: "window.jpg", contentType: "image/jpeg", byteSize: 2048, address: "https://bucket.invalid/f1" },
    {
      id: "f2",
      name: "Document",
      contentType: "application/pdf",
      byteSize: 2048,
      address: "https://bucket.invalid/f2",
    },
  ]);
  expect(groups.at(-1)!.files.map(({ name }) => name)).toEqual(["oat.png"]);
});

test("in Portuguese, without pieces or approvals: the job alone", async () => {
  const screen = createFixtureScreen({
    locale: "pt",
    results: {
      "file-list": { items: [file("f1", "image/heic", null)] },
      "file-read": { address: "https://bucket.invalid/f1" },
    },
  });
  const groups = await readWorkFiles(screen, { jobId: WORK_JOB.id, items: [], approvals: [] });
  expect(groups).toEqual([
    {
      thing: "job",
      thingId: WORK_JOB.id,
      title: "Este Trabalho",
      files: [
        { id: "f1", name: "Imagem", contentType: "image/heic", byteSize: 2048, address: "https://bucket.invalid/f1" },
      ],
    },
  ]);
});
