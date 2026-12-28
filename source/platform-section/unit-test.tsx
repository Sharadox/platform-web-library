// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { use } from "react";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";

afterEach(cleanup);

const WORDS = { unavailable: "Couldn't load.", loading: "Loading…" };

/** A section's content reading its data. */
const Content = ({ data }: { data: Promise<string> }) => <p>{use(data)}</p>;

test("a section of an area's page: its heading names it, its id is where jumps land", () => {
  render(
    <PlatformSection id="now" title="Now" description="Started and ready." {...WORDS}>
      <p>List</p>
    </PlatformSection>,
  );
  const section = screen.getByRole("region", { name: "Now" });
  expect(section.id).toBe("now");
  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Now");
  expect(section.textContent).toContain("Started and ready.");
  expect(section.textContent).toContain("List");
});

test("a section can go without a heading of its own", () => {
  render(
    <PlatformSection id="summary" title="Summary" description={null} hideTitle {...WORDS}>
      <p>List</p>
    </PlatformSection>,
  );
  expect(screen.queryByRole("heading")).toBeNull();
  expect(screen.getByRole("region", { name: "Summary" })).toBeTruthy();
});

test("a section whose content is its own titled section is no second region around it, only where jumps land", () => {
  render(
    <PlatformSection id="new" title="New" description={null} untitled {...WORDS}>
      <section aria-label="New">List</section>
    </PlatformSection>,
  );
  expect(screen.queryByRole("heading")).toBeNull();
  expect(screen.getAllByRole("region", { name: "New" })).toHaveLength(1);
  expect(document.getElementById("new")!.textContent).toBe("List");
});

test("while the data is on its way the fallback shows, then the content", async () => {
  let give: (value: string) => void = () => {};
  const data = new Promise<string>((resolve) => (give = resolve));
  await act(async () =>
    render(
      <PlatformSection id="jobs" title="Jobs" description="Every job." fallback={<p>Empty card</p>} {...WORDS}>
        <Content data={data} />
      </PlatformSection>,
    ),
  );
  expect(screen.getByText("Empty card")).toBeTruthy();
  await act(async () => give("Job 12"));
  expect(screen.getByText("Job 12")).toBeTruthy();
});

test("without a fallback a skeleton says it is loading", () => {
  render(
    <PlatformSection id="jobs" title="Jobs" description="Every job." {...WORDS}>
      <Content data={new Promise(() => {})} />
    </PlatformSection>,
  );
  expect(screen.getByRole("status", { name: "Loading…" })).toBeTruthy();
});

test("data that couldn't be read says so in the section, keeping its heading", async () => {
  const data = Promise.reject(new Error("refused"));
  data.catch(() => {});
  render(
    <PlatformSection id="jobs" title="Jobs" description="Every job." {...WORDS}>
      <Content data={data} />
    </PlatformSection>,
  );
  await act(async () => {});
  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Jobs");
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect((await screen.findByRole("note")).textContent).toBe("Couldn't load.");
  vi.restoreAllMocks();
});

test("every section says what it is: a description is required beside its title", () => {
  const titled = { id: "roles", title: "Roles", children: <p>List</p>, ...WORDS };
  // @ts-expect-error A section without a description doesn't compile.
  const missing = <PlatformSection {...titled} />;
  render(missing);
  expect(screen.getByRole("region", { name: "Roles" })).toBeTruthy();
});

test("a section's Add sits in its heading's row, given to it or drawn deep in its content", async () => {
  const { SectionAction } = await import("@sharadox/interface-web-library/section");
  await act(async () =>
    render(
      <PlatformSection
        id="approvals"
        title="Approvals"
        description="Choices the client approves."
        action={<button type="button">Export</button>}
        loading="Loading…"
        unavailable="Couldn't load this."
      >
        <div>
          <SectionAction>
            <button type="button">Add Approval</button>
          </SectionAction>
        </div>
      </PlatformSection>,
    ),
  );
  const head = screen.getByRole("heading", { level: 2, name: "Approvals" }).closest("header")!;
  expect(head.contains(screen.getByRole("button", { name: "Export" }))).toBe(true);
  expect(head.contains(screen.getByRole("button", { name: "Add Approval" }))).toBe(true);
});

test("a hidden title still gives its content's Add a row", async () => {
  const { SectionAction } = await import("@sharadox/interface-web-library/section");
  await act(async () =>
    render(
      <PlatformSection id="notes" title="Notes" description={null} hideTitle loading="Loading…" unavailable="No.">
        <SectionAction>
          <button type="button">Add Note</button>
        </SectionAction>
      </PlatformSection>,
    ),
  );
  expect(screen.getByRole("region", { name: "Notes" }).querySelector("header")!.textContent).toBe("Add Note");
});
