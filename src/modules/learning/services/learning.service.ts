import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { LEARNING_ENDPOINTS } from '../constants/learning.constants';
import type {
  AssignCoursePayload,
  AssignResult,
  Course,
  LearningOverview,
  LearningRemindResult,
  NewCoursePayload,
} from '../types/learning.types';

export const learningService = {
  overview: () => apiClient.get<LearningOverview>(LEARNING_ENDPOINTS.overview).then((r) => r.data),

  create: (payload: NewCoursePayload) =>
    apiClient.post<Course>(LEARNING_ENDPOINTS.courses, payload).then((r) => r.data),

  assign: (courseId: ID, payload: AssignCoursePayload) =>
    apiClient.post<AssignResult>(LEARNING_ENDPOINTS.assign(courseId), payload).then((r) => r.data),

  remind: (courseId: ID) =>
    apiClient.post<LearningRemindResult>(LEARNING_ENDPOINTS.remind(courseId)).then((r) => r.data),
};
