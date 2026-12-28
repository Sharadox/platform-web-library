// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { BlockerList, describeBlocker } from "@sharadox/platform-web-library/blocker-list";

afterEach(cleanup);

test("each blocker in words, for staff and for the client", () => {
  expect(describeBlocker({ kind: "material", subject: "Linen Fabric" }, "client", "en")).toBe(
    "Waiting for Linen Fabric From the Supplier",
  );
  expect(describeBlocker({ kind: "material" }, "staff", "en")).toBe("Waiting for Material From the Supplier");
  expect(describeBlocker({ kind: "material", subject: "Foam", source: "stock" }, "staff", "en")).toBe(
    "Not Enough Foam in Stock",
  );
  expect(describeBlocker({ kind: "material", source: "stock" }, "staff", "pt")).toBe(
    "Sem Material Suficiente em Stock",
  );
  expect(describeBlocker({ kind: "approval" }, "client", "en")).toBe("Waiting for Your Approval");
  expect(describeBlocker({ kind: "approval" }, "staff", "en")).toBe("Waiting for the Client's Approval");
  expect(describeBlocker({ kind: "payment" }, "client", "pt")).toBe("À Espera do Seu Pagamento");
  expect(describeBlocker({ kind: "appointment" }, "staff", "en")).toBe("Waiting for a Visit to Be Booked");
  expect(describeBlocker({ kind: "dependency", subject: "Sewing" }, "staff", "en")).toBe("Waiting for Sewing");
  expect(describeBlocker({ kind: "dependency", subject: null }, "client", "en")).toBe("Waiting for Earlier Work");
  expect(describeBlocker({ kind: "dependency" }, "staff", "en")).toBe("Waiting for Another Task");
});

test("a list of what a task waits for, with the day each is expected; the same reason only once", () => {
  render(
    <BlockerList
      locale="en"
      audience="client"
      blockers={[
        { kind: "material", subject: "Linen Fabric", expectedOn: "2027-01-04" },
        { kind: "material", subject: "Linen Fabric", expectedOn: "2027-01-04" },
        { kind: "approval", expectedOn: null },
      ]}
    />,
  );
  const list = screen.getByRole("list", { name: "What It Waits For" });
  const items = screen.getAllByRole("listitem");
  expect(list).toBeTruthy();
  expect(items).toHaveLength(2);
  expect(items[0]!.textContent).toBe("Waiting for Linen Fabric From the SupplierExpected 4 January 2027");
  expect(items[1]!.textContent).toBe("Waiting for Your Approval");
});

test("nothing at all when nothing blocks; a name of its own when given", () => {
  const { container } = render(<BlockerList locale="pt" audience="staff" blockers={[]} />);
  expect(container.innerHTML).toBe("");
  render(<BlockerList locale="pt" audience="staff" label="Bloqueios" blockers={[{ kind: "payment" }]} />);
  expect(screen.getByRole("list", { name: "Bloqueios" }).textContent).toBe("À Espera do Pagamento do Cliente");
});
