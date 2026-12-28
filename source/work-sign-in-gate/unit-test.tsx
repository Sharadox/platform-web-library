// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { WorkSignInGate } from "@sharadox/platform-web-library/work-sign-in-gate";
import type { WorkAccess } from "@sharadox/platform-web-library/work-access-read/type";

afterEach(cleanup);

const draw = async (access: WorkAccess, signInHref?: string) =>
  act(async () =>
    render(
      <WorkSignInGate
        locale="en"
        access={Promise.resolve(access)}
        {...(signInHref === undefined ? {} : { signInHref })}
      >
        <p>The quotation</p>
      </WorkSignInGate>,
    ),
  );

test("open: what the page shows", async () => {
  await draw("open", "/en/sign-in");
  expect(screen.getByText("The quotation")).toBeTruthy();
});

test("signed out: Sign In, coming back here, and nothing of the thing", async () => {
  await draw("sign-in", "/en/authentication?return=%2Fen%2Fquotation%2F1");
  expect(screen.queryByText("The quotation")).toBeNull();
  expect(screen.getByRole("heading", { name: "Sign In to Continue" })).toBeTruthy();
  expect(screen.getByRole("link", { name: /Sign In/ }).getAttribute("href")).toBe(
    "/en/authentication?return=%2Fen%2Fquotation%2F1",
  );
});

test("another's thing, or a missing one, says so; without a sign-in page, no button", async () => {
  await draw("not-yours", "/en/sign-in");
  expect(screen.getByRole("heading", { name: "This Isn't on Your Account" })).toBeTruthy();
  expect(screen.getByRole("link", { name: /Sign In/ })).toBeTruthy();
  cleanup();
  await draw("missing");
  expect(screen.getByRole("heading", { name: "Nothing Here" })).toBeTruthy();
  expect(screen.queryByRole("link")).toBeNull();
});

test("a quiet gate shows nothing when the thing can't show", async () => {
  await act(async () =>
    render(
      <WorkSignInGate locale="en" access={Promise.resolve("sign-in" as const)} quiet>
        <p>The quotation</p>
      </WorkSignInGate>,
    ),
  );
  expect(document.body.textContent).toBe("");
});
