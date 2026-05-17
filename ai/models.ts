/** Models with generous free-tier quotas on Google AI Studio */
export const FREE_GEMINI_MODELS = [
  {
    id: "gemini-2.0-flash-lite",
    label: "Gemini 2.0 Flash-Lite (recommended, free)",
  },
  {
    id: "gemini-1.5-flash",
    label: "Gemini 1.5 Flash (free)",
  },
  {
    id: "gemini-1.5-flash-8b",
    label: "Gemini 1.5 Flash 8B (lightest, free)",
  },
] as const;

export type GeminiModelId = (typeof FREE_GEMINI_MODELS)[number]["id"];

export const DEFAULT_GEMINI_MODEL: GeminiModelId = "gemini-2.0-flash-lite";

/** Tried in order when primary model returns 429 / quota errors */
export const GEMINI_FALLBACK_MODELS: GeminiModelId[] = [
  "gemini-2.0-flash-lite",
  "gemini-1.5-flash",
  "gemini-1.5-flash-8b",
];

export function isQuotaError(status: number, body: string): boolean {
  if (status === 429) return true;
  const lower = body.toLowerCase();
  return (
    lower.includes("quota") ||
    lower.includes("resource_exhausted") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests")
  );
}
