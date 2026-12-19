import {
  DOCUMENT_ENDPOINTS,
  type FileKind,
} from '@/modules/documents/constants/documents.constants';
import type {
  Envelope,
  HrDocument,
  SignatureRequestPayload,
  UploadDocumentPayload,
} from '@/modules/documents/types/documents.types';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  createDocuments,
  createEnvelopes,
  employeeSigner,
  HR_SIGNER_NAME,
  hrSigner,
} from '../data/documents';
import { mockEmployees, toEmployeeRef } from '../data/employees';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const SIGNED_THIS_MONTH = 18;
const KIND_BY_EXTENSION: Record<string, FileKind> = {
  pdf: 'PDF',
  doc: 'DOCX',
  docx: 'DOCX',
  xls: 'XLSX',
  xlsx: 'XLSX',
  jpg: 'IMAGE',
  jpeg: 'IMAGE',
  png: 'IMAGE',
};

let documents = createDocuments();
let envelopes = createEnvelopes();

const requireManager = (request: MockRequest) =>
  requirePermission(request, PERMISSIONS.DOCUMENT.MANAGE);

function notFound(what: string): never {
  throw new MockHttpError(404, { code: 'NOT_FOUND', message: `${what} not found` });
}

function findEnvelope(id: string | undefined): Envelope {
  return envelopes.find((envelope) => envelope.id === id) ?? notFound('Signature request');
}

export const documentsHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: DOCUMENT_ENDPOINTS.envelopes,
    handler: (request) => {
      requireManager(request);
      return { data: { envelopes, signedThisMonth: SIGNED_THIS_MONTH } };
    },
  },
  {
    method: 'POST',
    path: DOCUMENT_ENDPOINTS.envelopes,
    handler: (request) => {
      const user = requireManager(request);
      const payload = request.body as SignatureRequestPayload;
      const document = documents.find((d) => d.id === payload.documentId) ?? notFound('Document');
      const employee =
        mockEmployees().find((e) => e.id === payload.signerId) ?? notFound('Employee');
      const now = new Date().toISOString();
      const envelope: Envelope = {
        id: `env-${Date.now()}`,
        title: `${document.name.replace(/\.[^.]+$/, '')} · ${employee.fullName}`,
        documentName: document.name,
        sentBy: user.fullName,
        sentAt: now,
        dueOn: payload.dueOn,
        status: 'OUT_FOR_SIGNATURE',
        signers: [
          employeeSigner(employee, 'PENDING'),
          ...(payload.hrCountersign ? [hrSigner('PENDING')] : []),
        ],
        events: [{ at: now, label: `Sent by ${user.fullName}` }],
      };
      envelopes = [envelope, ...envelopes];
      return { status: 201, data: envelope };
    },
  },
  {
    method: 'POST',
    path: DOCUMENT_ENDPOINTS.remind(':id'),
    handler: (request) => {
      requireManager(request);
      const envelope = findEnvelope(request.params.id);
      const event = { at: new Date().toISOString(), label: `Reminder sent by ${HR_SIGNER_NAME}` };
      envelopes = envelopes.map((e) =>
        e.id === envelope.id ? { ...e, events: [...e.events, event] } : e,
      );
      return { status: 204 };
    },
  },
  {
    method: 'POST',
    path: DOCUMENT_ENDPOINTS.void(':id'),
    handler: (request) => {
      const user = requireManager(request);
      const envelope = findEnvelope(request.params.id);
      const event = { at: new Date().toISOString(), label: `Voided by ${user.fullName}` };
      envelopes = envelopes.map((e) =>
        e.id === envelope.id ? { ...e, status: 'VOIDED', events: [...e.events, event] } : e,
      );
      return { status: 204 };
    },
  },
  {
    method: 'GET',
    path: DOCUMENT_ENDPOINTS.library,
    handler: (request) => {
      requireManager(request);
      return { data: { documents } };
    },
  },
  {
    method: 'POST',
    path: DOCUMENT_ENDPOINTS.library,
    handler: (request) => {
      const user = requireManager(request);
      const payload = request.body as UploadDocumentPayload;
      const extension = payload.name.split('.').pop()?.toLowerCase() ?? '';
      const kind = KIND_BY_EXTENSION[extension];
      if (!kind) {
        throw new MockHttpError(422, {
          code: 'VALIDATION',
          message: 'Validation failed',
          fieldErrors: { name: 'Upload a PDF, Word, Excel or image file' },
        });
      }
      const owner = payload.ownerId
        ? mockEmployees().find((employee) => employee.id === payload.ownerId)
        : undefined;
      const document: HrDocument = {
        id: `doc-${Date.now()}`,
        name: payload.name,
        kind,
        sizeBytes: payload.sizeBytes,
        category: payload.category,
        owner: owner && toEmployeeRef(owner),
        uploadedBy: user.fullName,
        uploadedAt: new Date().toISOString(),
        expiresOn: payload.expiresOn,
      };
      documents = [document, ...documents];
      return { status: 201, data: document };
    },
  },
];
