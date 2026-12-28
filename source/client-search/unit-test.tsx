// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ClientSearch } from "@sharadox/platform-web-library/client-search";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/en/client" }));

beforeEach(() => push.mockClear());
afterEach(cleanup);

test("searching narrows the page's lists by the address's `search`, without a reload", () => {
  render(<ClientSearch locale="en" />);
  const field = screen.getByRole("searchbox", { name: "Search" });
  fireEvent.change(field, { target: { value: "  Graça Magalhães " } });
  fireEvent.submit(screen.getByRole("search"));
  expect(push).toHaveBeenCalledWith("/en/client?search=Gra%C3%A7a+Magalh%C3%A3es");
  expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
});

test("an empty search, or Clear, shows every party again", () => {
  render(<ClientSearch locale="pt" search="tecidos" />);
  expect((screen.getByRole("searchbox", { name: "Procurar" }) as HTMLInputElement).value).toBe("tecidos");
  fireEvent.click(screen.getByRole("button", { name: "Limpar" }));
  expect(push).toHaveBeenCalledWith("/en/client");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: " " } });
  fireEvent.submit(screen.getByRole("search"));
  expect(push).toHaveBeenLastCalledWith("/en/client");
});
