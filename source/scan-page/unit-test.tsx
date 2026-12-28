// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/en/scan" }));
vi.mock("@sharadox/qr-code-web-library/qr-code-scanner", () => ({ QrCodeScanner: () => <p>The camera</p> }));

const { SCAN_SECTIONS, ScanPage } = await import("@sharadox/platform-web-library/scan-page");

afterEach(cleanup);

test("the scanner's page: what to scan, and the camera with its typed code", () => {
  render(<ScanPage screen={createFixtureScreen()} />);
  const section = screen.getByRole("region", { name: "Scan a Code" });
  expect(section.id).toBe("scan");
  expect(section.textContent).toContain("Scan an item's label to see its tasks");
  expect(section.textContent).toContain("The camera");
  expect(SCAN_SECTIONS.map(({ key, label }) => [key, label.pt])).toEqual([["scan", "Ler um Código"]]);
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});
