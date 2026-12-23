// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { FileList, writeByteSize } from "@sharadox/platform-web-library/file-list";

// next/link's own props, to see what it was told about prefetching.
const linked = vi.hoisted(() => [] as { href: string; prefetch?: unknown }[]);
vi.mock("next/link", async (original) => {
  const { default: Link } = await original<typeof import("next/link")>();
  return {
    default: (properties: Parameters<typeof Link>[0]) => {
      linked.push({ href: String(properties.href), prefetch: properties.prefetch });
      return <Link {...properties} />;
    },
  };
});

afterEach(() => {
  cleanup();
  linked.length = 0;
});
const FILES = [
  {
    id: "f1",
    name: "Sofa before reupholstering.jpg",
    contentType: "image/jpeg",
    byteSize: 2_480_000,
    address: "https://files.example.com/f1.jpg",
  },
  {
    id: "f2",
    name: "Fabric sample.png",
    contentType: "image/png",
    byteSize: 820_000,
    address: "https://files.example.com/f2.png",
    previewAddress: "https://files.example.com/f2-small.png",
    staffOnly: true,
  },
  {
    id: "f3",
    name: "Measurements.pdf",
    contentType: "application/pdf",
    byteSize: 640,
    address: "https://files.example.com/f3.pdf",
  },
];

test("sizes are written the locale's way", () => {
  expect(writeByteSize(640, "en")).toBe("640 byte");
  expect(writeByteSize(820_000, "en")).toBe("801 kB");
  expect(writeByteSize(2_480_000, "pt")).toBe("2,4 MB");
});

test("lists each file with its size, Staff Only, Open in a new tab and the actions it is given", () => {
  render(
    <FileList
      locale="en"
      caption="Files"
      files={FILES}
      actions={(file) => <button type="button">Remove {file.name}</button>}
    />,
  );
  const items = within(screen.getByRole("list", { name: "Files" })).getAllByRole("listitem");
  expect(items).toHaveLength(3);
  expect(within(items[1]!).getByText("Staff Only")).toBeTruthy();
  expect(within(items[0]!).queryByText("Staff Only")).toBeNull();
  const open = within(items[2]!).getByRole("link", { name: "Open Measurements.pdf" });
  expect(open.getAttribute("href")).toBe("https://files.example.com/f3.pdf");
  expect(open.getAttribute("target")).toBe("_blank");
  expect(within(items[2]!).getByText("640 byte")).toBeTruthy();
  expect(within(items[2]!).getByText("Document")).toBeTruthy();
  expect(within(items[2]!).getByRole("button", { name: "Remove Measurements.pdf" })).toBeTruthy();
  expect(items[1]!.querySelector("img")!.getAttribute("src")).toBe(FILES[1]!.previewAddress);
});

test("Open never prefetches a stored file's address (`/file/…` answers with a redirect to storage)", () => {
  render(<FileList locale="en" caption="Files" files={[{ ...FILES[2]!, address: "/file/f3.pdf" }]} />);
  expect(screen.getByRole("link", { name: "Open Measurements.pdf" }).getAttribute("href")).toBe("/file/f3.pdf");
  expect(linked.filter((link) => link.href === "/file/f3.pdf").every((link) => link.prefetch === false)).toBe(true);
  expect(linked.some((link) => link.href === "/file/f3.pdf")).toBe(true);
});

test("an image opens in the viewer, which moves among the images only", () => {
  render(<FileList locale="en" caption="Photos" files={FILES} />);
  fireEvent.click(screen.getByRole("button", { name: "View Fabric sample.png" }));
  expect(screen.getByRole("img", { name: "Fabric sample.png" }).getAttribute("src")).toBe(FILES[1]!.address);
  expect(screen.getByText("2 of 2")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByRole("img", { name: "Sofa before reupholstering.jpg" })).toBeTruthy();
  fireEvent.click(screen.getAllByRole("button", { name: "Close" })[0]!);
});

test("with no file it says so, and the empty state can be replaced", () => {
  render(<FileList locale="pt" caption="Ficheiros" files={[]} />);
  expect(screen.getByRole("heading", { name: "Sem Ficheiros" })).toBeTruthy();
  cleanup();
  render(<FileList locale="en" caption="Files" files={[]} empty={<p>Nothing yet.</p>} />);
  expect(screen.getByText("Nothing yet.")).toBeTruthy();
});

test("with readAddress, Open and the viewer read a fresh address when used, as the listed one lasts a minute", async () => {
  const tab = { opener: {} as unknown, location: { href: "" } };
  const open = vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
  const readAddress = vi.fn(async (file: { id: string }) =>
    file.id === "f3" ? `https://fresh.example/${file.id}` : null,
  );
  render(<FileList locale="en" caption="Files" files={FILES} readAddress={readAddress} />);
  await act(async () => fireEvent.click(screen.getByRole("link", { name: "Open Measurements.pdf" })));
  expect(open).toHaveBeenCalledWith("about:blank", "_blank");
  expect(tab.opener).toBeNull();
  expect(tab.location.href).toBe("https://fresh.example/f3");
  // An address it can't read again keeps the listed one.
  await act(async () => fireEvent.click(screen.getByRole("link", { name: "Open Fabric sample.png" })));
  expect(tab.location.href).toBe(FILES[1]!.address);
  // A tab the browser blocked: nothing to send it to.
  open.mockReturnValue(null);
  await act(async () => fireEvent.click(screen.getByRole("link", { name: "Open Measurements.pdf" })));
  // A viewed image whose address can't be read again keeps the listed one.
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "View Sofa before reupholstering.jpg" })));
  expect(screen.getByRole("img", { name: "Sofa before reupholstering.jpg" }).getAttribute("src")).toBe(
    FILES[0]!.address,
  );
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Close" })[0]!));
  readAddress.mockImplementation(async (file) => `https://fresh.example/${file.id}`);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "View Fabric sample.png" })));
  expect(screen.getByRole("img", { name: "Fabric sample.png" }).getAttribute("src")).toBe("https://fresh.example/f2");
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Next" })));
  expect(screen.getByRole("img", { name: "Sofa before reupholstering.jpg" }).getAttribute("src")).toBe(
    "https://fresh.example/f1",
  );
  open.mockRestore();
});
