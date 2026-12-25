// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { inSection, sectionHead } from "../test-fixture/section-frame";
import { WorkFileSection } from "@sharadox/platform-web-library/work-file-section";
import { renderJob } from "../test-fixture/job-render";
import type { WorkFileGroup } from "@sharadox/platform-web-library/work-file-section/type";
import type { PlatformScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer/type";

afterEach(cleanup);

const GROUPS: WorkFileGroup[] = [
  {
    thing: "job",
    thingId: "job-1",
    title: "This Job",
    files: [
      { id: "f1", name: "window.jpg", contentType: "image/jpeg", byteSize: 2048, address: "https://bucket.invalid/f1" },
    ],
  },
  { thing: "item", thingId: "item-1", title: "Three-Seater Sofa", files: [] },
  { thing: "approval", thingId: "approval-1", title: "Linen: Sand or Oat", files: [] },
];
const address = { url: "https://bucket.invalid/upload", method: "PUT", headers: {} };

/** The site's action as the operations answer: an upload started, completed, and its read address. */
const answering = (refusal?: { at: string; reason: string }) =>
  vi.fn(async (name: string, input?: unknown): Promise<PlatformScreenAnswer> => {
    if (refusal?.at === name) return { reason: refusal.reason };
    if (name === "file-upload-create") return { result: { uploadId: "u1", address, expiresAt: new Date(0) } };
    if (name === "file-upload-complete")
      return {
        result: {
          fileId: "f9",
          contentType: "image/jpeg",
          byteSize: 3,
          originalName: "sofa.jpg",
          staffOnly: false,
          createdAt: new Date(0),
        },
      };
    if (name === "file-read")
      return { result: { address: `https://bucket.invalid/${(input as { fileId: string }).fileId}` } };
    return { reason: "unexpected" };
  });

const open = async (perform = answering(), groups: readonly WorkFileGroup[] = GROUPS) => {
  const send = vi.fn(async () => true);
  await renderJob(
    inSection(<WorkFileSection locale="en" perform={perform} groups={Promise.resolve(groups)} send={send} />),
  );
  return { perform, send };
};
const choose = (name = "sofa.jpg", type = "image/jpeg") =>
  act(async () =>
    fireEvent.change(screen.getByLabelText("Choose Files", { selector: "input" }), {
      target: { files: [new File(["abc"], name, { type })] },
    }),
  );

test("the files of the job, its pieces and approvals that have some, with no way to remove or hide them", async () => {
  await open();
  const job = screen.getByRole("list", { name: "This Job" });
  expect(within(job).getByText("window.jpg")).toBeTruthy();
  expect(screen.queryByRole("list", { name: "Three-Seater Sofa" })).toBeNull();
  expect(screen.queryByRole("button", { name: /Remove|Staff Only|Delete|Hide/ })).toBeNull();
});

test("Add Files comes before any form; the form asks what the files are for", async () => {
  await open();
  expect(screen.queryByRole("group", { name: "Add Files" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Add Files" }));
  expect(screen.getByRole("group", { name: "Add Files" })).toBeTruthy();
  expect(screen.getByRole("combobox", { name: "For" })).toBeTruthy();
  // Photos and PDFs for the job; a piece takes photos only.
  const input = () => screen.getByLabelText("Choose Files", { selector: "input" }) as HTMLInputElement;
  expect(input().accept).toContain("application/pdf");
  expect(input().accept).not.toContain("svg");
  fireEvent.click(screen.getByRole("combobox", { name: "For" }));
  fireEvent.click(screen.getByRole("option", { name: "Three-Seater Sofa" }));
  expect(input().accept).not.toContain("application/pdf");
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("group", { name: "Add Files" })).toBeNull();
});

test("an upload goes straight to the storage, is announced, and shows at once in its group", async () => {
  const { perform, send } = await open();
  fireEvent.click(screen.getByRole("button", { name: "Add Files" }));
  fireEvent.click(screen.getByRole("combobox", { name: "For" }));
  fireEvent.click(screen.getByRole("option", { name: "Three-Seater Sofa" }));
  await choose();
  expect(perform).toHaveBeenCalledWith("file-upload-create", {
    thing: "item",
    thingId: "item-1",
    fileName: "sofa.jpg",
    contentType: "image/jpeg",
    byteSize: 3,
  });
  expect(send).toHaveBeenCalledWith(address, expect.any(File), expect.anything());
  expect(perform).toHaveBeenCalledWith("file-upload-complete", { uploadId: "u1", thing: "item", thingId: "item-1" });
  expect(perform).toHaveBeenCalledWith("file-read", { fileId: "f9" });
  expect(await screen.findByText("Uploaded.")).toBeTruthy();
  expect(within(screen.getByRole("list", { name: "Three-Seater Sofa" })).getByText("sofa.jpg")).toBeTruthy();
});

test.each([
  ["file-upload-create", "upload-size", "Too large: photos up to 25 MB, PDFs up to 20 MB."],
  ["file-upload-create", "upload-type", "Only photos (JPEG, PNG, HEIC, WebP, AVIF, GIF) and PDFs."],
  ["file-upload-create", "file-limit", "This already has 50 files, the most it can have."],
  ["file-upload-complete", "upload-dimensions", "Too large: photos up to 12,000 pixels a side."],
  ["file-upload-complete", "upload-mismatch", "This file isn't what its name says. Check it and try again."],
  ["file-upload-complete", "upload-unsafe", "This file can't be accepted. Try another one."],
  ["file-upload-create", "scope", "Something went wrong. Try again."],
])("a refusal at %s (%s) is explained, and nothing is added", async (at, reason, words) => {
  await open(answering({ at, reason }));
  fireEvent.click(screen.getByRole("button", { name: "Add Files" }));
  await choose();
  expect(await screen.findByText(words)).toBeTruthy();
  expect(within(screen.getByRole("list", { name: "This Job" })).queryByText("sofa.jpg")).toBeNull();
});

test("a stored file whose address can't be read yet shows once the page is read again", async () => {
  await open(answering({ at: "file-read", reason: "file-missing" }));
  fireEvent.click(screen.getByRole("button", { name: "Add Files" }));
  await choose();
  expect(await screen.findByText("Uploaded.")).toBeTruthy();
  expect(within(screen.getByRole("list", { name: "This Job" })).queryByText("sofa.jpg")).toBeNull();
});

test("in Portuguese, and an empty job says so", async () => {
  const perform = answering();
  await renderJob(
    <WorkFileSection
      locale="pt"
      perform={perform}
      groups={Promise.resolve([{ thing: "job", thingId: "job-1", title: "Este Trabalho", files: [] }])}
    />,
  );
  expect(screen.getByText("Sem Ficheiros")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Adicionar Ficheiros" }));
  expect(
    screen.getByText("Largue aqui fotografias ou PDFs, ou escolha-os. Fotografias até 25 MB, PDFs até 20 MB."),
  ).toBeTruthy();
});

test("viewing a photo reads its address again, as a listed one lasts a minute; one it can't read keeps the listed", async () => {
  const { perform } = await open();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "View window.jpg" })));
  expect(perform).toHaveBeenCalledWith("file-read", { fileId: "f1" });
  expect(screen.getByRole("img", { name: "window.jpg" }).getAttribute("src")).toBe("https://bucket.invalid/f1");
  cleanup();
  await open(answering({ at: "file-read", reason: "file-missing" }));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "View window.jpg" })));
  expect(screen.getByRole("img", { name: "window.jpg" }).getAttribute("src")).toBe("https://bucket.invalid/f1");
});

test("Add File sits in its page section's heading row, before the files", async () => {
  await open();
  expect(sectionHead().contains(screen.getByRole("button", { name: /^Add/ }))).toBe(true);
});
