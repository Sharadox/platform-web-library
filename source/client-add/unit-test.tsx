// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Suspense } from "react";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ClientAdd } from "@sharadox/platform-web-library/client-add";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(cleanup);

type Answer = { result: unknown } | { reason: string };
type Perform = (name: string, input?: unknown) => Promise<Answer>;
const ALL = ["client", "supplier", "referrer"] as const;
/** Chooses the party's Kind in the open form. */
const chooseKind = (kind: "Person" | "Company") => {
  fireEvent.click(screen.getByRole("combobox", { name: "Kind" }));
  fireEvent.click(screen.getByRole("option", { name: kind }));
};
const draw = async (
  roles: readonly ("client" | "supplier" | "referrer")[],
  perform = vi.fn<Perform>(async () => ({ result: { partyId: "x" } })),
) => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <Suspense>
          <ClientAdd locale="en" roles={Promise.resolve(roles)} perform={perform} />
        </Suspense>
      </ToastProvider>,
    ),
  );
  return perform;
};

test("Add Client opens the party form; Create makes the party through `party-create`, closes and reads the lists again", async () => {
  const perform = await draw(ALL);
  fireEvent.click(screen.getByRole("button", { name: "Add Client" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Vera Santos Interiores" } });
  chooseKind("Company");
  await act(async () => fireEvent.submit(dialog.querySelector("form")!));
  expect(perform).toHaveBeenCalledWith("party-create", expect.objectContaining({ name: "Vera Santos Interiores" }));
  expect(refresh).toHaveBeenCalled();
  expect(document.querySelector("dialog")!.hasAttribute("data-closing")).toBe(true);
});

test("a refused party keeps the form open with the reason", async () => {
  const perform = await draw(
    ALL,
    vi.fn(async (): Promise<Answer> => ({ reason: "tax-number-taken" })),
  );
  fireEvent.click(screen.getByRole("button", { name: "Add Client" }));
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Tecidos" } });
  chooseKind("Company");
  await act(async () => fireEvent.submit(screen.getByRole("dialog").querySelector("form")!));
  expect(perform).toHaveBeenCalled();
  expect(screen.getByRole("dialog")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
});

test("no Add button for an account that may add none", async () => {
  await draw([]);
  expect(screen.queryByRole("button")).toBeNull();
});

// A supplier made with Supplier ticked was saved as "Client, Supplier": the form opened with Client already ticked.
test("Add Supplier opens the form for a supplier only: the party made is a supplier, never also a client", async () => {
  const perform = await draw(ALL);
  fireEvent.click(screen.getByRole("button", { name: "Add Supplier" }));
  const dialog = screen.getByRole("dialog", { name: "Add Supplier" });
  expect((screen.getByRole("checkbox", { name: "Client" }) as HTMLInputElement).checked).toBe(false);
  expect((screen.getByRole("checkbox", { name: "Supplier" }) as HTMLInputElement).checked).toBe(true);
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Tecidos do Sul" } });
  await act(async () => fireEvent.submit(dialog.querySelector("form")!));
  expect(perform).toHaveBeenCalledWith("party-create", expect.objectContaining({ roles: ["supplier"] }));
});

// A supplier with a company's name was made a Person: the Kind started as Person in every Add form.
test("the Kind is a choice: a supplier starts as a Company, a client or a referrer as none, which must be chosen", async () => {
  const perform = await draw(ALL);
  fireEvent.click(screen.getByRole("button", { name: "Add Supplier" }));
  expect(screen.getByRole("combobox", { name: "Kind" }).textContent).toContain("Company");
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Têxteis Lda" } });
  await act(async () => fireEvent.submit(screen.getByRole("dialog").querySelector("form")!));
  expect(perform).toHaveBeenLastCalledWith("party-create", expect.objectContaining({ kind: "company" }));
  perform.mockClear();
  for (const role of ["Add Client", "Add Referrer"]) {
    fireEvent.click(screen.getByRole("button", { name: role }));
    const kind = screen.getByRole("combobox", { name: "Kind" });
    expect(kind.textContent).toContain("Choose a Kind");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Ana Silva" } });
    await act(async () => fireEvent.submit(screen.getByRole("dialog").querySelector("form")!));
    expect(perform).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("Choose whether it is a person or a company.");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
  }
});

test("only the roles the account may add have their button", async () => {
  await draw(["referrer"]);
  expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["Add Referrer"]);
});
