import type { DetectedField, FieldMapping } from "@/types/fields";
import type { ResumeData } from "@/types/resume";
import type { SemanticMatchResponse } from "@/types/messages";
import { heuristicMatch } from "@/ai/semanticMatcher";
import { log } from "@/utils/logger";
import { normalizeLabel } from "@/utils/dom";

const CACHE_PREFIX = "workday_ai_map_";

function getCacheKey(label: string): string {
  return CACHE_PREFIX + label;
}

function getFromCache(label: string): FieldMapping | null {
  try {
    const raw = sessionStorage.getItem(getCacheKey(label));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FieldMapping;
    return { ...parsed, source: "cache" };
  } catch {
    return null;
  }
}

function saveToCache(label: string, mapping: FieldMapping): void {
  try {
    sessionStorage.setItem(getCacheKey(label), JSON.stringify(mapping));
  } catch {
    // sessionStorage full or unavailable
  }
}

async function requestAiMatch(
  field: DetectedField,
  resume: ResumeData
): Promise<FieldMapping | null> {
  try {
    const response = await chrome.runtime.sendMessage({
      type: "SEMANTIC_MATCH",
      payload: {
        resume,
        label: field.label,
        description: field.description ?? field.placeholder,
      },
    });

    if (!response?.field) return null;

    const data = response as SemanticMatchResponse;
    return {
      field: data.field,
      value: data.value,
      confidence: data.confidence,
      source: "ai",
    };
  } catch (err) {
    log(`AI mapping failed for "${field.label}": ${err}`);
    return null;
  }
}

export async function mapField(
  field: DetectedField,
  resume: ResumeData,
  customFieldValues: Record<string, string> = {},
  aiThreshold = 0.75
): Promise<FieldMapping | null> {
  const custom = getCustomMapping(field, customFieldValues);
  if (custom) {
    log(`Custom answer: "${field.label}"`);
    return custom;
  }

  const cached = getFromCache(field.normalizedLabel);
  if (cached) {
    log(`Cache hit: "${field.label}" → ${cached.field} (${cached.confidence})`);
    return cached;
  }

  const heuristic = heuristicMatch(field.label, resume);
  if (heuristic && heuristic.confidence >= aiThreshold) {
    log(`Heuristic: "${field.label}" → ${heuristic.field} (${heuristic.confidence})`);
    saveToCache(field.normalizedLabel, heuristic);
    return heuristic;
  }

  if (heuristic && heuristic.confidence >= 0.5) {
    saveToCache(field.normalizedLabel, heuristic);
    return heuristic;
  }

  const ai = await requestAiMatch(field, resume);
  if (ai) {
    log(`AI: "${field.label}" → ${ai.field} (${ai.confidence})`);
    saveToCache(field.normalizedLabel, ai);
    return ai;
  }

  return heuristic;
}

function getCustomMapping(
  field: DetectedField,
  customFieldValues: Record<string, string>
): FieldMapping | null {
  const normalizedEntries = Object.entries(customFieldValues)
    .map(([label, value]) => [normalizeLabel(label), value.trim()] as const)
    .filter(([label, value]) => label && value);

  const exact = normalizedEntries.find(([label]) => label === field.normalizedLabel);
  if (exact) {
    return {
      field: `custom.${exact[0]}`,
      value: exact[1],
      confidence: 1,
      source: "custom",
    };
  }

  const partial = normalizedEntries.find(
    ([label]) =>
      field.normalizedLabel.includes(label) || label.includes(field.normalizedLabel)
  );
  if (partial) {
    return {
      field: `custom.${partial[0]}`,
      value: partial[1],
      confidence: 0.92,
      source: "custom",
    };
  }

  return null;
}

export async function mapFields(
  fields: DetectedField[],
  resume: ResumeData,
  confidenceThreshold: number,
  customFieldValues: Record<string, string> = {},
  aiThreshold = 0.75
): Promise<Map<string, FieldMapping>> {
  const mappings = new Map<string, FieldMapping>();

  for (const field of fields) {
    const mapping = await mapField(field, resume, customFieldValues, aiThreshold);
    if (mapping && mapping.confidence >= confidenceThreshold && mapping.value) {
      mappings.set(field.id, mapping);
    }
  }

  return mappings;
}
