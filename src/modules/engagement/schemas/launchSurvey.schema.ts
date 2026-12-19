import { z } from 'zod';

import { zEnum, zISODate, zRequiredText } from '@/utils/validation/zodHelpers';

import { SURVEY_TYPES } from '../constants/engagement.constants';

export const launchSurveySchema = z.object({
  title: zRequiredText('Survey title'),
  type: zEnum(SURVEY_TYPES, 'Survey type'),
  audience: zRequiredText('Audience'),
  closesOn: zISODate('Closing date'),
  anonymous: z.boolean(),
});

export type LaunchSurveyInput = z.input<typeof launchSurveySchema>;
export type LaunchSurveyValues = z.output<typeof launchSurveySchema>;
