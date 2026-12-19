import {
  PRIVACY_ENDPOINTS,
  REQUEST_STEPS,
  RETENTION_LIMITS,
  type RequestType,
} from '@/modules/privacy/constants/privacy.constants';
import type {
  DataRequest,
  LegalHoldPayload,
  RejectRequestPayload,
  RequestStepsPayload,
  RetentionPolicy,
  UpdatePolicyPayload,
} from '@/modules/privacy/types/privacy.types';
import { allStepsDone, isOpen, recordsDueForPurge } from '@/modules/privacy/utils/privacyRules';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import {
  createConsents,
  createDataRequests,
  createRetentionPolicies,
  PRIVACY_DPO,
  type StoredRetentionPolicy,
} from '../data/privacy';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

/** Income-tax Act books of account: 8 years. */
const PAYROLL_MIN_RETENTION_MONTHS = 96;

let requests: DataRequest[] = createDataRequests();
let policies: StoredRetentionPolicy[] = createRetentionPolicies();
const consents = createConsents();

const RESOLUTIONS: Record<RequestType, string> = {
  ACCESS: 'Personal data summary shared through a secure link that expires in 7 days.',
  CORRECTION: 'Records corrected in HR, payroll and documents; downstream systems updated.',
  ERASURE:
    'Personal data erased or anonymised; records the law requires us to keep are retained and listed in the reply.',
  PORTABILITY: 'Machine-readable export (JSON and CSV) shared through a secure link.',
  WITHDRAW_CONSENT: 'Processing based on consent stopped; the preference is recorded.',
};

function toView(policy: StoredRetentionPolicy): RetentionPolicy {
  const { buckets, ...rest } = policy;
  const due = recordsDueForPurge(buckets, policy.retentionMonths);
  return {
    ...rest,
    totalRecords: buckets.reduce((total, bucket) => total + bucket.count, 0),
    dueForPurge: policy.legalHold ? 0 : due,
    heldFromPurge: policy.legalHold ? due : 0,
  };
}

function invalid(field: string, message: string): never {
  throw new MockHttpError(422, {
    code: 'VALIDATION',
    message: 'Validation failed',
    fieldErrors: { [field]: message },
  });
}

function findOpenRequest(id: string | undefined): DataRequest {
  const request = requests.find((item) => item.id === id);
  if (!request) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Request not found' });
  if (!isOpen(request)) {
    throw new MockHttpError(409, { code: 'CONFLICT', message: 'This request is already closed' });
  }
  return request;
}

function findPolicy(id: string | undefined): StoredRetentionPolicy {
  const policy = policies.find((item) => item.id === id);
  if (!policy) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Policy not found' });
  return policy;
}

function saveRequest(current: DataRequest, updated: DataRequest) {
  requests = requests.map((item) => (item === current ? updated : item));
  return { data: updated };
}

function savePolicy(current: StoredRetentionPolicy, updated: StoredRetentionPolicy) {
  policies = policies.map((item) => (item === current ? updated : item));
  return { data: toView(updated) };
}

export const privacyHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: PRIVACY_ENDPOINTS.overview,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.PRIVACY.MANAGE);
      return {
        data: { requests, policies: policies.map(toView), consents, dpo: PRIVACY_DPO },
      };
    },
  },
  {
    method: 'PUT',
    path: PRIVACY_ENDPOINTS.requestSteps(':requestId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.PRIVACY.MANAGE);
      const current = findOpenRequest(request.params.requestId);
      const payload = request.body as RequestStepsPayload;
      const completedSteps = REQUEST_STEPS.filter((step) => payload.completedSteps.includes(step));
      return saveRequest(current, {
        ...current,
        completedSteps,
        status: completedSteps.length > 0 ? 'IN_PROGRESS' : current.status,
        assignee: current.assignee ?? user.fullName,
      });
    },
  },
  {
    method: 'POST',
    path: PRIVACY_ENDPOINTS.completeRequest(':requestId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.PRIVACY.MANAGE);
      const current = findOpenRequest(request.params.requestId);
      if (!allStepsDone(current)) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Finish every checklist step before completing the request',
        });
      }
      return saveRequest(current, {
        ...current,
        status: 'COMPLETED',
        closedOn: toISODate(new Date()),
        resolution: RESOLUTIONS[current.type],
        assignee: current.assignee ?? user.fullName,
      });
    },
  },
  {
    method: 'POST',
    path: PRIVACY_ENDPOINTS.rejectRequest(':requestId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.PRIVACY.MANAGE);
      const current = findOpenRequest(request.params.requestId);
      const payload = request.body as RejectRequestPayload;
      return saveRequest(current, {
        ...current,
        status: 'REJECTED',
        closedOn: toISODate(new Date()),
        rejectReason: payload.reason,
        resolution: payload.details.trim(),
        assignee: current.assignee ?? user.fullName,
      });
    },
  },
  {
    method: 'PUT',
    path: PRIVACY_ENDPOINTS.policy(':policyId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.PRIVACY.MANAGE);
      const current = findPolicy(request.params.policyId);
      const payload = request.body as UpdatePolicyPayload;
      if (
        payload.retentionMonths < RETENTION_LIMITS.minMonths ||
        payload.retentionMonths > RETENTION_LIMITS.maxMonths
      ) {
        invalid('retentionMonths', 'Outside the allowed range');
      }
      if (
        current.category === 'PAYROLL_RECORDS' &&
        payload.retentionMonths < PAYROLL_MIN_RETENTION_MONTHS
      ) {
        invalid('retentionMonths', 'Payroll records must be kept for at least 8 years');
      }
      return savePolicy(current, {
        ...current,
        retentionMonths: payload.retentionMonths,
        action: payload.action,
        legalBasis: payload.legalBasis.trim(),
        updatedBy: user.fullName,
        updatedAt: new Date().toISOString(),
      });
    },
  },
  {
    method: 'PUT',
    path: PRIVACY_ENDPOINTS.legalHold(':policyId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.PRIVACY.MANAGE);
      const current = findPolicy(request.params.policyId);
      const payload = request.body as LegalHoldPayload;
      const reason = payload.holdReason?.trim();
      if (payload.legalHold && !reason) invalid('holdReason', 'Say why the data is on hold');
      return savePolicy(current, {
        ...current,
        legalHold: payload.legalHold,
        holdReason: payload.legalHold ? reason : undefined,
        updatedBy: user.fullName,
        updatedAt: new Date().toISOString(),
      });
    },
  },
];
