import type { EmployeeRef, ID } from '@/types/common/common.types';

import type {
  DataCategory,
  RejectReason,
  RequesterKind,
  RequestStatus,
  RequestStep,
  RequestType,
  RetentionAction,
} from '../constants/privacy.constants';

export interface DataRequester extends EmployeeRef {
  email: string;
  kind: RequesterKind;
}

export interface DataRequest {
  id: ID;
  /** e.g. "DSR-2026-0142". */
  reference: string;
  requester: DataRequester;
  type: RequestType;
  status: RequestStatus;
  channel: string;
  details: string;
  receivedOn: string;
  dueOn: string;
  completedSteps: RequestStep[];
  assignee?: string;
  closedOn?: string;
  resolution?: string;
  rejectReason?: RejectReason;
}

export interface RetentionPolicy {
  id: ID;
  category: DataCategory;
  description: string;
  retentionMonths: number;
  action: RetentionAction;
  legalBasis: string;
  legalHold: boolean;
  holdReason?: string;
  totalRecords: number;
  /** Purge date within the purge window; zero while on legal hold. */
  dueForPurge: number;
  /** Records that would be purged in the window if the hold were lifted. */
  heldFromPurge: number;
  updatedBy: string;
  updatedAt: string;
}

export interface ConsentPurpose {
  id: ID;
  purpose: string;
  description: string;
  granted: number;
  total: number;
  /** Consent is optional for this purpose; refusing changes nothing else. */
  optional: boolean;
}

export interface PrivacyOverview {
  requests: DataRequest[];
  policies: RetentionPolicy[];
  consents: ConsentPurpose[];
  dpo: { name: string; email: string };
}

export interface RequestStepsPayload {
  completedSteps: RequestStep[];
}

export interface RejectRequestPayload {
  reason: RejectReason;
  details: string;
}

export interface UpdatePolicyPayload {
  retentionMonths: number;
  action: RetentionAction;
  legalBasis: string;
}

export interface LegalHoldPayload {
  legalHold: boolean;
  holdReason?: string;
}

/** Records grouped by the month their retention clock started (yyyy-MM). */
export interface RecordBucket {
  month: string;
  count: number;
}
