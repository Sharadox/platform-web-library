// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { FinanceExport } from "@sharadox/platform-web-library/finance-export";
import {
  DRAFT_INVOICES,
  INVOICES,
  PARTY_NAMES,
  PAYMENTS,
} from "@sharadox/platform-web-library/test-fixture/finance-data";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

afterEach(cleanup);

const ALL = { saft: true, documents: true, payments: true };

const draw = async (perform: PlatformPerform, more: Partial<React.ComponentProps<typeof FinanceExport>> = {}) => {
  const save = vi.fn();
  const navigate = vi.fn();
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FinanceExport
          locale="en"
          perform={perform}
          today="2027-01-04"
          allowed={Promise.resolve(ALL)}
          save={save}
          navigate={navigate}
          {...more}
        />
      </ToastProvider>,
    ),
  );
  return { save, navigate };
};

const press = (name: string) => act(async () => fireEvent.click(screen.getByRole("button", { name })));

test("the SAF-T of the current month by default, opened once the provider has it ready", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: { status: "ready", url: "https://saft.example/1" } }));
  const { navigate } = await draw(perform);
  await press("Download SAF-T");
  expect(perform).toHaveBeenCalledWith("invoice-saft-export", { year: 2027, month: 1 });
  expect(navigate).toHaveBeenCalledWith("https://saft.example/1");
  expect(screen.getByText("SAF-T file ready.")).toBeTruthy();
});

test("a SAF-T being prepared, a month without documents, a provider that can't: each said", async () => {
  const answers = [
    { result: { status: "pending" } },
    { result: { status: "empty" } },
    { reason: "provider-unsupported" },
    { reason: "period-invalid" },
  ];
  const perform = vi.fn<PlatformPerform>(async () => answers.shift()!);
  const { navigate } = await draw(perform);
  await press("Download SAF-T");
  expect(screen.getByText("The SAF-T file is being prepared. Please try again in a moment.")).toBeTruthy();
  await press("Download SAF-T");
  expect(screen.getByText("No documents that month.")).toBeTruthy();
  await press("Download SAF-T");
  expect(
    screen.getByText("Your invoicing program makes the SAF-T file: export it from there for the accountant."),
  ).toBeTruthy();
  // Any other refusal of the invoices says its own words.
  await press("Download SAF-T");
  expect(screen.getByText("Choose a month that has passed or is under way.")).toBeTruthy();
  expect(navigate).not.toHaveBeenCalled();
  expect(document.body.textContent).not.toContain("provider-unsupported");
});

test("another month is chosen from the last two years", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: { status: "empty" } }));
  await draw(perform);
  fireEvent.click(screen.getByRole("combobox", { name: "Month" }));
  expect(screen.getAllByRole("option")).toHaveLength(24);
  fireEvent.click(screen.getByRole("option", { name: "March 2026" }));
  await press("Download SAF-T");
  expect(perform).toHaveBeenCalledWith("invoice-saft-export", { year: 2026, month: 3 });
});

test("the month's documents as CSV, every page, each client named", async () => {
  const perform = vi.fn<PlatformPerform>(async (name, input) => {
    if (name === "party-read") {
      const { partyId } = input as { partyId: string };
      return partyId === INVOICES[0]!.customerPartyId
        ? { result: { name: PARTY_NAMES[partyId] } }
        : { reason: "scope" };
    }
    const { cursor } = input as { cursor?: string };
    return {
      result: cursor
        ? { items: [...INVOICES.slice(1), ...DRAFT_INVOICES], nextCursor: null }
        : { items: INVOICES.slice(0, 1), nextCursor: "2" },
    };
  });
  const { save } = await draw(perform, { today: "2026-12-28" });
  await press("Download Documents (CSV)");
  expect(perform).toHaveBeenCalledWith("invoice-list", { from: "2026-12-01", to: "2026-12-31", limit: 100 });
  expect(perform).toHaveBeenCalledWith("invoice-list", {
    from: "2026-12-01",
    to: "2026-12-31",
    limit: 100,
    cursor: "2",
  });
  const [fileName, text] = save.mock.calls[0]!;
  expect(fileName).toBe("documents-2026-12.csv");
  const lines = (text as string).split("\r\n");
  expect(lines[0]).toBe("\uFEFFNumber,ATCUD,Type,State,Date,Client,Total,VAT,Currency");
  expect(lines[1]).toBe("FR 2026/112,JJ37GTBF-112,Invoice-Receipt,Sent,2026-12-18,Maria Fernandes,200.00,37.40,EUR");
  expect(lines[3]).toBe("NC 2026/7,JJ37GTBG-7,Credit Note,Issued,2026-12-12,,120.00,22.44,EUR");
  expect(lines[4]).toBe(",,Invoice-Receipt,Waiting,2026-12-21,,185.00,34.59,EUR");
  expect(screen.getByText("Downloaded.")).toBeTruthy();
});

