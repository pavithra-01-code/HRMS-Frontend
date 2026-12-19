import { z } from 'zod';

import { zEnum, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  CUSTOM_REPORT_LIMITS,
  REPORT_SCHEDULES,
  SHAREABLE_ROLES,
} from '../constants/reports.constants';

const splitRecipients = (value: string | undefined) =>
  (value ?? '')
    .split(/[,;\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);

export const saveCustomReportSchema = z
  .object({
    name: zRequiredText('Report name', CUSTOM_REPORT_LIMITS.nameMax),
    sharedWith: z.array(z.enum(SHAREABLE_ROLES)),
    schedule: zEnum(REPORT_SCHEDULES, 'Schedule'),
    recipients: z.string().optional(),
  })
  .superRefine((values, context) => {
    const recipients = splitRecipients(values.recipients);
    if (values.schedule !== 'NONE' && recipients.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['recipients'],
        message: 'Add at least one email for a scheduled report',
      });
    }
    if (recipients.length > CUSTOM_REPORT_LIMITS.recipientsMax) {
      context.addIssue({
        code: 'custom',
        path: ['recipients'],
        message: `At most ${CUSTOM_REPORT_LIMITS.recipientsMax} recipients`,
      });
    }
    const invalid = recipients.find((email) => !z.email().safeParse(email).success);
    if (invalid) {
      context.addIssue({
        code: 'custom',
        path: ['recipients'],
        message: `${invalid} is not a valid email address`,
      });
    }
  })
  .transform(({ recipients, ...values }) => ({
    ...values,
    recipients: values.schedule === 'NONE' ? [] : splitRecipients(recipients),
  }));

export type SaveCustomReportInput = z.input<typeof saveCustomReportSchema>;
export type SaveCustomReportValues = z.output<typeof saveCustomReportSchema>;
