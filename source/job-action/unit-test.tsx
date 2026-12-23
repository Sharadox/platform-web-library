// @vitest-environment happy-dom
import { act, cleanup, renderHook, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { useJobAction, useJobCall, useJobSave } from "@sharadox/platform-web-library/job-action";
import type { ReactNode } from "react";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
afterEach(() => {
  cleanup();
  refresh.mockClear();
});
const wrapper = ({ children }: { children: ReactNode }) => (
  <ToastProvider label="Notifications" dismissLabel="Dismiss">
    {children}
  </ToastProvider>
);

test("a change done says so and reads the page again; a refused one explains why and reads nothing", async () => {
  const { result } = renderHook(() => useJobAction("en"), { wrapper });
  let done: boolean | undefined;
  await act(async () => {
    done = await result.current(async () => ({ result: null }), "Saved.");
  });
  expect(done).toBe(true);
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Saved.")).toBeTruthy();
  await act(async () => {
    done = await result.current(async () => ({ reason: "scope" }));
  });
  expect(done).toBe(false);
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(screen.getByText("This isn't yours to change.")).toBeTruthy();
});

test("a save runs its changes in order, stops at the first refusal and explains it", async () => {
  const { result } = renderHook(() => useJobSave("en"));
  const first = vi.fn(async () => ({ result: null }));
  const refused = vi.fn(async () => ({ reason: "scope" }));
  const never = vi.fn(async () => ({ result: null }));
  expect(await result.current([first, refused, never])).toBe("This isn't yours to change.");
  expect(never).not.toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
  expect(await result.current([async () => Promise.reject(new Error("offline"))])).toBe(
    "That didn't work. Please try again.",
  );
  expect(await result.current([first])).toBeNull();
  expect(refresh).toHaveBeenCalledTimes(1);
});

test("a call answers as a screen answer and reads the page again when done", async () => {
  const perform = vi.fn(async (name: string) => (name === "fine" ? { result: 1 } : { reason: "scope" }));
  const { result } = renderHook(() => useJobCall(perform, "en", { "item-missing": {} }));
  expect(await result.current("fine", { a: 1 })).toBeNull();
  expect(perform).toHaveBeenCalledWith("fine", { a: 1 });
  expect(refresh).toHaveBeenCalledTimes(1);
  // A reason the screen's words don't know comes already in words; one they know stays its key.
  expect(await result.current("refused")).toEqual({ reason: "This isn't yours to change." });
  perform.mockResolvedValueOnce({ reason: "item-missing" });
  expect(await result.current("gone")).toEqual({ reason: "item-missing" });
  expect(refresh).toHaveBeenCalledTimes(1);
});
