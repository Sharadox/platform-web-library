// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { WorkEntryList } from "@sharadox/platform-web-library/work-entry-list";
import type { WorkEntry } from "@sharadox/platform-web-library/work-entry-list/type";

afterEach(cleanup);

const draw = async (entries: readonly WorkEntry[]) =>
  act(async () =>
    render(
      <WorkEntryList
        locale="en"
        label="To Do"
        entries={Promise.resolve(entries)}
        empty={{ title: "Nothing to Do", text: "When we send you something, it shows here." }}
      />,
    ),
  );

test("one card per entry, with its state, details, amount and button", async () => {
  await draw([
    {
      key: "a",
      title: "Payment 2027-0001",
      href: "/en/payment-request/a",
      state: { text: "To Pay", tone: "warning" },
      details: ["Due by 4 January 2027"],
      amount: "€625.00",
      action: "Pay",
      primary: true,
    },
    { key: "b", title: "Job 1024 · Sofa", href: "/en/work/b" },
  ]);
  const list = screen.getByRole("list", { name: "To Do" });
  expect(list.querySelectorAll(":scope > li")).toHaveLength(2);
  expect(screen.getByText("To Pay")).toBeTruthy();
  expect(screen.getByText("Due by 4 January 2027")).toBeTruthy();
  expect(screen.getByText("€625.00")).toBeTruthy();
  expect(screen.getByRole("link", { name: /Pay/ }).getAttribute("href")).toBe("/en/payment-request/a");
  expect(screen.getByRole("link", { name: /Open/ }).getAttribute("href")).toBe("/en/work/b");
});

test("an empty list says so", async () => {
  await draw([]);
  expect(screen.getByText("Nothing to Do")).toBeTruthy();
  expect(screen.queryByRole("list")).toBeNull();
});
