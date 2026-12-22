// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ClientListPage } from "@sharadox/platform-web-library/client-list-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import type { PartySummary } from "@sharadox/party-web-library/party/type";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/en/client",
}));

afterEach(cleanup);

const party = (name: string, roles: PartySummary["roles"]): PartySummary => ({
  id: `0193f0a0-0000-7000-8000-00000000000${roles.length}`,
  name,
  kind: "person",
  roles,
  email: null,
  linked: false,
});

test("Clients, Suppliers and Referrers, each its role's parties as `party-list` reads them, with the search", async () => {
  const lists = vi.fn((input: unknown) => {
    const { role } = input as { role: string };
    const name = { client: "Maria Fernandes", supplier: "Tecidos Algarve", referrer: "Rui Costa" }[role]!;
    return { items: [party(name, [role as "client"])], nextCursor: null };
  });
  const view = createFixtureScreen({ results: { "party-list": lists } });
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ClientListPage screen={view} search="a" />
      </ToastProvider>,
    ),
  );
  for (const [section, name] of [
    ["Clients", "Maria Fernandes"],
    ["Suppliers", "Tecidos Algarve"],
    ["Referrers", "Rui Costa"],
  ])
    expect(screen.getByRole("region", { name: section }).textContent).toContain(name);
  expect(lists).toHaveBeenCalledWith({ role: "supplier", search: "a" });
  expect(screen.getByRole("button", { name: "Add" })).toBeTruthy();
  expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("a");
});

test("a role the account may not read isn't read, and says so; no Add when it may add none", async () => {
  const lists = vi.fn(() => ({ items: [], nextCursor: null }));
  const view = createFixtureScreen({
    results: { "party-list": lists },
    denied: ["supplier:read", "referral:read", "client:create", "supplier:create", "referral:create"],
  });
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ClientListPage screen={view} />
      </ToastProvider>,
    ),
  );
  expect(lists).toHaveBeenCalledTimes(1);
  expect(lists).toHaveBeenCalledWith({ role: "client" });
  expect(screen.getByRole("region", { name: "Suppliers" }).textContent).toContain("isn't available");
  expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
});
