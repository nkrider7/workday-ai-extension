import type { ResumeData } from "@/types/resume";
import type { FieldMapping } from "@/types/fields";
import { generateContent, extractJsonFromResponse } from "./gemini";
import { buildSemanticMatchPrompt } from "./prompts";
import { normalizeLabel } from "@/utils/dom";

export const FIELD_ALIASES: Record<string, string[]> = {
  "personal.firstName": [
    "given name",
    "first name",
    "legal first name",
    "preferred first name",
    "forename",
  ],
  "personal.lastName": [
    "surname",
    "family name",
    "last name",
    "legal last name",
  ],
  "personal.email": ["email", "email address", "e mail"],
  "personal.phone": [
    "phone",
    "phone number",
    "mobile",
    "cell",
    "telephone",
    "contact number",
  ],
  "personal.location": [
    "location",
    "city",
    "address",
    "current location",
    "where are you located",
  ],
  "personal.linkedin": ["linkedin", "linked in"],
  "personal.github": ["github", "git hub"],
  skills: ["skills", "skill set", "technical skills", "core competencies"],
  certifications: ["certifications", "certificates", "licenses"],
  experience: [
    "work experience",
    "experience summary",
    "employment history",
    "professional experience",
    "job history",
  ],
  education: ["education", "educational background", "academic history"],
};

const VALID_FIELDS = new Set(Object.keys(FIELD_ALIASES));

export function heuristicMatch(
  label: string,
  resume: ResumeData
): FieldMapping | null {
  const normalized = normalizeLabel(label);
  if (!normalized) return null;

  let bestField: string | null = null;
  let bestScore = 0;

  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    for (const alias of aliases) {
      if (normalized === alias) {
        const value = resolveFieldValue(field, resume);
        if (value) {
          return { field, value, confidence: 0.95, source: "heuristic" };
        }
      }
      if (normalized.includes(alias) || alias.includes(normalized)) {
        const score = Math.min(normalized.length, alias.length) / Math.max(normalized.length, alias.length);
        if (score > bestScore) {
          bestScore = score;
          bestField = field;
        }
      }
    }
  }

  if (bestField && bestScore >= 0.6) {
    const value = resolveFieldValue(bestField, resume);
    if (value) {
      return {
        field: bestField,
        value,
        confidence: 0.6 + bestScore * 0.2,
        source: "heuristic",
      };
    }
  }

  return null;
}

export function resolveFieldValue(field: string, resume: ResumeData): string {
  switch (field) {
    case "personal.firstName":
      return resume.personal.firstName;
    case "personal.lastName":
      return resume.personal.lastName;
    case "personal.email":
      return resume.personal.email;
    case "personal.phone":
      return resume.personal.phone;
    case "personal.location":
      return resume.personal.location;
    case "personal.linkedin":
      return resume.personal.linkedin ?? "";
    case "personal.github":
      return resume.personal.github ?? "";
    case "skills":
      return resume.skills.join(", ");
    case "certifications":
      return resume.certifications.join(", ");
    case "experience":
      return formatExperienceSummary(resume);
    case "education":
      return formatEducationSummary(resume);
    default:
      return "";
  }
}

export function resolveExperienceEntry(
  resume: ResumeData,
  index: number
): Record<string, string> {
  const exp = resume.experience[index];
  if (!exp) return {};
  return {
    company: exp.company,
    title: exp.title,
    location: exp.location ?? "",
    startDate: exp.startDate,
    endDate: exp.endDate ?? (exp.current ? "Present" : ""),
    description: exp.description ?? "",
  };
}

function formatExperienceSummary(resume: ResumeData): string {
  return resume.experience
    .map(
      (e) =>
        `${e.title} at ${e.company} (${e.startDate} - ${e.endDate ?? "Present"})${e.description ? `: ${e.description}` : ""}`
    )
    .join("\n\n");
}

function formatEducationSummary(resume: ResumeData): string {
  return resume.education
    .map(
      (e) =>
        `${e.degree}${e.field ? ` in ${e.field}` : ""}, ${e.school}${e.endDate ? ` (${e.endDate})` : ""}`
    )
    .join("\n");
}

export async function aiSemanticMatch(
  label: string,
  description: string | undefined,
  resume: ResumeData
): Promise<FieldMapping | null> {
  const prompt = buildSemanticMatchPrompt(JSON.stringify(resume), label, description);
  const response = await generateContent(prompt);
  const parsed = extractJsonFromResponse(response) as {
    field?: string;
    value?: string;
    confidence?: number;
  };

  if (!parsed.field || !VALID_FIELDS.has(parsed.field)) {
    return null;
  }

  const value = parsed.value ?? resolveFieldValue(parsed.field, resume);
  if (!value) return null;

  return {
    field: parsed.field,
    value,
    confidence: Math.min(1, Math.max(0, parsed.confidence ?? 0.7)),
    source: "ai",
  };
}

export function isValidField(field: string): boolean {
  return VALID_FIELDS.has(field) || field.startsWith("experience.");
}
