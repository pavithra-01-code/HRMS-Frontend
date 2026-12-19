import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { learningKeys, learningQueries } from '../queries/learning.queries';
import { learningService } from '../services/learning.service';
import type {
  AssignCoursePayload,
  AssignResult,
  Course,
  LearningRemindResult,
  NewCoursePayload,
} from '../types/learning.types';

export function useLearningOverview() {
  return useQuery(learningQueries.overview());
}

function useInvalidateLearning() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: learningKeys.all });
}

export function useCreateCourse() {
  const invalidate = useInvalidateLearning();
  return useApiMutation<Course, NewCoursePayload>({
    mutationFn: learningService.create,
    successMessage: (course) => `${course.title} added to the catalogue`,
    errorTitle: 'Could not create the course',
    onSuccess: invalidate,
  });
}

export function useAssignCourse() {
  const invalidate = useInvalidateLearning();
  return useApiMutation<AssignResult, { course: Course } & AssignCoursePayload>({
    mutationFn: ({ course, ...payload }) => learningService.assign(course.id, payload),
    successMessage: ({ course, assigned }) =>
      `${course.title} assigned to ${assigned} ${assigned === 1 ? 'person' : 'people'}`,
    errorTitle: 'Could not assign the course',
    onSuccess: invalidate,
  });
}

export function useRemindLearners() {
  return useApiMutation<LearningRemindResult, Course>({
    mutationFn: (course) => learningService.remind(course.id),
    successMessage: ({ reminded }, course) =>
      `Reminder sent to ${reminded} ${reminded === 1 ? 'person' : 'people'} for ${course.title}`,
    errorTitle: 'Could not send the reminder',
  });
}
