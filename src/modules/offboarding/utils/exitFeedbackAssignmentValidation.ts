import type { AssignExitFeedbackForm } from '@/services/hrms/exitFeedbackForms';

/** Client-side guardrails for Phase 4C assignment payload (mirrors backend rules). */
export function validateExitFeedbackAssignment(input: {
  offboardingId?: string;
  employeeId?: string;
  formId?: string;
  formVersionId?: string;
  versionStatus?: string | null;
}): string | null {
  if (!input.offboardingId?.trim()) return 'Select an offboarding case.';
  if (!input.employeeId?.trim()) return 'Employee is required for the selected case.';
  if (!input.formId?.trim()) return 'Select a feedback form.';
  if (!input.formVersionId?.trim()) return 'Select a published form version.';
  if (input.versionStatus && input.versionStatus !== 'Published') {
    return 'Only a published form version can be assigned.';
  }
  return null;
}

export function toAssignPayload(input: {
  offboardingId: string;
  employeeId: string;
  formId: string;
  formVersionId: string;
}): AssignExitFeedbackForm {
  return {
    offboardingId: input.offboardingId,
    employeeId: input.employeeId,
    formId: input.formId,
    formVersionId: input.formVersionId,
  };
}
