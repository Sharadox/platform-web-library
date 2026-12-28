/// <reference types="vite/client" />
import { createRoot } from "react-dom/client";
import type { ComponentType } from "react";
import font from "next/dist/compiled/@vercel/og/Geist-Regular.ttf?url";
import { InterfaceTheme } from "@sharadox/interface-web-library/interface-theme";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { HARNESS_THEMES } from "./theme";

/** Every screen's fixture: `source/<screen>/test-fixture/index.tsx`, its default export showing the screen's states. */
const FIXTURES = import.meta.glob<{ default: ComponentType }>("../../*/test-fixture/index.tsx");

const query = new URLSearchParams(location.search);
const screen = query.get("screen") ?? "";
const look = HARNESS_THEMES[query.get("theme") ?? "plain"] ?? HARNESS_THEMES.plain!;
const load = FIXTURES[`../../${screen}/test-fixture/index.tsx`];

// What every site's reset does: borders and padding inside the size; form elements in the page's font. Monospaced text
// takes the harness's font too: a system monospace differs between machines, and so would the pictures.
const reset = document.createElement("style");
reset.textContent =
  "*, *::before, *::after { box-sizing: border-box } @layer reset { button, input, textarea, select { font: inherit } }" +
  " :root { --interface-font-mono: Harness, monospace } code, kbd, samp, pre { font-family: Harness, monospace }";
document.head.append(reset);

// One font, shipped with Next.js, so screenshots match on every machine.
const face = new FontFace("Harness", `url(${font})`);
document.fonts.add(face);
Object.assign(document.body.style, {
  margin: "0",
  padding: "24px 16px",
  fontFamily: "Harness, sans-serif",
  fontSize: "16px",
  WebkitFontSmoothing: "antialiased",
  ...look.page,
});

// No fixture: the page never says it is ready, so the test fails instead of keeping a picture of nothing.
if (!load) throw new Error(`No fixture for "${screen}".`);
const Fixture = (await load()).default;
await face.load();
createRoot(document.getElementById("root")!).render(
  <InterfaceTheme theme={look.theme}>
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      <main
        style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 24, maxWidth: 1200, margin: "0 auto" }}
      >
        <Fixture />
      </main>
    </ToastProvider>
  </InterfaceTheme>,
);
// Ready once every section's data has come in (no skeleton, `role="status"` with its label, left), or after 5 s, so
// a screen stuck loading is kept in its picture, and the test shows it.
const settle = () =>
  new Promise<void>((resolve) => {
    const until = Date.now() + 5_000;
    const check = () =>
      document.querySelector('[role="status"][aria-label]') && Date.now() < until ? setTimeout(check, 50) : resolve();
    setTimeout(check, 50);
  });
await settle();
document.body.dataset.ready = "";
