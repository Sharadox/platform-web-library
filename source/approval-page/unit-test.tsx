// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ApprovalPage } from "@sharadox/platform-web-library/approval-page";
import { createFixtureScreen } from "../test-fixture/screen-fixture";
import { WORK_APPROVAL } from "../test-fixture/work-fixture";
import { expectPageFollow } from "../test-fixture/page-follow-expect";
import { expectTypingKept } from "../test-fixture/typing-keep-expect";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }) }));

afterEach(cleanup);

const draw = async (results: Record<string, unknown>) =>
  act(async () =>
    render(
      <ApprovalPage screen={createFixtureScreen({ results })} approvalId={WORK_APPROVAL.id} signInHref="/en/sign-in" />,
    ),
  );

test("the approval with Approve and Reject", async () => {
  await draw({
    "approval-read": (input: unknown) => {
      expect(input).toEqual({ approvalId: WORK_APPROVAL.id });
      return WORK_APPROVAL;
    },
  });
  expect(screen.getByRole("region", { name: "Approval" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Approve" })).toBeTruthy();
});

test("the client adds their files to the approval (a photo of the room, a fabric they like) and sees them", async () => {
  const asked: unknown[] = [];
  await draw({
    "approval-read": WORK_APPROVAL,
    "file-list": (input: unknown) => {
      asked.push(input);
      return {
        items: [{ fileId: "f1", contentType: "image/jpeg", byteSize: 2048, originalName: "fabric.jpg" }],
        nextCursor: null,
      };
    },
    "file-read": { address: "https://bucket.invalid/f1" },
  });
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(asked).toEqual([{ thing: "approval", thingId: WORK_APPROVAL.id }]);
  const files = screen.getByRole("region", { name: "Files" });
  expect(files.textContent).toContain("fabric.jpg");
  expect(files.querySelector("button")?.textContent).toContain("Add Files");
});

test("a change order's approval reads its change order", async () => {
  const asked: unknown[] = [];
  await draw({
    "approval-read": { ...WORK_APPROVAL, kind: "change-order", changeOrderId: "change" },
    "change-order-read": (input: unknown) => {
      asked.push(input);
      return Promise.reject(Object.assign(new Error("scope"), { reason: "scope" }));
    },
  });
  expect(asked).toEqual([{ changeOrderId: "change" }]);
});

test("signed out: Sign In", async () => {
  await draw({ "approval-read": () => Promise.reject(Object.assign(new Error("access"), { reason: "access" })) });
  expect(screen.getByRole("link", { name: /Sign In/ })).toBeTruthy();
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("reading the page again keeps what is being typed in Reject's form", async () => {
  await expectTypingKept(<PageFixture />, "Reject");
});
