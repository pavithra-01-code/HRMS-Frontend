import { z } from 'zod';

import { zRequiredText } from '@/utils/validation/zodHelpers';

import { SCENARIO_NAME_MAX, VIEW_NAME_MAX } from '../constants/analytics.constants';

export const saveViewSchema = z.object({
  name: zRequiredText('View name', VIEW_NAME_MAX),
});

export type SaveViewInput = z.input<typeof saveViewSchema>;
export type SaveViewValues = z.output<typeof saveViewSchema>;

export const saveScenarioSchema = z.object({
  name: zRequiredText('Scenario name', SCENARIO_NAME_MAX),
});

export type SaveScenarioInput = z.input<typeof saveScenarioSchema>;
export type SaveScenarioValues = z.output<typeof saveScenarioSchema>;
