import { defineConfig, devices } from "@playwright/test";

// Not 3000, so a running dev server is never tested by mistake.
const baseURL = "http://localhost:3100";

export default defineConfig({
  testDir: "e2e",
  use: { ...devices["Desktop Chrome"], baseURL },
  webServer: {
    command: "pnpm start --port 3100",
    url: baseURL,
  },
});
