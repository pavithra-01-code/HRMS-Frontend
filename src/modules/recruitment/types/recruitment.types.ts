import type { EmployeeRef, ID } from '@/types/common/common.types';

import type {
  CandidateSource,
  JobStatus,
  OfferAction,
  OfferStatus,
  PipelineStage,
} from '../constants/recruitment.constants';

export interface Job {
  id: ID;
  code: string;
  title: string;
  departmentId: ID;
  departmentName: string;
  location: string;
  openings: number;
  /** Display range, e.g. "4–7 yrs". */
  experience: string;
  hiringManager: EmployeeRef;
  postedOn: string;
  status: JobStatus;
}

export interface InterviewSlot {
  at: string;
  round: string;
  panel: string[];
}

export interface CandidateEvent {
  at: string;
  label: string;
}

export interface Candidate {
  id: ID;
  fullName: string;
  avatarUrl?: string;
  email: string;
  phone: string;
  jobId: ID;
  stage: PipelineStage;
  source: CandidateSource;
  /** 0 when not yet rated. */
  rating: number;
  experienceYears: number;
  currentCompany?: string;
  currentTitle?: string;
  location: string;
  expectedCtc?: number;
  noticeDays: number;
  skills: string[];
  appliedOn: string;
  stageChangedAt: string;
  nextInterview?: InterviewSlot;
  events: CandidateEvent[];
}

export interface Pipeline {
  jobs: Job[];
  candidates: Candidate[];
  rejectedThisMonth: number;
}

export interface CandidatePayload {
  fullName: string;
  email: string;
  phone: string;
  jobId: ID;
  source: CandidateSource;
  experienceYears: number;
  currentCompany?: string;
  expectedCtc?: number;
}

export interface MoveCandidatePayload {
  stage: PipelineStage;
}

export interface RejectCandidatePayload {
  reason: string;
}

export interface OfferCandidate {
  id: ID;
  fullName: string;
  avatarUrl?: string;
  email: string;
}

export interface Offer {
  id: ID;
  code: string;
  candidate: OfferCandidate;
  jobTitle: string;
  departmentName: string;
  location: string;
  grade: string;
  ctc: number;
  variablePct: number;
  joiningDate: string;
  reportingTo: string;
  status: OfferStatus;
  createdBy: string;
  createdAt: string;
  sentAt?: string;
  expiresOn?: string;
  respondedAt?: string;
}

export interface OfferList {
  offers: Offer[];
  grades: string[];
}

export interface OfferPayload {
  candidateId: ID;
  grade: string;
  ctc: number;
  variablePct: number;
  joiningDate: string;
}

export interface OfferActionPayload {
  action: OfferAction;
}
