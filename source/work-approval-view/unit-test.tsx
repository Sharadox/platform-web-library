// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { WorkApprovalView } from "@sharadox/platform-web-library/work-approval-view";
import { WORK_APPROVAL } from "../test-fixture/work-fixture";

afterEach(cleanup);

const draw = async () => {
  const perform = vi.fn(async () => ({ result: null }));
  await act(async () =>
    render(
      <WorkApprovalView
        locale="en"
        perform={perform}
        approvals={Promise.resolve([{ approval: WORK_APPROVAL, changeOrder: null }])}
      />,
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
