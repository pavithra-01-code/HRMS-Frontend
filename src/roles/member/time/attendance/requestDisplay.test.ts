import { describe, expect, it } from 'vitest';

import { formatRequestDates, formatWindows, kindOfRequest, requestHeading } from './requestDisplay';

describe('requestDisplay', () => {
  it('uses the reason as the title, not a database id', () => {
    expect(requestHeading('onduty', '2026-10-13', 'Attended PM meeting')).toBe(
      'Attended PM meeting',
    );
    expect(requestHeading('onduty', '2026-10-13', 'a57da22e-78e3-47b3-ba43-5abc')).toBe(
      'On duty · Tue, 13 Oct 2026',
    );
    expect(requestHeading('wfh', '2026-10-13', '')).toBe('Work from home · Tue, 13 Oct 2026');
  });
  it('does not repeat the same day as a range', () => {
    expect(formatRequestDates('2026-10-13', '2026-10-13')).toBe(formatRequestDates('2026-10-13'));
  });

  it('maps API types to request kinds', () => {
    expect(kindOfRequest('OnDuty')).toBe('onduty');
    expect(kindOfRequest('WorkFromHome')).toBe('wfh');
    expect(kindOfRequest('HourlyPermission')).toBe('hourly');
    expect(kindOfRequest('MissingPunch')).toBe('regularization');
  });

  it('formats punch windows in 12-hour time', () => {
    expect(formatWindows([{ checkIn: '12:24', checkOut: '13:18' }])).toBe('12:24 PM – 01:18 PM');
  });
});
