// @vitest-environment happy-dom
import { expect, test, vi } from "vitest";
import { downloadFile } from "@sharadox/platform-web-library/file-download";

test("a text is saved as a CSV file under its name, its address freed after", () => {
  const created = vi.fn<(blob: Blob) => string>(() => "blob:report");
  const revoked = vi.fn();
  Object.assign(URL, { createObjectURL: created, revokeObjectURL: revoked });
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    expect(this.download).toBe("time.csv");
    expect(this.href).toBe("blob:report");
  });
  downloadFile("time.csv", "a,b\n");
  expect(click).toHaveBeenCalledOnce();
  expect(created.mock.calls[0]![0].type).toBe("text/csv;charset=utf-8");
  expect(revoked).toHaveBeenCalledWith("blob:report");
  vi.restoreAllMocks();
});
