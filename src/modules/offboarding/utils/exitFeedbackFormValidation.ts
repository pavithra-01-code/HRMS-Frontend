import type {
  ExitFeedbackFormOption,
  ExitFeedbackQuestionType,
  UpsertExitFeedbackForm,
} from '@/services/hrms/exitFeedbackForms';

export const QUESTION_TYPES: { value: ExitFeedbackQuestionType; label: string }[] = [
  { value: 'Rating', label: 'Rating scale' },
  { value: 'SingleChoice', label: 'Single choice' },
  { value: 'MultipleChoice', label: 'Multiple choice' },
  { value: 'ShortText', label: 'Short text' },
  { value: 'LongText', label: 'Long text' },
];

export function isChoiceType(type: ExitFeedbackQuestionType) {
  return type === 'SingleChoice' || type === 'MultipleChoice';
}

export function validateExitFeedbackForm(input: UpsertExitFeedbackForm): string | null {
  if (!input.name.trim()) return 'Form name is required.';
  if (input.questions.length === 0) return 'Add at least one question.';
  for (const [index, question] of input.questions.entries()) {
    const label = `Question ${index + 1}`;
    if (!question.questionText.trim()) return `${label}: text is required.`;
    if (isChoiceType(question.questionType)) {
      const options = question.options ?? [];
      if (options.length < 2) return `${label}: choice questions need at least two options.`;
      if (options.some((item) => !item.label.trim())) return `${label}: option labels are required.`;
    }
    if (question.questionType === 'Rating') {
      const min = question.ratingMin ?? 1;
      const max = question.ratingMax ?? 5;
      if (min < 0 || max > 10 || min >= max) return `${label}: rating scale must have min < max (0–10).`;
    }
  }
  return null;
}

export function emptyQuestion(order: number): UpsertExitFeedbackForm['questions'][number] {
  return {
    questionType: 'ShortText',
    questionText: '',
    isRequired: true,
    displayOrder: order,
    options: [
      { id: crypto.randomUUID(), label: 'Option 1' },
      { id: crypto.randomUUID(), label: 'Option 2' },
    ] satisfies ExitFeedbackFormOption[],
    ratingMin: 1,
    ratingMax: 5,
    ratingMinLabel: 'Poor',
    ratingMaxLabel: 'Excellent',
  };
}
