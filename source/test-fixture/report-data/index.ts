import type { ReportProfit } from "@sharadox/platform-web-library/report-profit-table/type";

/** Luis Pires Decor-like Reports data for the screens' fixtures and tests (made-up prices, in euros). */
const euro = (amount: number) => ({ amount, currency: "EUR" });

/** A sofa sold at 1000 €, its fabric 300 € and 4 hours at 25 €; chairs with minutes and a fabric still uncosted. */
export const PROFITS: ReportProfit[] = [
  {
    jobId: "0195f2a4-0000-7000-8000-00000000a001",
    number: "2026-0012",
    title: "Sofa",
    net: euro(100_000),
    labor: { minutes: 240, cost: euro(10_000), uncostedMinutes: 0 },
    materials: { cost: euro(30_000), uncostedLines: 0 },
    cost: euro(40_000),
    profit: euro(60_000),
    marginBasisPoints: 6000,
  },
  {
    jobId: "0195f2a4-0000-7000-8000-00000000a002",
    number: "2026-0013",
    title: "Chairs",
    net: euro(0),
    labor: { minutes: 30, cost: euro(0), uncostedMinutes: 30 },
    materials: { cost: euro(5_000), uncostedLines: 1 },
    cost: euro(5_000),
    profit: euro(-5_000),
    marginBasisPoints: null,
  },
];
