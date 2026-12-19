import type { ID } from '@/types/common/common.types';

import type {
  JobStatus,
  ServiceKey,
  ServiceStatus,
  TimelineKind,
  TimelineState,
} from '../constants/system.constants';

export interface ServiceHealth {
  key: ServiceKey;
  name: string;
  description: string;
  status: ServiceStatus;
  /** Over the last 30 days, %. */
  uptime: number;
  latencyP95Ms: number;
  /** Minutes of downtime per day, oldest first, for the last 30 days. */
  dailyDowntime: number[];
  note?: string;
}

export interface ResponseTimePoint {
  /** ISO hour */
  hour: string;
  p50: number;
  p95: number;
}

export interface JobRun {
  id: ID;
  startedAt: string;
  durationSec: number;
  status: JobStatus;
  /** Who started it; absent for scheduled runs. */
  triggeredBy?: string;
  log: string[];
}

export interface BackgroundJob {
  id: ID;
  name: string;
  description: string;
  /** Five-field cron expression. */
  cron: string;
  status: JobStatus;
  paused: boolean;
  lastRunAt?: string;
  lastDurationSec?: number;
  nextRunAt?: string;
  startedAt?: string;
  /** Newest first. */
  runs: JobRun[];
}

export interface QueueDepth {
  name: string;
  depth: number;
}

export interface TimelineEvent {
  id: ID;
  kind: TimelineKind;
  state: TimelineState;
  title: string;
  service: string;
  summary: string;
  startsAt: string;
  endsAt?: string;
}

export interface SystemHealth {
  checkedAt: string;
  services: ServiceHealth[];
  responseTimes: ResponseTimePoint[];
  jobs: BackgroundJob[];
  queues: QueueDepth[];
  timeline: TimelineEvent[];
}

export interface PauseJobPayload {
  paused: boolean;
}
