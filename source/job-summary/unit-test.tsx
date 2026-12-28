// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { JobSummary, JobSummaryFallback } from "@sharadox/platform-web-library/job-summary";
import { renderJob } from "../test-fixture/job-render";
import { JOB_DETAIL, PARTIES, ANA } from "../test-fixture/job-fixture";
import type { Job } from "@sharadox/work-web-library/job-select/type";
import type { JobClient } from "@sharadox/platform-web-library/job-summary/type";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
afterEach(() => {
  cleanup();
  refresh.mockClear();
});
const JOB = JOB_DETAIL as unknown as Job;
const CLIENT = PARTIES[ANA] as JobClient;

const open = (
  {
    job = JOB,
    client = CLIENT,
    plan = true,
    write = true,
    heading = true,
  }: { job?: Job; client?: JobClient; plan?: boolean; write?: boolean; heading?: boolean } = {},
  perform = vi.fn<(name: string, input?: unknown) => Promise<{ result: unknown } | { reason: string }>>(async () => ({
    result: null,
  })),
) => {
  const done = renderJob(
    <JobSummary
      locale="en"
      perform={perform}
      job={Promise.resolve(job)}
      client={Promise.resolve(client)}
      mayPlan={Promise.resolve(plan)}
      mayWrite={Promise.resolve(write)}
      heading={heading}
    />,
  );
  return done.then(() => perform);
};

test("shows the job as the page's heading, its client, state, address, progress, dates and priority", async () => {
  await open();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(`1012 · ${JOB.title}`);
  expect(screen.getByText("Ana Margarida Ferreira dos Santos")).toBeTruthy();
  expect(screen.getByText("In Progress")).toBeTruthy();
  expect(screen.getByText("Rua das Amendoeiras, 14, 8135-107 Almancil")).toBeTruthy();
  expect(screen.getByText("3 of 10")).toBeTruthy();
  expect(screen.getByText("4 January 2027")).toBeTruthy();
  expect(screen.getByText("15 February 2027")).toBeTruthy();
  expect(screen.getByText("10 February 2027")).toBeTruthy();
  expect(screen.getByText("2")).toBeTruthy();
});

test("under a detail's header: never its name again, no client nor state again, Dates and Priority its own card", async () => {
  await open({ heading: false });
  expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  expect(screen.queryByText(`1012 · ${JOB.title}`)).toBeNull();
  expect(screen.queryByText("Ana Margarida Ferreira dos Santos")).toBeNull();
  expect(screen.queryByText("In Progress")).toBeNull();
  expect(screen.getByText("3 of 10")).toBeTruthy();
  const dates = screen.getByRole("heading", { name: "Dates and Priority" });
  const row = dates.closest("[data-part=title-row]") as HTMLElement;
  expect(within(row).getByRole("button", { name: "Edit" })).toBeTruthy();
  expect(row.closest("[data-card]")).toBeTruthy();
  expect(
    screen.getByText("When the work starts, when it is due, when it should be ready, and how urgent it is."),
  ).toBeTruthy();
  // The address too: its own card, its heading and Change Address on one line.
  const address = screen.getByRole("heading", { name: "Address" });
  const addressRow = address.closest("[data-part=title-row]") as HTMLElement;
  expect(within(addressRow).getByRole("button", { name: "Change Address" })).toBeTruthy();
  expect(addressRow.closest("[data-card]")).toBeTruthy();
  expect(screen.getByText("Where the work is collected, done or delivered.")).toBeTruthy();
});

test("without the client (an account that may not read it): no Client row and no address", async () => {
  await open({ client: null as unknown as JobClient });
  expect(screen.queryByText("Client")).toBeNull();
  expect(screen.queryByRole("heading", { name: "Address" })).toBeNull();
  expect(screen.getByText("In Progress")).toBeTruthy();
});

test("a job without dates, address or tasks says so, and a canceled one says why", async () => {
  await open({
    job: {
      ...JOB,
      startOn: null,
      deadlineOn: null,
      finishEstimateOn: null,
      priority: null,
      addressId: null,
      canceledReason: "The client moved abroad.",
      counts: { items: 0, tasks: 0, openTasks: 0, quotations: 0 },
    },
  });
  expect(screen.getAllByText("Not Set")).toHaveLength(4);
  expect(screen.getByText("No Address")).toBeTruthy();
  expect(screen.getByText("The client moved abroad.")).toBeTruthy();
  expect(screen.queryByRole("progressbar")).toBeNull();
});

test("Edit sends only what changed, then reads the page again", async () => {
  const perform = await open();
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  const form = document.querySelector("form")!;
  (form.querySelector('input[name="deadline"]') as HTMLInputElement).value = "2027-02-20";
  (form.querySelector('input[name="estimate"]') as HTMLInputElement).value = "";
  (form.querySelector('input[name="priority"]') as HTMLInputElement).value = "";
  fireEvent.submit(form);
  await waitFor(() => expect(refresh).toHaveBeenCalled());
  expect(perform.mock.calls).toEqual([
    ["job-deadline-set", { jobId: JOB.id, deadlineOn: "2027-02-20" }],
    ["job-estimate-set", { jobId: JOB.id, finishOn: null }],
    ["job-priority-set", { jobId: JOB.id, priority: null }],
  ]);
});

