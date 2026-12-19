import { z } from 'zod';

import { zEmail, zISODate, zPersonName, zRequiredText } from '@/utils/validation/zodHelpers';

export const joinerSchema = z.object({
  fullName: zPersonName('Full name'),
  email: zEmail('Personal email'),
  designation: zRequiredText('Designation'),
  departmentId: zRequiredText('Department'),
  location: zRequiredText('Location'),
  joiningDate: zISODate('Joining date'),
  managerId: zRequiredText('Reporting manager'),
  buddyId: z.string().optional(),
});

export type JoinerFormInput = z.input<typeof joinerSchema>;
export type JoinerFormValues = z.output<typeof joinerSchema>;
