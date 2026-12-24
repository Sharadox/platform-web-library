import { act, fireEvent, render, screen } from "@testing-library/react";
import { cloneElement, startTransition, type ReactElement } from "react";
import { expect } from "vitest";

const TYPED = "Typed by hand";
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));

/** The text fields a person can type in now (shown, neither disabled nor read-only). */
function typable(): HTMLInputElement[] {
  return [
    ...screen.queryAllByRole("textbox"),
    ...screen.queryAllByRole("searchbox"),
    ...screen.queryAllByRole("spinbutton"),
  ].filter(
    (field) => !(field as HTMLInputElement).disabled && !(field as HTMLInputElement).readOnly,
  ) as HTMLInputElement[];
}

/**
 * Expects a followed page to keep what someone is typing when it is read again: draws the page, types in every text
 * field it shows, then draws it again as `router.refresh()` does (the same page, its reads made again, in a
 * transition), and expects every field still there with what was typed. A field that is drawn anew (a section keyed by
 * its data, or a fallback shown again) would lose it. `open` names the button that shows the form first (Edit, Add…).
 *
 * @example
 * await expectTypingKept(<ClientPageFixture />, "Add Note");
 */
export async function expectTypingKept(element: ReactElement, open?: string): Promise<void> {
  const { rerender } = await act(async () => render(element));
  await settle();
  if (open) {
    const button = screen.getAllByRole("button", { name: open }).find((one) => !(one as HTMLButtonElement).disabled)!;
    await act(async () => fireEvent.click(button));
    await settle();
  }
  const fields = typable();
  expect(fields.length).toBeGreaterThan(0);
  const typed = fields.map((field) => (field.type === "number" ? "7" : TYPED));
  fields.forEach((field, index) => fireEvent.change(field, { target: { value: typed[index] } }));
  await act(async () => startTransition(() => rerender(cloneElement(element))));
  await settle();
  expect(fields.map((field) => field.isConnected && field.value)).toEqual(typed);
}
