import { addDays } from 'date-fns';

import {
  LIVE_OFFER_STATUSES,
  OFFER_ACTION_META,
  OFFER_VALIDITY_DAYS,
  PIPELINE_STAGE_META,
  PIPELINE_STAGES,
  RECRUITMENT_ENDPOINTS,
} from '@/modules/recruitment/constants/recruitment.constants';
import type {
  Candidate,
  CandidatePayload,
  MoveCandidatePayload,
  Offer,
  OfferActionPayload,
  OfferPayload,
  RejectCandidatePayload,
} from '@/modules/recruitment/types/recruitment.types';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import { MOCK_GRADES } from '../data/organization';
import {
  createCandidates,
  createJobs,
  createOffer,
  createOffers,
  scheduleInterview,
} from '../data/recruitment';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const { RECRUITMENT } = PERMISSIONS;

const jobs = createJobs();
let candidates = createCandidates(jobs);
let offers = createOffers(jobs, candidates);
let rejectedThisMonth = 23;
let offerSequence = 100;

function validation(fieldErrors: Record<string, string>): never {
  throw new MockHttpError(422, { code: 'VALIDATION', message: 'Validation failed', fieldErrors });
}

function findCandidate(id: string | undefined): Candidate {
  const candidate = candidates.find((item) => item.id === id);
  if (!candidate) {
    throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Candidate not found' });
  }
  return candidate;
}

function jobOf(candidate: Candidate) {
  return jobs.find((job) => job.id === candidate.jobId) ?? (jobs[0] as (typeof jobs)[number]);
}

function moveTo(candidate: Candidate, stage: Candidate['stage'], actor: string): Candidate {
  const now = new Date();
  const moved: Candidate = {
    ...candidate,
    stage,
    stageChangedAt: now.toISOString(),
    nextInterview:
      stage === 'INTERVIEW'
        ? (candidate.nextInterview ??
          scheduleInterview(jobOf(candidate), now, candidates.length, 'Technical round 1'))
        : undefined,
    events: [
      ...candidate.events,
      {
        at: now.toISOString(),
        label: `Moved to ${PIPELINE_STAGE_META[stage].label} by ${actor}`,
      },
    ],
  };
  candidates = candidates.map((item) => (item.id === candidate.id ? moved : item));
  return moved;
}

export const recruitmentHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: RECRUITMENT_ENDPOINTS.pipeline,
    handler: (request) => {
      requirePermission(request, RECRUITMENT.MANAGE, RECRUITMENT.MANAGE_OFFERS);
      return { data: { jobs, candidates, rejectedThisMonth } };
    },
  },
  {
    method: 'POST',
    path: RECRUITMENT_ENDPOINTS.candidates,
    handler: (request) => {
      const user = requirePermission(request, RECRUITMENT.MANAGE);
      const payload = request.body as CandidatePayload;
      const email = payload.email.toLowerCase();
      if (candidates.some((item) => item.email === email)) {
        validation({ email: 'This candidate is already in the pipeline' });
      }
      const job = jobs.find((item) => item.id === payload.jobId);
      if (!job) validation({ jobId: 'Unknown job' });
      const now = new Date().toISOString();
      const candidate: Candidate = {
        ...payload,
        email,
        id: `cand-${Date.now()}`,
        stage: 'APPLIED',
        rating: 0,
        location: job.location,
        noticeDays: 30,
        skills: [],
        appliedOn: now,
        stageChangedAt: now,
        events: [{ at: now, label: `Added by ${user.fullName}` }],
      };
      candidates = [candidate, ...candidates];
      return { status: 201, data: candidate };
    },
  },
  {
    method: 'POST',
    path: RECRUITMENT_ENDPOINTS.candidateStage(':id'),
    handler: (request) => {
      const user = requirePermission(request, RECRUITMENT.MANAGE);
      const candidate = findCandidate(request.params.id);
      const { stage } = request.body as MoveCandidatePayload;
      if (!PIPELINE_STAGES.includes(stage)) validation({ stage: 'Unknown stage' });
      return { data: moveTo(candidate, stage, user.fullName) };
    },
  },
  {
    method: 'POST',
    path: RECRUITMENT_ENDPOINTS.rejectCandidate(':id'),
    handler: (request) => {
      requirePermission(request, RECRUITMENT.MANAGE);
      const candidate = findCandidate(request.params.id);
      const { reason } = request.body as RejectCandidatePayload;
      if (!reason) validation({ reason: 'Reason is required' });
      candidates = candidates.filter((item) => item.id !== candidate.id);
      rejectedThisMonth += 1;
      return { status: 204 };
    },
  },
  {
    method: 'GET',
    path: RECRUITMENT_ENDPOINTS.offers,
    handler: (request) => {
      requirePermission(request, RECRUITMENT.MANAGE_OFFERS);
      return { data: { offers, grades: MOCK_GRADES } };
    },
  },
  {
    method: 'POST',
    path: RECRUITMENT_ENDPOINTS.offers,
    handler: (request) => {
      const user = requirePermission(request, RECRUITMENT.MANAGE_OFFERS);
      const payload = request.body as OfferPayload;
      const candidate = findCandidate(payload.candidateId);
      const live = offers.some(
        (offer) =>
          offer.candidate.id === candidate.id && LIVE_OFFER_STATUSES.includes(offer.status),
      );
      if (live) validation({ candidateId: 'This candidate already has an open offer' });

      offerSequence += 1;
      const offer = {
        ...createOffer(
          candidate,
          jobOf(candidate),
          payload,
          'PENDING_APPROVAL',
          new Date(),
          offerSequence,
        ),
        createdBy: user.fullName,
      };
      offers = [offer, ...offers];
      if (candidate.stage !== 'OFFER') moveTo(candidate, 'OFFER', user.fullName);
      return { status: 201, data: offer };
    },
  },
  {
    method: 'POST',
    path: RECRUITMENT_ENDPOINTS.offerAction(':id'),
    handler: (request) => {
      const user = requirePermission(request, RECRUITMENT.MANAGE_OFFERS);
      const { action } = request.body as OfferActionPayload;
      const offer = offers.find((item) => item.id === request.params.id);
      if (!offer) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Offer not found' });
      const meta = OFFER_ACTION_META[action];
      if (!meta.from.includes(offer.status)) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: `This offer is ${offer.status.toLowerCase().replace('_', ' ')} and cannot change`,
        });
      }

      const now = new Date();
      const sending = action === 'APPROVE';
      const next: Offer = {
        ...offer,
        status: meta.to,
        sentAt: sending ? now.toISOString() : offer.sentAt,
        expiresOn: sending ? toISODate(addDays(now, OFFER_VALIDITY_DAYS)) : offer.expiresOn,
        respondedAt: action === 'ACCEPT' || action === 'DECLINE' ? now.toISOString() : undefined,
      };
      offers = offers.map((item) => (item.id === offer.id ? next : item));

      const candidate = candidates.find((item) => item.id === offer.candidate.id);
      if (candidate && action === 'ACCEPT') moveTo(candidate, 'HIRED', user.fullName);
      return { data: next };
    },
  },
];
