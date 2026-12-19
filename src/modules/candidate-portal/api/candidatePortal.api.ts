import { apiClient } from '@/services/api/apiClient';

export type PortalProgress = {
  currentStep: string;
  personalSection: string;
  personalComplete: boolean;
  documentsComplete: boolean;
  policiesComplete: boolean;
  quizComplete: boolean;
  videoComplete: boolean;
  photoComplete: boolean;
  esignComplete: boolean;
  reviewComplete: boolean;
  percent: number;
};

export type PortalDocument = {
  id: string;
  documentType: string;
  fileName: string;
  fileUrl?: string | null;
  contentType?: string | null;
  fileSizeBytes?: number | null;
  status: string;
};

export type PortalPolicy = {
  id: string;
  title: string;
  contentHtml: string;
  policyVersion: number;
  isMandatory: boolean;
  isAcknowledged: boolean;
  acceptedName?: string | null;
};

export type PortalVideo = {
  id: string;
  title: string;
  description?: string | null;
  youtubeUrl: string;
  youtubeVideoId: string;
  requiredWatchPercent: number;
  watchedPercent: number;
  isCompleted: boolean;
};

export type PortalQuiz = {
  id: string;
  title: string;
  instructions?: string | null;
  passingPercent: number;
  maxAttempts: number;
  attemptsUsed: number;
  attemptsRemaining: number;
  quizComplete: boolean;
  isLocked: boolean;
  showScore: boolean;
  questions: { id: string; text: string; options: { id: string; text: string }[]; points: number }[];
  attempts: { attemptNumber: number; percent: number; passed: boolean; completedAt?: string | null }[];
};

export type PortalSession = {
  invitationId: string;
  firstName: string;
  lastName: string;
  personalEmail: string;
  status: string;
  expiresAt: string;
  companyName: string;
  templateName?: string | null;
  readOnly: boolean;
  steps: string[];
  requiredDocumentTypes: string[];
  profile: Record<string, unknown> | null;
  progress: PortalProgress;
  documents: PortalDocument[];
  policies: PortalPolicy[];
  videos: PortalVideo[];
  quiz?: PortalQuiz | null;
  reviewerRemarks?: string | null;
};

const skip = { skipAuthRefresh: true as const };

/** Paths are `/v1/...` because `apiClient` already uses baseURL `/api`. */
export function portalRoot(token: string) {
  return `/v1/candidate-onboarding-portal/${encodeURIComponent(token)}`;
}

export const candidatePortalApi = {
  validate: (token: string) =>
    apiClient.get<{ isValid: boolean; reason?: string | null; firstName?: string | null; status?: string | null }>(
      `${portalRoot(token)}/validate`, skip
    ).then(r => r.data),
  
  open: (token: string) => 
    apiClient.post<PortalSession>(`${portalRoot(token)}/open`, {}, skip).then(r => r.data),
  
  state: (token: string) => 
    apiClient.get<PortalSession>(`${portalRoot(token)}/state`, skip).then(r => r.data),
  
  saveProfile: (token: string, profile: Record<string, unknown>, currentStep?: string, personalSection?: string) =>
    apiClient.post<PortalSession>(
      `${portalRoot(token)}/profile`, 
      { profile, currentStep, personalSection }, 
      skip
    ).then(r => r.data),
  
  upload: (token: string, documentType: string, file: File) => {
    const form = new FormData();
    form.append("documentType", documentType);
    form.append("file", file);
    return apiClient.post<PortalSession>(
      `${portalRoot(token)}/documents`, 
      form,
      { ...skip, headers: { 'Content-Type': 'multipart/form-data' } }
    ).then(r => r.data);
  },
  
  acknowledge: (token: string, policyGuid: string, acceptedName: string) =>
    apiClient.post<PortalSession>(
      `${portalRoot(token)}/policies/acknowledge`, 
      { policyGuid, acceptedName }, 
      skip
    ).then(r => r.data),
  
  quiz: (token: string) => 
    apiClient.get<PortalQuiz>(`${portalRoot(token)}/quiz`, skip).then(r => r.data),
  
  submitQuiz: (token: string, answers: { questionId: string; optionId: string }[], quizGuid?: string) =>
    apiClient.post<{
      attempt: { percent: number; passed: boolean };
      quizComplete: boolean;
      attemptsRemaining: number;
      isLocked: boolean;
      session: PortalSession;
    }>(
      `${portalRoot(token)}/quiz/submit`,
      { quizGuid, answers },
      skip
    ).then(r => r.data),
  
  videoProgress: (token: string, body: { 
    videoGuid: string; 
    watchedPercent: number; 
    lastPositionSeconds: number; 
    durationSeconds: number 
  }) =>
    apiClient.post<PortalSession>(
      `${portalRoot(token)}/video/progress`, 
      body, 
      skip
    ).then(r => r.data),
  
  submit: (token: string) =>
    apiClient.post<PortalSession>(
      `${portalRoot(token)}/submit`, 
      { acknowledgementConfirmed: true }, 
      skip
    ).then(r => r.data),
  
  fileUrl: (token: string, documentType: string, disposition: 'inline' | 'attachment' = 'inline') =>
    `${apiClient.defaults.baseURL ?? ''}${portalRoot(token)}/documents/file?documentType=${encodeURIComponent(documentType)}&disposition=${disposition}`
};
