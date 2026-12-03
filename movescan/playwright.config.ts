import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  use: {
    baseURL: "http://localhost:3100",
    viewport: { width: 390, height: 844 },
    locale: "de-DE",
  },
  webServer: {
    command: "npx next dev -p 3100",
    url: "http://localhost:3100/de",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { MOVESCAN_DEMO: "1", NEXT_PUBLIC_APP_URL: "http://localhost:3100", DEFAULT_COUNTRY: "DE" },
  },
});