test("a refused change shows why; without job:write the estimate stays; without planning Edit is disabled", async () => {
  const perform = await open(
    { write: false },
    vi.fn(async () => ({ reason: "scope" })),
  );
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  const form = document.querySelector("form")!;
  (form.querySelector('input[name="start"]') as HTMLInputElement).value = "2027-01-11";
  (form.querySelector('input[name="estimate"]') as HTMLInputElement).value = "";
  (form.querySelector('input[name="priority"]') as HTMLInputElement).value = "2";
  fireEvent.submit(form);
  expect(await screen.findAllByText("This isn't yours to change.")).toHaveLength(2);
  expect(perform).toHaveBeenCalledTimes(1);
  expect(perform).toHaveBeenCalledWith("job-start-set", { jobId: JOB.id, startOn: "2027-01-11" });
  cleanup();
  const thrown = await open(
    { plan: true },
    vi.fn(async () => Promise.reject(new Error("offline"))),
  );
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  (document.querySelector('input[name="priority"]') as HTMLInputElement).value = "5";
  fireEvent.submit(document.querySelector("form")!);
  expect(await screen.findAllByText("That didn't work. Please try again.")).toHaveLength(2);
  expect(thrown).toHaveBeenCalledWith("job-priority-set", { jobId: JOB.id, priority: 5 });
  cleanup();
  await open({ plan: false });
  expect((screen.getByRole("button", { name: "Edit" }) as HTMLButtonElement).disabled).toBe(true);
});

test("Change Address picks one of the client's addresses, or adds one typed; only with job:write", async () => {
  const other = {
    id: "01a2a0c0-0000-7000-8000-0000000000aa",
    line1: "Avenida do Mar, 3",
    postalCode: "8125-401",
    locality: "Quarteira",
    countryCode: "PT",
  };
  const perform = await open({
    job: { ...JOB, addressId: null },
    client: { ...CLIENT, addresses: [...CLIENT.addresses, other] },
  });
  fireEvent.click(screen.getByRole("button", { name: "Change Address" }));
  fireEvent.click(screen.getByRole("combobox", { name: "Address" }));
  fireEvent.click(screen.getByRole("option", { name: "Avenida do Mar, 3, 8125-401 Quarteira" }));
  fireEvent.submit(document.querySelector("form")!);
  await waitFor(() => expect(refresh).toHaveBeenCalled());
  expect(perform.mock.calls).toEqual([["job-update", { jobId: JOB.id, addressId: other.id }]]);
  perform.mockClear();
  fireEvent.click(await screen.findByRole("button", { name: "Change Address" }));
  fireEvent.click(screen.getByRole("combobox", { name: "Address" }));
  fireEvent.click(screen.getByRole("option", { name: "Another Address" }));
  fireEvent.change(screen.getByLabelText("Street and Number"), { target: { value: "Rua Nova, 8" } });
  fireEvent.change(screen.getByLabelText("Postal Code"), { target: { value: "8135-100" } });
  fireEvent.change(screen.getByLabelText("Locality"), { target: { value: "Almancil" } });
  fireEvent.submit(document.querySelector("form")!);
  await waitFor(() => expect(perform).toHaveBeenCalled());
  expect(perform.mock.calls).toEqual([
    [
      "job-address-add",
      {
        jobId: JOB.id,
        address: { line1: "Rua Nova, 8", line2: "", postalCode: "8135-100", locality: "Almancil", countryCode: "PT" },
      },
    ],
  ]);
  cleanup();
  // A client without addresses: none to choose, the country left to type; nothing chosen changes nothing.
  const unchanged = await open({ job: { ...JOB, addressId: null }, client: { ...CLIENT, addresses: [] } });
  expect(screen.getAllByText("No Address").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "Change Address" }));
  fireEvent.submit(document.querySelector("form")!);
  await waitFor(() => expect(screen.queryByRole("combobox", { name: "Address" })).toBeNull());
  expect(unchanged).not.toHaveBeenCalled();
  cleanup();
  await open({ write: false });
  expect((screen.getByRole("button", { name: "Change Address" }) as HTMLButtonElement).disabled).toBe(true);
});

test("under a detail's header, a job with nothing more to say (no progress, not canceled) has no first card at all", async () => {
  await open({
    heading: false,
    job: { ...JOB, counts: { ...JOB.counts, tasks: 0, openTasks: 0 }, canceledReason: null },
  });
  expect(document.querySelectorAll("[data-card]")).toHaveLength(2);
  cleanup();
  render(<JobSummaryFallback locale="en" heading={false} />);
  expect(document.querySelectorAll("[data-card]")).toHaveLength(2);
  expect(screen.queryByText("Client")).toBeNull();
});

test("the fallback is the real cards without data, accepting nothing", () => {
  render(<JobSummaryFallback locale="pt" />);
  expect(
    within(screen.getByText("Datas e Prioridade").closest("section,div")!.parentElement!).getByRole("button", {
      name: "Editar",
    }),
  ).toBeTruthy();
  expect((screen.getByRole("button", { name: "Editar" }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByText("Cliente")).toBeTruthy();
});
