import { parseISO } from 'date-fns';

import {
  ALL_EMPLOYEES,
  COMMUNICATIONS_ENDPOINTS,
} from '@/modules/communications/constants/communications.constants';
import type {
  Announcement,
  NewAnnouncementPayload,
  PinPayload,
  Policy,
  PublishVersionPayload,
} from '@/modules/communications/types/communications.types';
import { nextVersion } from '@/modules/communications/utils/communicationStats';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import {
  audienceSize,
  createAnnouncements,
  createPolicies,
  publishTime,
} from '../data/communications';
import { MOCK_DEPARTMENTS } from '../data/employees';
import { rosterEmployees } from '../data/shifts';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

let announcements: Announcement[] = createAnnouncements();
let policies: Policy[] = createPolicies();

function invalid(field: string, message: string): never {
  throw new MockHttpError(422, {
    code: 'VALIDATION',
    message: 'Validation failed',
    fieldErrors: { [field]: message },
  });
}

function findPolicy(id: string | undefined): Policy {
  const policy = policies.find((item) => item.id === id);
  if (!policy) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Policy not found' });
  return policy;
}

export const communicationsHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: COMMUNICATIONS_ENDPOINTS.overview,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.COMMUNICATIONS.MANAGE_ANNOUNCEMENTS);
      return { data: { announcements, policies } };
    },
  },
  {
    method: 'POST',
    path: COMMUNICATIONS_ENDPOINTS.announcements,
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.COMMUNICATIONS.MANAGE_ANNOUNCEMENTS);
      const payload = request.body as NewAnnouncementPayload;
      const today = toISODate(new Date());
      if (payload.publishOn < today) invalid('publishOn', 'Pick today or a later date');
      const department = MOCK_DEPARTMENTS.find((item) => item.id === payload.audience);
      if (payload.audience !== ALL_EMPLOYEES && !department) {
        invalid('audience', 'Unknown department');
      }
      const audience = department?.name ?? 'Everyone';
      const scheduled = payload.publishOn > today;
      const announcement: Announcement = {
        id: `announcement-${Date.now()}`,
        title: payload.title.trim(),
        body: payload.body.trim(),
        category: payload.category,
        status: scheduled ? 'SCHEDULED' : 'PUBLISHED',
        audience,
        audienceSize: audienceSize(audience),
        readCount: 0,
        author: user.fullName,
        authorAvatarUrl: user.avatarUrl,
        publishAt: scheduled ? publishTime(parseISO(payload.publishOn)) : new Date().toISOString(),
        pinned: payload.pinned,
      };
      announcements = [announcement, ...announcements];
      return { status: 201, data: announcement };
    },
  },
  {
    method: 'PATCH',
    path: COMMUNICATIONS_ENDPOINTS.announcement(':announcementId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.COMMUNICATIONS.MANAGE_ANNOUNCEMENTS);
      const current = announcements.find((item) => item.id === request.params.announcementId);
      if (!current) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Announcement not found' });
      }
      const updated = { ...current, pinned: (request.body as PinPayload).pinned };
      announcements = announcements.map((item) => (item === current ? updated : item));
      return { data: updated };
    },
  },
  {
    method: 'POST',
    path: COMMUNICATIONS_ENDPOINTS.policyVersions(':policyId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.COMMUNICATIONS.MANAGE_POLICIES);
      const policy = findPolicy(request.params.policyId);
      const payload = request.body as PublishVersionPayload;
      if (payload.effectiveFrom < policy.effectiveFrom) {
        invalid('effectiveFrom', 'Must be on or after the current version');
      }
      const version = nextVersion(policy.version, payload.major);
      const assigned = payload.requiresAck ? rosterEmployees().length : 0;
      const updated: Policy = {
        ...policy,
        version,
        effectiveFrom: payload.effectiveFrom,
        requiresAck: payload.requiresAck,
        assigned,
        acknowledged: 0,
        history: [
          { version, effectiveFrom: payload.effectiveFrom, summary: payload.summary.trim() },
          ...policy.history,
        ],
      };
      policies = policies.map((item) => (item === policy ? updated : item));
      return { status: 201, data: updated };
    },
  },
  {
    method: 'POST',
    path: COMMUNICATIONS_ENDPOINTS.policyRemind(':policyId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.COMMUNICATIONS.MANAGE_POLICIES);
      const policy = findPolicy(request.params.policyId);
      const reminded = policy.requiresAck ? policy.assigned - policy.acknowledged : 0;
      if (!reminded) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Everyone has already acknowledged this policy',
        });
      }
      return { data: { reminded } };
    },
  },
];
