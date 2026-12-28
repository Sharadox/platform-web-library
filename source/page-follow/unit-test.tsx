// @vitest-environment happy-dom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const { usePageFollow } = await import("@sharadox/platform-web-library/page-follow");

/** A page following changes made by others. */
function Page({ everySeconds }: { everySeconds?: number }) {
  usePageFollow(everySeconds);
  return null;
}

let hidden = false;
beforeEach(() => {
  vi.useFakeTimers();
  refresh.mockClear();
  hidden = false;
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => (hidden ? "hidden" : "visible"),
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const wait = (seconds: number) => act(async () => vi.advanceTimersByTime(seconds * 1000));
const show = (shown: boolean) =>
  act(async () => {
    hidden = !shown;
    document.dispatchEvent(new Event("visibilitychange"));
  });

test("reads the page again every 30 seconds while it is seen, never while hidden", async () => {
  await act(async () => render(<Page />));
  expect(refresh).not.toHaveBeenCalled();
  await wait(29);
  expect(refresh).not.toHaveBeenCalled();
  await wait(1);
  expect(refresh).toHaveBeenCalledTimes(1);
  await show(false);
  await wait(90);
  expect(refresh).toHaveBeenCalledTimes(1);
});

test("reads it again as soon as the tab is seen again or the window has the focus back", async () => {
  await act(async () => render(<Page everySeconds={60} />));
  await show(false);
  await show(true);
  expect(refresh).toHaveBeenCalledTimes(1);
  await act(async () => window.dispatchEvent(new Event("focus")));
  expect(refresh).toHaveBeenCalledTimes(2);
  await wait(60);
  expect(refresh).toHaveBeenCalledTimes(3);
});

test("never asks again while a refresh is still on its way", async () => {
  await act(async () => render(<Page />));
  // Two signals at once (the focus and the tab seen): one refresh.
  await act(async () => {
    window.dispatchEvent(new Event("focus"));
    window.dispatchEvent(new Event("focus"));
  });
  expect(refresh).toHaveBeenCalledTimes(1);
  // Drawn, the next signal asks again.
  await act(async () => window.dispatchEvent(new Event("focus")));
  expect(refresh).toHaveBeenCalledTimes(2);
});

test("stops following once the page is left", async () => {
  const { unmount } = await act(async () => render(<Page />));
  unmount();
  await wait(60);
  await act(async () => window.dispatchEvent(new Event("focus")));
  expect(refresh).not.toHaveBeenCalled();
});

test("reads it again when the browser brings the page back from its cache (Back after signing in or out elsewhere)", async () => {
  await act(async () => render(<Page />));
  const shown = (persisted: boolean) => Object.assign(new Event("pageshow"), { persisted });
  await act(async () => window.dispatchEvent(shown(false)));
  expect(refresh).not.toHaveBeenCalled();
  await act(async () => window.dispatchEvent(shown(true)));
  expect(refresh).toHaveBeenCalledTimes(1);
});
