import { act, render } from "@testing-library/react";
import type { ReactElement } from "react";
import { expect } from "vitest";
import type { Mock } from "vitest";

/**
 * Expects a page to follow what others change (`PageFollower`): drawn, once the window has the focus back, it reads
 * the page again (`router.refresh`, the test's mock) exactly once.
 *
 * @example
 * await expectPageFollow(<QuotationPageFixture />, refresh);
 */
export async function expectPageFollow(element: ReactElement, refresh: Mock): Promise<void> {
  await act(async () => render(element));
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  refresh.mockClear();
  await act(async () => window.dispatchEvent(new Event("focus")));
  expect(refresh).toHaveBeenCalledTimes(1);
}
