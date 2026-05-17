export type FieldTag = "input" | "textarea" | "select" | "combobox" | "textbox";

export interface DetectedField {
  id: string;
  elementKey: string;
  tag: FieldTag;
  inputType?: string;
  label: string;
  normalizedLabel: string;
  description?: string;
  placeholder?: string;
  ariaLabel?: string;
  required?: boolean;
  name?: string;
}

export interface FieldMapping {
  field: string;
  value: string;
  confidence: number;
  source: "heuristic" | "ai" | "cache" | "custom";
}

export interface FillResult {
  fieldId: string;
  label: string;
  success: boolean;
  error?: string;
}

export interface FillReport {
  results: FillResult[];
  logs: string[];
  step?: string;
  awaitingUserSubmit?: boolean;
}
