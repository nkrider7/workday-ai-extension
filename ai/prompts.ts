export const RESUME_PARSE_PROMPT = `Convert this resume into structured JSON.

Extract:
- name (split into firstName and lastName)
- email
- phone
- location
- education (array with school, degree, field, dates)
- work experience (array with company, title, location, startDate, endDate, description)
- skills (array of strings)
- certifications (array of strings)
- linkedin
- github

Return ONLY valid JSON matching this structure:
{
  "personal": {
    "firstName": "",
    "lastName": "",
    "email": "",
    "phone": "",
    "location": "",
    "linkedin": "",
    "github": ""
  },
  "experience": [],
  "education": [],
  "skills": [],
  "certifications": []
}

Resume text:
`;

export const RESUME_PARSE_RETRY_PROMPT = `Return ONLY raw JSON with no markdown, no explanation. Same schema as before.

Resume text:
`;

export function buildSemanticMatchPrompt(
  resumeJson: string,
  label: string,
  description?: string
): string {
  return `You are an AI field mapping engine for job application forms.

Resume JSON:
${resumeJson}

Field Label:
"${label}"

Field Description:
"${description ?? ""}"

Map the field to the best resume value. Use these field keys when possible:
personal.firstName, personal.lastName, personal.email, personal.phone, personal.location, personal.linkedin, personal.github,
experience, education, skills, certifications

Return ONLY valid JSON:
{
  "field": "personal.firstName",
  "value": "John",
  "confidence": 0.95
}`;
}
