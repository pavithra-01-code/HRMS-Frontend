import { z } from 'zod';

import { zEmail, zEnum, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  CONFIG_FIELD_PATTERNS,
  SYNC_FREQUENCIES,
  WEBHOOK_EVENTS,
  WEBHOOK_LIMITS,
} from '../constants/integrations.constants';
import type { ConfigField } from '../types/integrations.types';

function configFieldRule(field: ConfigField) {
  if (field.kind === 'EMAIL') return zEmail(field.label);
  const rule = CONFIG_FIELD_PATTERNS[field.kind];
  const text = zRequiredText(field.label);
  return rule ? text.regex(rule.pattern, rule.message) : text;
}

/** The connect form asks only for the connector's non-secret settings. */
export function createConnectSchema(fields: readonly ConfigField[]) {
  return z.object({
    syncFrequency: zEnum(SYNC_FREQUENCIES, 'Sync frequency'),
    config: z.object(
      Object.fromEntries(fields.map((field) => [field.key, configFieldRule(field)])),
    ),
  });
}

export type ConnectInput = z.input<ReturnType<typeof createConnectSchema>>;
export type ConnectValues = z.output<ReturnType<typeof createConnectSchema>>;

export const webhookSchema = z.object({
  url: z
    .string({ error: 'Endpoint URL is required' })
    .trim()
    .max(WEBHOOK_LIMITS.urlMax, `Endpoint URL must be at most ${WEBHOOK_LIMITS.urlMax} characters`)
    .pipe(z.url('Enter a valid URL'))
    .refine((url) => url.startsWith('https://'), 'Webhook endpoints must use HTTPS'),
  description: z
    .string()
    .trim()
    .max(WEBHOOK_LIMITS.descriptionMax, `At most ${WEBHOOK_LIMITS.descriptionMax} characters`)
    .optional(),
  events: z.array(zEnum(WEBHOOK_EVENTS, 'Event')).min(1, 'Pick at least one event'),
});

export type WebhookInput = z.input<typeof webhookSchema>;
export type WebhookValues = z.output<typeof webhookSchema>;
