// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ReferralCodeLedger } from "@sharadox/platform-web-library/referral-code-ledger";
import { CODES, REFERRERS } from "@sharadox/platform-web-library/test-fixture/referral-data";
import type { ReferralCodeSectionProperties } from "@sharadox/referral-web-library/referral-code-section/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

const navigation = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation }));
/** Reading the page again: done at once, unless a test holds it (`refreshing.until`). */
const refreshing = vi.hoisted(() => ({ until: Promise.resolve() }));
vi.mock("@sharadox/platform-web-library/page-refresh", () => ({
  usePageRefresh: () => () => {
    navigation.refresh();
    return refreshing.until;
  },
}));

const shown: ReferralCodeSectionProperties[] = [];
vi.mock("@sharadox/referral-web-library/referral-code-section", () => ({
  ReferralCodeSection: (properties: ReferralCodeSectionProperties) => {
    shown.push(properties);
    return <p>{properties.referrers ? "Codes" : "Waiting"}</p>;
  },
}));

afterEach(() => {
  cleanup();
  navigation.refresh.mockClear();
  shown.length = 0;
});

const VALUE = {
  ways: ["coupon" as const],
  discount: { basisPoints: 500 },
  earning: { basisPoints: 300 },
  expiryDate: null,
  useLimit: null,
};

const TERMS = {
  ways: ["link" as const, "coupon" as const],
  discount: { basisPoints: 500 },
  earning: { basisPoints: 500 },
};

const draw = async (
  perform: PlatformPerform,
  allowed = { create: true, write: true },
  defaults: typeof TERMS | null = TERMS,
) => {
  await act(async () =>
    render(
      <ReferralCodeLedger
        locale="en"
        currency="EUR"
        today="2026-12-21"
        perform={perform}
        codes={Promise.resolve(CODES)}
        referrers={Promise.resolve(REFERRERS)}
        allowed={Promise.resolve(allowed)}
        linkHome="https://luispiresdecor.com/en"
        {...(defaults ? { defaults } : {})}
      />,
    ),
  );
  return shown.at(-1)!;
};

test("the codes with their referrers' names and links, and the staff actions", async () => {
  const section = await draw(vi.fn());
  expect(screen.getByText("Codes")).toBeTruthy();
  expect(await section.codes).toEqual(CODES);
  expect(section.referrers).toEqual(REFERRERS);
  expect(section.defaults!.ways).toEqual(["link", "coupon"]);
  expect(section.referrerName!(CODES[0]!)).toBe("Rui Costa");
  expect(section.referrerName!({ ...CODES[0]!, referrerPartyId: "gone" })).toBe("");
  expect(section.linkAddress!(CODES[0]!)).toBe("https://luispiresdecor.com/en?referral=RUICOSTA");
});

test("Add Code makes the code for the referrer chosen; without one it asks for one", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: CODES[0] }));
  const section = await draw(perform);
  expect(await section.onCreate!({ ...VALUE, code: "MARIA10", referrerPartyId: REFERRERS[0]!.value })).toBeNull();
  expect(perform).toHaveBeenCalledWith("referral-code-create", {
    ...VALUE,
    code: "MARIA10",
    referrerPartyId: REFERRERS[0]!.value,
  });
  expect(await section.onCreate!(VALUE)).toEqual({ reason: "Choose the referrer." });
  expect(perform).toHaveBeenCalledTimes(1);
});

test("Save, Disable and Enable change the code through the registry", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ reason: "code-taken" }));
  const section = await draw(perform);
  expect(await section.onSave!(CODES[0]!, { ...VALUE, code: "RUI2027" })).toEqual({ reason: "code-taken" });
  expect(perform).toHaveBeenCalledWith("referral-code-update", {
    referralCodeId: CODES[0]!.id,
    ...VALUE,
    code: "RUI2027",
  });
  await section.onSave!(CODES[0]!, VALUE);
  expect(perform).toHaveBeenLastCalledWith("referral-code-update", { referralCodeId: CODES[0]!.id, ...VALUE });
  await section.onDisable!(CODES[0]!);
  expect(perform).toHaveBeenCalledWith("referral-code-disable", { referralCodeId: CODES[0]!.id });
  await section.onEnable!(CODES[0]!);
  expect(perform).toHaveBeenCalledWith("referral-code-enable", { referralCodeId: CODES[0]!.id });
});

test("the list is read again once a code is added or saved, never after a refusal", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: CODES[0] }));
  const section = await draw(perform);
  await section.onCreate!({ ...VALUE, code: "MARIA10", referrerPartyId: REFERRERS[0]!.value });
  expect(navigation.refresh).toHaveBeenCalledTimes(1);
  await section.onSave!(CODES[0]!, VALUE);
  expect(navigation.refresh).toHaveBeenCalledTimes(2);
  perform.mockResolvedValue({ reason: "code-taken" });
  await section.onSave!(CODES[0]!, VALUE);
  expect(navigation.refresh).toHaveBeenCalledTimes(2);
});

test("without the ways: the codes only", async () => {
  const section = await draw(vi.fn(), { create: false, write: false }, null);
  expect(section.defaults).toBeUndefined();
  expect(section.onCreate).toBeUndefined();
  expect(section.onSave).toBeUndefined();
  expect(section.onDisable).toBeUndefined();
});

test("while the data is on its way: the section without actions", async () => {
  await act(async () =>
    render(
      <ReferralCodeLedger
        locale="en"
        currency="EUR"
        today="2026-12-21"
        perform={vi.fn()}
        codes={new Promise(() => {})}
        referrers={new Promise(() => {})}
        allowed={Promise.resolve({ create: true, write: true })}
        linkHome="https://luispiresdecor.com/en"
      />,
    ),
  );
  expect(screen.getByText("Waiting")).toBeTruthy();
});

test('a code added answers (so Add Code\'s loader ends and "Code added." shows) only once the list is drawn again', async () => {
  const section = await draw(vi.fn<PlatformPerform>(async () => ({ result: CODES[0] })));
  let drawn: () => void = () => {};
  refreshing.until = new Promise((resolve) => (drawn = resolve));
  let answered = false;
  const answer = section.onCreate!({ ...VALUE, code: "MARIA10", referrerPartyId: REFERRERS[0]!.value }).then(
    (given) => {
      answered = true;
      return given;
    },
  );
  await vi.waitFor(() => expect(navigation.refresh).toHaveBeenCalledTimes(1));
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(answered).toBe(false);
  drawn();
  expect(await answer).toBeNull();
  refreshing.until = Promise.resolve();
});
