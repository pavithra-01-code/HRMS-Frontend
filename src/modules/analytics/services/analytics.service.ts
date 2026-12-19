import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { ANALYTICS_ENDPOINTS } from '../constants/analytics.constants';
import type {
  ExploreQuery,
  ExploreResult,
  ForecastBaseline,
  InsightsResult,
  SavedScenario,
  SavedView,
  SaveScenarioPayload,
  SaveViewPayload,
  StudioOverview,
} from '../types/analytics.types';

export const analyticsService = {
  studio: () => apiClient.get<StudioOverview>(ANALYTICS_ENDPOINTS.studio).then((r) => r.data),

  explore: (query: ExploreQuery) =>
    apiClient
      .get<ExploreResult>(ANALYTICS_ENDPOINTS.explore, { params: query })
      .then((r) => r.data),

  insights: () => apiClient.get<InsightsResult>(ANALYTICS_ENDPOINTS.insights).then((r) => r.data),

  saveView: (payload: SaveViewPayload) =>
    apiClient.post<SavedView>(ANALYTICS_ENDPOINTS.views, payload).then((r) => r.data),

  deleteView: (viewId: ID) =>
    apiClient.delete(ANALYTICS_ENDPOINTS.view(viewId)).then(() => undefined),

  forecast: () => apiClient.get<ForecastBaseline>(ANALYTICS_ENDPOINTS.forecast).then((r) => r.data),

  saveScenario: (payload: SaveScenarioPayload) =>
    apiClient.post<SavedScenario>(ANALYTICS_ENDPOINTS.scenarios, payload).then((r) => r.data),

  deleteScenario: (scenarioId: ID) =>
    apiClient.delete(ANALYTICS_ENDPOINTS.scenario(scenarioId)).then(() => undefined),
};
