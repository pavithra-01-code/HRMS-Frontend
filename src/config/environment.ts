import { z } from 'zod';

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

const booleanFlag = z.preprocess(
  emptyToUndefined,
  z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
);

const environmentSchema = z.object({
  VITE_APP_ENV: z.preprocess(
    emptyToUndefined,
    z.enum(['development', 'staging', 'production']).default('development'),
  ),
  VITE_API_BASE_URL: z.preprocess(emptyToUndefined, z.string().default('/api')),
  VITE_SOCKET_URL: z.preprocess(emptyToUndefined, z.url().optional()),
  VITE_CLIENT_ID: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .regex(/^[a-z0-9-]+$/, 'Client IDs are lower-case kebab-case')
      .default('default'),
  ),
  VITE_RUNTIME_CONFIG: booleanFlag,
  VITE_API_MOCKING: booleanFlag,
  /** Development only: shows the TanStack Query Devtools button. */
  VITE_QUERY_DEVTOOLS: booleanFlag,
  VITE_FEATURE_OVERRIDES: z.preprocess(emptyToUndefined, z.string().default('')),
});

export type Environment = z.infer<typeof environmentSchema> & { isProduction: boolean };

const SECRET_LIKE_KEY = /ANTHROPIC|CLAUDE|OPENAI|API_KEY|SECRET|PRIVATE_KEY/i;

export function parseEnvironment(raw: Record<string, unknown>): Environment {
  const leakedKeys = Object.keys(raw).filter(
    (key) => key.startsWith('VITE_') && SECRET_LIKE_KEY.test(key),
  );
  if (leakedKeys.length > 0) {
    throw new Error(
      `Secret-like variables must never be exposed to the browser: ${leakedKeys.join(', ')}`,
    );
  }

  const result = environmentSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  return { ...result.data, isProduction: result.data.VITE_APP_ENV === 'production' };
}

export const env = parseEnvironment(import.meta.env);
