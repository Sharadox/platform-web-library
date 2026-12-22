// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { redactPrices } from "@sharadox/platform-web-library/price-redact";
import { REPORT_SECTIONS, ReportPage } from "@sharadox/platform-web-library/report-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { PROFITS } from "@sharadox/platform-web-library/test-fixture/report-data";
import type { FixtureResults } from "@sharadox/platform-web-library/test-fixture/screen-fixture";

// The fixture draws the platform's shell, which reads the address.
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/en/report",
}));

afterEach(cleanup);

const results = {
  "job-list": vi.fn(() => ({ items: PROFITS.map((profit) => ({ id: profit.jobId })), nextCursor: null })),
  "report-profit-read": vi.fn((input: unknown) =>
    PROFITS.find((profit) => profit.jobId === (input as { jobId: string }).jobId),
  ),
};

const draw = async (screenResults: FixtureResults, denied: string[] = []) => {
  const fixture = createFixtureScreen({ results: screenResults, denied });
  const may = vi.spyOn(fixture, "may");
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ReportPage screen={fixture} currency="EUR" today="2027-01-04" />
      </ToastProvider>,
    ),
  );
  // Each profit is read once its job is listed: a moment more.
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
  return may;
};

test("the sections' keys and words, for the side menu", () => {
  expect(REPORT_SECTIONS.map((section) => section.key)).toEqual(["profit", "export"]);
  expect(REPORT_SECTIONS[0]!.label.pt).toBe("Lucro por Trabalho");
});

test("Reports: the latest jobs' profit, each read through the registry, and the exports of those jobs", async () => {
  const may = await draw(results);
  for (const title of ["Profit per Job", "Exports"]) expect(screen.getByRole("region", { name: title })).toBeTruthy();
  expect(results["job-list"]).toHaveBeenCalledWith({ limit: 25 });
  for (const { jobId } of PROFITS) expect(results["report-profit-read"]).toHaveBeenCalledWith({ jobId });
  expect(screen.getAllByRole("link", { name: "2026-0012 · Sofa" }).length).toBeGreaterThan(0);
  expect(may).toHaveBeenCalledWith("price", "read");
  expect((screen.getByRole("button", { name: "Download Profit" }) as HTMLButtonElement).disabled).toBe(false);
});

test("an account without price:read: amounts hidden as the registry hides them, no export", async () => {
  await draw(
    { ...results, "report-profit-read": (input: unknown) => redactPrices(results["report-profit-read"](input)) },
    ["price:read"],
  );
  expect(screen.getByText("Prices aren't shown to your account.")).toBeTruthy();
  expect(screen.getByText("The reports hold prices, which your account can't see.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Download/ })).toBeNull();
});

test("the profits refused: that section says so, the exports stay (without the profit)", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  await draw({ "job-list": results["job-list"] });
  expect(screen.getByText("This part couldn't be loaded. Please refresh the page.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Download Payments" })).toBeTruthy();
  expect((screen.getByRole("button", { name: "Download Profit" }) as HTMLButtonElement).disabled).toBe(true);
  vi.restoreAllMocks();
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});
