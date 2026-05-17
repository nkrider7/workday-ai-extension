import type { WorkflowStep } from "@/types/workflow";
import type { FillReport } from "@/types/fields";
import { findNextButton, waitForDomIdle, normalizeLabel } from "@/utils/dom";
import { clickElement } from "@/utils/events";
import { log, warn } from "@/utils/logger";
import { sleep } from "@/utils/retry";
import { detectFields } from "./detector";
import { getElementByKey } from "./detector";

const STEP_KEYWORDS: Record<WorkflowStep, string[]> = {
  personal: ["personal", "contact", "my information", "basic info"],
  experience: ["experience", "employment", "work history"],
  education: ["education", "school", "degree"],
  questions: ["questions", "questionnaire", "additional"],
  review: ["review", "summary", "submit application"],
  unknown: [],
};

export function detectCurrentStep(): WorkflowStep {
  const url = window.location.href.toLowerCase();
  const bodyText = document.body.innerText.toLowerCase().slice(0, 5000);
  const headings = Array.from(document.querySelectorAll("h1, h2, h3, [role=heading]"))
    .map((h) => h.textContent?.toLowerCase() ?? "")
    .join(" ");

  const combined = `${url} ${bodyText} ${headings}`;

  for (const [step, keywords] of Object.entries(STEP_KEYWORDS) as [WorkflowStep, string[]][]) {
    if (step === "unknown") continue;
    if (keywords.some((kw) => combined.includes(kw))) {
      return step;
    }
  }

  return "unknown";
}

export function validateRequiredFilled(): string[] {
  const empty: string[] = [];
  const fields = detectFields(true);

  for (const field of fields) {
    if (!field.required) continue;
    const el = getElementByKey(field.elementKey) as HTMLInputElement | null;
    if (!el) continue;
    const value = (el as HTMLInputElement).value?.trim() ?? "";
    if (!value) empty.push(field.label);
  }

  return empty;
}

export async function clickNext(): Promise<boolean> {
  const btn = findNextButton();
  if (!btn) {
    warn("No Next/Continue button found");
    return false;
  }
  log(`Clicking: "${btn.textContent?.trim()}"`);
  clickElement(btn);
  await sleep(500);
  try {
    await waitForDomIdle(8000, 500);
  } catch {
    await sleep(1000);
  }
  return true;
}

export async function navigateIfAllowed(report: FillReport): Promise<boolean> {
  const step = detectCurrentStep();

  if (step === "review") {
    report.awaitingUserSubmit = true;
    report.step = step;
    log("Review step reached — stopping before submit. User must submit manually.");
    return false;
  }

  const emptyRequired = validateRequiredFilled();
  if (emptyRequired.length > 0) {
    warn(`Required fields empty: ${emptyRequired.join(", ")}`);
    report.logs.push(`Blocked: required fields empty — ${emptyRequired.join(", ")}`);
    return false;
  }

  const clicked = await clickNext();
  if (clicked) {
    report.step = detectCurrentStep();
    log(`Navigated to step: ${report.step}`);
  }
  return clicked;
}

export function isSubmitButtonPresent(): boolean {
  const buttons = document.querySelectorAll("button, [role=button]");
  for (const btn of buttons) {
    const text = normalizeLabel(btn.textContent ?? "");
    if (/^(submit|apply|finish|send application)$/.test(text)) {
      return true;
    }
  }
  return false;
}
