import { expect, test } from "vitest";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";

test("the example offers cards, whatever the amount", () => {
  expect(EXAMPLE_PLATFORM_CONFIGURATION.paymentMethods({ amount: 100, currency: "EUR" }, "consumer")).toEqual(["card"]);
});
