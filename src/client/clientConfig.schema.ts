import { z } from 'zod';

import { FEATURE_FLAG_KEYS, type FeatureFlagKey } from '@/config/featureFlags';

import { THEME_PRESET_KEYS, THEME_TOKEN_KEYS } from './themes';

/** CSS values are injected into a <style> element, so block anything that could escape a declaration. */
const cssValue = z.string().regex(/^[^;{}<>\\]+$/, 'Contains characters not allowed in CSS values');

const themeTokensSchema = z.partialRecord(z.enum(THEME_TOKEN_KEYS), cssValue);

const approverTypeSchema = z.enum(['TEAM_LEAD', 'MANAGER', 'HR_ADMIN']);

/** A module nav item key, optionally with a client-specific label or nested children. */
export type NavItemRef =
  | string
  | { key: string; label: string }
  | { key: string; label: string; children: NavItemRef[] };

const navItemRefSchema: z.ZodType<NavItemRef> = z.lazy(() =>
  z.union([
    z.string().min(1),
    z.object({
      key: z.string().min(1),
      label: z.string().min(1),
      children: z.array(navItemRefSchema).min(1),
    }),
    z.object({ key: z.string().min(1), label: z.string().min(1) }),
  ]),
);

export const navigationLayoutSchema = z.object({
  /** The role home (e.g. "HR Dashboard"): a nav item key plus its title for this role. */
  home: z.object({
    item: z.string().min(1),
    label: z.string().min(1),
    description: z.string().optional(),
  }),
  sections: z.array(
    z.object({
      key: z.string().min(1),
      label: z.string().min(1),
      items: z.array(navItemRefSchema),
    }),
  ),
});

export const fieldRuleSchema = z.object({
  enabled: z.boolean(),
  required: z.boolean().optional(),
  readOnly: z.boolean().optional(),
  label: z.string().optional(),
  maskPII: z.boolean().optional(),
});

export const customFieldDefinitionSchema = z.object({
  key: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]*$/, 'Custom field keys must be identifiers'),
  label: z.string().min(1),
  section: z.string().min(1),
  type: z.enum(['text', 'number', 'date', 'select', 'boolean']),
  required: z.boolean().optional(),
  options: z.array(z.object({ value: z.string(), label: z.string() })).optional(),
  validation: z
    .object({
      min: z.number().optional(),
      max: z.number().optional(),
      pattern: z.string().optional(),
    })
    .optional(),
  permission: z.string().optional(),
});

export const dashboardPlacementSchema = z.object({
  widget: z.string(),
  /**
   * "top": full-width row above both columns (KPI cards). "main" (default): the left column.
   * "aside": the right-hand rail, stacked. "bottom": full-width rows below both columns.
   */
  area: z.enum(['top', 'main', 'aside', 'bottom']).optional(),
  /** Columns out of 12 in the top, main and bottom grids; defaults to 6. Ignored in the aside. */
  colSpan: z.number().int().min(1).max(12).optional(),
  /**
   * Stretches to take the leftover height when the main column and rail are made to end
   * level. Pick a list widget so cards below it don't resize when its items change.
   * Defaults to the last widget of each column.
   */
  fill: z.boolean().optional(),
});

export const loginSlideSchema = z.object({
  /** Image URL (imported asset or absolute URL); fills the panel, so keep the bottom calm. */
  image: z.string(),
  eyebrow: z.string().optional(),
  title: z.string(),
  description: z.string(),
});

export const clientConfigSchema = z.strictObject({
  clientId: z.string().regex(/^[a-z0-9-]+$/),

  branding: z.object({
    companyName: z.string().min(1),
    productName: z.string().min(1),
    logo: z.object({
      light: z.string().min(1),
      dark: z.string().optional(),
      mark: z.string().optional(),
    }),
    favicon: z.string().optional(),
    theme: z.enum(THEME_PRESET_KEYS),
    colors: z.object({ light: themeTokensSchema, dark: themeTokensSchema }).partial().optional(),
    typography: z
      .object({ fontFamily: cssValue, headingFontFamily: cssValue.optional() })
      .optional(),
    radius: cssValue.optional(),
  }),

  loginScreen: z.object({
    variant: z.enum(['centered', 'split']),
    tagline: z.string().optional(),
    backgroundImage: z.string().optional(),
    ssoProviders: z.array(z.enum(['microsoft', 'google', 'saml'])),
    /** Auto-rotating slides in the split layout's hero panel. */
    slides: z.array(loginSlideSchema).optional(),
  }),

  /** Keyed by module key; keys are checked against the module registry at bootstrap. */
  modules: z.record(z.string(), z.object({ enabled: z.boolean(), label: z.string().optional() })),

  featureFlags: z.partialRecord(
    z.enum(FEATURE_FLAG_KEYS as [FeatureFlagKey, ...FeatureFlagKey[]]),
    z.boolean(),
  ),

  navigation: z.object({
    /**
     * Sidebar per role ID (or "default"). A user gets the layout of their widest role that has
     * one. Arrays replace (not merge), so an override restates a role's layout in full.
     */
    layouts: z.record(z.string(), navigationLayoutSchema),
  }),

  dashboard: z.object({
    /** Keyed by role ID or "default". */
    layouts: z.record(z.string(), z.array(dashboardPlacementSchema)),
  }),

  fields: z.record(z.string(), z.record(z.string(), fieldRuleSchema)),
  customFields: z.record(z.string(), z.array(customFieldDefinitionSchema)),

  tables: z.record(
    z.string(),
    z.object({
      hiddenColumns: z.array(z.string()).optional(),
      columnOrder: z.array(z.string()).optional(),
    }),
  ),

  workflows: z.object({
    leaveApproval: z.object({
      levels: z.array(approverTypeSchema).min(1),
      allowCancelAfterApproval: z.boolean(),
    }),
    expenseApproval: z.object({
      levels: z.array(approverTypeSchema).min(1),
      autoApproveBelow: z.number().nonnegative().optional(),
    }),
    attendanceRegularization: z.object({
      levels: z.array(approverTypeSchema).min(1),
      maxPerMonth: z.number().int().positive().optional(),
    }),
  }),

  locale: z.object({
    language: z.string().min(2),
    dateFormat: z.string().min(1),
    timeFormat: z.string().min(1),
    timezone: z.string().min(1),
    currency: z.string().length(3),
    numberLocale: z.string().min(2),
    weekStartsOn: z.union([z.literal(0), z.literal(1)]),
    fiscalYearStartMonth: z.number().int().min(1).max(12),
  }),
});
