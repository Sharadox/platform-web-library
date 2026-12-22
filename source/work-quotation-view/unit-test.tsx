// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { WorkQuotationView } from "@sharadox/platform-web-library/work-quotation-view";
import { WORK_QUOTATION } from "../test-fixture/work-fixture";
import type { Quotation } from "@sharadox/work-web-library/quotation-read/type";

afterEach(cleanup);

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

test("without its own terms nor the site's, the terms link goes nowhere", async () => {
  await act(async () =>
    render(
      <WorkQuotationView
        locale="en"
        perform={async () => ({ result: null })}
        quotation={Promise.resolve({ ...WORK_QUOTATION, terms: null })}
      />,
    ),
  );
  expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toContain("#");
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
  const reason = screen.getAllByRole("textbox").at(-1)!;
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
