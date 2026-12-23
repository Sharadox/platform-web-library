// @vitest-environment happy-dom
import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import { usePhoneMenu } from "@sharadox/platform-web-library/phone-menu-read";

function Shown() {
  const phone = usePhoneMenu();
  return <p>{`${phone.shown} ${phone.slot === null}`}</p>;
}

test("on the server there is no phone menu: nothing shows, no slot, even with a toggle in the page", () => {
  const toggle = document.createElement("button");
  toggle.setAttribute("data-menu-toggle", "");
  document.body.append(toggle);
  expect(renderToString(<Shown />)).toBe("<p>false true</p>");
  toggle.remove();
});
