// @vitest-environment happy-dom
import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { ItemLabel } from "@sharadox/platform-web-library/item-label";
import { renderJob } from "../test-fixture/job-render";
import { ITEMS } from "../test-fixture/job-fixture";
import type { Item } from "@sharadox/work-web-library/item-select/type";

afterEach(cleanup);
const open = (item: Item) =>
  renderJob(
    <ItemLabel
      locale="en"
      job={Promise.resolve({ number: "2027-0012" })}
      item={Promise.resolve(item)}
      client={Promise.resolve({ name: "Ana Margarida Ferreira dos Santos " })}
      siteAddress="https://platform.example.com"
    />,
  );

test("the item's label: the job's number, the client's surname and the item, the code, and Print", async () => {
  await open(ITEMS[1] as unknown as Item);
  expect(screen.getByText("2027-0012")).toBeTruthy();
  expect(screen.getByText("Santos · Wing armchair")).toBeTruthy();
  expect(screen.getByText("7K3M9QX2")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Print" })).toBeTruthy();
});

test("an item without a label code says so", async () => {
  await open({ ...ITEMS[1], labelCode: null } as unknown as Item);
  expect(screen.getByText("This item has no label code yet.")).toBeTruthy();
});
