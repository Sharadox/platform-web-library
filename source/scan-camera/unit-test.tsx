// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { QrCodeScannerProperties } from "@sharadox/qr-code-web-library/qr-code-scanner/type";

const navigation = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation }));
vi.mock("@sharadox/qr-code-web-library/qr-code-scanner", () => ({
  QrCodeScanner: ({ onRead, words }: QrCodeScannerProperties) => (
    <div>
      <button type="button" onClick={() => onRead("https://platform.example.com/s/7K3MQXZ9")}>
        {words.start}
      </button>
      <button type="button" onClick={() => onRead("https://example.com/about")}>
        {words.type}
      </button>
    </div>
  ),
}));

const { ScanCamera } = await import("@sharadox/platform-web-library/scan-camera");

afterEach(cleanup);

test("a code read opens its page, saying so meanwhile", async () => {
  render(<ScanCamera locale="en" />);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Start Camera" })));
  expect(navigation.push).toHaveBeenCalledWith("/en/s/7K3MQXZ9");
  expect(screen.getByRole("status").textContent).toBe("Opening…");
});

test("something that isn't a label says so, and opens nothing", async () => {
  navigation.push.mockReset();
  render(<ScanCamera locale="pt" />);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Escrever o Código" })));
  expect(navigation.push).not.toHaveBeenCalled();
  expect(screen.getByRole("alert").textContent).toContain("Isso não é uma etiqueta da plataforma.");
});
