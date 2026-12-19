import { ONBOARDING_ENDPOINTS } from '@/modules/onboarding/constants/onboarding.constants';
import type {
  Joiner,
  JoinerPayload,
  TaskUpdatePayload,
} from '@/modules/onboarding/types/onboarding.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { MOCK_DEPARTMENTS, mockEmployees, toEmployeeRef } from '../data/employees';
import { buildChecklist, createInductionSessions, createJoiners } from '../data/onboarding';
import { MOCK_LOCATIONS } from '../data/organization';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

let joiners = createJoiners();
const sessions = createInductionSessions(joiners);

const requireManager = (request: MockRequest) =>
  requirePermission(request, PERMISSIONS.ONBOARDING.MANAGE);

function findJoiner(id: string | undefined): Joiner {
  const joiner = joiners.find((item) => item.id === id);
  if (!joiner) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Joiner not found' });
  return joiner;
}

function validation(fieldErrors: Record<string, string>): never {
  throw new MockHttpError(422, { code: 'VALIDATION', message: 'Validation failed', fieldErrors });
}

export const onboardingHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: ONBOARDING_ENDPOINTS.overview,
    handler: (request) => {
      requireManager(request);
      return { data: { joiners, sessions, locations: MOCK_LOCATIONS } };
    },
  },
  {
    method: 'POST',
    path: ONBOARDING_ENDPOINTS.joiners,
    handler: (request) => {
      requireManager(request);
      const payload = request.body as JoinerPayload;
      const email = payload.email.toLowerCase();
      if (joiners.some((joiner) => joiner.email === email)) {
        validation({ email: 'This person is already being onboarded' });
      }
      const department = MOCK_DEPARTMENTS.find((item) => item.id === payload.departmentId);
      if (!department) validation({ departmentId: 'Unknown department' });
      const employees = mockEmployees();
      const manager = employees.find((item) => item.id === payload.managerId);
      if (!manager) validation({ managerId: 'Unknown manager' });
      const buddy = employees.find((item) => item.id === payload.buddyId);

      const base = {
        id: `joiner-${Date.now()}`,
        fullName: payload.fullName,
        email,
        designation: payload.designation,
        departmentName: department.name,
        location: payload.location,
        joiningDate: payload.joiningDate,
        manager: toEmployeeRef(manager),
        buddy: buddy && toEmployeeRef(buddy),
      };
      const joiner: Joiner = { ...base, tasks: buildChecklist(base) };
      joiners = [joiner, ...joiners];
      return { status: 201, data: joiner };
    },
  },
  {
    method: 'PATCH',
    path: ONBOARDING_ENDPOINTS.task(':joinerId', ':taskId'),
    handler: (request) => {
      const user = requireManager(request);
      const joiner = findJoiner(request.params.joinerId);
      const { done } = request.body as TaskUpdatePayload;
      if (!joiner.tasks.some((task) => task.id === request.params.taskId)) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Task not found' });
      }
      const updated: Joiner = {
        ...joiner,
        tasks: joiner.tasks.map((task) =>
          task.id === request.params.taskId
            ? {
                ...task,
                done,
                completedAt: done ? new Date().toISOString() : undefined,
                completedBy: done ? user.fullName : undefined,
              }
            : task,
        ),
      };
      joiners = joiners.map((item) => (item.id === joiner.id ? updated : item));
      return { data: updated };
    },
  },
  {
    method: 'POST',
    path: ONBOARDING_ENDPOINTS.remind(':joinerId'),
    handler: (request) => {
      requireManager(request);
      const joiner = findJoiner(request.params.joinerId);
      if (joiner.tasks.every((task) => task.done)) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Every task is already done',
        });
      }
      return { status: 204 };
    },
  },
];
