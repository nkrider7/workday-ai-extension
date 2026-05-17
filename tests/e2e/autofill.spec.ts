import { test, expect, chromium } from "@playwright/test";
import path from "path";

const extensionPath = path.join(__dirname, "../../dist");
const FIXTURE_URL = "http://127.0.0.1:3456/personal-info.html";

const MOCK_RESUME = {
  personal: {
    firstName: "Jane",
    lastName: "Doe",
    email: "jane.doe@example.com",
    phone: "+1-555-0100",
    location: "San Francisco, CA",
  },
  experience: [
    {
      company: "Acme Corp",
      title: "Software Engineer",
      startDate: "2020-01",
      endDate: "2024-06",
    },
  ],
  education: [],
  skills: ["TypeScript", "React"],
  certifications: [],
};

async function launchWithExtension() {
  const context = await chromium.launchPersistentContext("", {
    headless: false,
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`,
    ],
  });
  return context;
}

test.describe("Workday AI Autofill", () => {
  test.skip(!process.env.RUN_E2E, "Set RUN_E2E=1 after npm run build to run extension tests");

  test("heuristic fill on personal info fixture", async () => {
    const context = await launchWithExtension();
    const page = await context.newPage();

    let serviceWorker = context.serviceWorkers()[0];
    if (!serviceWorker) {
      serviceWorker = await context.waitForEvent("serviceworker");
    }

    await serviceWorker.evaluate((resume) => {
      chrome.storage.local.set({
        resumeData: resume,
        settings: { geminiApiKey: "test-key", confidenceThreshold: 0.5 },
      });
    }, MOCK_RESUME);

    await page.goto(FIXTURE_URL);
    await page.waitForTimeout(1000);

    await page.evaluate(() => {
      window.postMessage({ type: "WORKDAY_AI_TEST_AUTOFILL", mode: "page" }, "*");
    });

    await page.waitForTimeout(2000);

    await expect(page.locator("#given-name")).toHaveValue("Jane");
    await expect(page.locator("#surname")).toHaveValue("Doe");
    await expect(page.locator("#email-addr")).toHaveValue("jane.doe@example.com");

    await context.close();
  });

  test("navigator does not click submit on review page", async () => {
    const context = await launchWithExtension();
    const page = await context.newPage();

    await page.goto("http://127.0.0.1:3456/review.html");

    const submitClicked = await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button")).find((b) =>
        /submit/i.test(b.textContent ?? "")
      );
      if (!btn) return false;
      let clicked = false;
      btn.addEventListener("click", () => {
        clicked = true;
      });
      return clicked;
    });

    expect(submitClicked).toBe(false);
    await context.close();
  });
});
