// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ClientListPage } from "@sharadox/platform-web-library/client-list-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import type { PartySummary } from "@sharadox/party-web-library/party/type";
import { expectPageFollow } from "../test-fixture/page-follow-expect";
import { expectTypingKept } from "../test-fixture/typing-keep-expect";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh }),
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
  // The area's heading says Clients already: its first list doesn't say it again.
  expect(screen.queryByRole("heading", { name: "Clients" })).toBeNull();
  expect(screen.getByRole("heading", { name: "Suppliers" })).toBeTruthy();
  for (const name of ["Add Client", "Add Supplier", "Add Referrer"])
    expect(screen.getByRole("button", { name })).toBeTruthy();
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
  expect(screen.queryByRole("button", { name: /^Add/ })).toBeNull();
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("reading the page again keeps what is being typed in its fields", async () => {
  await expectTypingKept(<PageFixture />);
});
