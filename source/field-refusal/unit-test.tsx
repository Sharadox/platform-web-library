// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { FieldRefusal } from "@sharadox/platform-web-library/field-refusal";

afterEach(cleanup);

test("a refusal about a field without an error of its own (a select, a group of checkboxes) is said under it", () => {
  render(<FieldRefusal id="tax-rate-error" error="That tax rate isn't one of the company's." />);
  const alert = screen.getByRole("alert");
  expect(alert.textContent).toBe("That tax rate isn't one of the company's.");
  expect(alert.id).toBe("tax-rate-error");
});

test("nothing without a refusal", () => {
  const { container } = render(<FieldRefusal error={null} />);
  expect(container.innerHTML).toBe("");
});
