// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { PartyListView } from "@sharadox/platform-web-library/party-list-view";
import type { PartySummary } from "@sharadox/party-web-library/party/type";

afterEach(cleanup);

const supplier: PartySummary = {
  id: "0193f0a0-0000-7000-8000-000000000001",
  name: "Tecidos Algarve, Lda.",
  kind: "company",
  roles: ["supplier"],
  email: "encomendas@tecidos.example",
  linked: false,
};

test("a role's parties in a table, each leading to its page; the next pages read through the action", async () => {
  const perform = vi.fn(async () => ({ result: { items: [], nextCursor: null } }));
  await act(async () =>
    render(
      <PartyListView
        locale="en"
        role="supplier"
        caption="Suppliers"
        allowed={Promise.resolve(true)}
        parties={Promise.resolve({ items: [supplier], nextCursor: null })}
        search="tecidos"
        perform={perform}
      />,
    ),
  );
  const link = screen.getAllByRole("link", { name: "Tecidos Algarve, Lda." })[0]!;
  expect(link.getAttribute("href")).toBe(`/en/client/${supplier.id}`);
});

test.each([undefined, "algarve"])("reads the next page with the same role and search (%s)", async (search) => {
  const perform = vi.fn(async () => ({ result: { items: [], nextCursor: null } }));
  const observers: IntersectionObserverCallback[] = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
  await act(async () =>
    render(
      <PartyListView
        locale="en"
        role="client"
        caption="Clients"
        allowed={Promise.resolve(true)}
        parties={Promise.resolve({ items: [supplier], nextCursor: "next" })}
        {...(search ? { search } : {})}
        perform={perform}
      />,
    ),
  );
  await act(async () => {
    for (const observe of observers)
      observe([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
  });
  expect(perform).toHaveBeenCalledWith("party-list", { role: "client", ...(search ? { search } : {}), cursor: "next" });
  vi.unstubAllGlobals();
});

test("says the list isn't for the account when it may not read it", async () => {
  await act(async () =>
    render(
      <PartyListView
        locale="pt"
        role="referrer"
        caption="Referenciadores"
        allowed={Promise.resolve(false)}
        parties={Promise.resolve({ items: [], nextCursor: null })}
        perform={vi.fn()}
      />,
    ),
  );
  expect(screen.getByRole("note").textContent).toBe("Esta parte não está disponível para a sua conta.");
});
