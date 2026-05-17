import type { DetectedField } from "@/types/fields";
import {
  getLabelForElement,
  getDescriptionForElement,
  getElementKey,
  normalizeLabel,
  hashString,
  isVisible,
  isEnabled,
} from "@/utils/dom";

const FIELD_SELECTOR = `
  input:not([type="hidden"]):not([type="submit"]):not([type="button"]),
  textarea,
  select,
  [role="combobox"],
  [role="textbox"]
`;

const elementRegistry = new Map<string, HTMLElement>();

export function getElementByKey(key: string): HTMLElement | undefined {
  return elementRegistry.get(key);
}

export function registerElement(key: string, el: HTMLElement): void {
  elementRegistry.set(key, el);
}

function getTag(el: HTMLElement): DetectedField["tag"] {
  const role = el.getAttribute("role");
  if (role === "combobox") return "combobox";
  if (role === "textbox") return "textbox";
  const tag = el.tagName.toLowerCase();
  if (tag === "textarea") return "textarea";
  if (tag === "select") return "select";
  return "input";
}

export function detectFields(skipFilled = false): DetectedField[] {
  const nodes = document.querySelectorAll<HTMLElement>(FIELD_SELECTOR);
  const fields: DetectedField[] = [];

  for (const el of nodes) {
    if (!isVisible(el) || !isEnabled(el)) continue;

    const inputEl = el as HTMLInputElement;
    if (skipFilled && inputEl.value?.trim()) continue;

    const label = getLabelForElement(el);
    const normalizedLabel = normalizeLabel(label);
    const elementKey = getElementKey(el);
    const id = hashString(elementKey);

    registerElement(elementKey, el);

    fields.push({
      id,
      elementKey,
      tag: getTag(el),
      inputType: inputEl.type || undefined,
      label: label || normalizedLabel || "unknown",
      normalizedLabel,
      description: getDescriptionForElement(el) || undefined,
      placeholder: el.getAttribute("placeholder") ?? undefined,
      ariaLabel: el.getAttribute("aria-label") ?? undefined,
      required:
        el.hasAttribute("required") ||
        el.getAttribute("aria-required") === "true",
      name: el.getAttribute("name") ?? undefined,
    });
  }

  return fields.sort((a, b) => {
    if (a.required && !b.required) return -1;
    if (!a.required && b.required) return 1;
    return 0;
  });
}

export function detectNewFields(
  knownIds: Set<string>,
  skipFilled = false
): DetectedField[] {
  return detectFields(skipFilled).filter((f) => !knownIds.has(f.id));
}
