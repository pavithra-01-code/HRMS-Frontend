import { describe, expect, it } from 'vitest';

import { translate } from './translate';

const SIDEBAR = ['Dashboard', 'My Space', 'Profile', 'Time & Leave', 'Pay'] as const;
const HOME = ['Good afternoon', 'Apply leave', 'Today', 'Hours worked', 'Leave balance', 'Waiting on you'] as const;

describe('translate', () => {
  it.each(['hi-IN', 'kn-IN', 'ta-IN', 'mr-IN'] as const)(
    'translates member chrome in %s',
    (language) => {
      for (const phrase of [...SIDEBAR, ...HOME]) {
        expect(translate(phrase, language)).not.toBe(phrase);
      }
      expect(translate('Good afternoon, Dharshan', language)).toMatch(/Dharshan/);
      expect(translate('Good afternoon, Dharshan', language)).not.toMatch(/^Good afternoon/);
    },
  );

  it.each(['en-IN', 'en-US', 'en-GB'] as const)('keeps English phrases in %s', (language) => {
    expect(translate('Profile', language)).toBe('Profile');
    expect(translate('Apply leave', language)).toBe('Apply leave');
    expect(translate('Good afternoon, Dharshan', language)).toBe('Good afternoon, Dharshan');
  });
});
