// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { JobAddressDialog } from "@sharadox/platform-web-library/job-address-dialog";
import { renderJob } from "../test-fixture/job-render";
import { JOB_DETAIL, PARTIES, ANA } from "../test-fixture/job-fixture";
import type { Job } from "@sharadox/work-web-library/job-select/type";
import type { JobClient } from "@sharadox/platform-web-library/job-summary/type";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
afterEach(() => {
  cleanup();
  refresh.mockClear();
});
const JOB = { ...(JOB_DETAIL as unknown as Job), addressId: null };
const OTHER = {
  id: "01a2a0c0-0000-7000-8000-0000000000aa",
  line1: "Avenida do Mar, 3",
  postalCode: "8125-401",
  locality: "Quarteira",
  countryCode: "PT",
};
const CLIENT = { ...(PARTIES[ANA] as JobClient), addresses: [...(PARTIES[ANA] as JobClient).addresses, OTHER] };

const open = (answer: { result: unknown } | { reason: string }) => {
  const perform = vi.fn(async () => answer);
  const onClose = vi.fn();
  const done = renderJob(
    <JobAddressDialog locale="en" perform={perform} job={JOB} client={CLIENT} open onClose={onClose} />,
  );
  return { perform, onClose, done };
};
const choose = () => {
  const dialog = screen.getByRole("dialog", { name: "Change Address" });
  fireEvent.click(within(dialog).getByRole("combobox", { name: "Address" }));
  fireEvent.click(screen.getByRole("option", { name: "Avenida do Mar, 3, 8125-401 Quarteira" }));
  fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
};

test("an address chosen is saved, Saved said, the dialog closed and the page read again", async () => {
  const { perform, onClose, done } = open({ result: null });
  await done;
  choose();
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(perform).toHaveBeenCalledWith("job-update", { jobId: JOB.id, addressId: OTHER.id });
  expect(refresh).toHaveBeenCalled();
  expect(screen.getByText("Saved.")).toBeTruthy();
});

test("a refusal shows in words and keeps the dialog open; Cancel closes it", async () => {
  const { onClose, done } = open({ reason: "authorization" });
  await done;
  choose();
  expect((await screen.findByRole("alert")).textContent).not.toBe("");
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onClose).toHaveBeenCalled();
});

test("a client without addresses: Another Address to type, nothing chosen saves nothing", async () => {
  const onClose = vi.fn();
  const perform = vi.fn(async () => ({ result: null }));
  await renderJob(
    <JobAddressDialog
      locale="en"
      perform={perform}
      job={{ ...JOB, addressId: "gone" }}
      client={{ ...CLIENT, addresses: [] }}
      open
      onClose={onClose}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(perform).not.toHaveBeenCalled();
});
