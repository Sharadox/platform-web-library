// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ClientJobList } from "@sharadox/platform-web-library/client-job-list";
import type { JobSummary } from "@sharadox/work-web-library/job-select/type";

afterEach(cleanup);

const CLIENT = "0193f0a0-0000-7000-8000-0000000000a1";
const job = (number: string, changes: Partial<JobSummary> = {}): JobSummary => ({
  id: `0193f0a0-0000-7000-8000-00000000${number.slice(-4)}`,
  number,
  title: "Sofá e cortinas da sala",
  clientPartyId: CLIENT,
  state: "in-progress",
  priority: null,
  startOn: null,
  deadlineOn: "2027-02-15",
  finishEstimateOn: null,
  createdAt: new Date("2027-01-04T10:00:00Z"),
  ...changes,
});

test("each job a card leading to its page, with its state and deadline; the next pages through the action", async () => {
  let give: () => void = () => {};
  const perform = vi.fn(async () => {
    await new Promise<void>((resolve) => (give = resolve));
    return { result: { items: [job("LPD-2027-0002", { deadlineOn: null })], nextCursor: null } };
  });
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        setTimeout(() => callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  await act(async () =>
    render(
      <ClientJobList
        locale="en"
        clientPartyId={CLIENT}
        allowed={Promise.resolve(true)}
        jobs={Promise.resolve({ items: [job("LPD-2027-0001")], nextCursor: "next" })}
        perform={perform}
      />,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
  expect(screen.getByRole("status", { name: "Loading…" })).toBeTruthy();
  await act(async () => give());
  expect(perform).toHaveBeenCalledWith("job-list", { clientPartyId: CLIENT, cursor: "next" });
  expect(screen.getAllByRole("link", { name: /Open Job/ })[0]!.getAttribute("href")).toBe(
    "/en/job/0193f0a0-0000-7000-8000-000000000001",
  );
  expect(screen.getAllByText("In Progress")).toHaveLength(2);
  expect(screen.getAllByText(/Deadline: 15 February 2027/)).toHaveLength(1);
  expect(screen.getByText("LPD-2027-0002")).toBeTruthy();
  vi.unstubAllGlobals();
});

test("a client without jobs says so", async () => {
  await act(async () =>
    render(
      <ClientJobList
        locale="pt"
        clientPartyId={CLIENT}
        allowed={Promise.resolve(true)}
        jobs={Promise.resolve({ items: [], nextCursor: null })}
        perform={vi.fn()}
      />,
    ),
  );
  expect(screen.getByText("Ainda sem Trabalhos")).toBeTruthy();
});

test("an account that may not read jobs is told so", async () => {
  await act(async () =>
    render(
      <ClientJobList
        locale="en"
        clientPartyId={CLIENT}
        allowed={Promise.resolve(false)}
        jobs={Promise.resolve({ items: [], nextCursor: null })}
        perform={vi.fn()}
      />,
    ),
  );
  expect(screen.getByRole("note")).toBeTruthy();
});
