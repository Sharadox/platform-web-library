// @vitest-environment happy-dom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { itemLabelAddress, LabelSheet } from "@sharadox/platform-web-library/label-sheet";

afterEach(cleanup);

test("a label's QR code holds the platform's short scan address", () => {
  expect(itemLabelAddress("https://platform.example.com/", "7K3M9QXZ")).toBe("https://platform.example.com/s/7K3M9QXZ");
  expect(itemLabelAddress("https://platform.example.com", "7K3M9QXZ")).toBe("https://platform.example.com/s/7K3M9QXZ");
});

test("draws each item's label with the job's number, the words under it and the code to type, with Print", () => {
  render(
    <LabelSheet
      locale="en"
      siteAddress="https://platform.example.com"
      title="Labels · Job 2027-0012"
      labels={[
        { labelCode: "7K3M9QXZ", title: "2027-0012", subtitle: "Ferreira · Three-seat sofa" },
        { labelCode: "8P4N2RWT", title: "2027-0012" },
      ]}
    />,
  );
  const sheet = screen.getByRole("region", { name: "Labels 1" });
  expect(within(sheet).getByText("Ferreira · Three-seat sofa")).toBeTruthy();
  expect(within(sheet).getByText("7K3M9QXZ")).toBeTruthy();
  expect(within(sheet).getByText("8P4N2RWT")).toBeTruthy();
  expect(within(sheet).getAllByText("2027-0012")).toHaveLength(2);
  expect(screen.getByRole("button", { name: "Print" })).toBeTruthy();
});

test("draws a sheet without a title, and a label without words under its title", () => {
  render(
    <LabelSheet
      locale="pt"
      siteAddress="https://platform.example.com"
      labels={[{ labelCode: "9Q5R3STV", title: "2027-0013" }]}
    />,
  );
  expect(screen.getByText("9Q5R3STV")).toBeTruthy();
  expect(screen.getByText("2027-0013")).toBeTruthy();
});
