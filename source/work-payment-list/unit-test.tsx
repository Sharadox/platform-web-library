// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { WorkPaymentList } from "@sharadox/platform-web-library/work-payment-list";
import { WORK_REQUESTS } from "../test-fixture/work-fixture";
import type { ShownPaymentRequest } from "@sharadox/platform-web-library/payment-request-card/type";

afterEach(cleanup);

const perform = async () => ({ result: null });
const draw = async (requests: readonly ShownPaymentRequest[], numberingStyle?: "name" | "code") =>
  act(async () =>
    render(
      <WorkPaymentList
        locale="en"
        perform={perform}
        requests={Promise.resolve(requests)}
        methods={["card", "mb-way"]}
        {...(numberingStyle ? { numberingStyle } : {})}
      />,
    ),
  );

test("each request sent to the client on its card, paid ones too, drafts and canceled ones left out", async () => {
  await draw([
    ...WORK_REQUESTS,
    { ...WORK_REQUESTS[1]!, id: "draft", number: "2027-0099", state: "draft" },
    { ...WORK_REQUESTS[1]!, id: "canceled", number: "2027-0098", state: "canceled" },
  ]);
  for (const request of WORK_REQUESTS)
    expect(screen.getAllByText(new RegExp(request.number)).length).toBeGreaterThan(0);
  expect(screen.queryByText(/2027-0099/)).toBeNull();
  expect(screen.queryByText(/2027-0098/)).toBeNull();
});

test("none yet says so", async () => {
  await draw([]);
  expect(screen.getByText("No Payments Yet")).toBeTruthy();
});

test("each card is named after its request: its full name and number, or its code when the numbering style says so", async () => {
  const [first] = WORK_REQUESTS;
  await draw([first!]);
  expect(screen.getByText(`Payment Request ${first!.number}`)).toBeTruthy();
  cleanup();
  await draw([first!], "code");
  expect(screen.getByText(`PP ${first!.number}`)).toBeTruthy();
});
