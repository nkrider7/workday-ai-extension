import type { DetectedField, FieldMapping, FillResult } from "@/types/fields";
import type { ResumeData } from "@/types/resume";
import { getElementByKey } from "./detector";
import { setInputValue, clickElement, dispatchChange } from "@/utils/events";
import { retry, sleep } from "@/utils/retry";
import { normalizeLabel, findAddButton } from "@/utils/dom";
import { resolveExperienceEntry } from "@/ai/semanticMatcher";
import { log, warn } from "@/utils/logger";

const EXPERIENCE_FIELD_MAP: Record<string, keyof ReturnType<typeof resolveExperienceEntry>> = {
  company: "company",
  employer: "company",
  organization: "company",
  title: "title",
  role: "title",
  position: "title",
  "job title": "title",
  location: "location",
  "start date": "startDate",
  "from": "startDate",
  "end date": "endDate",
  "to": "endDate",
  description: "description",
  responsibilities: "description",
};

export async function fillField(
  field: DetectedField,
  mapping: FieldMapping,
  resume?: ResumeData,
  experienceIndex = 0
): Promise<FillResult> {
  const el = getElementByKey(field.elementKey);
  if (!el) {
    return { fieldId: field.id, label: field.label, success: false, error: "Element not found" };
  }

  try {
    let value = mapping.value;

    if (resume && mapping.field === "experience") {
      const expValue = matchExperienceSubfield(field, resume, experienceIndex);
      if (expValue) value = expValue;
    }

    if (!value) {
      return { fieldId: field.id, label: field.label, success: false, error: "Empty value" };
    }

    await fillElement(el, field, value);
    log(`Filled "${field.label}" with "${value.slice(0, 40)}${value.length > 40 ? "..." : ""}"`);
    return { fieldId: field.id, label: field.label, success: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    warn(`Failed to fill "${field.label}": ${msg}`);
    return { fieldId: field.id, label: field.label, success: false, error: msg };
  }
}

function matchExperienceSubfield(
  field: DetectedField,
  resume: ResumeData,
  index: number
): string | null {
  const normalized = normalizeLabel(field.label);
  const entry = resolveExperienceEntry(resume, index);

  for (const [pattern, key] of Object.entries(EXPERIENCE_FIELD_MAP)) {
    if (normalized.includes(pattern)) {
      return entry[key] ?? null;
    }
  }
  return null;
}

async function fillElement(
  el: HTMLElement,
  field: DetectedField,
  value: string
): Promise<void> {
  const tag = el.tagName.toLowerCase();
  const inputType = (el as HTMLInputElement).type?.toLowerCase();

  if (tag === "select") {
    await fillSelect(el as HTMLSelectElement, value);
    return;
  }

  if (inputType === "checkbox") {
    await fillCheckbox(el as HTMLInputElement, value);
    return;
  }

  if (inputType === "radio") {
    await fillRadio(value, field.label);
    return;
  }

  if (inputType === "file") {
    await fillFileInput(el as HTMLInputElement);
    return;
  }

  if (inputType === "date") {
    setInputValue(el as HTMLInputElement, formatDate(value));
    return;
  }

  if (field.tag === "combobox" || el.getAttribute("role") === "combobox") {
    await fillCustomDropdown(el, value);
    return;
  }

  if (tag === "textarea" || tag === "input") {
    setInputValue(el as HTMLInputElement | HTMLTextAreaElement, value);
    return;
  }

  setInputValue(el as HTMLInputElement, value);
}

async function fillSelect(select: HTMLSelectElement, value: string): Promise<void> {
  const options = Array.from(select.options);
  const match = options.find(
    (o) =>
      o.text.toLowerCase().includes(value.toLowerCase()) ||
      o.value.toLowerCase() === value.toLowerCase()
  );
  if (match) {
    select.value = match.value;
    dispatchChange(select);
  } else {
    throw new Error(`No matching option for "${value}"`);
  }
}

async function fillCustomDropdown(trigger: HTMLElement, value: string): Promise<void> {
  await retry(async () => {
    clickElement(trigger);
    await sleep(300);

    const listbox = document.querySelector('[role="listbox"], [role="menu"]');
    if (!listbox) throw new Error("Dropdown listbox not found");

    const options = listbox.querySelectorAll<HTMLElement>(
      '[role="option"], li, [data-value]'
    );

    for (const opt of options) {
      const text = (opt.textContent ?? "").trim().toLowerCase();
      if (text.includes(value.toLowerCase()) || value.toLowerCase().includes(text)) {
        clickElement(opt);
        await sleep(200);
        return;
      }
    }
    throw new Error(`Option "${value}" not found`);
  }, 3, 400);
}

async function fillCheckbox(input: HTMLInputElement, value: string): Promise<void> {
  const shouldCheck = ["true", "yes", "1", "on"].includes(value.toLowerCase());
  if (input.checked !== shouldCheck) {
    clickElement(input);
  }
}

async function fillRadio(value: string, groupLabel: string): Promise<void> {
  const radios = document.querySelectorAll<HTMLInputElement>(
    `input[type="radio"][name]`
  );
  for (const radio of radios) {
    const label = normalizeLabel(
      radio.labels?.[0]?.textContent ?? radio.value ?? ""
    );
    if (
      label.includes(normalizeLabel(value)) ||
      normalizeLabel(value).includes(label)
    ) {
      if (!radio.checked) clickElement(radio);
      return;
    }
  }
  throw new Error(`Radio option "${value}" not found for ${groupLabel}`);
}

async function fillFileInput(input: HTMLInputElement): Promise<void> {
  const stored = await chrome.storage.local.get("resumeFileBase64");
  const base64 = stored.resumeFileBase64 as string | undefined;
  if (!base64) throw new Error("No resume file stored for upload");

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

  const fileName =
    (await chrome.storage.local.get("resumeFileName")).resumeFileName ?? "resume.pdf";
  const mimeType = fileName.endsWith(".docx")
    ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    : "application/pdf";

  const file = new File([bytes], fileName, { type: mimeType });
  const dt = new DataTransfer();
  dt.items.add(file);
  input.files = dt.files;
  dispatchChange(input);
}

function formatDate(value: string): string {
  const d = new Date(value);
  if (!isNaN(d.getTime())) {
    return d.toISOString().split("T")[0];
  }
  return value;
}

export async function fillExperienceSection(resume: ResumeData): Promise<FillResult[]> {
  const results: FillResult[] = [];

  for (let i = 0; i < resume.experience.length; i++) {
    if (i > 0) {
      const addBtn = findAddButton();
      if (addBtn) {
        clickElement(addBtn);
        await sleep(800);
      }
    }

    const fields = document.querySelectorAll<HTMLElement>(
      'input:not([type="hidden"]), textarea, select'
    );

    const entry = resolveExperienceEntry(resume, i);
    for (const el of fields) {
      const label = normalizeLabel(
        el.getAttribute("aria-label") ??
          el.getAttribute("placeholder") ??
          el.getAttribute("name") ??
          ""
      );

      for (const [pattern, key] of Object.entries(EXPERIENCE_FIELD_MAP)) {
        if (label.includes(pattern) && entry[key]) {
          try {
            setInputValue(el as HTMLInputElement, entry[key]!);
            results.push({
              fieldId: `exp-${i}-${key}`,
              label: pattern,
              success: true,
            });
          } catch (err) {
            results.push({
              fieldId: `exp-${i}-${key}`,
              label: pattern,
              success: false,
              error: String(err),
            });
          }
          break;
        }
      }
    }
  }

  return results;
}

export async function fillAll(
  fields: DetectedField[],
  mappings: Map<string, FieldMapping>,
  resume?: ResumeData
): Promise<FillResult[]> {
  const results: FillResult[] = [];
  let experienceIndex = 0;

  for (const field of fields) {
    const mapping = mappings.get(field.id);
    if (!mapping) continue;
    const result = await fillField(field, mapping, resume, experienceIndex);
    results.push(result);
    if (mapping.field === "experience") experienceIndex++;
    await sleep(100);
  }

  return results;
}
