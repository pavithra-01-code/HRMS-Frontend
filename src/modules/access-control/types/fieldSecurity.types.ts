import type { RoleId } from '@/constants/role.constants';

import type {
  FieldAccess,
  FieldEntity,
  FieldSensitivity,
  MaskFormat,
} from '../constants/fieldSecurity.constants';

/** Access per role id; roles without an entry get DEFAULT_FIELD_ACCESS. */
export type FieldAccessMap = Partial<Record<string, FieldAccess>>;

export interface SensitiveField {
  /** "<entity>.<field>", e.g. "payroll.ctc". */
  key: string;
  entity: FieldEntity;
  label: string;
  description: string;
  sensitivity: FieldSensitivity;
  maskFormat: MaskFormat;
  /** Illustrative value for the masking preview; never a real employee's data. */
  sample: string;
  access: FieldAccessMap;
}

export interface FieldSecurityRole {
  id: RoleId;
  name: string;
  builtIn: boolean;
}

export interface FieldSecurityChange {
  at: string;
  by: string;
  summary: string;
}

export interface FieldSecurityOverview {
  fields: SensitiveField[];
  roles: FieldSecurityRole[];
  lastChange: FieldSecurityChange | null;
}

/** Unsaved cell edits: field key → role id → access. */
export type FieldAccessEdits = Record<string, FieldAccessMap>;

export interface FieldRuleUpdate {
  fieldKey: string;
  access: FieldAccessMap;
}

export interface SaveFieldRulesPayload {
  rules: FieldRuleUpdate[];
}
