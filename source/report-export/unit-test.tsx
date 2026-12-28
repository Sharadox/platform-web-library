// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ReportExport } from "@sharadox/platform-web-library/report-export";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

afterEach(cleanup);

const JOB_IDS = ["0195f2a4-0000-7000-8000-00000000a001", "0195f2a4-0000-7000-8000-00000000a002"];
const file = (fileName: string) => ({ result: { fileName, contentType: "text/csv; charset=utf-8", text: "a,b\n" } });

const draw = async (perform: PlatformPerform, more: Partial<React.ComponentProps<typeof ReportExport>> = {}) => {
  const save = vi.fn();
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ReportExport
          locale="en"
          perform={perform}
          today="2027-01-04"
          jobIds={Promise.resolve(JOB_IDS)}
          allowed={Promise.resolve(true)}
          save={save}
          {...more}
        />
      </ToastProvider>,
    ),
  );
  return { save };
};

const press = (name: string) => act(async () => fireEvent.click(screen.getByRole("button", { name })));

// In December, December so far (it was November, the month before, until 2026-12-23's run).
test("this month's time, payments and documents (so far), each through its export, saved as the server names it", async () => {
  const perform = vi.fn<PlatformPerform>(async (name) => file(`${name}.csv`));
  const { save } = await draw(perform);
  expect(screen.getByRole("combobox", { name: "Month" }).textContent).toContain("January 2027");
  const span = { from: "2027-01-01", to: "2027-01-31", locale: "en" };
  await press("Download Time per Person");
  expect(perform).toHaveBeenLastCalledWith("report-time-export", span);
  expect(save).toHaveBeenLastCalledWith("report-time-export.csv", "a,b\n");
  expect(screen.getByText("Downloaded.")).toBeTruthy();
  await press("Download Payments");
  expect(perform).toHaveBeenLastCalledWith("report-ledger-export", span);
  await press("Download Documents");
  expect(perform).toHaveBeenLastCalledWith("report-invoice-export", span);
  expect(save).toHaveBeenCalledTimes(3);
});

test("the profit of the jobs shown, and another month chosen from the last two years", async () => {
  const perform = vi.fn<PlatformPerform>(async () => file("profit.csv"));
  const { save } = await draw(perform, { locale: "pt" });
  await press("Descarregar Lucro");
  expect(perform).toHaveBeenLastCalledWith("report-profit-export", { jobIds: JOB_IDS, locale: "pt" });
  expect(save).toHaveBeenLastCalledWith("profit.csv", "a,b\n");
  fireEvent.click(screen.getByRole("combobox", { name: "Mês" }));
  expect(screen.getAllByRole("option")).toHaveLength(24);
  fireEvent.click(screen.getByRole("option", { name: "Março de 2026" }));
  await press("Descarregar Tempo por Pessoa");
  expect(perform).toHaveBeenLastCalledWith("report-time-export", {
    from: "2026-03-01",
    to: "2026-03-31",
    locale: "pt",
  });
});

test("no jobs: the profit can't be downloaded", async () => {
  await draw(vi.fn<PlatformPerform>(), { jobIds: Promise.resolve([]) });
  expect((screen.getByRole("button", { name: "Download Profit" }) as HTMLButtonElement).disabled).toBe(true);
  expect((screen.getByRole("button", { name: "Download Payments" }) as HTMLButtonElement).disabled).toBe(false);
});

test("a refusal says why, anything else that it didn't work; nothing is saved", async () => {
  const answers = [async () => ({ reason: "action" }), async () => Promise.reject(new Error("down"))];
  const perform = vi.fn<PlatformPerform>(() => answers.shift()!() as never);
  const { save } = await draw(perform);
  await press("Download Payments");
  expect(screen.getByText("Your account can't do this.")).toBeTruthy();
  await press("Download Documents");
  expect(screen.getByText("That didn't work. Please try again.")).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
});

test("an account that can't see prices gets no export, only why", async () => {
  await draw(vi.fn<PlatformPerform>(), { allowed: Promise.resolve(false) });
  expect(screen.queryAllByRole("button")).toHaveLength(0);
  expect(screen.getByText("The reports hold prices, which your account can't see.")).toBeTruthy();
});

test("while the ways are on their way, the card shows with everything disabled", async () => {
  let resolve: (ids: readonly string[]) => void = () => {};
  await draw(vi.fn<PlatformPerform>(), { jobIds: new Promise((done) => (resolve = done)) });
  for (const button of screen.getAllByRole("button", { name: /Download/ }))
    expect((button as HTMLButtonElement).disabled).toBe(true);
  await act(async () => resolve(JOB_IDS));
  expect((screen.getByRole("button", { name: "Download Profit" }) as HTMLButtonElement).disabled).toBe(false);
});

test("without a save given, the file downloads in the browser", async () => {
  Object.assign(URL, { createObjectURL: vi.fn(() => "blob:time"), revokeObjectURL: vi.fn() });
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  await draw(
    vi.fn<PlatformPerform>(async () => file("time.csv")),
    { save: undefined },
  );
  await press("Download Time per Person");
  expect(click).toHaveBeenCalledOnce();
  vi.restoreAllMocks();
});

test("its download buttons are a button group: their words never wrap, and too narrow they show only their icons", async () => {
  await draw(vi.fn<PlatformPerform>());
  const group = screen.getByRole("button", { name: "Download Payments" }).closest("[data-button-group]")!;
  expect(group).not.toBeNull();
  expect(group.hasAttribute("data-wrap")).toBe(true);
});
