// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { AppointmentPage } from "@sharadox/platform-web-library/appointment-page";
import { createFixtureScreen } from "../test-fixture/screen-fixture";
import { APPOINTMENTS } from "../test-fixture/schedule-fixture";
import { expectPageFollow } from "../test-fixture/page-follow-expect";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }) }));

afterEach(cleanup);

const tentative = APPOINTMENTS.find((appointment) => appointment.state === "tentative")!;
const draw = async (read: unknown) => {
  await act(async () =>
    render(
      <AppointmentPage
        screen={createFixtureScreen({ results: { "appointment-read": read } })}
        appointmentId={tentative.id}
        timeZone="Europe/Lisbon"
        durationMinutes={120}
        slotsOffered={3}
        signInHref="/en/sign-in"
      />,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
};

test("the visit with the times offered", async () => {
  await draw((input: unknown) => {
    expect(input).toEqual({ appointmentId: tentative.id });
    return tentative;
  });
  expect(screen.getByRole("region", { name: "Visit" })).toBeTruthy();
  expect(document.body.textContent).toContain("Choose a Time");
});

test("signed out: Sign In", async () => {
  await draw(() => Promise.reject(Object.assign(new Error("access"), { reason: "access" })));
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
