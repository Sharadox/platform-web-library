// @vitest-environment happy-dom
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

test("in Portuguese", () => {
  render(<PlatformWelcomePage locale="pt" signInHref="/pt/authentication" />);
  expect(screen.getByRole("heading", { level: 1, name: "Acompanhe o Seu Trabalho Connosco" })).toBeTruthy();
  expect(screen.getByRole("link", { name: /Iniciar Sessão/ })).toBeTruthy();
});
