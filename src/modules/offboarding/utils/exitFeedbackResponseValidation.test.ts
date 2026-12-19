import { describe, expect, it } from 'vitest';

import type { ExitFeedbackFormQuestion } from '@/services/hrms/exitFeedbackForms';

import { validateFeedbackAnswers } from './exitFeedbackResponseValidation';

function q(partial: Partial<ExitFeedbackFormQuestion> & Pick<ExitFeedbackFormQuestion, 'id' | 'questionType' | 'questionText'>): ExitFeedbackFormQuestion {
  return {
    questionKey: partial.id,
    isRequired: true,
    displayOrder: 0,
    options: [],
    ...partial,
  };
}

describe('validateFeedbackAnswers', () => {
  it('requires answers on submit and validates types', () => {
    const questions = [
      q({
        id: 'q1',
        questionType: 'SingleChoice',
        questionText: 'Pick',
        options: [
          { id: 'a', label: 'A' },
          { id: 'b', label: 'B' },
        ],
      }),
      q({ id: 'q2', questionType: 'Rating', questionText: 'Rate', ratingMin: 1, ratingMax: 5 }),
    ];

    expect(validateFeedbackAnswers(questions, {}, true)).toMatch(/required/i);
    expect(validateFeedbackAnswers(questions, { q1: 'a', q2: 9 }, true)).toMatch(/rating/i);
    expect(validateFeedbackAnswers(questions, { q1: 'a', q2: 3 }, true)).toBeNull();
    expect(validateFeedbackAnswers(questions, { q1: 'a', q2: 3, unknown: 'x' }, true)).toMatch(/belong/i);
  });
});
