import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { applyFieldRules, buildCustomFieldSchema } from './fieldRules';

const base = z.object({
  name: z.string(),
  bloodGroup: z.string().optional(),
  personalEmail: z.string().optional(),
});

describe('applyFieldRules', () => {
  it('removes disabled fields', () => {
    const schema = applyFieldRules(base, { bloodGroup: { enabled: false } });
    expect(Object.keys(schema.shape)).toEqual(['name', 'personalEmail']);
  });

  it('makes optional fields required', () => {
    const schema = applyFieldRules(base, { personalEmail: { enabled: true, required: true } });
    expect(schema.safeParse({ name: 'A' }).success).toBe(false);
    expect(schema.safeParse({ name: 'A', personalEmail: 'a@b.co' }).success).toBe(true);
  });

  it('keeps the schema unchanged without rules', () => {
    expect(applyFieldRules(base).safeParse({ name: 'A' }).success).toBe(true);
  });
});

describe('buildCustomFieldSchema', () => {
  const schema = buildCustomFieldSchema([
    {
      key: 'uniformSize',
      label: 'Uniform size',
      section: 'job',
      type: 'select',
      required: true,
      options: [{ value: 'M', label: 'Medium' }],
    },
    { key: 'badgeNumber', label: 'Badge number', section: 'job', type: 'number' },
  ]);

  it('enforces required selects with a readable message', () => {
    const result = schema.safeParse({});
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Uniform size is required');
  });

  it('rejects values outside the options and coerces numbers', () => {
    expect(schema.safeParse({ uniformSize: 'XXL' }).success).toBe(false);
    expect(schema.parse({ uniformSize: 'M', badgeNumber: '42' })).toEqual({
      uniformSize: 'M',
      badgeNumber: 42,
    });
  });
});
