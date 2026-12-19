import { z } from 'zod';

import type { CustomFieldDefinition, EntityFieldRules } from '@/types/client/client.types';

/**
 * Applies client field rules to a module's base object schema.
 *
 * Fields that a client may disable or make optional MUST be optional in the base schema;
 * rules can only remove such fields (`enabled: false`) or tighten them (`required: true`).
 * That keeps the inferred form type truthful for every client.
 */
export function applyFieldRules<TSchema extends z.ZodObject>(
  schema: TSchema,
  rules: EntityFieldRules = {},
): TSchema {
  const shape: Record<string, z.ZodType> = {};

  for (const [key, field] of Object.entries(schema.shape as Record<string, z.ZodType>)) {
    const rule = rules[key];
    if (rule?.enabled === false) continue;
    shape[key] =
      rule?.required === true && field instanceof z.ZodOptional
        ? (field.unwrap() as z.ZodType)
        : field;
  }

  return z.object(shape) as unknown as TSchema;
}

function buildCustomField(definition: CustomFieldDefinition): z.ZodType {
  const { label, type, required, options, validation } = definition;

  switch (type) {
    case 'number': {
      let schema = z.coerce.number({ error: `${label} must be a number` });
      if (validation?.min !== undefined) schema = schema.min(validation.min);
      if (validation?.max !== undefined) schema = schema.max(validation.max);
      return required ? schema : schema.optional();
    }
    case 'boolean':
      return required ? z.literal(true, { error: `${label} is required` }) : z.boolean().optional();
    case 'select': {
      const values = (options ?? []).map((option) => option.value);
      const schema = z
        .string({ error: `${label} is required` })
        .refine((value) => values.includes(value), `Select a valid ${label}`);
      return required ? schema : schema.optional().or(z.literal(''));
    }
    case 'text':
    case 'date': {
      let schema = z.string({ error: `${label} is required` }).trim();
      if (validation?.pattern)
        schema = schema.regex(new RegExp(validation.pattern), `Invalid ${label}`);
      if (validation?.max !== undefined) schema = schema.max(validation.max);
      return required ? schema.min(1, `${label} is required`) : schema.optional().or(z.literal(''));
    }
  }
}

/** Builds the Zod schema for an entity's client-defined custom fields. */
export function buildCustomFieldSchema(definitions: readonly CustomFieldDefinition[] = []) {
  return z.object(
    Object.fromEntries(
      definitions.map((definition) => [definition.key, buildCustomField(definition)]),
    ),
  );
}
