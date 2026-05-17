import { heuristicMatch } from "../../ai/semanticMatcher";
import { mapField } from "../../extension/content/fieldMapper";
import type { ResumeData } from "../../types/resume";

globalThis.sessionStorage = {
  length: 0,
  clear() {},
  getItem() {
    return null;
  },
  key() {
    return null;
  },
  removeItem() {},
  setItem() {},
};

const resume: ResumeData = {
  personal: {
    firstName: "Jane",
    lastName: "Doe",
    email: "jane@example.com",
    phone: "555-0100",
    location: "San Francisco",
  },
  experience: [],
  education: [],
  skills: ["TypeScript"],
  certifications: [],
};

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

const givenName = heuristicMatch("Given Name", resume);
assert(givenName?.field === "personal.firstName", "Given Name maps to firstName");
assert(givenName?.value === "Jane", "Given Name value is Jane");
assert((givenName?.confidence ?? 0) >= 0.9, "Given Name confidence high");

const legalFirst = heuristicMatch("Legal First Name", resume);
assert(legalFirst?.field === "personal.firstName", "Legal First Name maps to firstName");

const email = heuristicMatch("Email Address", resume);
assert(email?.field === "personal.email", "Email maps correctly");

console.log("All semantic matcher heuristic tests passed.");

const customMapping = await mapField(
  {
    id: "country",
    elementKey: "input:country",
    tag: "input",
    label: "Country of Residence",
    normalizedLabel: "country of residence",
  },
  resume,
  { Country: "United States" }
);
assert(customMapping?.source === "custom", "Custom values override resume matching");
assert(customMapping?.value === "United States", "Custom value is used");

console.log("Custom field mapping tests passed.");
