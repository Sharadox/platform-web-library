// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { WorkQuotationView } from "@sharadox/platform-web-library/work-quotation-view";
import { WORK_QUOTATION } from "../test-fixture/work-fixture";
import type { Quotation } from "@sharadox/work-web-library/quotation-read/type";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
afterEach(() => {
  cleanup();
  push.mockClear();
  refresh.mockClear();
});

const draw = async (quotation: Quotation, perform = vi.fn(async () => ({ result: null }))) => {
  await act(async () =>
    render(
      <WorkQuotationView locale="en" perform={perform} quotation={Promise.resolve(quotation)} termsHref="/en/terms" />,
    ),
  );
  return perform;
};

test("the lines and totals, the PDF and the terms of its own", async () => {
  await draw(WORK_QUOTATION);
  expect(screen.getByText(WORK_QUOTATION.lines[0]!.description, { exact: false })).toBeTruthy();
  const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
  expect(hrefs).toContain(`/file/${WORK_QUOTATION.file!.fileId}.pdf`);
  expect(hrefs).toContain(`/file/${WORK_QUOTATION.terms!.fileId}.pdf`);
});

test("without its own terms nor the site's, no terms link (never one to nowhere)", async () => {
  await act(async () =>
    render(
      <WorkQuotationView
        locale="en"
        perform={async () => ({ result: null })}
        quotation={Promise.resolve({ ...WORK_QUOTATION, terms: null })}
      />,
    ),
  );
  expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).not.toContain("#");
  expect(screen.queryByRole("link", { name: "Terms and Conditions" })).toBeNull();
});

test("without its own terms or PDF, the site's terms and no download", async () => {
  await draw({ ...WORK_QUOTATION, file: null, terms: null });
  const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
  expect(hrefs).toContain("/en/terms");
  expect(hrefs.some((href) => href?.startsWith("/file/"))).toBe(false);
});

test("accepting sends the typed name and the early start choice; declining its reason", async () => {
  const perform = await draw(WORK_QUOTATION);
  const accept = screen.getByRole("button", { name: /Accept/ });
  const name = screen.getAllByRole("textbox")[0]!;
  await act(async () => fireEvent.change(name, { target: { value: "Maria Fernandes" } }));
  for (const box of screen.getAllByRole("checkbox")) await act(async () => fireEvent.click(box));
  await act(async () => fireEvent.click(accept));
  expect(perform).toHaveBeenCalledWith("quotation-accept", {
    quotationId: WORK_QUOTATION.id,
    typedName: "Maria Fernandes",
    earlyStart: true,
  });
});

test("declining sends the reason given, or none", async () => {
  const perform = await draw(WORK_QUOTATION);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Decline" })));
  const coupon = screen.queryByRole("textbox", { name: "Referral Code" });
  const reason = screen
    .getAllByRole("textbox")
    .filter((box) => box !== coupon)
    .at(-1)!;
  await act(async () => fireEvent.change(reason, { target: { value: "Too dear for now." } }));
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Decline" }).at(-1)!));
  expect(perform).toHaveBeenCalledWith("quotation-decline", {
    quotationId: WORK_QUOTATION.id,
    reasonText: "Too dear for now.",
  });
});

test("declining without a reason sends none", async () => {
  const perform = await draw(WORK_QUOTATION);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Decline" })));
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Decline" }).at(-1)!));
  expect(perform).toHaveBeenCalledWith("quotation-decline", { quotationId: WORK_QUOTATION.id });
});

/** Types the name, ticks the terms and presses Accept, inside the notifications. */
const accept = async (perform: (name: string, input?: unknown) => Promise<never>) => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <WorkQuotationView locale="en" perform={perform} quotation={Promise.resolve(WORK_QUOTATION)} />
      </ToastProvider>,
    ),
  );
  await act(async () => fireEvent.change(screen.getAllByRole("textbox")[0]!, { target: { value: "Maria" } }));
  await act(async () => fireEvent.click(screen.getAllByRole("checkbox")[0]!));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: /Accept/ })));
};

test("accepting says so in a notification", async () => {
  await accept(vi.fn(async () => ({ result: null }) as never));
  expect(screen.getByRole("status").textContent).toContain("Quotation accepted. Thank you.");
});

test("a refused acceptance shows the refusal's own words, the platform's too", async () => {
  await accept(vi.fn(async () => ({ reason: "quotation-incomplete" }) as never));
  expect(screen.getByRole("alert").textContent).toContain("This quotation can't be accepted online yet");
  cleanup();
  await accept(vi.fn(async () => ({ reason: "authentication" }) as never));
  expect(screen.getByRole("alert").textContent).toContain("Please confirm it's you first, then try again.");
});

test("a sent quotation takes a coupon: applied to the job, then its new version opens; a refused one says why", async () => {
  const perform = vi.fn(async (name: string, input?: unknown) =>
    (input as { code: string }).code === "NOPE"
      ? { reason: "referral-code-missing" }
      : (input as { code: string }).code === "MINE"
        ? { reason: "scope" }
        : {
            result: {
              referralCodeId: "code",
              code: "RUI2027",
              arrival: "coupon",
              discount: { basisPoints: 500 },
              quotationId: "new-version",
            },
          },
  );
  await draw({ ...WORK_QUOTATION, state: "sent" }, perform as never);
  fireEvent.change(screen.getByRole("textbox", { name: "Referral Code" }), { target: { value: "NOPE" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Apply" })));
  expect(push).not.toHaveBeenCalled();
  expect(screen.getByText("There is no such code.")).toBeTruthy();
  fireEvent.change(screen.getByRole("textbox", { name: "Referral Code" }), { target: { value: "MINE" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Apply" })));
  expect(screen.getByText("This isn't yours to change.")).toBeTruthy();
  fireEvent.change(screen.getByRole("textbox", { name: "Referral Code" }), { target: { value: "rui2027" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Apply" })));
  expect(perform).toHaveBeenLastCalledWith("job-referral-set", {
    jobId: WORK_QUOTATION.jobId,
    code: "RUI2027",
    arrival: "coupon",
  });
  expect(push).toHaveBeenCalledWith("/en/quotation/new-version");
  cleanup();
  // No new version (nothing to send again): the page is read again in place.
  const same = vi.fn(async () => ({
    result: {
      referralCodeId: "code",
      code: "RUI2027",
      arrival: "coupon",
      discount: { basisPoints: 0 },
      quotationId: null,
    },
  }));
  await draw({ ...WORK_QUOTATION, state: "sent" }, same as never);
  fireEvent.change(screen.getByRole("textbox", { name: "Referral Code" }), { target: { value: "RUI2027" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Apply" })));
  expect(refresh).toHaveBeenCalled();
  cleanup();
  // Accepted (or any but sent): no coupon.
  await draw({ ...WORK_QUOTATION, state: "accepted" });
  expect(screen.queryByRole("textbox", { name: "Referral Code" })).toBeNull();
});
