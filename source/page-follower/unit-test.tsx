// @vitest-environment happy-dom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const { PageFollower } = await import("@sharadox/platform-web-library/page-follower");

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test("draws nothing, and reads the page again every given number of seconds", async () => {
  vi.useFakeTimers();
  const { container } = await act(async () => render(<PageFollower everySeconds={5} />));
  expect(container.innerHTML).toBe("");
  await act(async () => vi.advanceTimersByTime(5000));
  expect(refresh).toHaveBeenCalledTimes(1);
});
