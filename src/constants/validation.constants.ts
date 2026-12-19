export const VALIDATION_PATTERNS = {
  phone: /^\+?[0-9]{10,15}$/,
  personName: /^[\p{L}][\p{L} .'-]*$/u,
  employeeCode: /^[A-Z0-9-]{2,20}$/,
  pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
  ifsc: /^[A-Z]{4}0[A-Z0-9]{6}$/,
  isoDate: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export const VALIDATION_LIMITS = {
  nameMaxLength: 100,
  emailMaxLength: 254,
  shortTextMaxLength: 200,
  longTextMaxLength: 2000,
  passwordMinLength: 8,
  fileMaxBytes: 10 * 1024 * 1024,
} as const;
