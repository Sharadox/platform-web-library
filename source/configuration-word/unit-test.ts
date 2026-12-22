import { expect, test } from "vitest";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";

test("a configuration identifier's words in the reader's language, else the identifier", () => {
  const warehouse = configurationWord({ "platform.warehouse.showroom": "Showroom and Office" }, "warehouse");
  expect(warehouse("showroom")).toBe("Showroom and Office");
  expect(warehouse("workshop")).toBe("workshop");
});
