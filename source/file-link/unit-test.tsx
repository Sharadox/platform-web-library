// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { ComponentProps } from "react";
import { FileLink, isFileAddress } from "@sharadox/platform-web-library/file-link";

const prefetch = vi.fn();
vi.mock("next/link", () => ({
  default: ({ prefetch: given, ...properties }: ComponentProps<"a"> & { prefetch?: boolean }) => {
    prefetch(given);
    return <a {...properties} />;
  },
}));
afterEach(cleanup);

test("a stored file's link, never prefetched", () => {
  render(<FileLink href="/file/f1.pdf">PDF</FileLink>);
  expect(screen.getByRole("link", { name: "PDF" }).getAttribute("href")).toBe("/file/f1.pdf");
  expect(prefetch).toHaveBeenCalledWith(false);
});

test("tells a stored file's address from a page's", () => {
  expect(isFileAddress("/file/f1.pdf")).toBe(true);
  expect(isFileAddress("/en/work/1")).toBe(false);
});
