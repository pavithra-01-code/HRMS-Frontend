import { describe, expect, it } from 'vitest';

import { clockOf, recordPlayback, WatchLog, watchedPercent } from './youtube';

describe('video lesson watch tracking', () => {
  it('counts seconds played in order', () => {
    const watched = new Set<number>();
    recordPlayback(watched, 0, 1);
    recordPlayback(watched, 1, 2.2);
    expect([...watched]).toEqual([0, 1]);
  });

  it('ignores seeks forward and backward', () => {
    const watched = new Set<number>();
    recordPlayback(watched, 10, 300);
    recordPlayback(watched, 300, 20);
    expect(watched.size).toBe(0);
  });

  it('does not count the same second twice', () => {
    const log = new WatchLog();
    log.setDuration(10);
    for (let second = 1; second <= 8; second += 1) log.advance(second, true);
    log.resumeAt(2);
    for (let second = 3; second <= 5; second += 1) log.advance(second, true);
    expect(log.seconds).toBe(8);
    expect(log.percent).toBe(80);
  });

  it('only counts while playing', () => {
    const log = new WatchLog();
    log.setDuration(100);
    log.advance(1, false);
    log.advance(2, false);
    expect(log.seconds).toBe(0);
  });

  it('rounds the watched share and formats clocks', () => {
    expect(watchedPercent(new Set([0, 1, 2]), 0)).toBe(0);
    expect(clockOf(754)).toBe('12:34');
    expect(clockOf(3725)).toBe('1:02:05');
  });
});
