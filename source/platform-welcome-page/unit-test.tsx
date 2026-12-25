// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { PlatformWelcomePage } from "@sharadox/platform-web-library/platform-welcome-page";

afterEach(cleanup);

test("what the platform is, what a client does there, and Sign In", () => {
  render(<PlatformWelcomePage locale="en" signInHref="/en/authentication?return=%2Fen" />);
  expect(screen.getByRole("heading", { level: 1, name: "Follow Your Work With Us" })).toBeTruthy();
  expect(screen.getAllByRole("listitem")).toHaveLength(5);
  expect(screen.getByRole("link", { name: /Sign In/ }).getAttribute("href")).toBe("/en/authentication?return=%2Fen");
});

test("an unknown locale (an address outside every route) falls back to the default, English, never crashing", () => {
  render(<PlatformWelcomePage locale={"xx" as never} signInHref="/en/authentication" />);
  expect(screen.getByRole("heading", { level: 1, name: "Follow Your Work With Us" })).toBeTruthy();
  expect(screen.getAllByRole("listitem")).toHaveLength(5);
  expect(screen.getByRole("link", { name: /Sign In/ })).toBeTruthy();
});

test("in Portuguese", () => {
  render(<PlatformWelcomePage locale="pt" signInHref="/pt/authentication" />);
  expect(screen.getByRole("heading", { level: 1, name: "Acompanhe o Seu Trabalho Connosco" })).toBeTruthy();
  expect(screen.getByRole("link", { name: /Iniciar Sessão/ })).toBeTruthy();
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});
