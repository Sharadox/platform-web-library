import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const source = fileURLToPath(new URL("../../", import.meta.url));
const root = fileURLToPath(new URL("../../../", import.meta.url));
const harness = `${source}test-fixture/visual-harness/`;

/**
 * The visual harness: a page showing one screen's fixture (`/?screen=<folder>&theme=plain|decorated&path=/en/feed`),
 * served by Vite from the source, for the Playwright visual tests (`pnpm visual:start`). The domain libraries come
 * from their builds, as an application gets them.
 */
export default defineConfig({
  root: harness,
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@sharadox\/platform-web-library\/(.*)$/, replacement: `${source}$1` },
      // next/link and next/navigation need Next's router; outside Next a plain anchor and the address draw the same.
      { find: /^next\/link$/, replacement: `${harness}link.tsx` },
      { find: /^next\/navigation$/, replacement: `${harness}navigation.ts` },
    ],
  },
  // Every fixture's dependencies bundled before the first page, so Vite never reloads a page under a test (the first
  // screens' pictures came out half drawn).
  optimizeDeps: { entries: ["index.html", "../../*/test-fixture/index.tsx"] },
  css: { preprocessorOptions: { scss: { loadPaths: [source] } } },
  server: { fs: { allow: [root] } },
  logLevel: "warn",
});
