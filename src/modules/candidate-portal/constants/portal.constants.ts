export type SearchableOption = { id: string; name: string };

export const STEP_LABELS: Record<string, string> = {
  personal: "Personal",
  documents: "Documents",
  policies: "Policies",
  quiz: "Quiz",
  video: "Video",
  photo: "Photo",
  esign: "eSign",
  review: "Acknowledgement"
};

export const PERSONAL_SECTIONS = [
  { key: "personal", label: "Personal" },
  { key: "family", label: "Family" },
  { key: "references", label: "References" },
  { key: "experience", label: "Experience" },
  { key: "education", label: "Education" },
  { key: "skills", label: "Skills" },
  { key: "bank", label: "Bank & Tax" },
  { key: "contacts", label: "Emergency Contacts" }
] as const;

export const PERSONAL_PANES = [
  { key: "basic", label: "Basic Info" },
  { key: "contact", label: "Contact" },
  { key: "address", label: "Address" },
  { key: "other", label: "Other" }
] as const;

export const genderOptions: SearchableOption[] = [
  { id: "Male", name: "Male" },
  { id: "Female", name: "Female" },
  { id: "Other", name: "Other" }
];

export const maritalOptions: SearchableOption[] = [
  { id: "Single", name: "Single" },
  { id: "Married", name: "Married" },
  { id: "Divorced", name: "Divorced" },
  { id: "Widowed", name: "Widowed" }
];

export const countryOptions: SearchableOption[] = [
  { id: "India", name: "India" },
  { id: "Sri Lanka", name: "Sri Lanka" },
  { id: "Mauritius", name: "Mauritius" },
  { id: "Dubai", name: "Dubai" }
];

export const familyRelationOptions: SearchableOption[] = [
  { id: "Father", name: "Father" },
  { id: "Mother", name: "Mother" },
  { id: "Spouse", name: "Spouse" },
  { id: "Son", name: "Son" },
  { id: "Daughter", name: "Daughter" },
  { id: "Sibling", name: "Sibling" },
  { id: "Other", name: "Other" }
];

export const qualificationOptions: SearchableOption[] = [
  { id: "SSLC", name: "SSLC" },
  { id: "HSC", name: "HSC" },
  { id: "UG", name: "UG" },
  { id: "PG", name: "PG" }
];

export const skillLevelOptions: SearchableOption[] = [
  { id: "Beginner", name: "Beginner" },
  { id: "Intermediate", name: "Intermediate" },
  { id: "Advanced", name: "Advanced" },
  { id: "Expert", name: "Expert" }
];

export const employmentTypeOptions: SearchableOption[] = [
  { id: "Full-time", name: "Full-time" },
  { id: "Part-time", name: "Part-time" },
  { id: "Internship", name: "Internship" },
  { id: "Freelance", name: "Freelance" },
  { id: "Contract", name: "Contract" }
];

export const accountTypeOptions: SearchableOption[] = [
  { id: "Savings", name: "Savings" },
  { id: "Current", name: "Current" },
  { id: "Salary", name: "Salary" }
];

export const DIAL: Record<string, string> = {
  India: "+91",
  "Sri Lanka": "+94",
  Mauritius: "+230",
  Dubai: "+971"
};

export const DOC = {
  aadhaar: "Aadhaar Copy",
  pan: "PAN Copy",
  trn: "TRN Copy",
  passport: "Passport Copy",
  uan: "UAN Copy",
  visa: "Visa Copy",
  photo: "Candidate Photo",
  esign: "Candidate eSign",
  signature: "Signature"
};

export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) 
    ? value as Record<string, unknown> 
    : {};
}

export function asList(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) 
    ? value.filter((item) => item && typeof item === "object") as Record<string, unknown>[] 
    : [];
}

export function text(value: unknown) {
  return value == null ? "" : String(value);
}

export function flag(value: unknown) {
  return value === true || value === "true" || value === 1 || value === "1";
}

export function blankId() {
  return crypto.randomUUID();
}

export function formatDisplayDate(value: unknown) {
  const raw = text(value).trim();
  if (!raw) return "";
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  return raw;
}

export function isIndia(country: string) {
  return !country.trim() || country.localeCompare("India", undefined, { sensitivity: "accent" }) === 0;
}

export function educationType(value: unknown) {
  const raw = text(value).trim().toUpperCase();
  if (raw === "SSLC" || raw === "10TH" || raw === "TENTH") return "SSLC";
  if (raw === "HSC" || raw === "12TH" || raw === "TWELFTH") return "HSC";
  if (raw === "UG" || raw === "GRADUATION" || raw === "UNDERGRADUATE") return "UG";
  if (raw === "PG" || raw === "POSTGRADUATE" || raw === "MASTERS") return "PG";
  return text(value).trim();
}

export function experiencePeriod(item: Record<string, unknown>) {
  const start = formatDisplayDate(item.startDate) || text(item.startDate);
  const end = flag(item.isCurrent) ? "Present" : (formatDisplayDate(item.endDate) || text(item.endDate) || "—");
  if (!start && end === "—") return "—";
  return `${start || "—"} – ${end}`;
}
