import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { ENGAGEMENT_ENDPOINTS } from '../constants/engagement.constants';
import type {
  EngagementOverview,
  LaunchSurveyPayload,
  Survey,
  SurveyRemindResult,
} from '../types/engagement.types';

export const engagementService = {
  overview: () =>
    apiClient.get<EngagementOverview>(ENGAGEMENT_ENDPOINTS.overview).then((r) => r.data),

  launch: (payload: LaunchSurveyPayload) =>
    apiClient.post<Survey>(ENGAGEMENT_ENDPOINTS.surveys, payload).then((r) => r.data),

  close: (surveyId: ID) =>
    apiClient.post<Survey>(ENGAGEMENT_ENDPOINTS.close(surveyId)).then((r) => r.data),

  remind: (surveyId: ID) =>
    apiClient.post<SurveyRemindResult>(ENGAGEMENT_ENDPOINTS.remind(surveyId)).then((r) => r.data),
};
