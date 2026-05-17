export type WorkflowStep =
  | "personal"
  | "experience"
  | "education"
  | "questions"
  | "review"
  | "unknown";

export type AutofillMode = "page" | "continue";

export interface AppSettings {
  geminiApiKey: string;
  geminiModel: string;
  confidenceThreshold: number;
  localBrowserUseUrl: string;
  customFieldValues: Record<string, string>;
}

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: "",
  geminiModel: "gemini-2.0-flash-lite",
  confidenceThreshold: 0.5,
  localBrowserUseUrl: "http://127.0.0.1:8765",
  customFieldValues: {},
};

export interface StorageData {
  resumeData?: import("./resume").ResumeData;
  resumeRawText?: string;
  resumeFileName?: string;
  resumeFileBase64?: string;
  settings: AppSettings;
  fillLogs: string[];
}

export type MessageType =
  | "PARSE_RESUME"
  | "LOAD_SAMPLE_RESUME"
  | "SEMANTIC_MATCH"
  | "GET_RESUME"
  | "GET_SETTINGS"
  | "SAVE_SETTINGS"
  | "START_AUTOFILL"
  | "RUN_LOCAL_BROWSER_USE"
  | "GET_FILL_STATUS"
  | "CLEAR_LOGS";

export interface ExtensionMessage {
  type: MessageType;
  payload?: unknown;
}
