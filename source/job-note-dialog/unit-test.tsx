// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { JobNoteDialog } from "@sharadox/platform-web-library/job-note-dialog";
import { renderJob } from "../test-fixture/job-render";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
afterEach(cleanup);

const open = async (answer: { result: unknown } | { reason: string }) => {
  const perform = vi.fn(async () => answer);
  const onClose = vi.fn();
  await renderJob(<JobNoteDialog locale="en" perform={perform} jobId="job" open onClose={onClose} />);
  return { perform, onClose };
};

test("an empty note saves nothing; a note saved closes the dialog and clears the text", async () => {
  const { perform, onClose } = await open({ result: null });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(perform).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Note"), { target: { value: "Blue thread." } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(perform).toHaveBeenCalledWith("job-note-add", { jobId: "job", text: "Blue thread." });
  expect((screen.getByLabelText("Note") as HTMLTextAreaElement).value).toBe("");
});

test("a refused note stays typed in the open dialog; Cancel closes it", async () => {
  const { perform, onClose } = await open({ reason: "authorization" });
  fireEvent.change(screen.getByLabelText("Note"), { target: { value: "Blue thread." } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(perform).toHaveBeenCalled());
  await waitFor(() => expect(screen.getByRole("button", { name: "Save" }).getAttribute("aria-busy")).not.toBe("true"));
  expect(onClose).not.toHaveBeenCalled();
  expect((screen.getByLabelText("Note") as HTMLTextAreaElement).value).toBe("Blue thread.");
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onClose).toHaveBeenCalled();
});
