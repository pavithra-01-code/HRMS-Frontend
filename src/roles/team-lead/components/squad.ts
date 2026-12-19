import type { StatusTone } from '@/components/common/StatusBadge';

export type TodayStatus = 'Present' | 'Late' | 'WFH' | 'On leave' | 'Not marked';

export interface SquadMember {
  name: string;
  code: string;
  role: string;
  today: TodayStatus;
  detail: string;
  leaveLeft: string;
  goals: number;
  lastOneOnOne: string;
}

export const TODAY_TONE: Record<TodayStatus, StatusTone> = {
  Present: 'success',
  Late: 'warning',
  WFH: 'violet',
  'On leave': 'info',
  'Not marked': 'danger',
};

/** Platform squad shown on the Team Lead screens. */
export const SQUAD: readonly SquadMember[] = [];

export function memberByName(name: string): SquadMember | undefined {
  return SQUAD.find((member) => member.name === name);
}
