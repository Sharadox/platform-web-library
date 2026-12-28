// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { Suspense, use, useEffect, useState } from "react";
import { afterEach, expect, test, vi } from "vitest";

/** The page's data as the server sends it again: `refresh` swaps it for what the test hands over. */
const page = vi.hoisted(() => ({ swap: (() => {}) as (data: Promise<string>) => void, next: Promise.resolve("") }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => page.swap(page.next) }) }));

const { usePageRefresh } = await import("@sharadox/platform-web-library/page-refresh");

afterEach(cleanup);

/** What the page shows: its data once there. */
function Data({ data }: { data: Promise<string> }) {
  return <p>{use(data)}</p>;
}

/** A page whose data `refresh` reads again, handing the test the hook's refresh and the way to change its data. */
function Page({ onReady }: { onReady: (refresh: () => Promise<void>, swap: (data: Promise<string>) => void) => void }) {
  const [data, setData] = useState(Promise.resolve("Before"));
  const refresh = usePageRefresh();
  useEffect(() => onReady(refresh, setData), [onReady, refresh]);
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Data data={data} />
    </Suspense>
  );
}

test("answers once the page's data, read again, is drawn: the page as it was until then", async () => {
  let refresh: () => Promise<void> = async () => {};
  const ready = (given: typeof refresh, swap: typeof page.swap) => {
    refresh = given;
    page.swap = swap;
  };
  await act(async () => render(<Page onReady={ready} />));
  expect(screen.getByText("Before")).toBeTruthy();
  let arrive: (value: string) => void = () => {};
  page.next = new Promise((resolve) => (arrive = resolve));
  let answered = false;
  await act(async () => {
    void refresh().then(() => (answered = true));
  });
  // Still on its way: the page as it was, no fallback, and no answer yet.
  expect(screen.getByText("Before")).toBeTruthy();
  expect(answered).toBe(false);
  await act(async () => arrive("After"));
  expect(screen.getByText("After")).toBeTruthy();
  expect(answered).toBe(true);
});

test("several refreshes at once all answer when the page is drawn again", async () => {
  let refresh: () => Promise<void> = async () => {};
  const ready = (given: typeof refresh, swap: typeof page.swap) => {
    refresh = given;
    page.swap = swap;
  };
  await act(async () => render(<Page onReady={ready} />));
  page.next = Promise.resolve("Again");
  let answers: Promise<void[]> = Promise.resolve([]);
  // Inside act nothing is drawn until its callback ends: the answers are awaited after it.
  await act(async () => {
    answers = Promise.all([refresh(), refresh()]);
  });
  expect(await answers).toEqual([undefined, undefined]);
  expect(screen.getByText("Again")).toBeTruthy();
});
