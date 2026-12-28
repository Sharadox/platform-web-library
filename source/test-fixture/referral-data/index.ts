import type {
  Commission,
  CommissionPayout,
  ReferralCode,
  ReferrerSummary,
} from "@sharadox/referral-web-library/referral/type";
import { PARTY } from "@sharadox/platform-web-library/test-fixture/finance-data";

/** Luis Pires Decor-like Referrals data for the screens' fixtures and tests (made-up prices, in euros). */
const euro = (amount: number) => ({ amount, currency: "EUR" });
const at = (day: string) => new Date(`${day}T10:00:00Z`);

export const ANA = "018f0000-0000-7000-8000-00000000e001";

export const REFERRERS = [
  { value: PARTY.rui, label: "Rui Costa" },
  { value: ANA, label: "Ana Beatriz Vasconcelos de Albuquerque Interiores" },
];

export const CODES: ReferralCode[] = [
  {
    id: "018f0000-0000-7000-8000-00000000f001",
    referrerPartyId: PARTY.rui,
    code: "RUICOSTA",
    ways: ["link", "coupon"],
    discount: { basisPoints: 500 },
    earning: { basisPoints: 500 },
    expiryDate: null,
    useLimit: null,
    state: "active",
    createdAt: at("2026-10-01"),
    disabledAt: null,
  },
  {
    id: "018f0000-0000-7000-8000-00000000f002",
    referrerPartyId: ANA,
    code: "ANA2027",
    ways: ["coupon"],
    discount: { amount: euro(5000) },
    earning: { amount: euro(7500) },
    expiryDate: "2027-06-30",
    useLimit: 10,
    state: "active",
    createdAt: at("2026-11-15"),
    disabledAt: null,
  },
];

const commission = (fields: Partial<Commission> & Pick<Commission, "id">): Commission => ({
  referralCodeId: CODES[0]!.id,
  referrerPartyId: PARTY.rui,
  code: "RUICOSTA",
  earning: { basisPoints: 500 },
  baseAmount: euro(104065),
  amount: euro(5203),
  state: "earned",
  commissionPayoutId: null,
  createdAt: at("2026-11-20"),
  earnedAt: at("2026-12-10"),
  canceledAt: null,
  canceledReason: null,
  ...fields,
});

export const COMMISSIONS: Commission[] = [
  commission({ id: "018f0000-0000-7000-8000-00000000f101" }),
  commission({
    id: "018f0000-0000-7000-8000-00000000f102",
    baseAmount: euro(32520),
    amount: euro(1626),
    state: "pending",
    earnedAt: null,
  }),
  commission({
    id: "018f0000-0000-7000-8000-00000000f103",
    referralCodeId: CODES[1]!.id,
    referrerPartyId: ANA,
    code: "ANA2027",
    earning: { amount: euro(7500) },
    baseAmount: euro(260163),
    amount: euro(7500),
  }),
];

export const PAYOUTS: CommissionPayout[] = [
  {
    id: "018f0000-0000-7000-8000-00000000f201",
    referrerPartyId: PARTY.rui,
    amount: euro(10000),
    kind: { type: "cash", withholding: euro(2300), net: euro(7700) },
    document: { documentNumber: "ATO 2026/3", fileId: "018f0000-0000-7000-8000-00000000f901" },
    state: "unpaid",
    commissionIds: [],
    createdAt: at("2026-12-01"),
    paidAt: null,
  },
  {
    id: "018f0000-0000-7000-8000-00000000f202",
    referrerPartyId: ANA,
    amount: euro(7500),
    kind: { type: "credit" },
    document: null,
    state: "paid",
    commissionIds: [],
    createdAt: at("2026-11-01"),
    paidAt: at("2026-11-02"),
  },
];

export const SUMMARY: ReferrerSummary = {
  referrerPartyId: PARTY.rui,
  pending: euro(1626),
  earned: euro(5203),
  inPayout: euro(10000),
  paid: euro(15000),
  paidInCash: euro(15000),
  paidAsCredit: euro(0),
  withheld: euro(3450),
};
