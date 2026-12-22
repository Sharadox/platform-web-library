// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { ApprovalCard } from "@sharadox/platform-web-library/approval-card";

afterEach(cleanup);
const APPROVAL = {
  id: "a1",
  jobId: "j1",
  title: "Velvet in Emerald Green",
  kind: "material" as const,
  state: "sent" as const,
  changeOrderId: null,
  createdAt: new Date("2027-01-04T10:00:00Z"),
};

test("shows the title, its kind and state, its description, and its actions", () => {
  render(
    <ApprovalCard
      locale="en"
      approval={{ ...APPROVAL, description: "The fabric for the sofa's seat and back." }}
      actions={<button type="button">Withdraw</button>}
    />,
  );
  expect(screen.getByRole("heading", { name: "Velvet in Emerald Green" })).toBeTruthy();
  expect(screen.getByText("Material")).toBeTruthy();
  expect(screen.getByText("Waiting for the Client")).toBeTruthy();
  expect(screen.getByText("The fabric for the sofa's seat and back.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Withdraw" })).toBeTruthy();
});

test("a change order shows its totals, a rejected one the client's comment, and a link leads to its page", () => {
  const euro = (amount: number) => ({ amount, currency: "EUR" });
  render(
    <ApprovalCard
      locale="pt"
      approval={{
        ...APPROVAL,
        kind: "change-order",
        state: "rejected",
        changeOrderId: "c1",
        rejected: { comment: "Prefiro o azul." },
      }}
      changeOrder={{ totalBefore: euro(100_000), totalAfter: euro(112_000), difference: euro(12_000) }}
      href="/pt/approval/a1"
    />,
  );
  expect(screen.getByRole("link", { name: "Velvet in Emerald Green" }).getAttribute("href")).toBe("/pt/approval/a1");
  expect(screen.getByText("Alteração")).toBeTruthy();
  expect(screen.getByText("Rejeitado")).toBeTruthy();
  expect(screen.getByText("Prefiro o azul.")).toBeTruthy();
  expect(screen.getByRole("list", { name: "Alteração" }).textContent!.replaceAll("\u00a0", " ")).toBe(
    "Total Antes1000,00 €Total Depois1120,00 €Diferença120,00 €",
  );
});

test("hidden totals (null) show no amounts", () => {
  render(
    <ApprovalCard
      locale="en"
      approval={{ ...APPROVAL, kind: "change-order" }}
      changeOrder={{ totalBefore: null, totalAfter: null, difference: null }}
    />,
  );
  expect(screen.getByRole("list", { name: "Change Order" }).textContent).toBe("Total BeforeTotal AfterDifference");
});
