import {
  ANALYTICS_ENDPOINTS,
  CHART_TYPES,
  DIMENSIONS,
  EXPLORE_PERIODS,
  METRICS,
  SCENARIO_INPUT_META,
  SCENARIO_INPUTS,
  type ExplorePeriod,
} from '@/modules/analytics/constants/analytics.constants';
import type {
  ExploreQuery,
  SavedScenario,
  SavedView,
  SaveScenarioPayload,
  SaveViewPayload,
} from '@/modules/analytics/types/analytics.types';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  createSavedViews,
  createScenarios,
  explore,
  forecastBaseline,
  generateInsights,
  studioOverview,
} from '../data/analytics';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

let views: SavedView[] = createSavedViews();
let scenarios: SavedScenario[] = createScenarios();

function invalid(field: string, message: string): never {
  throw new MockHttpError(422, {
    code: 'VALIDATION',
    message: 'Validation failed',
    fieldErrors: { [field]: message },
  });
}

const isOneOf = <T extends string | number>(values: readonly T[], value: unknown): value is T =>
  values.some((item) => item === value);

function parseExploreQuery(query: Record<string, string | undefined>): ExploreQuery {
  const months = Number(query.months);
  if (
    !isOneOf(METRICS, query.metric) ||
    !isOneOf(DIMENSIONS, query.dimension) ||
    !isOneOf<ExplorePeriod>(EXPLORE_PERIODS, months)
  ) {
    throw new MockHttpError(400, { code: 'BAD_REQUEST', message: 'Unknown metric or slice' });
  }
  return { metric: query.metric, dimension: query.dimension, months };
}

function uniqueName(name: string, taken: readonly { name: string }[], label: string): string {
  const trimmed = name.trim();
  if (!trimmed) invalid('name', `${label} is required`);
  if (taken.some((item) => item.name.toLowerCase() === trimmed.toLowerCase())) {
    invalid('name', `A ${label.toLowerCase()} with this name already exists`);
  }
  return trimmed;
}

export const analyticsHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: ANALYTICS_ENDPOINTS.studio,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.ANALYTICS.VIEW_ALL);
      return { data: studioOverview(views) };
    },
  },
  {
    method: 'GET',
    path: ANALYTICS_ENDPOINTS.explore,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.ANALYTICS.VIEW_ALL);
      return { data: explore(parseExploreQuery(request.query)) };
    },
  },
  {
    method: 'GET',
    path: ANALYTICS_ENDPOINTS.insights,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.ANALYTICS.VIEW_ALL);
      return { data: generateInsights() };
    },
  },
  {
    method: 'POST',
    path: ANALYTICS_ENDPOINTS.views,
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.ANALYTICS.VIEW_ALL);
      const payload = request.body as SaveViewPayload;
      const query = parseExploreQuery({
        metric: payload.metric,
        dimension: payload.dimension,
        months: String(payload.months),
      });
      if (!isOneOf(CHART_TYPES, payload.chartType)) invalid('chartType', 'Unknown chart type');
      const view: SavedView = {
        ...query,
        id: `view-${Date.now()}`,
        name: uniqueName(payload.name, views, 'View'),
        chartType: payload.chartType,
        createdBy: user.fullName,
        createdAt: new Date().toISOString(),
      };
      views = [view, ...views];
      return { status: 201, data: view };
    },
  },
  {
    method: 'DELETE',
    path: ANALYTICS_ENDPOINTS.view(':viewId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.ANALYTICS.VIEW_ALL);
      if (!views.some((item) => item.id === request.params.viewId)) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'View not found' });
      }
      views = views.filter((item) => item.id !== request.params.viewId);
      return { status: 204 };
    },
  },
  {
    method: 'GET',
    path: ANALYTICS_ENDPOINTS.forecast,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.ANALYTICS.FORECAST);
      return { data: forecastBaseline(scenarios) };
    },
  },
  {
    method: 'POST',
    path: ANALYTICS_ENDPOINTS.scenarios,
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.ANALYTICS.FORECAST);
      const payload = request.body as SaveScenarioPayload;
      for (const input of SCENARIO_INPUTS) {
        const { min, max, label } = SCENARIO_INPUT_META[input];
        const value = payload.inputs[input];
        if (!Number.isFinite(value) || value < min || value > max) {
          throw new MockHttpError(400, {
            code: 'BAD_REQUEST',
            message: `${label} must be between ${min} and ${max}`,
          });
        }
      }
      const scenario: SavedScenario = {
        id: `scenario-${Date.now()}`,
        name: uniqueName(payload.name, scenarios, 'Scenario'),
        inputs: { ...payload.inputs },
        createdBy: user.fullName,
        createdAt: new Date().toISOString(),
      };
      scenarios = [scenario, ...scenarios];
      return { status: 201, data: scenario };
    },
  },
  {
    method: 'DELETE',
    path: ANALYTICS_ENDPOINTS.scenario(':scenarioId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.ANALYTICS.FORECAST);
      if (!scenarios.some((item) => item.id === request.params.scenarioId)) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Scenario not found' });
      }
      scenarios = scenarios.filter((item) => item.id !== request.params.scenarioId);
      return { status: 204 };
    },
  },
];
