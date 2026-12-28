// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Suspense } from "react";
import { AllowedContent } from "@sharadox/platform-web-library/allowed-content";

afterEach(cleanup);

test("shows its content when the account may read it", async () => {
  await act(async () =>
    render(
      <Suspense fallback={<p>Waiting</p>}>
        <AllowedContent allowed={Promise.resolve(true)} notice="Not for you.">
          <p>Clients</p>
        </AllowedContent>
      </Suspense>,
    ),
  );
  expect(screen.getByText("Clients")).toBeTruthy();
  expect(screen.queryByRole("note")).toBeNull();
});

test("says so in its place when the account may not", async () => {
  await act(async () =>
    render(
      <Suspense fallback={<p>Waiting</p>}>
        <AllowedContent allowed={Promise.resolve(false)} notice="Not for you.">
          <p>Clients</p>
        </AllowedContent>
      </Suspense>,
    ),
  );
  expect(screen.queryByText("Clients")).toBeNull();
  expect(screen.getByRole("note").textContent).toBe("Not for you.");
});
