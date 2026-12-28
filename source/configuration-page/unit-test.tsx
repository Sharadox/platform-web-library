// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ConfigurationPage } from "@sharadox/platform-web-library/configuration-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import {
  CONFIGURATION_FIXTURE_WORDS,
  testWorkConfiguration,
} from "@sharadox/platform-web-library/test-fixture/configuration-fixture";
import { WAREHOUSES } from "@sharadox/platform-web-library/test-fixture/stock-fixture";
import { testStaff, testTeams, testWorkTypes } from "@sharadox/platform-web-library/test-fixture/staff-fixture";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

afterEach(cleanup);

const staff = testStaff();
const results = {
  "configuration-read": vi.fn(() => testWorkConfiguration()),
  "warehouse-list": vi.fn(() => ({ items: WAREHOUSES, nextCursor: null })),
  "staff-list": vi.fn(() => ({
    items: staff.map(({ id, name, accountId, createdAt }) => ({ id, name, accountId, createdAt })),
    nextCursor: null,
  })),
  "staff-read": vi.fn((input: unknown) =>
    staff.find(({ id }) => id === (input as { staffMemberId: string }).staffMemberId),
  ),
  "team-list": vi.fn(() => ({ items: testTeams(), nextCursor: null })),
  "work-type-list": vi.fn(() => ({ items: testWorkTypes(), nextCursor: null })),
};

const draw = (denied: string[] = []) =>
  act(async () => {
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ConfigurationPage
          screen={createFixtureScreen({ results, words: CONFIGURATION_FIXTURE_WORDS, denied })}
          currency="EUR"
          timeZone="Europe/Lisbon"
          now={new Date("2027-01-05T10:00:00Z")}
        />
      </ToastProvider>,
    );
  });

test("the eight sections, the work's configuration read once, each staff member with its costs", async () => {
  await draw();
  for (const name of [
    "Item Types and Base Prices",
    "Task Types and Roles",
    "Task Templates",
    "Payment Schedule",
    "Warehouses",
    "Tax Rates",
    "Terms Versions",
    "Staff",
  ])
    expect(screen.getByRole("region", { name })).toBeTruthy();
  expect(results["configuration-read"]).toHaveBeenCalledTimes(1);
  expect(results["staff-read"]).toHaveBeenCalledTimes(staff.length);
  expect(screen.getByRole("region", { name: "Warehouses" }).textContent).toContain("Showroom and Office");
  expect(screen.getByRole("region", { name: "Staff" }).textContent).toContain("Fitters");
  expect(screen.getByRole("region", { name: "Payment Schedule" }).textContent).toContain("company's configuration");
  expect(screen.getByRole("region", { name: "Staff" }).textContent).toContain("Graça Magalhães");
  expect(screen.getByRole("region", { name: "Staff" }).textContent).toContain("Carpentry, Upholstery");
  expect(screen.getAllByRole("button", { name: "Unlink" }).length).toBe(3);
});

test("a manager (without `staff-access:write`) doesn't link staff to Accounts; without `stock:delete`, no Delete", async () => {
  await draw(["staff-access:write", "stock:delete"]);
  expect(screen.queryByRole("button", { name: /Unlink|Link Account/ })).toBeNull();
  expect(
    within(screen.getByRole("region", { name: "Warehouses" })).queryByRole("button", { name: /Delete/ }),
  ).toBeNull();
});

test("what the account may not read isn't read", async () => {
  vi.clearAllMocks();
  await draw(["configuration:read", "stock:read", "staff:read"]);
  expect(results["configuration-read"]).not.toHaveBeenCalled();
  expect(results["warehouse-list"]).not.toHaveBeenCalled();
  expect(results["staff-list"]).not.toHaveBeenCalled();
  expect(results["team-list"]).not.toHaveBeenCalled();
  expect(results["work-type-list"]).not.toHaveBeenCalled();
  expect(screen.getAllByRole("note").length).toBe(6);
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});
