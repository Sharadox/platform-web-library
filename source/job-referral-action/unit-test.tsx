// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { inSection, sectionHead } from "../test-fixture/section-frame";
import { JobReferralAction } from "@sharadox/platform-web-library/job-referral-action";
import { renderJob } from "../test-fixture/job-render";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
afterEach(() => {
  cleanup();
  refresh.mockClear();
});
type Answer = { result: unknown } | { reason: string };

const open = async (has: boolean, write = true, answer: Answer = { result: null }, state = "quoted") => {
  const perform = vi.fn<(name: string, input?: unknown) => Promise<Answer>>(async () => answer);
  await renderJob(
    inSection(
      <JobReferralAction
        locale="en"
        perform={perform}
        job={Promise.resolve({ id: "job", state } as never)}
        hasCode={Promise.resolve(has)}
        mayWrite={Promise.resolve(write)}
      />,
    ),
  );
  return perform;
};

test("Set Code applies a code the client gave to the job, Remove Code takes it away, each with its notification", async () => {
  const perform = await open(false);
  fireEvent.click(screen.getByRole("button", { name: "Set Code" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Referral Code" }), { target: { value: " rui2027 " } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Apply" })));
  expect(perform).toHaveBeenCalledWith("job-referral-set", { jobId: "job", code: "RUI2027", arrival: "coupon" });
  expect(await screen.findByText("Code applied.")).toBeTruthy();
  expect(refresh).toHaveBeenCalled();
  cleanup();
  const removing = await open(true);
  expect(screen.queryByRole("button", { name: "Set Code" })).toBeNull();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Remove Code" })));
  expect(removing).toHaveBeenCalledWith("job-referral-delete", { jobId: "job" });
  expect(await screen.findByText("Code removed.")).toBeTruthy();
});

test("a refused code says why and keeps the form; nothing typed sends nothing; without the way, no buttons", async () => {
  const perform = await open(false, true, { reason: "referral-code-missing" });
  fireEvent.click(screen.getByRole("button", { name: "Set Code" }));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Apply" })));
  expect(perform).not.toHaveBeenCalled();
  fireEvent.change(screen.getByRole("textbox", { name: "Referral Code" }), { target: { value: "NOPE" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Apply" })));
  expect(await screen.findByText("There is no such code.")).toBeTruthy();
  expect(screen.getByRole("textbox", { name: "Referral Code" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("textbox", { name: "Referral Code" })).toBeNull();
  cleanup();
  await open(false, false);
  expect(screen.queryByRole("button", { name: "Set Code" })).toBeNull();
});

test("once the job is accepted its code stays: no Set Code, no Remove Code", async () => {
  await open(true, true, { result: null }, "in-progress");
  expect(screen.queryByRole("button", { name: "Remove Code" })).toBeNull();
  cleanup();
  await open(false, true, { result: null }, "accepted");
  expect(screen.queryByRole("button", { name: "Set Code" })).toBeNull();
});

test("Set Code sits in its page section's heading row", async () => {
  await open(false);
  expect(sectionHead().contains(screen.getByRole("button", { name: "Set Code" }))).toBe(true);
});
