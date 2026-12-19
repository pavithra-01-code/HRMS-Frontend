import { SYSTEM_ENDPOINTS } from '@/modules/system/constants/system.constants';
import type {
  BackgroundJob,
  PauseJobPayload,
  ServiceHealth,
} from '@/modules/system/types/system.types';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  completeJob,
  createJobs,
  createQueues,
  createResponseTimes,
  createServices,
  createTimeline,
  isDue,
  nextScheduledRun,
  recoveredBiometric,
} from '../data/system';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const BIOMETRIC_JOB_ID = 'attendance-sync';

let services: ServiceHealth[] = createServices();
let jobs: BackgroundJob[] = createJobs();
const queues = createQueues();
const timeline = createTimeline();
/** Who started each in-flight manual run, keyed by job id. */
const manualRuns = new Map<string, string>();

/** Running jobs finish a few seconds after they start, as a worker would. */
function settle(now: Date) {
  jobs = jobs.map((job) => {
    if (!isDue(job, now)) return job;
    const triggeredBy = manualRuns.get(job.id);
    manualRuns.delete(job.id);
    if (job.id === BIOMETRIC_JOB_ID) services = recoveredBiometric(services);
    return completeJob(job, now, triggeredBy);
  });
}

function findJob(request: MockRequest): BackgroundJob {
  const job = jobs.find((item) => item.id === request.params.jobId);
  if (!job) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Job not found' });
  return job;
}

function save(updated: BackgroundJob): BackgroundJob {
  jobs = jobs.map((item) => (item.id === updated.id ? updated : item));
  return updated;
}

function start(job: BackgroundJob, startedBy: string): BackgroundJob {
  if (job.status === 'RUNNING') {
    throw new MockHttpError(409, { code: 'CONFLICT', message: `${job.name} is already running` });
  }
  manualRuns.set(job.id, startedBy);
  return save({ ...job, status: 'RUNNING', startedAt: new Date().toISOString() });
}

export const systemHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: SYSTEM_ENDPOINTS.health,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.SYSTEM.VIEW);
      const now = new Date();
      settle(now);
      return {
        data: {
          checkedAt: now.toISOString(),
          services,
          responseTimes: createResponseTimes(now),
          jobs,
          queues,
          timeline,
        },
      };
    },
  },
  {
    method: 'POST',
    path: SYSTEM_ENDPOINTS.jobRun(':jobId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.SYSTEM.MANAGE);
      return { data: start(findJob(request), user.fullName) };
    },
  },
  {
    method: 'POST',
    path: SYSTEM_ENDPOINTS.jobRetry(':jobId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.SYSTEM.MANAGE);
      const job = findJob(request);
      if (job.status !== 'FAILED') {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: `Only failed jobs can be retried; ${job.name} has not failed`,
        });
      }
      return { data: start(job, user.fullName) };
    },
  },
  {
    method: 'PATCH',
    path: SYSTEM_ENDPOINTS.jobPause(':jobId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.SYSTEM.MANAGE);
      const job = findJob(request);
      const { paused } = (request.body ?? {}) as Partial<PauseJobPayload>;
      if (typeof paused !== 'boolean') {
        throw new MockHttpError(422, {
          code: 'VALIDATION',
          message: 'Validation failed',
          fieldErrors: { paused: 'Must be true or false' },
        });
      }
      const nextRunAt = paused ? job.nextRunAt : nextScheduledRun(job, new Date());
      return { data: save({ ...job, paused, nextRunAt }) };
    },
  },
];
