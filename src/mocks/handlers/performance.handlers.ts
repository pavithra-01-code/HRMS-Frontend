import { PERFORMANCE_ENDPOINTS } from '@/modules/performance/constants/performance.constants';
import type {
  NewCyclePayload,
  RatingPayload,
  RemindPayload,
  ReviewCycle,
} from '@/modules/performance/types/performance.types';
import { isDoneIn, nextPhase } from '@/modules/performance/utils/cycleProgress';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import { createReviewCycles, eligibleParticipants, newCycleDeadlines } from '../data/performance';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

let cycles: ReviewCycle[] = createReviewCycles();

const requireManager = (request: MockRequest) =>
  requirePermission(request, PERMISSIONS.PERFORMANCE.MANAGE_CYCLES);

function findCycle(id: string | undefined): ReviewCycle {
  const cycle = cycles.find((item) => item.id === id);
  if (!cycle) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Cycle not found' });
  return cycle;
}

function save(cycle: ReviewCycle): ReviewCycle {
  cycles = cycles.map((item) => (item.id === cycle.id ? cycle : item));
  return cycle;
}

function invalid(field: keyof NewCyclePayload, message: string): never {
  throw new MockHttpError(422, {
    code: 'VALIDATION',
    message: 'Validation failed',
    fieldErrors: { [field]: message },
  });
}

export const performanceHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: PERFORMANCE_ENDPOINTS.cycles,
    handler: (request) => {
      requireManager(request);
      return { data: cycles };
    },
  },
  {
    method: 'POST',
    path: PERFORMANCE_ENDPOINTS.cycles,
    handler: (request) => {
      requireManager(request);
      const payload = request.body as NewCyclePayload;
      const name = payload.name.trim();
      if (cycles.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
        invalid('name', 'A cycle with this name already exists');
      }
      if (payload.periodEnd <= payload.periodStart) {
        invalid('periodEnd', 'The period must end after it starts');
      }
      const participants = eligibleParticipants(payload.periodEnd);
      if (!participants.length) invalid('periodEnd', 'Nobody is eligible for this period yet');
      const cycle: ReviewCycle = {
        id: `cycle-${Date.now()}`,
        name,
        type: payload.type,
        periodStart: payload.periodStart,
        periodEnd: payload.periodEnd,
        phase: 'GOAL_SETTING',
        deadlines: newCycleDeadlines(),
        createdAt: toISODate(new Date()),
        participants,
      };
      cycles = [cycle, ...cycles];
      return { status: 201, data: cycle };
    },
  },
  {
    method: 'POST',
    path: PERFORMANCE_ENDPOINTS.advance(':cycleId'),
    handler: (request) => {
      requireManager(request);
      const cycle = findCycle(request.params.cycleId);
      const next = nextPhase(cycle.phase);
      if (!next) {
        throw new MockHttpError(409, { code: 'CONFLICT', message: 'The cycle is already closed' });
      }
      return {
        data: save({
          ...cycle,
          phase: next,
          ...(next === 'CLOSED' && { closedAt: toISODate(new Date()) }),
        }),
      };
    },
  },
  {
    method: 'POST',
    path: PERFORMANCE_ENDPOINTS.remind(':cycleId'),
    handler: (request) => {
      requireManager(request);
      const cycle = findCycle(request.params.cycleId);
      if (cycle.phase === 'CLOSED') {
        throw new MockHttpError(409, { code: 'CONFLICT', message: 'The cycle is closed' });
      }
      const { employeeIds } = (request.body ?? {}) as RemindPayload;
      const pending = cycle.participants.filter(
        (participant) =>
          !isDoneIn(cycle.phase, participant) &&
          (!employeeIds || employeeIds.includes(participant.employee.id)),
      );
      // Manager-led phases nudge each reviewer once, however many reviews they owe.
      const audience =
        cycle.phase === 'MANAGER_REVIEW' || cycle.phase === 'CALIBRATION'
          ? new Set(pending.map((participant) => participant.manager.id)).size
          : pending.length;
      return { data: { reminded: audience } };
    },
  },
  {
    method: 'PUT',
    path: PERFORMANCE_ENDPOINTS.rating(':cycleId', ':employeeId'),
    handler: (request) => {
      requireManager(request);
      const cycle = findCycle(request.params.cycleId);
      if (cycle.phase !== 'CALIBRATION') {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Ratings can only be calibrated during calibration',
        });
      }
      const participant = cycle.participants.find(
        (item) => item.employee.id === request.params.employeeId,
      );
      if (!participant) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Not part of this cycle' });
      }
      const { rating } = request.body as RatingPayload;
      const updated = { ...participant, calibratedRating: rating };
      save({
        ...cycle,
        participants: cycle.participants.map((item) => (item === participant ? updated : item)),
      });
      return { data: updated };
    },
  },
];
