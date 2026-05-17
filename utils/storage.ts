import type { ResumeData } from "@/types/resume";
import type { AppSettings, StorageData } from "@/types/workflow";
import { DEFAULT_SETTINGS } from "@/types/workflow";

const KEYS = {
  resumeData: "resumeData",
  resumeRawText: "resumeRawText",
  resumeFileName: "resumeFileName",
  resumeFileBase64: "resumeFileBase64",
  settings: "settings",
  fillLogs: "fillLogs",
} as const;

export async function getStorage(): Promise<StorageData> {
  const result = await chrome.storage.local.get(Object.values(KEYS));
  return {
    resumeData: result[KEYS.resumeData] as ResumeData | undefined,
    resumeRawText: result[KEYS.resumeRawText] as string | undefined,
    resumeFileName: result[KEYS.resumeFileName] as string | undefined,
    resumeFileBase64: result[KEYS.resumeFileBase64] as string | undefined,
    settings: { ...DEFAULT_SETTINGS, ...(result[KEYS.settings] as AppSettings | undefined) },
    fillLogs: (result[KEYS.fillLogs] as string[] | undefined) ?? [],
  };
}

export async function saveResume(
  resumeData: ResumeData,
  rawText: string,
  fileName: string,
  fileBase64?: string
): Promise<void> {
  await chrome.storage.local.set({
    [KEYS.resumeData]: resumeData,
    [KEYS.resumeRawText]: rawText,
    [KEYS.resumeFileName]: fileName,
    ...(fileBase64 ? { [KEYS.resumeFileBase64]: fileBase64 } : {}),
  });
}

export async function saveSettings(settings: Partial<AppSettings>): Promise<void> {
  const current = await getStorage();
  await chrome.storage.local.set({
    [KEYS.settings]: { ...current.settings, ...settings },
  });
}

export async function appendFillLog(line: string): Promise<void> {
  const data = await getStorage();
  const logs = [...data.fillLogs, line].slice(-50);
  await chrome.storage.local.set({ [KEYS.fillLogs]: logs });
}

export async function clearFillLogs(): Promise<void> {
  await chrome.storage.local.set({ [KEYS.fillLogs]: [] });
}

export async function getApiKey(): Promise<string> {
  const data = await getStorage();
  return data.settings.geminiApiKey;
}
