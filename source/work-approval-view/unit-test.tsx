// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { WorkApprovalView } from "@sharadox/platform-web-library/work-approval-view";
import { WORK_APPROVAL } from "../test-fixture/work-fixture";

afterEach(cleanup);

const draw = async (perform = vi.fn(async (): Promise<object> => ({ result: null }))) => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <WorkApprovalView
          locale="en"
          perform={perform as never}
          approvals={Promise.resolve([{ approval: WORK_APPROVAL, changeOrder: null }])}
        />
      </ToastProvider>,
    ),
  );
  return perform;
};

test("Approve sends the approval; its description shows", async () => {
  const perform = await draw();
  expect(screen.getByText(/two linens/)).toBeTruthy();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Approve" })));
  expect(perform).toHaveBeenCalledWith("approval-approve", { approvalId: WORK_APPROVAL.id });
});

test("Reject asks why and sends the comment", async () => {
  const perform = await draw();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Reject" })));
  await act(async () =>
    fireEvent.change(screen.getAllByRole("textbox").at(-1)!, { target: { value: "Neither, a darker one please." } }),
  );
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Reject" }).at(-1)!));
  expect(perform).toHaveBeenCalledWith("approval-reject", {
    approvalId: WORK_APPROVAL.id,
    comment: "Neither, a darker one please.",
  });
});

test("approving says so in a notification; a refusal in the platform's words", async () => {
  await draw();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Approve" })));
  expect(screen.getByRole("status").textContent).toContain("Approved.");
  cleanup();
  await draw(vi.fn(async () => ({ reason: "authentication" })));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Approve" })));
  expect(screen.getByRole("alert").textContent).toContain("Please confirm it's you first, then try again.");
});
