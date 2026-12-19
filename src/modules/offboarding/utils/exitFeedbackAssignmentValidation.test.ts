import { describe, expect, it } from 'vitest';

import { validateExitFeedbackAssignment } from './exitFeedbackAssignmentValidation';

describe('validateExitFeedbackAssignment', () => {
  it('requires case, employee, form, and published version', () => {
    expect(validateExitFeedbackAssignment({})).toMatch(/case/i);
    expect(
      validateExitFeedbackAssignment({
        offboardingId: 'o1',
        employeeId: 'e1',
        formId: 'f1',
        formVersionId: 'v1',
        versionStatus: 'Draft',
      }),
    ).toMatch(/published/i);
    expect(
      validateExitFeedbackAssignment({
        offboardingId: 'o1',
        employeeId: 'e1',
        formId: 'f1',
        formVersionId: 'v1',
        versionStatus: 'Published',
      }),
    ).toBeNull();
  });
});
