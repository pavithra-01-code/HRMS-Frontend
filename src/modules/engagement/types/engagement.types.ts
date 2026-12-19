import type { ID } from '@/types/common/common.types';

import type { Sentiment, SurveyStatus, SurveyType } from '../constants/engagement.constants';

export interface EnpsBreakdown {
  promoters: number;
  passives: number;
  detractors: number;
}

export interface EnpsQuarter {
  /** e.g. "Q3 2026" */
  label: string;
  score: number;
  responseRate: number;
}

export interface EngagementDriver {
  key: string;
  label: string;
  /** Percent of favourable answers. */
  favourable: number;
  /** Points against the previous survey. */
  change: number;
}

export interface DepartmentEngagement {
  departmentId: ID;
  departmentName: string;
  enps: number;
  responseRate: number;
}

export interface Survey {
  id: ID;
  title: string;
  type: SurveyType;
  status: SurveyStatus;
  audience: string;
  anonymous: boolean;
  questions: number;
  invited: number;
  responded: number;
  /** Launch date, or the scheduled one. */
  opensOn: string;
  closesOn: string;
}

export interface SurveyComment {
  id: ID;
  survey: string;
  topic: string;
  sentiment: Sentiment;
  text: string;
  departmentName: string;
  submittedOn: string;
}

export interface EngagementOverview {
  enps: EnpsBreakdown & { invited: number; survey: string };
  trend: EnpsQuarter[];
  drivers: EngagementDriver[];
  departments: DepartmentEngagement[];
  surveys: Survey[];
  comments: SurveyComment[];
}

export interface LaunchSurveyPayload {
  title: string;
  type: SurveyType;
  /** A department id, or everyone. */
  audience: string;
  closesOn: string;
  anonymous: boolean;
}

export interface SurveyRemindResult {
  reminded: number;
}
