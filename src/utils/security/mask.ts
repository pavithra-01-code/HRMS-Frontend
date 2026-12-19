const MASK_CHAR = '•';

/** Masks all but the last `visible` characters, e.g. "123456789012" → "••••••••9012". */
export function maskValue(value: string | null | undefined, visible = 4): string {
  if (!value) return '';
  if (value.length <= visible) return MASK_CHAR.repeat(value.length);
  return MASK_CHAR.repeat(value.length - visible) + value.slice(-visible);
}

export function maskEmail(email: string | null | undefined): string {
  if (!email) return '';
  const [local, domain] = email.split('@');
  if (!local || !domain) return maskValue(email);
  return `${local.charAt(0)}${MASK_CHAR.repeat(Math.max(local.length - 1, 1))}@${domain}`;
}
