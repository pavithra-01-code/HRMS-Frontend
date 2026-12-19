import {
  ALL_DEPARTMENTS,
  LEARNING_ENDPOINTS,
} from '@/modules/learning/constants/learning.constants';
import type {
  AssignCoursePayload,
  Course,
  NewCoursePayload,
} from '@/modules/learning/types/learning.types';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import { LEARNING_TEAM, completionTrend, createCourses, learnerFor } from '../data/learning';
import { rosterEmployees } from '../data/shifts';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

let courses: Course[] = createCourses();
const trend = completionTrend(courses);

const requireManager = (request: MockRequest) =>
  requirePermission(request, PERMISSIONS.LEARNING.MANAGE);

function findCourse(id: string | undefined): Course {
  const course = courses.find((item) => item.id === id);
  if (!course) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Course not found' });
  return course;
}

function invalid(field: string, message: string): never {
  throw new MockHttpError(422, {
    code: 'VALIDATION',
    message: 'Validation failed',
    fieldErrors: { [field]: message },
  });
}

export const learningHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: LEARNING_ENDPOINTS.overview,
    handler: (request) => {
      requireManager(request);
      return { data: { courses, trend } };
    },
  },
  {
    method: 'POST',
    path: LEARNING_ENDPOINTS.courses,
    handler: (request) => {
      requireManager(request);
      const payload = request.body as NewCoursePayload;
      const title = payload.title.trim();
      if (courses.some((course) => course.title.toLowerCase() === title.toLowerCase())) {
        invalid('title', 'A course with this title is already in the catalogue');
      }
      const course: Course = {
        id: `course-${Date.now()}`,
        ...payload,
        title,
        owner: LEARNING_TEAM,
        createdAt: toISODate(new Date()),
        learners: [],
      };
      courses = [course, ...courses];
      return { status: 201, data: course };
    },
  },
  {
    method: 'POST',
    path: LEARNING_ENDPOINTS.assign(':courseId'),
    handler: (request) => {
      requireManager(request);
      const course = findCourse(request.params.courseId);
      const { audience, dueDate } = request.body as AssignCoursePayload;
      const today = toISODate(new Date());
      if (dueDate <= today) invalid('dueDate', 'Pick a date after today');
      const enrolled = new Set(course.learners.map((learner) => learner.employee.id));
      const added = rosterEmployees()
        .filter(
          (employee) =>
            !enrolled.has(employee.id) &&
            (audience === ALL_DEPARTMENTS || employee.departmentId === audience),
        )
        .map((employee) => learnerFor(employee, today, dueDate));
      if (!added.length) invalid('audience', 'Everyone in this group is already enrolled');
      const updated = { ...course, learners: [...course.learners, ...added] };
      courses = courses.map((item) => (item === course ? updated : item));
      return { data: { course: updated, assigned: added.length } };
    },
  },
  {
    method: 'POST',
    path: LEARNING_ENDPOINTS.remind(':courseId'),
    handler: (request) => {
      requireManager(request);
      const course = findCourse(request.params.courseId);
      const reminded = course.learners.filter((learner) => learner.status !== 'COMPLETED').length;
      if (!reminded) {
        throw new MockHttpError(409, { code: 'CONFLICT', message: 'Everyone has finished' });
      }
      return { data: { reminded } };
    },
  },
];
