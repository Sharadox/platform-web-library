// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { ComponentProps } from "react";

/** next/link, keeping whether each link prefetches. */
const prefetched = new Map<string, unknown>();
vi.mock("next/link", () => ({
  default: ({ prefetch, ...properties }: ComponentProps<"a"> & { prefetch?: boolean | null }) => {
    prefetched.set(String(properties.href), prefetch);
    return <a {...properties} />;
  },
}));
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
      title: "Payment 1001",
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

// A document's file (`/file/<id>.pdf`) is served from storage without CORS for Next.js' prefetch: it is never
// prefetched (a prefetch failed in the browser on every page with one).
test("a document's file link never prefetches; a page's link does as usual", async () => {
  await draw([
    { key: "terms", title: "Terms and Conditions", href: "/file/f1.pdf", action: "PDF" },
    { key: "job", title: "Job 1024 · Sofa", href: "/en/work/b" },
  ]);
  expect(screen.getByRole("link", { name: /PDF/ }).getAttribute("href")).toBe("/file/f1.pdf");
  expect(prefetched.get("/file/f1.pdf")).toBe(false);
  expect(prefetched.get("/en/work/b")).toBeUndefined();
});

test("an empty list says so bare and centered, with no card around it", async () => {
  await draw([]);
  expect(screen.getByRole("heading", { name: "Nothing to Do" })).toBeTruthy();
  expect(document.querySelector("[data-card]")).toBeNull();
});
