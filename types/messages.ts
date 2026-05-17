import type { ResumeData } from "./resume";
import type { AppSettings, AutofillMode } from "./workflow";

export interface ParseResumePayload {
  rawText: string;
  fileName: string;
  fileBase64: string;
}

export interface ParseResumeResponse {
  success: boolean;
  resumeData?: ResumeData;
  error?: string;
}

export interface SemanticMatchPayload {
  resume: ResumeData;
  label: string;
  description?: string;
}

export interface SemanticMatchResponse {
  field: string;
  value: string;
  confidence: number;
}

export interface StartAutofillPayload {
  mode: AutofillMode;
}

export interface SaveSettingsPayload {
  settings: Partial<AppSettings>;
}

export interface RunLocalBrowserUsePayload {
  url: string;
}
