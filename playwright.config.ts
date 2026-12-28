import { defineConfig } from "@playwright/test";

const url = "http://localhost:3100";
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 4,
  timeout: 90_000,
  reporter: [["list"]],
  use: {
    baseURL: url,
    // Set PLAYWRIGHT_CHANNEL=chrome to use an installed Chrome instead of Playwright's browser.
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "sign-in", testMatch: "sign-in.setup.ts" },
    { name: "app", testMatch: "*.spec.ts", dependencies: ["sign-in"] },
  ],
  // Its own port and data folder, so a demo that is open on port 3000 is not touched.
  webServer: {
    command: "npm run demo:reset && npm run demo",
    url: `${url}/login`,
    timeout: 180_000,
    env: { APP_URL: url, DATA_DIR: ".data-e2e", DATABASE_URL: "", DEMO_MODE: "true" },
  },
});
