// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ConfigurationAdd } from "@sharadox/platform-web-library/configuration-add";
import { inSection, sectionHead } from "../test-fixture/section-frame";

afterEach(cleanup);

const draw = (onSave: (form: FormData) => Promise<string | null>) =>
  render(
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      {inSection(
        <ConfigurationAdd
          locale="en"
          label="Add Work Type"
          note="A kind of work the workshop does."
          refusalField={(refusal) => (refusal === "Taken." ? "name" : null)}
          fields={(errorOn) => <TextField name="name" label="Name" error={errorOn("name")} />}
          onSave={onSave}
        />,
      )}
    </ToastProvider>,
  );
const type = (value: string) => fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value } });
const save = () => act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));

test("the button in the heading's row opens the form under the heading; Save sends it, closes and says so", async () => {
  const onSave = vi.fn<(form: FormData) => Promise<string | null>>(async () => null);
  draw(onSave);
  fireEvent.click(screen.getByRole("button", { name: "Add Work Type" }));
  expect(sectionHead().contains(screen.queryByRole("button", { name: "Add Work Type" }))).toBe(false);
  expect(screen.getByRole("heading", { name: "Add Work Type" })).toBeTruthy();
  type("Sewing");
  await save();
  expect(onSave.mock.calls[0]![0].get("name")).toBe("Sewing");
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  expect(screen.getByText("Saved.")).toBeTruthy();
});

test("a refusal on a field shows there, any other under the form, the form kept as typed", async () => {
  const onSave = vi.fn<(form: FormData) => Promise<string | null>>(async () => "Taken.");
  draw(onSave);
  fireEvent.click(screen.getByRole("button", { name: "Add Work Type" }));
  type("Sewing");
  await save();
  expect(screen.getAllByText("Taken.").length).toBeGreaterThan(0);
  // On its field: no line of its own under the form.
  expect(document.querySelector("form p[role=alert]")).toBeNull();
  onSave.mockResolvedValueOnce("The server didn't answer.");
  await save();
  expect(document.querySelector("form p[role=alert]")!.textContent).toBe("The server didn't answer.");
  expect((screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement).value).toBe("Sewing");
});
