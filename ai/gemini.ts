import { getStorage } from "@/utils/storage";
import {
  DEFAULT_GEMINI_MODEL,
  GEMINI_FALLBACK_MODELS,
  isQuotaError,
  type GeminiModelId,
} from "./models";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

async function getModelConfig(): Promise<{ apiKey: string; model: GeminiModelId }> {
  const data = await getStorage();
  const apiKey = data.settings.geminiApiKey;
  if (!apiKey) {
    throw new Error("Gemini API key not configured. Add it in extension Settings.");
  }
  const model = (data.settings.geminiModel ?? DEFAULT_GEMINI_MODEL) as GeminiModelId;
  return { apiKey, model };
}

async function callModel(
  model: string,
  apiKey: string,
  prompt: string
): Promise<string> {
  const url = `${API_BASE}/${model}:generateContent?key=${apiKey}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 4096,
      },
    }),
  });

  const errText = await response.text();

  if (!response.ok) {
    const err = new Error(`Gemini API error ${response.status}: ${errText}`) as Error & {
      status?: number;
      body?: string;
    };
    err.status = response.status;
    err.body = errText;
    throw err;
  }

  const data = JSON.parse(errText) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty response from Gemini");
  return text;
}

export async function generateContent(prompt: string): Promise<string> {
  const { apiKey, model } = await getModelConfig();

  const modelsToTry = [
    model,
    ...GEMINI_FALLBACK_MODELS.filter((m) => m !== model),
  ];

  let lastError: Error | null = null;

  for (const tryModel of modelsToTry) {
    try {
      return await callModel(tryModel, apiKey, prompt);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      const status = (err as Error & { status?: number }).status ?? 0;
      const body = (err as Error & { body?: string }).body ?? lastError.message;

      if (isQuotaError(status, body) && tryModel !== modelsToTry[modelsToTry.length - 1]) {
        console.warn(`[WorkdayAI] Quota on ${tryModel}, trying fallback...`);
        continue;
      }
      throw lastError;
    }
  }

  throw (
    lastError ??
    new Error(
      "All free models exceeded quota. Wait a few minutes, use Load sample resume, or try again tomorrow."
    )
  );
}

export function extractJsonFromResponse(text: string): unknown {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const jsonStr = fenceMatch ? fenceMatch[1].trim() : trimmed;
  return JSON.parse(jsonStr);
}
