import { useEffect, useState } from 'react';

import type { DailyBoard } from '@/services/hrms/attendance';

function pad(value: number) {
  return String(value).padStart(2, '0');
}

export function formatStopwatch(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function parseTimer(value?: string | null) {
  if (!value) return 0;
  const [hours = 0, minutes = 0, seconds = 0] = value.split(':').map((part) => Number(part) || 0);
  return ((hours * 60 + minutes) * 60 + seconds) * 1000;
}

export function useLiveAttendanceTimer(board: DailyBoard | undefined) {
  const [timer, setTimer] = useState(board?.timer ?? '00:00:00');

  useEffect(() => {
    if (!board) {
      setTimer('00:00:00');
      return;
    }

    const checkedIn = Boolean(board.isCheckedIn || board.canCheckOut);
    if (!checkedIn) {
      setTimer(board.timer || '00:00:00');
      return;
    }

    const serverAtLoad = board.serverTimeUtc ? Date.parse(board.serverTimeUtc) : Number.NaN;
    const checkIn = board.activeCheckInUtc ? Date.parse(board.activeCheckInUtc) : Number.NaN;
    const closedMs = (board.timerClosedMinutes ?? 0) * 60_000;
    const loadedAt = Date.now();
    const hasUtc = Number.isFinite(serverAtLoad) && Number.isFinite(checkIn);
    const openElapsedAtLoad = hasUtc ? Math.max(0, serverAtLoad - checkIn) : parseTimer(board.timer);

    function tick() {
      const drift = Date.now() - loadedAt;
      setTimer(formatStopwatch(hasUtc ? closedMs + openElapsedAtLoad + drift : openElapsedAtLoad + drift));
    }

    tick();
    const handle = window.setInterval(tick, 1000);
    return () => window.clearInterval(handle);
  }, [
    board,
    board?.timer,
    board?.isCheckedIn,
    board?.canCheckOut,
    board?.activeCheckInUtc,
    board?.serverTimeUtc,
    board?.timerClosedMinutes,
  ]);

  return timer;
}
