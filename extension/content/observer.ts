import type { DetectedField } from "@/types/fields";
import { detectNewFields } from "./detector";
import { log } from "@/utils/logger";

type FieldCallback = (fields: DetectedField[]) => void;

let observer: MutationObserver | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let paused = false;
const knownIds = new Set<string>();

export function startObserver(onNewFields: FieldCallback, debounceMs = 250): void {
  stopObserver();

  observer = new MutationObserver(() => {
    if (paused) return;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const newFields = detectNewFields(knownIds);
      for (const f of newFields) {
        knownIds.add(f.id);
      }
      if (newFields.length > 0) {
        log(`Observer detected ${newFields.length} new field(s)`);
        onNewFields(newFields);
      }
    }, debounceMs);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "style", "hidden", "disabled"],
  });

  log("MutationObserver started");
}

export function stopObserver(): void {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
}

export function pauseObserver(): void {
  paused = true;
}

export function resumeObserver(): void {
  paused = false;
}

export function resetKnownFields(): void {
  knownIds.clear();
}

export function markFieldKnown(id: string): void {
  knownIds.add(id);
}

export function seedKnownFields(fields: DetectedField[]): void {
  for (const f of fields) {
    knownIds.add(f.id);
  }
}
