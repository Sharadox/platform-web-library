// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { StaffView } from "@sharadox/platform-web-library/staff-view";
import { CONFIGURATION_FIXTURE_WORDS } from "@sharadox/platform-web-library/test-fixture/configuration-fixture";
import { testStaff, testTeams, testWorkTypes } from "@sharadox/platform-web-library/test-fixture/staff-fixture";
import type { StaffMemberWithCosts } from "@sharadox/platform-web-library/staff-view/type";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

beforeEach(() => {
  refresh.mockClear();
  linkable = true;
});
afterEach(cleanup);

type Answer = { result: unknown } | { reason: string };
type Perform = (name: string, input?: unknown) => Promise<Answer>;
let linkable = true;
const draw = async (
  staff: StaffMemberWithCosts[] | null = testStaff(),
  writable = true,
  perform = vi.fn<Perform>(async () => ({ result: null })),
) => {
  await act(async () => {
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <StaffView
          locale="en"
          words={CONFIGURATION_FIXTURE_WORDS}
          currency="EUR"
          today="2027-01-05"
          staff={Promise.resolve(staff)}
          teams={Promise.resolve(testTeams())}
          writable={Promise.resolve(writable)}
          workTypes={Promise.resolve(testWorkTypes())}
          linkable={Promise.resolve(linkable)}
          perform={perform}
        />
      </ToastProvider>,
    );
  });
  return perform;
};

const card = (name: string) => screen.getAllByText(name)[0]!.closest("li")!;

test("each staff member with whether it is linked and the hourly cost in effect today; the teams", async () => {
  await draw();
  expect(within(card("Graça Magalhães")).getByText("€13.00 · From 1 January 2027")).toBeTruthy();
  expect(within(card("Seasonal Helper From the Summer Fair")).getByText("Not Set")).toBeTruthy();
  expect(within(card("Seasonal Helper From the Summer Fair")).getByText("Not Linked")).toBeTruthy();
  expect(screen.getByText("Fitters")).toBeTruthy();
  expect(screen.getByText(/set in the account system/)).toBeTruthy();
});

test("Set Hourly Cost from today, and Add Staff Member, through the staff's operations", async () => {
  const perform = await draw();
  const nilson = card("Nilson Tavares");
  fireEvent.click(within(nilson).getByRole("button", { name: "Set Hourly Cost" }));
  const amount = within(nilson).getByLabelText("Hourly Cost");
  fireEvent.change(amount, { target: { value: "19.50" } });
  fireEvent.blur(amount);
  await act(async () => fireEvent.click(within(nilson).getByRole("button", { name: "Save" })));
  expect(perform).toHaveBeenCalledWith("staff-hourly-cost-set", {
    staffMemberId: testStaff()[2]!.id,
    amount: 1950,
    effectiveFrom: "2027-01-05",
  });
  fireEvent.click(screen.getByRole("button", { name: "Add Staff Member" }));
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: " Luís Pires " } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  expect(perform).toHaveBeenCalledWith("staff-create", { name: "Luís Pires" });
  expect(refresh).toHaveBeenCalledTimes(2);
});

test("Add Team and Edit go through the schedule's operations", async () => {
  const perform = await draw();
  fireEvent.click(screen.getByRole("button", { name: "Add Team" }));
  const identifier = screen.getByRole("textbox", { name: /Identifier/ });
  fireEvent.change(identifier, { target: { value: "drivers" } });
  fireEvent.click(screen.getByLabelText("Graça Magalhães"));
  await act(async () => fireEvent.submit(identifier.closest("form")!));
  expect(perform).toHaveBeenCalledWith("team-create", {
    identifier: "drivers",
    memberIds: [testStaff()[1]!.accountId],
  });
  fireEvent.click(screen.getAllByRole("button", { name: "Edit" })[0]!);
  const edited = screen.getByRole("textbox", { name: /Identifier/ });
  await act(async () => fireEvent.submit(edited.closest("form")!));
  expect(perform).toHaveBeenCalledWith("team-update", expect.objectContaining({ teamId: testTeams()[0]!.id }));
});

