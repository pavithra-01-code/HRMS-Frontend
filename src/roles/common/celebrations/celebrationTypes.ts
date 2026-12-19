export const CELEBRATION_KINDS = ['Birthday', 'WorkAnniversary'] as const;
export type CelebrationKind = (typeof CELEBRATION_KINDS)[number];

export type CelebrationItem = {
  eventId: string;
  employeeId: string;
  employeeName: string;
  firstName: string;
  photoUrl?: string | null;
  employeeCode: string;
  designation?: string | null;
  department?: string | null;
  kind: CelebrationKind;
  eventDate: string;
  years: number;
  isToday: boolean;
  wished: boolean;
  isSelf: boolean;
  defaultGreeting: string;
};

export type CelebrationsPayload = {
  today: CelebrationItem[];
  upcoming: CelebrationItem[];
  todayCount: number;
  upcomingCount: number;
};

export type SendCelebrationWishPayload = {
  eventId: string;
  employeeId: string;
  kind: CelebrationKind;
  eventDate: string;
  message?: string;
};

export function isCelebrationKind(value: string): value is CelebrationKind {
  return CELEBRATION_KINDS.includes(value as CelebrationKind);
}
