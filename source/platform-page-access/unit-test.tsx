// @vitest-environment happy-dom
import { act, cleanup, render } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import AppointmentPageFixture from "../appointment-page/test-fixture";
import ApprovalPageFixture from "../approval-page/test-fixture";
import ClientListPageFixture from "../client-list-page/test-fixture";
import ClientPageFixture from "../client-page/test-fixture";
import ConfigurationPageFixture from "../configuration-page/test-fixture";
import FeedPageFixture from "../feed-page/test-fixture";
import FinancePageFixture from "../finance-page/test-fixture";
import HomePageFixture from "../home-page/test-fixture";
import ItemPageFixture from "../item-page/test-fixture";
import JobListPageFixture from "../job-list-page/test-fixture";
import JobPageFixture from "../job-page/test-fixture";
import LeadPageFixture from "../lead-page/test-fixture";
import LocationPageFixture from "../location-page/test-fixture";
import PaymentRequestPageFixture from "../payment-request-page/test-fixture";
import QuotationPageFixture from "../quotation-page/test-fixture";
import ReferralPageFixture from "../referral-page/test-fixture";
import ReportPageFixture from "../report-page/test-fixture";
import ScanPageFixture from "../scan-page/test-fixture";
import ScanResultPageFixture from "../scan-result-page/test-fixture";
import SchedulePageFixture from "../schedule-page/test-fixture";
import StockPageFixture from "../stock-page/test-fixture";
import WarehouseLabelPageFixture from "../warehouse-label-page/test-fixture";
import WorkJobPageFixture from "../work-job-page/test-fixture";
import WorkPageFixture from "../work-page/test-fixture";
import YourReferralPageFixture from "../your-referral-page/test-fixture";
import { drawnPage, promisesIn } from "../test-fixture/page-settle";
import { asRole, STRICT_ROLES } from "../test-fixture/strict-role";
import type { StrictRoleName } from "../test-fixture/strict-role";
import { strictScreen } from "../test-fixture/strict-screen";
import { hydrationProblems } from "../test-fixture/hydration-check";
import type { StrictScreen } from "../test-fixture/strict-screen";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
  usePathname: () => "/en",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@sharadox/qr-code-web-library/qr-code-scanner", () => ({ QrCodeScanner: () => <p>The camera</p> }));

afterEach(cleanup);

/** Every page of the platform a signed-in account can open, by its fixture (the welcome page reads nothing). */
const PAGES: Readonly<Record<string, ComponentType>> = {
  "appointment-page": AppointmentPageFixture,
  "approval-page": ApprovalPageFixture,
  "client-list-page": ClientListPageFixture,
  "client-page": ClientPageFixture,
  "configuration-page": ConfigurationPageFixture,
  "feed-page": FeedPageFixture,
  "finance-page": FinancePageFixture,
  "home-page": HomePageFixture,
  "item-page": ItemPageFixture,
  "job-list-page": JobListPageFixture,
  "job-page": JobPageFixture,
  "lead-page": LeadPageFixture,
  "location-page": LocationPageFixture,
  "payment-request-page": PaymentRequestPageFixture,
  "quotation-page": QuotationPageFixture,
  "referral-page": ReferralPageFixture,
  "report-page": ReportPageFixture,
  "scan-page": ScanPageFixture,
  "scan-result-page": ScanResultPageFixture,
  "schedule-page": SchedulePageFixture,
  "stock-page": StockPageFixture,
  "warehouse-label-page": WarehouseLabelPageFixture,
  "work-job-page": WorkJobPageFixture,
  "work-page": WorkPageFixture,
  "your-referral-page": YourReferralPageFixture,
};

/**
 * The fixture's screen as that account has it, on the strict screen: what its fixture doesn't answer (a read only
 * another Role's part makes) answers an empty page, so only what the account may not read fails.
 */
const strictAs = (role: StrictRoleName, drawn: StrictScreen[]) => (screen: PlatformScreen) => {
  const answering: PlatformScreen = {
    ...screen,
    read: <Result,>(name: string, input?: unknown) =>
      screen.read<Result>(name, input).catch((error: unknown) => {
        if (String((error as Error).message).endsWith("no fixture result"))
          return { items: [], nextCursor: null } as Result;
        throw error;
      }),
  };
  const strict = strictScreen(asRole(answering, role));
  drawn.push(strict);
  return strict;
};

const cases = Object.keys(PAGES).flatMap((page) =>
  (Object.keys(STRICT_ROLES) as StrictRoleName[]).map((role) => [page, role] as const),
);

// A read the account may not do is refused by the server, and a refused promise sent with the page is an error the
// browser gets and the server logs on every visit (PlatformScreenRefusal). Every page asks only what each Role may
// read: the parts it can't see hold empty values.
test.each(cases)("%s, drawn for: %s, asks nothing it is refused, and sends no refused promise", async (page, role) => {
  const Fixture = PAGES[page]!;
  const drawn: StrictScreen[] = [];
  await act(async () => render(<>{drawnPage((Fixture as () => ReactNode)(), strictAs(role, drawn))}</>));
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  const sent: StrictScreen[] = [];
  const outcomes = await Promise.allSettled(
    promisesIn(drawnPage((Fixture as () => ReactNode)(), strictAs(role, sent))),
  );
  const rejected = outcomes.flatMap((outcome) =>
    outcome.status === "rejected" ? [String((outcome.reason as Error)?.message ?? outcome.reason)] : [],
  );
  const found = {
    refused: [...new Set(drawn.flatMap((screen) => screen.refusals))],
    sentRefused: [...new Set(sent.flatMap((screen) => screen.refusals))],
    rejected: [...new Set(rejected)],
  };
  expect(found, JSON.stringify(found)).toEqual({ refused: [], sentRefused: [], rejected: [] });
});

// The server draws each page and the browser hydrates it: any difference between the two draws (a date written on
// the process's clock, a value only the browser has, an Add moved into its heading row too early) is React's
// hydration error #418, and the browser draws the page again. The server is in UTC, the browser in Singapore.
test.each(Object.keys(PAGES))("%s hydrates as the server drew it, whatever the browser's time zone", async (page) => {
  const Fixture = PAGES[page]!;
  const tree = drawnPage((Fixture as () => ReactNode)(), (screen) => screen);
  expect(await hydrationProblems(<>{tree}</>)).toEqual([]);
});
