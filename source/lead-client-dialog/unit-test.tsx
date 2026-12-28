// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { LeadClientDialog } from "@sharadox/platform-web-library/lead-client-dialog";
import type { LeadContact } from "@sharadox/platform-web-library/lead-contact-read/type";

afterEach(cleanup);

type Answer = { result: unknown } | { reason: string };
const draw = (perform: (name: string, input?: unknown) => Promise<Answer>, contact: LeadContact | null) => {
  const onDone = vi.fn();
  const view = render(<LeadClientDialog locale="pt" perform={perform} contact={contact} onDone={onDone} />);
  return { onDone, view };
};

test("closed while there is no lead to ask about; opened for one, its search starts from its Email without a name", () => {
  const { view, onDone } = draw(vi.fn(), null);
  expect(screen.queryByRole("searchbox")).toBeNull();
  view.rerender(
    <LeadClientDialog
      locale="pt"
      perform={vi.fn()}
      contact={{ name: null, email: "ana@example.com", telephone: null }}
      onDone={onDone}
    />,
  );
  expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("ana@example.com");
  expect(screen.getByText("Escolher o Cliente")).toBeTruthy();
});

test("the search: what it found with each Email, nobody found, or its refusal in words", async () => {
  const perform = vi.fn(async (): Promise<Answer> => ({
    result: { items: [{ id: "p1", name: "Ana Silva", email: "ana@example.com" }], nextCursor: null },
  }));
  const { onDone } = draw(perform, { name: "Ana", email: null, telephone: null });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Pesquisar" })));
  expect(screen.getByText("ana@example.com")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Escolher Ana Silva" }));
  expect(onDone).toHaveBeenCalledWith("p1");
  perform.mockResolvedValue({ result: { items: [], nextCursor: null } });
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Zé" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Pesquisar" })));
  expect(perform).toHaveBeenLastCalledWith("party-list", { search: "Zé" });
  expect(screen.getByText("Nenhum cliente encontrado.")).toBeTruthy();
  perform.mockResolvedValue({ reason: "authorization" });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Pesquisar" })));
  expect(screen.getByRole("alert").textContent).toBeTruthy();
});

test("a new client without an Email goes without one; closing the dialog answers none", async () => {
  const perform = vi.fn(async (): Promise<Answer> => ({ result: { partyId: "p2" } }));
  const { onDone } = draw(perform, { name: "Rui", email: null, telephone: null });
  const form = screen.getByRole("form", { name: "Novo Cliente" });
  await act(async () => fireEvent.click(within(form).getByRole("button", { name: "Adicionar Cliente" })));
  expect(perform).toHaveBeenCalledWith("party-create", { name: "Rui", kind: "person", roles: ["client"] });
  expect(onDone).toHaveBeenCalledWith("p2");
  fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
  expect(onDone).toHaveBeenLastCalledWith(null);
});
