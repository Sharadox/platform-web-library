import { definePlaywrightConfiguration } from "@sharadox/playwright-configuration-web-library/playwright-configuration";

const port = Number(process.env.PORT ?? 3220);

// The screens' visual tests: each screen's fixture, served from the source by Vite (`pnpm visual:start`). Each port
// keeps its own results, so runs side by side never clear each other's. One worker on a shared machine
// (`PLAYWRIGHT_WORKERS` for more); continuous integration takes Playwright's own count.
export default {
  ...definePlaywrightConfiguration({
    port,
    testDirectory: "source",
    serverCommand: `pnpm visual:start --port ${port} --strictPort`,
  }),
  outputDir: `test-results/${port}`,
  ...(process.env.CI ? {} : { workers: Number(process.env.PLAYWRIGHT_WORKERS ?? 1) }),
};
