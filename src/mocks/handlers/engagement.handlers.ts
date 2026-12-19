import {
  ALL_EMPLOYEES,
  ENGAGEMENT_ENDPOINTS,
  SURVEY_TYPE_META,
} from '@/modules/engagement/constants/engagement.constants';
import type { LaunchSurveyPayload, Survey } from '@/modules/engagement/types/engagement.types';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import {
  LATEST_ENPS,
  MOCK_DRIVERS,
  createComments,
  createSurveys,
  departmentEngagement,
  enpsTrend,
} from '../data/engagement';
import { MOCK_DEPARTMENTS } from '../data/employees';
import { rosterEmployees } from '../data/shifts';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

let surveys: Survey[] = createSurveys();
const trend = enpsTrend();
const departments = departmentEngagement();
const comments = createComments();

const requireManager = (request: MockRequest) =>
  requirePermission(request, PERMISSIONS.ENGAGEMENT.MANAGE_SURVEYS);

function findLiveSurvey(id: string | undefined): Survey {
  const survey = surveys.find((item) => item.id === id);
  if (!survey) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Survey not found' });
  if (survey.status !== 'LIVE') {
    throw new MockHttpError(409, { code: 'CONFLICT', message: 'The survey is not live' });
  }
  return survey;
}

function invalid(field: keyof LaunchSurveyPayload, message: string): never {
  throw new MockHttpError(422, {
    code: 'VALIDATION',
    message: 'Validation failed',
    fieldErrors: { [field]: message },
  });
}

export const engagementHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: ENGAGEMENT_ENDPOINTS.overview,
    handler: (request) => {
      requireManager(request);
      const latest = surveys.find((survey) => survey.id === 'survey-enps-latest');
      return {
        data: {
          enps: { ...LATEST_ENPS, invited: latest?.invited ?? 0, survey: latest?.title ?? '' },
          trend,
          drivers: MOCK_DRIVERS,
          departments,
          surveys,
          comments,
        },
      };
    },
  },
  {
    method: 'POST',
    path: ENGAGEMENT_ENDPOINTS.surveys,
    handler: (request) => {
      requireManager(request);
      const payload = request.body as LaunchSurveyPayload;
      const today = toISODate(new Date());
      if (payload.closesOn <= today) invalid('closesOn', 'Pick a date after today');
      const department = MOCK_DEPARTMENTS.find((item) => item.id === payload.audience);
      if (payload.audience !== ALL_EMPLOYEES && !department) {
        invalid('audience', 'Unknown department');
      }
      const invited = rosterEmployees().filter(
        (employee) => !department || employee.departmentId === department.id,
      ).length;
      const survey: Survey = {
        id: `survey-${Date.now()}`,
        title: payload.title.trim(),
        type: payload.type,
        status: 'LIVE',
        audience: department?.name ?? 'Everyone',
        anonymous: payload.anonymous,
        questions: SURVEY_TYPE_META[payload.type].questions,
        invited,
        responded: 0,
        opensOn: today,
        closesOn: payload.closesOn,
      };
      surveys = [survey, ...surveys];
      return { status: 201, data: survey };
    },
  },
  {
    method: 'POST',
    path: ENGAGEMENT_ENDPOINTS.close(':surveyId'),
    handler: (request) => {
      requireManager(request);
      const survey = findLiveSurvey(request.params.surveyId);
      const closed: Survey = { ...survey, status: 'CLOSED', closesOn: toISODate(new Date()) };
      surveys = surveys.map((item) => (item === survey ? closed : item));
      return { data: closed };
    },
  },
  {
    method: 'POST',
    path: ENGAGEMENT_ENDPOINTS.remind(':surveyId'),
    handler: (request) => {
      requireManager(request);
      const survey = findLiveSurvey(request.params.surveyId);
      return { data: { reminded: survey.invited - survey.responded } };
    },
  },
];
