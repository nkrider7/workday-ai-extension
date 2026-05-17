import type { AutofillMode } from "@/types/workflow";
import type { FillReport } from "@/types/fields";
import type { StartAutofillPayload } from "@/types/messages";
import { detectFields } from "./detector";
import { mapFields } from "./fieldMapper";
import { fillAll, fillExperienceSection } from "./filler";
import {
  detectCurrentStep,
  navigateIfAllowed,
} from "./navigator";
import {
  startObserver,
  pauseObserver,
  resumeObserver,
  resetKnownFields,
  seedKnownFields,
} from "./observer";
import { getStorage, appendFillLog } from "@/utils/storage";
import { log, formatLog } from "@/utils/logger";

let fillReport: FillReport = { results: [], logs: [] };
let isRunning = false;

async function addLog(message: string): Promise<void> {
  const line = formatLog(message);
  fillReport.logs.push(line);
  fillReport.logs = fillReport.logs.slice(-20);
  await appendFillLog(line);
  log(message);
}

async function runAutofill(mode: AutofillMode): Promise<FillReport> {
  if (isRunning) {
    await addLog("Autofill already running");
    return fillReport;
  }

  isRunning = true;
  fillReport = { results: [], logs: [] };

  try {
    const storage = await getStorage();
    if (!storage.resumeData) {
      await addLog("No resume data. Upload a resume in the extension popup.");
      return fillReport;
    }

    if (!storage.settings.geminiApiKey) {
      await addLog("Warning: No Gemini API key — AI fallback disabled");
    }

    const resume = storage.resumeData;
    const step = detectCurrentStep();
    fillReport.step = step;
    await addLog(`Starting autofill (mode: ${mode}, step: ${step})`);

    pauseObserver();
    resetKnownFields();

    if (step === "experience") {
      const expResults = await fillExperienceSection(resume);
      fillReport.results.push(...expResults);
    }

    const fields = detectFields();
    seedKnownFields(fields);
    await addLog(`Detected ${fields.length} field(s)`);

    const mappings = await mapFields(
      fields,
      resume,
      storage.settings.confidenceThreshold,
      storage.settings.customFieldValues
    );
    await addLog(`Mapped ${mappings.size} field(s)`);

    const results = await fillAll(fields, mappings, resume);
    fillReport.results.push(...results);

    const success = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;
    await addLog(`Fill complete: ${success} ok, ${failed} failed`);

    if (mode === "continue" && step !== "review") {
      const navigated = await navigateIfAllowed(fillReport);
      if (!navigated) {
        await addLog("Navigation stopped or not possible");
      }
    } else if (step === "review") {
      fillReport.awaitingUserSubmit = true;
      await addLog("Review page — please submit manually");
    }

    resumeObserver();
    return fillReport;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await addLog(`Error: ${msg}`);
    return fillReport;
  } finally {
    isRunning = false;
    resumeObserver();
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "START_AUTOFILL") {
    const { mode } = (message.payload ?? { mode: "page" }) as StartAutofillPayload;
    runAutofill(mode).then((report) => sendResponse({ success: true, report }));
    return true;
  }

  if (message.type === "GET_FILL_STATUS") {
    sendResponse({ success: true, report: fillReport });
    return false;
  }

  return false;
});

startObserver(async (newFields) => {
  if (isRunning) return;
  const storage = await getStorage();
  if (!storage.resumeData) return;

  const mappings = await mapFields(
    newFields,
    storage.resumeData,
    storage.settings.confidenceThreshold,
    storage.settings.customFieldValues
  );
  if (mappings.size > 0) {
    pauseObserver();
    await fillAll(newFields, mappings, storage.resumeData);
    resumeObserver();
  }
});

window.addEventListener("message", (event) => {
  if (event.data?.type === "WORKDAY_AI_TEST_AUTOFILL") {
    runAutofill(event.data.mode ?? "page");
  }
});

log("Content script loaded");
