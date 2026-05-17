import type { ResumeData } from "@/types/resume";
import { generateContent, extractJsonFromResponse } from "./gemini";
import {
  RESUME_PARSE_PROMPT,
  RESUME_PARSE_RETRY_PROMPT,
} from "./prompts";

function validateResumeData(data: unknown): ResumeData {
  const d = data as ResumeData;
  if (!d?.personal?.email) {
    throw new Error("Invalid resume JSON: missing personal.email");
  }
  return {
    personal: {
      firstName: d.personal.firstName ?? "",
      lastName: d.personal.lastName ?? "",
      email: d.personal.email ?? "",
      phone: d.personal.phone ?? "",
      location: d.personal.location ?? "",
      linkedin: d.personal.linkedin,
      github: d.personal.github,
    },
    experience: Array.isArray(d.experience) ? d.experience : [],
    education: Array.isArray(d.education) ? d.education : [],
    skills: Array.isArray(d.skills) ? d.skills : [],
    certifications: Array.isArray(d.certifications) ? d.certifications : [],
  };
}

export async function parseResumeWithGemini(rawText: string): Promise<ResumeData> {
  try {
    const response = await generateContent(RESUME_PARSE_PROMPT + rawText);
    const parsed = extractJsonFromResponse(response);
    return validateResumeData(parsed);
  } catch {
    const response = await generateContent(RESUME_PARSE_RETRY_PROMPT + rawText);
    const parsed = extractJsonFromResponse(response);
    return validateResumeData(parsed);
  }
}
