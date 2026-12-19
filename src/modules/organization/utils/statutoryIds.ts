/** Formats of Indian statutory identifiers, as issued by the Income Tax Dept, GSTN and MCA. */
export const STATUTORY_PATTERNS = {
  pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
  tan: /^[A-Z]{4}[0-9]{5}[A-Z]$/,
  gstin: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
  pincode: /^[1-9][0-9]{5}$/,
} as const;

const PAN_IN_GSTIN = { start: 2, end: 12 } as const;
const PAN_HOLDER_TYPE_INDEX = 3;
const CODE_PREFIX_LENGTH = 3;
const CODE_MAX_LENGTH = 8;

/** Upper-cases and strips spaces, the way people paste identifiers from certificates. */
export const normalizeId = (value: string) => value.replace(/\s+/g, '').toUpperCase();

export const isValidPan = (value: string) => STATUTORY_PATTERNS.pan.test(normalizeId(value));
export const isValidTan = (value: string) => STATUTORY_PATTERNS.tan.test(normalizeId(value));
export const isValidGstin = (value: string) => STATUTORY_PATTERNS.gstin.test(normalizeId(value));
export const isValidPincode = (value: string) => STATUTORY_PATTERNS.pincode.test(value.trim());

/** Characters 3–12 of a GSTIN are the holder's PAN. */
export function gstinMatchesPan(gstin: string, pan: string): boolean {
  return (
    normalizeId(gstin).slice(PAN_IN_GSTIN.start, PAN_IN_GSTIN.end) === normalizeId(pan) &&
    isValidPan(pan)
  );
}

/** The 4th PAN character: C company, F firm / LLP, P individual, and so on. */
export function panHolderType(pan: string): string | undefined {
  return isValidPan(pan) ? normalizeId(pan)[PAN_HOLDER_TYPE_INDEX] : undefined;
}

/** The two-digit GST state code at the start of a GSTIN, e.g. "29" for Karnataka. */
export function gstinStateCode(gstin: string): string | undefined {
  return isValidGstin(gstin) ? normalizeId(gstin).slice(0, PAN_IN_GSTIN.start) : undefined;
}

/**
 * A short code from a location name: the first three letters of the first word, then each
 * further word's initial (or the whole word when it is already an acronym such as "HQ").
 * "Bengaluru HQ" → "BEN-HQ", "Pune Hinjewadi" → "PUN-H". A number is appended when taken.
 */
export function locationCodeFrom(name: string, taken: readonly string[] = []): string {
  const words = name
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .split(' ')
    .filter(Boolean);
  const [first, ...rest] = words;
  if (!first) return '';
  const suffix = rest
    .map((word) => (/^[A-Z0-9]{2,4}$/.test(word) ? word : word.charAt(0)))
    .join('')
    .toUpperCase();
  const base = [first.slice(0, CODE_PREFIX_LENGTH).toUpperCase(), suffix]
    .filter(Boolean)
    .join('-')
    .slice(0, CODE_MAX_LENGTH);
  const used = new Set(taken.map((code) => code.toUpperCase()));
  if (!used.has(base)) return base;
  let counter = 2;
  while (used.has(`${base}${counter}`)) counter += 1;
  return `${base}${counter}`;
}
