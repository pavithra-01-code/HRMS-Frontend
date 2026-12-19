import { describe, expect, it } from 'vitest';

/** Mirrors backend GlobalTaxVersionLifecycle for UI status gating. */
function nextStatus(from: string, action: string): string {
  const key = `${action}:${from}`;
  const map: Record<string, string> = {
    'submit:Draft': 'Submitted',
    'review:Submitted': 'UnderReview',
    'approve:Submitted': 'Approved',
    'approve:UnderReview': 'Approved',
    'reject:Submitted': 'Draft',
    'reject:UnderReview': 'Draft',
    'reject:Approved': 'Draft',
    'publish:Approved': 'Published',
    'withdraw:Published': 'Withdrawn',
  };
  const next = map[key];
  if (!next) throw new Error(`Invalid transition ${action} from ${from}`);
  return next;
}

function actionsFor(status: string): string[] {
  switch (status) {
    case 'Draft':
      return ['submit'];
    case 'Submitted':
      return ['review', 'approve', 'reject'];
    case 'UnderReview':
      return ['approve', 'reject'];
    case 'Approved':
      return ['publish', 'reject'];
    case 'Published':
      return ['revise'];
    default:
      return [];
  }
}

describe('global tax version lifecycle (UI gating)', () => {
  it('draft submit → submitted', () => {
    expect(nextStatus('Draft', 'submit')).toBe('Submitted');
  });

  it('reject without going to published', () => {
    expect(nextStatus('Submitted', 'reject')).toBe('Draft');
    expect(nextStatus('Approved', 'reject')).toBe('Draft');
  });

  it('publish only from approved', () => {
    expect(nextStatus('Approved', 'publish')).toBe('Published');
    expect(() => nextStatus('Submitted', 'publish')).toThrow();
  });

  it('status-based actions match workflow panel', () => {
    expect(actionsFor('Draft')).toEqual(['submit']);
    expect(actionsFor('Submitted')).toContain('approve');
    expect(actionsFor('Published')).toEqual(['revise']);
  });
});
