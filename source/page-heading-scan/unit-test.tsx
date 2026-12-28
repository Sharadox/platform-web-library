// @vitest-environment happy-dom
/// <reference types="vite/client" />
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { Suspense } from "react";
import type { ComponentType, ReactNode } from "react";
import { repeatedHeadings } from "../test-fixture/heading-repeat";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/en",
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(cleanup);

// Every page's fixture (and the section views drawn alone), as the site draws it: under a Suspense boundary.
const fixtures = import.meta.glob<{ default: ComponentType }>("../*/test-fixture/index.tsx", { eager: true });

test("the page fixtures are all scanned", () => {
  expect(Object.keys(fixtures).length).toBeGreaterThan(30);
});

test.each(Object.entries(fixtures).map(([path, module]) => [path.split("/")[1], module.default] as const))(
  "%s shows each title once: no section heading repeated by its card's title",
  async (_name, Fixture) => {
    // A fixture drawn on the server (async) is awaited first, as React Server Components do.
    const element =
      Fixture.constructor.name === "AsyncFunction" ? await (Fixture as () => Promise<ReactNode>)() : <Fixture />;
    const { container } = await act(async () =>
      render(
        <ToastProvider label="Notifications" dismissLabel="Dismiss">
          <Suspense>{element}</Suspense>
        </ToastProvider>,
      ),
    );
    await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(repeatedHeadings(container)).toEqual([]);
  },
);
