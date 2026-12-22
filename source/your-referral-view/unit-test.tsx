// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { YourReferralView } from "@sharadox/platform-web-library/your-referral-view";
import { PARTY } from "@sharadox/platform-web-library/test-fixture/finance-data";
import { CODES, SUMMARY } from "@sharadox/platform-web-library/test-fixture/referral-data";
import type { YourReferralSectionProperties } from "@sharadox/referral-web-library/your-referral-section/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

const shown: YourReferralSectionProperties[] = [];
vi.mock("@sharadox/referral-web-library/your-referral-section", () => ({
  YourReferralSection: (properties: YourReferralSectionProperties) => {
    shown.push(properties);
    return <p>Yours</p>;
  },
}));

afterEach(() => {
  cleanup();
  shown.length = 0;
});

const draw = async (perform: PlatformPerform, ask: Promise<boolean>) => {
  await act(async () =>
    render(
      <YourReferralView
        locale="pt"
        perform={perform}
        referrerPartyId={PARTY.rui}
        codes={Promise.resolve(CODES.slice(0, 1))}
        summary={Promise.resolve(SUMMARY)}
        linkHome="https://luispiresdecor.com/pt"
        allowed={ask.then((value) => ({ ask: value }))}
      />,
    ),
  );
  return shown.at(-1)!;
};

test("their codes, links and totals; Ask for a Code makes their code at once where they may", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: CODES[0] }));
  const section = await draw(perform, Promise.resolve(true));
  expect(screen.getByText("Yours")).toBeTruthy();
  expect(await section.codes).toEqual(CODES.slice(0, 1));
  expect(await section.summary).toEqual(SUMMARY);
  expect(section.linkAddress!(CODES[0]!)).toBe("https://luispiresdecor.com/pt?referral=RUICOSTA");
  expect(await section.onAsk!()).toBeNull();
  expect(perform).toHaveBeenCalledWith("referral-code-create", { referrerPartyId: PARTY.rui });
});

test("without the way: no Ask for a Code", async () => {
  const section = await draw(vi.fn(), Promise.resolve(false));
  expect(section.onAsk).toBeUndefined();
});

test("while the way is on its way: the section without Ask", async () => {
  const section = await draw(vi.fn(), new Promise(() => {}));
  expect(section.onAsk).toBeUndefined();
});
