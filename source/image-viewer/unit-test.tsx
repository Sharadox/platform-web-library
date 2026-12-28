// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { ImageViewer } from "@sharadox/platform-web-library/image-viewer";

afterEach(cleanup);
const IMAGES = [
  { key: "a", name: "Before.jpg", address: "https://files.example.com/a.jpg" },
  { key: "b", name: "Fabric.png", address: "https://files.example.com/b.png", staffOnly: true },
  { key: "c", name: "After.webp", address: "https://files.example.com/c.webp" },
];

/** The viewer as a page keeps it. */
function Viewer({ start = 0, onChange }: { start?: number | null; onChange?: (index: number | null) => void }) {
  const [index, setIndex] = useState<number | null>(start);
  return (
    <ImageViewer
      locale="en"
      images={IMAGES}
      index={index}
      onIndexChange={(next) => {
        onChange?.(next);
        setIndex(next);
      }}
    />
  );
}

test("shows the chosen image with its name and place, and moves with the buttons, round", () => {
  render(<Viewer />);
  expect(screen.getByRole("img", { name: "Before.jpg" }).getAttribute("src")).toBe(IMAGES[0]!.address);
  expect(screen.getByText("1 of 3")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByRole("img", { name: "Fabric.png" })).toBeTruthy();
  expect(screen.getByText("Staff Only")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Previous" }));
  fireEvent.click(screen.getByRole("button", { name: "Previous" }));
  expect(screen.getByRole("img", { name: "After.webp" })).toBeTruthy();
  expect(screen.getByText("3 of 3")).toBeTruthy();
});

test("the arrow keys move too, other keys don't, and closing says so", () => {
  const onChange = vi.fn();
  render(<Viewer start={2} onChange={onChange} />);
  const image = screen.getByRole("img", { name: "After.webp" });
  fireEvent.keyDown(image, { key: "ArrowRight" });
  expect(screen.getByRole("img", { name: "Before.jpg" })).toBeTruthy();
  fireEvent.keyDown(screen.getByRole("img", { name: "Before.jpg" }), { key: "ArrowLeft" });
  expect(screen.getByRole("img", { name: "After.webp" })).toBeTruthy();
  fireEvent.keyDown(screen.getByRole("img", { name: "After.webp" }), { key: "Enter" });
  expect(screen.getByRole("img", { name: "After.webp" })).toBeTruthy();
  fireEvent.click(screen.getAllByRole("button", { name: "Close" })[0]!);
  expect(onChange).toHaveBeenLastCalledWith(null);
});

test("one image has no moving buttons, and nothing chosen shows nothing", () => {
  render(<ImageViewer locale="pt" images={IMAGES.slice(0, 1)} index={0} onIndexChange={() => {}} />);
  expect(screen.queryByRole("button", { name: "Seguinte" })).toBeNull();
  expect(screen.getByText("1 de 1")).toBeTruthy();
  cleanup();
  render(<ImageViewer locale="en" images={IMAGES} index={null} onIndexChange={() => {}} />);
  expect(screen.queryByRole("img")).toBeNull();
});
