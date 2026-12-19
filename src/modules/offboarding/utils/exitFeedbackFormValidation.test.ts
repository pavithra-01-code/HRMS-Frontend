import { describe, expect, it } from 'vitest';

import {
  emptyQuestion,
  isChoiceType,
  validateExitFeedbackForm,
} from './exitFeedbackFormValidation';

describe('exitFeedbackFormValidation', () => {
  it('requires name and at least one question', () => {
    expect(validateExitFeedbackForm({ name: '', questions: [] })).toMatch(/name/i);
    expect(
      validateExitFeedbackForm({
        name: 'Exit form',
        questions: [],
      }),
    ).toMatch(/question/i);
  });

  it('requires choice options', () => {
    const question = emptyQuestion(0);
    question.questionType = 'SingleChoice';
    question.questionText = 'Why leaving?';
    question.options = [{ id: '1', label: 'Only one' }];
    expect(
      validateExitFeedbackForm({
        name: 'Exit form',
        questions: [question],
      }),
    ).toMatch(/two options/i);
  });

  it('validates rating range', () => {
    const question = emptyQuestion(0);
    question.questionType = 'Rating';
    question.questionText = 'Rate experience';
    question.ratingMin = 5;
    question.ratingMax = 2;
    expect(
      validateExitFeedbackForm({
        name: 'Exit form',
        questions: [question],
      }),
    ).toMatch(/rating scale/i);
  });

  it('accepts a valid draft payload', () => {
    const question = emptyQuestion(0);
    question.questionText = 'Overall experience';
    question.questionType = 'ShortText';
    expect(
      validateExitFeedbackForm({
        name: 'Standard exit feedback',
        questions: [question],
      }),
    ).toBeNull();
  });

  it('detects choice types', () => {
    expect(isChoiceType('SingleChoice')).toBe(true);
    expect(isChoiceType('MultipleChoice')).toBe(true);
    expect(isChoiceType('Rating')).toBe(false);
  });
});
