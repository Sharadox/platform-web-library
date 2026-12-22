// @vitest-environment happy-dom
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { JOB_SECTIONS, JobPage } from "@sharadox/platform-web-library/job-page";
import { renderJob } from "../test-fixture/job-render";
import { redactPrices } from "@sharadox/platform-web-library/price-redact";
import { createJobScreen, ITEMS, JOB } from "../test-fixture/job-fixture";
import type { JobScreenOptions } from "../test-fixture/job-fixture";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {}, push() {} }) }));
afterEach(cleanup);

const open = (options: JobScreenOptions = {}) =>
  renderJob(<JobPage screen={createJobScreen(options)} jobId={JOB} currency="EUR" validityDays={30} />);
const region = (name: string) => screen.queryByRole("region", { name });

test("declares its sections with the way each needs", () => {
  expect(
    JOB_SECTIONS.map((section) => [
      section.key,
      section.requires ? `${section.requires.action}:${section.requires.way}` : "",
    ]),
  ).toEqual([
    ["summary", ""],
    ["items", ""],
    ["job-tasks", ""],
    ["quotations", "quotation:read"],
    ["approvals", "approval:read"],
    ["payments", "payment-request:read"],
    ["invoices", "invoice:read"],
    ["time", "time-entry:read"],
  ]);
});

test("a manager sees every section, each filled from its operations", async () => {
  await open();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("2027-0012");
  expect(within(region("Summary")!).getByText("Ana Margarida Ferreira dos Santos")).toBeTruthy();
  expect(within(region("Items")!).getAllByRole("article")).toHaveLength(3);
  expect(within(region("Job Tasks")!).getByText("Delivery and Installation")).toBeTruthy();
  expect(within(region("Quotations")!).getByText(/Q2027-0012 · Version 2/)).toBeTruthy();
  expect(within(region("Approvals and Change Orders")!).getByText(/a matching footstool/)).toBeTruthy();
  expect(within(region("Payments")!).getByText(/Every payment request/)).toBeTruthy();
  expect(within(region("Invoices")!).getByText(/Every invoice of this client/)).toBeTruthy();
  expect(within(region("Time")!).getAllByText("Graça Magalhães").length).toBeGreaterThan(0);
});

test("a manufacturer sees the job, its items and tasks and nothing of money; missing names fall back", async () => {
  await open({
    denied: [
      "quotation:read",
      "approval:read",
      "payment-request:read",
      "invoice:read",
      "time-entry:read",
      "price:read",
    ],
    results: {
      "item-list": redactPrices({ items: ITEMS, nextCursor: null }),
      "job-total-read": () => {
        throw new Error("authorization");
      },
      "feed-read": () => {
        throw new Error("caller-missing");
      },
    },
  });
  expect(region("Items")).toBeTruthy();
  for (const name of ["Quotations", "Approvals and Change Orders", "Payments", "Invoices", "Time"])
    expect(region(name)).toBeNull();
  expect(within(region("Items")!).queryByText(/€/)).toBeNull();
  expect(within(region("Job Tasks")!).getAllByText("Task").length).toBeGreaterThan(0);
});

test("an id that isn't a job says so", async () => {
  await open({
    results: {
      "job-read": () => {
        throw new Error("job-missing");
      },
    },
  });
  expect(within(region("Summary")!).getByText("This job doesn't exist, or your account can't see it.")).toBeTruthy();
});
