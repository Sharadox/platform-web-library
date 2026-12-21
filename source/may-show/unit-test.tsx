// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { MayShow } from "@sharadox/platform-web-library/may-show";

afterEach(cleanup);

test("what the account may see shows once known, the rest never", async () => {
  await act(async () =>
    render(
      <>
        <MayShow allowed={Promise.resolve(true)}>
          <p>Supplier Orders</p>
        </MayShow>
        <MayShow allowed={Promise.resolve(false)}>
          <p>Transfers</p>
        </MayShow>
        <MayShow allowed={true}>
          <p>Arrivals</p>
        </MayShow>
      </>,
    ),
  );
  expect(screen.getByText("Supplier Orders")).toBeTruthy();
  expect(screen.getByText("Arrivals")).toBeTruthy();
  expect(screen.queryByText("Transfers")).toBeNull();
});
