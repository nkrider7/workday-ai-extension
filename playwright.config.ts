import { defineConfig, devices } from "@playwright/test";
import path from "path";

const extensionPath = path.join(__dirname, "dist");

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    headless: !!process.env.CI,
  },
  webServer: {
    command: "npx serve tests/fixtures -p 3456",
    port: 3456,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: "chromium-extension",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: {
          args: [
            `--disable-extensions-except=${extensionPath}`,
            `--load-extension=${extensionPath}`,
          ],
        },
      },
    },
  ],
});
