import { test } from "@playwright/test";

const WORKDAY_URL = process.env.WORKDAY_APPLY_URL;

test.describe("Live Workday (manual)", () => {
  test.skip(!WORKDAY_URL, "Set WORKDAY_APPLY_URL to run live Workday tests");

  test("open apply page", async ({ page }) => {
    await page.goto(WORKDAY_URL!);
    await page.waitForLoadState("networkidle");
    // Manual verification: upload resume in popup, run autofill
  });
});
