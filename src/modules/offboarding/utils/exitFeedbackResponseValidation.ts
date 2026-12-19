import type { ExitFeedbackFormQuestion, ExitFeedbackQuestionType } from '@/services/hrms/exitFeedbackForms';

export type FeedbackAnswerValue = string | number | string[] | null;

export type FeedbackAnswersMap = Record<string, FeedbackAnswerValue>;

export function validateFeedbackAnswers(
  questions: ExitFeedbackFormQuestion[],
  answers: FeedbackAnswersMap,
  requireComplete: boolean,
): string | null {
  for (const question of questions) {
    const raw = answers[question.id];
    const error = validateOne(question, raw, requireComplete && question.isRequired);
    if (error) return error;
  }
  for (const key of Object.keys(answers)) {
    if (!questions.some((question) => question.id === key)) {
      return 'One or more answers do not belong to this form version.';
    }
  }
  return null;
}

export function answersToPayload(answers: FeedbackAnswersMap): Array<{ questionId: string; value: FeedbackAnswerValue }> {
  return Object.entries(answers)
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .map(([questionId, value]) => ({ questionId, value }));
}

export function answersFromPayload(
  payload: Array<{ questionId: string; value?: FeedbackAnswerValue }> | undefined,
): FeedbackAnswersMap {
  const map: FeedbackAnswersMap = {};
  for (const item of payload ?? []) {
    map[item.questionId] = (item.value ?? null) as FeedbackAnswerValue;
  }
  return map;
}

function validateOne(
  question: ExitFeedbackFormQuestion,
  value: FeedbackAnswerValue | undefined,
  required: boolean,
): string | null {
  const empty =
    value === null ||
    value === undefined ||
    value === '' ||
    (Array.isArray(value) && value.length === 0);
  if (empty) return required ? `Answer required: ${question.questionText}` : null;

  const type = question.questionType as ExitFeedbackQuestionType;
  if (type === 'Rating') {
    if (typeof value !== 'number' || Number.isNaN(value)) return `Invalid rating for: ${question.questionText}`;
    const min = question.ratingMin ?? 1;
    const max = question.ratingMax ?? 5;
    if (value < min || value > max) return `Rating must be ${min}–${max} for: ${question.questionText}`;
  }
  if (type === 'SingleChoice') {
    if (typeof value !== 'string') return `Select one option for: ${question.questionText}`;
    if (!question.options.some((option) => option.id === value)) {
      return `Invalid option for: ${question.questionText}`;
    }
  }
  if (type === 'MultipleChoice') {
    if (!Array.isArray(value)) return `Select options for: ${question.questionText}`;
    const allowed = new Set(question.options.map((option) => option.id));
    if (value.some((id) => !allowed.has(id))) return `Invalid option for: ${question.questionText}`;
  }
  if (type === 'ShortText' || type === 'LongText') {
    if (typeof value !== 'string') return `Enter text for: ${question.questionText}`;
    const max = type === 'ShortText' ? 500 : 4000;
    if (value.trim().length > max) return `Answer is too long for: ${question.questionText}`;
  }
  return null;
}
