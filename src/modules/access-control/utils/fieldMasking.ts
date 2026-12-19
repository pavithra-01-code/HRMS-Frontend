import type { RoleId } from '@/constants/role.constants';

import {
  DEFAULT_FIELD_ACCESS,
  FIELD_SECURITY_LOCKED_ROLE,
  MASK_CHAR,
  REDACT_CHAR,
  REDACTED_TEXT,
  type FieldAccess,
  type MaskFormat,
} from '../constants/fieldSecurity.constants';
import type {
  FieldAccessEdits,
  FieldRuleUpdate,
  SensitiveField,
} from '../types/fieldSecurity.types';

const ALPHANUMERIC = /[A-Za-z0-9]/;

/** Masks letters and digits except the first `head` and last `tail` of them; keeps separators. */
export function maskMiddle(value: string, head: number, tail: number): string {
  const total = [...value].filter((char) => ALPHANUMERIC.test(char)).length;
  let seen = 0;
  return [...value]
    .map((char) => {
      if (!ALPHANUMERIC.test(char)) return char;
      seen += 1;
      return seen <= head || seen > total - tail ? char : MASK_CHAR;
    })
    .join('');
}

function maskEmail(value: string): string {
  const at = value.indexOf('@');
  if (at < 1) return REDACTED_TEXT;
  return `${value.charAt(0)}${REDACT_CHAR.repeat(5)}${value.slice(at)}`;
}

function maskPhone(value: string): string {
  const match = /^(\+\d{1,3}\s)(.*)$/.exec(value);
  return match ? `${match[1]}${maskMiddle(match[2] ?? '', 0, 4)}` : maskMiddle(value, 0, 4);
}

/** How a value looks to someone with MASKED access, e.g. Aadhaar "XXXX-XXXX-1234". */
export function maskValue(value: string, format: MaskFormat): string {
  switch (format) {
    case 'AADHAAR': {
      const digits = value.replace(/\D/g, '');
      return `${MASK_CHAR.repeat(4)}-${MASK_CHAR.repeat(4)}-${digits.slice(-4)}`;
    }
    case 'PAN':
      return maskMiddle(value.toUpperCase(), 2, 2);
    case 'LAST4':
      return maskMiddle(value, 0, 4);
    case 'PHONE':
      return maskPhone(value);
    case 'EMAIL':
      return maskEmail(value);
    case 'AMOUNT':
      return value.replace(/\d/g, MASK_CHAR);
    case 'REDACT':
      return REDACTED_TEXT;
  }
}

/** The value a role sees, or null when the field is hidden from it. */
export function renderForAccess(value: string, format: MaskFormat, access: FieldAccess) {
  if (access === 'HIDDEN') return null;
  return access === 'MASKED' ? maskValue(value, format) : value;
}

export const canSeeInFull = (access: FieldAccess) => access === 'READ' || access === 'EDIT';

/** A role's access to a field, with unsaved edits applied. */
export function accessFor(
  field: SensitiveField,
  roleId: RoleId,
  edits: FieldAccessEdits = {},
): FieldAccess {
  if (roleId === FIELD_SECURITY_LOCKED_ROLE) return 'EDIT';
  return edits[field.key]?.[roleId] ?? field.access[roleId] ?? DEFAULT_FIELD_ACCESS;
}

/** Cells whose edited value differs from what is saved. */
export function changedCells(
  fields: readonly SensitiveField[],
  edits: FieldAccessEdits,
): Array<{ field: SensitiveField; roleId: RoleId; access: FieldAccess }> {
  return fields.flatMap((field) =>
    Object.entries(edits[field.key] ?? {}).flatMap(([roleId, access]) =>
      access && access !== accessFor(field, roleId) ? [{ field, roleId, access }] : [],
    ),
  );
}

/** Full access maps for every field with a real change, ready to save. */
export function changedRules(
  fields: readonly SensitiveField[],
  edits: FieldAccessEdits,
): FieldRuleUpdate[] {
  const changedKeys = new Set(changedCells(fields, edits).map((cell) => cell.field.key));
  return fields
    .filter((field) => changedKeys.has(field.key))
    .map((field) => ({ fieldKey: field.key, access: { ...field.access, ...edits[field.key] } }));
}