test("the month's payments as CSV, read until the month before it", async () => {
  const older = { ...PAYMENTS[1]!, id: "older", receivedAt: new Date("2026-11-30T10:00:00Z") };
  const newer = { ...PAYMENTS[0]!, id: "newer", receivedAt: new Date("2027-01-02T10:00:00Z") };
  const perform = vi.fn<PlatformPerform>(async (name, input) => {
    if (name === "party-read") return { result: { name: PARTY_NAMES[(input as { partyId: string }).partyId] } };
    const { cursor } = input as { cursor?: string };
    if (!cursor) return { result: { items: [newer, PAYMENTS[0]], nextCursor: "2" } };
    if (cursor === "2") return { result: { items: [PAYMENTS[1], older], nextCursor: "3" } };
    throw new Error("read too far");
  });
  const { save } = await draw(perform, { today: "2026-12-28" });
  await press("Download Payments (CSV)");
  const [fileName, text] = save.mock.calls[0]!;
  expect(fileName).toBe("payments-2026-12.csv");
  const lines = (text as string).split("\r\n");
  expect(lines[0]).toBe("\uFEFFDate,Payer,Method,Amount,Refunded,Reference,Currency");
  expect(lines[1]).toBe(
    "2026-12-18,Maria Fernandes,Bank Transfer,200.00,0.00,Transfer TRF 2026-12-18 Millennium BCP,EUR",
  );
  expect(lines[2]).toContain("2026-12-02,");
  expect(lines[2]).toContain(",Card,1520.00,120.00,pi_1,EUR");
  expect(lines).toHaveLength(4);
});

test("a list refused on the way says why, and nothing is saved", async () => {
  const { save } = await draw(async () => ({ reason: "action" }));
  await press("Download Payments (CSV)");
  expect(save).not.toHaveBeenCalled();
  expect(screen.getByText("Your account can't do this.")).toBeTruthy();
});

test("only what the account may read is offered", async () => {
  await draw(vi.fn(), { allowed: Promise.resolve({ saft: false, documents: false, payments: true }) });
  expect(screen.queryByRole("button", { name: "Download SAF-T" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Download Documents (CSV)" })).toBeNull();
  expect(screen.getByRole("button", { name: "Download Payments (CSV)" })).toBeTruthy();
});

test("while the ways are on their way: the card with its buttons disabled", async () => {
  await draw(vi.fn(), { allowed: new Promise(() => {}) });
  expect((screen.getByRole("button", { name: "Download SAF-T" }) as HTMLButtonElement).disabled).toBe(true);
});

test("in the browser: the CSV is downloaded as a file and the SAF-T address opened", async () => {
  const created = vi.fn(() => "blob:documents");
  const revoked = vi.fn();
  Object.assign(URL, { createObjectURL: created, revokeObjectURL: revoked });
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  const assign = vi.fn();
  vi.spyOn(window, "location", "get").mockReturnValue({ ...window.location, assign } as Location);
  const perform = vi.fn<PlatformPerform>(async (name) =>
    name === "invoice-list"
      ? { result: { items: [], nextCursor: null } }
      : { result: { status: "ready", url: "https://saft.example/2" } },
  );
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FinanceExport locale="pt" perform={perform} today="2026-12-28" allowed={Promise.resolve(ALL)} />
      </ToastProvider>,
    ),
  );
  expect(screen.getByText("Dezembro de 2026")).toBeTruthy();
  await press("Descarregar Documentos (CSV)");
  expect(created).toHaveBeenCalled();
  expect(click).toHaveBeenCalled();
  expect(revoked).toHaveBeenCalledWith("blob:documents");
  await press("Descarregar SAF-T");
  expect(assign).toHaveBeenCalledWith("https://saft.example/2");
  vi.restoreAllMocks();
});

test("a failure without an answer says the generic words", async () => {
  await draw(async () => {
    throw new Error("offline");
  });
  await press("Download SAF-T");
  expect(screen.getByText("That didn't work. Please try again.")).toBeTruthy();
});

test("its download buttons are a button group: their words never wrap, and too narrow they show only their icons", async () => {
  await draw(vi.fn<PlatformPerform>());
  const group = screen.getByRole("button", { name: "Download SAF-T" }).closest("[data-button-group]")!;
  expect(group).not.toBeNull();
  expect(group.hasAttribute("data-wrap")).toBe(true);
});