test("teams change through the schedule's operations; a refusal asks to confirm it's you", async () => {
  const perform = await draw(
    testStaff(),
    true,
    vi.fn(async (): Promise<Answer> => ({ reason: "authentication" })),
  );
  const helper = card("Gelson Tavares");
  fireEvent.click(within(helper).getByRole("button", { name: "Set Hourly Cost" }));
  await act(async () => fireEvent.click(within(helper).getByRole("button", { name: "Save" })));
  expect(screen.getAllByText("Please confirm it's you first, then try again.").length).toBeGreaterThan(0);
  const deleteTeam = screen.getAllByRole("button", { name: /Delete/ })[0]!;
  await act(async () => fireEvent.click(deleteTeam));
  expect(perform).toHaveBeenCalledWith("team-delete", { teamId: testTeams()[0]!.id });
  expect(refresh).not.toHaveBeenCalled();
});

test("read-only without `staff:write`; none yet; not for the account", async () => {
  await draw(testStaff(), false);
  expect(screen.queryByRole("button", { name: /Set Hourly Cost|Add Staff Member/ })).toBeNull();
  cleanup();
  await draw([]);
  expect(screen.getByText("No Staff Yet")).toBeTruthy();
  cleanup();
  await draw(null);
  expect(screen.getByRole("note")).toBeTruthy();
});

test("each staff member's work types, set through `staff-work-type-set`", async () => {
  const perform = await draw();
  const graca = card("Graça Magalhães");
  expect(within(graca).getByText("Sewing")).toBeTruthy();
  expect(within(card("Nilson Tavares")).getByText("Carpentry, Upholstery")).toBeTruthy();
  expect(within(card("Seasonal Helper From the Summer Fair")).getByText("None Yet")).toBeTruthy();
  fireEvent.click(within(graca).getByRole("button", { name: "Set Work Types" }));
  fireEvent.click(within(graca).getByLabelText("Upholstery"));
  await act(async () => fireEvent.click(within(graca).getByRole("button", { name: "Save" })));
  expect(perform).toHaveBeenCalledWith("staff-work-type-set", {
    staffMemberId: testStaff()[1]!.id,
    workTypes: ["sewing", "upholstery"],
  });
});

test("the administrator links a staff member to an Account by its ID and unlinks it", async () => {
  const perform = await draw();
  const helper = card("Seasonal Helper From the Summer Fair");
  fireEvent.click(within(helper).getByRole("button", { name: "Link Account" }));
  const field = within(helper).getByLabelText("Account ID");
  fireEvent.change(field, { target: { value: "not an id" } });
  await act(async () => fireEvent.click(within(helper).getByRole("button", { name: "Save" })));
  expect(within(helper).getByText("That isn't an Account ID.")).toBeTruthy();
  fireEvent.change(field, { target: { value: " 0193f0a0-0000-7000-8000-000000000699 " } });
  await act(async () => fireEvent.click(within(helper).getByRole("button", { name: "Save" })));
  expect(perform).toHaveBeenCalledWith("staff-link", {
    staffMemberId: testStaff()[3]!.id,
    accountId: "0193f0a0-0000-7000-8000-000000000699",
  });
  await act(async () => fireEvent.click(within(card("Gelson Tavares")).getByRole("button", { name: "Unlink" })));
  expect(perform).toHaveBeenCalledWith("staff-unlink", { staffMemberId: testStaff()[0]!.id });
  expect(refresh).toHaveBeenCalledTimes(2);
});

test("a manager (without `staff-access:write`) neither links nor unlinks; a refused unlink isn't read again", async () => {
  linkable = false;
  await draw();
  expect(screen.queryByRole("button", { name: /Link Account|Unlink/ })).toBeNull();
  cleanup();
  linkable = true;
  await draw(
    testStaff(),
    true,
    vi.fn<Perform>(async () => ({ reason: "authentication" })),
  );
  await act(async () => fireEvent.click(within(card("Gelson Tavares")).getByRole("button", { name: "Unlink" })));
  expect(screen.getAllByText("Please confirm it's you first, then try again.").length).toBeGreaterThan(0);
  expect(refresh).not.toHaveBeenCalled();
});
