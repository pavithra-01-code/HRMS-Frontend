import { HOME_COUNTRY, PAN_HOLDER_TYPE } from '@/modules/organization/constants/entities.constants';
import { ORGANIZATION_ENDPOINTS } from '@/modules/organization/constants/organization.constants';
import { NONE } from '@/modules/organization/constants/orgSettings.constants';
import type {
  EntityPayload,
  LegalEntity,
  LocationPayload,
  LocationStatusPayload,
  WorkLocation,
} from '@/modules/organization/types/entities.types';
import type { Position, PositionPayload } from '@/modules/organization/types/organization.types';
import type {
  CompanyProfile,
  CompanyProfilePayload,
  DepartmentPayload,
  DepartmentStatusPayload,
  GradeBand,
  GradePayload,
  OrgDepartment,
} from '@/modules/organization/types/orgSettings.types';
import { wouldCreateCycle } from '@/modules/organization/utils/orgSettings';
import {
  gstinMatchesPan,
  isValidGstin,
  isValidPan,
  isValidPincode,
  isValidTan,
  normalizeId,
  panHolderType,
} from '@/modules/organization/utils/statutoryIds';
import { PERMISSIONS } from '@/permissions/permissions';

import { MOCK_DEPARTMENTS } from '../data/employees';
import { createEntities, createLocations, withHeadcount } from '../data/entities';
import {
  createOrgPeople,
  createPositions,
  MOCK_GRADES,
  MOCK_LOCATIONS,
} from '../data/organization';
import {
  createCompanyProfile,
  createGradeBands,
  createOrgDepartments,
  departmentHeadCandidates,
  gradeHeadcounts,
} from '../data/orgSettings';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const { ORGANIZATION } = PERMISSIONS;

const people = createOrgPeople();
let positions = createPositions();

let entities = createEntities();
let locations: WorkLocation[] = createLocations();

let profile: CompanyProfile = createCompanyProfile();
let departments: OrgDepartment[] = createOrgDepartments();
let grades: GradeBand[] = createGradeBands();
const headCandidates = departmentHeadCandidates();

function invalid(fieldErrors: Record<string, string>): never {
  throw new MockHttpError(422, { code: 'VALIDATION', message: 'Validation failed', fieldErrors });
}

function notFound(what: string): never {
  throw new MockHttpError(404, { code: 'NOT_FOUND', message: `${what} not found` });
}

const entitiesWithHeadcount = (): LegalEntity[] =>
  entities.map((entity) => withHeadcount(entity, locations));

function findLocation(id: string | undefined): WorkLocation {
  return locations.find((item) => item.id === id) ?? notFound('Location');
}

function validateLocation(payload: LocationPayload, current?: WorkLocation) {
  const entity = entities.find((item) => item.id === payload.entityId);
  if (!entity) invalid({ entityId: 'Unknown legal entity' });
  if (entity.country !== HOME_COUNTRY) {
    invalid({ entityId: 'Overseas locations are set up by the subsidiary’s payroll partner' });
  }
  if (!isValidPincode(payload.pincode)) invalid({ pincode: 'Enter a 6-digit pincode' });
  const code = payload.code.toUpperCase();
  if (locations.some((item) => item.code === code && item !== current)) {
    invalid({ code: `${code} is already used by another location` });
  }
  const name = payload.name.trim().toLowerCase();
  if (locations.some((item) => item.name.toLowerCase() === name && item !== current)) {
    invalid({ name: 'A location with this name already exists' });
  }
  return code;
}

function validateEntity(entity: LegalEntity | undefined, payload: EntityPayload) {
  if (!entity) return notFound('Legal entity');
  if (entity.country !== HOME_COUNTRY) return;
  const errors: Record<string, string> = {};
  const pan = payload.pan ?? '';
  if (!isValidPan(pan)) errors.pan = 'Enter a valid PAN';
  const expected = PAN_HOLDER_TYPE[entity.type];
  if (expected && isValidPan(pan) && panHolderType(pan) !== expected.letter) {
    errors.pan = `A ${expected.label} PAN has ${expected.letter} as its 4th character`;
  }
  if (!isValidTan(payload.tan ?? '')) errors.tan = 'Enter a valid TAN';
  if (!isValidGstin(payload.gstin ?? '')) errors.gstin = 'Enter a valid GSTIN';
  else if (!gstinMatchesPan(payload.gstin ?? '', pan)) {
    errors.gstin = 'Characters 3–12 of the GSTIN must match the PAN';
  }
  if (Object.keys(errors).length > 0) invalid(errors);
}

const optionalId = (value: string | undefined) => (value && value !== NONE ? value : undefined);

function validateDepartment(payload: DepartmentPayload, current?: OrgDepartment) {
  const code = payload.code.toUpperCase();
  if (departments.some((item) => item.code === code && item !== current)) {
    invalid({ code: `${code} is already used by another department` });
  }
  const name = payload.name.trim().toLowerCase();
  if (departments.some((item) => item.name.toLowerCase() === name && item !== current)) {
    invalid({ name: 'A department with this name already exists' });
  }
  const parentId = optionalId(payload.parentId);
  if (parentId) {
    const parent = departments.find((item) => item.id === parentId);
    if (!parent || parent.status === 'ARCHIVED') invalid({ parentId: 'Pick an active department' });
    if (wouldCreateCycle(departments, current?.id, parentId)) {
      invalid({ parentId: 'A department cannot sit under itself or its own sub-department' });
    }
  }
  const headId = optionalId(payload.headId);
  const head = headId ? headCandidates.find((person) => person.id === headId) : undefined;
  if (headId && !head) invalid({ headId: 'Unknown employee' });
  return { code, parentId, head };
}

function validateGrade(payload: GradePayload, current?: GradeBand) {
  const code = payload.code.toUpperCase();
  if (grades.some((item) => item.code === code && item !== current)) {
    invalid({ code: `${code} already exists` });
  }
  if (payload.maxCtc <= payload.minCtc) invalid({ maxCtc: 'Must be more than the minimum' });
  return code;
}

function recountGrades() {
  const counts = gradeHeadcounts(grades);
  grades = grades.map((grade) => ({ ...grade, headcount: counts.get(grade.id) ?? 0 }));
}

export const organizationHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: ORGANIZATION_ENDPOINTS.chart,
    handler: (request) => {
      requirePermission(request, ORGANIZATION.VIEW, ORGANIZATION.MANAGE);
      return { data: { people } };
    },
  },
  {
    method: 'GET',
    path: ORGANIZATION_ENDPOINTS.positions,
    handler: (request) => {
      requirePermission(request, ORGANIZATION.VIEW, ORGANIZATION.MANAGE);
      return { data: { positions, grades: MOCK_GRADES, locations: MOCK_LOCATIONS } };
    },
  },
  {
    method: 'POST',
    path: ORGANIZATION_ENDPOINTS.positions,
    handler: (request) => {
      requirePermission(request, ORGANIZATION.MANAGE);
      const payload = request.body as PositionPayload;
      const department = MOCK_DEPARTMENTS.find((d) => d.id === payload.departmentId);
      if (!department) {
        throw new MockHttpError(422, {
          code: 'VALIDATION',
          message: 'Validation failed',
          fieldErrors: { departmentId: 'Unknown department' },
        });
      }
      const number = positions.length + 1;
      const position: Position = {
        ...payload,
        id: `pos-${Date.now()}`,
        code: `POS-${String(number).padStart(4, '0')}`,
        departmentName: department.name,
        holders: [],
        status: 'OPEN',
      };
      positions = [position, ...positions];
      return { status: 201, data: position };
    },
  },
  {
    method: 'GET',
    path: ORGANIZATION_ENDPOINTS.entities,
    handler: (request) => {
      requirePermission(request, ORGANIZATION.MANAGE);
      return { data: { entities: entitiesWithHeadcount(), locations } };
    },
  },
  {
    method: 'PATCH',
    path: ORGANIZATION_ENDPOINTS.entity(':entityId'),
    handler: (request) => {
      requirePermission(request, ORGANIZATION.MANAGE);
      const payload = request.body as EntityPayload;
      const current = entities.find((item) => item.id === request.params.entityId);
      const entity = current ? withHeadcount(current, locations) : undefined;
      validateEntity(entity, payload);
      if (!current) return notFound('Legal entity');
      const domestic = current.country === HOME_COUNTRY;
      const updated = {
        ...current,
        name: payload.name.trim(),
        registeredAddress: payload.registeredAddress.trim(),
        ...(domestic && {
          pan: normalizeId(payload.pan ?? ''),
          tan: normalizeId(payload.tan ?? ''),
          gstin: normalizeId(payload.gstin ?? ''),
          pfCode: payload.pfCode?.trim() || undefined,
          esicCode: payload.esicCode?.trim() || undefined,
        }),
      };
      entities = entities.map((item) => (item === current ? updated : item));
      return { data: withHeadcount(updated, locations) };
    },
  },
  {
    method: 'POST',
    path: ORGANIZATION_ENDPOINTS.locations,
    handler: (request) => {
      requirePermission(request, ORGANIZATION.MANAGE);
      const payload = request.body as LocationPayload;
      const code = validateLocation(payload);
      const location: WorkLocation = {
        ...payload,
        id: `loc-${Date.now()}`,
        name: payload.name.trim(),
        code,
        headcount: 0,
        status: 'ACTIVE',
        remote: false,
      };
      locations = [...locations, location];
      return { status: 201, data: location };
    },
  },
  {
    method: 'PATCH',
    path: ORGANIZATION_ENDPOINTS.location(':locationId'),
    handler: (request) => {
      requirePermission(request, ORGANIZATION.MANAGE);
      const current = findLocation(request.params.locationId);
      const payload = request.body as LocationPayload;
      const code = validateLocation(payload, current);
      if (payload.entityId !== current.entityId && current.headcount > 0) {
        invalid({
          entityId: `Transfer the ${current.headcount} people here to the new entity first`,
        });
      }
      const updated: WorkLocation = { ...current, ...payload, name: payload.name.trim(), code };
      locations = locations.map((item) => (item === current ? updated : item));
      return { data: updated };
    },
  },
  {
    method: 'PUT',
    path: ORGANIZATION_ENDPOINTS.locationStatus(':locationId'),
    handler: (request) => {
      requirePermission(request, ORGANIZATION.MANAGE);
      const current = findLocation(request.params.locationId);
      const { status } = request.body as LocationStatusPayload;
      if (status === 'INACTIVE' && current.headcount > 0) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: `${current.headcount} people still work from ${current.name}. Move them to another location first.`,
        });
      }
      const updated: WorkLocation = { ...current, status };
      locations = locations.map((item) => (item === current ? updated : item));
      return { data: updated };
    },
  },
  {
    method: 'GET',
    path: ORGANIZATION_ENDPOINTS.settings,
    handler: (request) => {
      requirePermission(request, ORGANIZATION.MANAGE);
      return { data: { profile, departments, grades, people: headCandidates } };
    },
  },
  {
    method: 'PUT',
    path: ORGANIZATION_ENDPOINTS.profile,
    handler: (request) => {
      const user = requirePermission(request, ORGANIZATION.MANAGE);
      const payload = request.body as CompanyProfilePayload;
      const month = Number(payload.fiscalYearStartMonth);
      if (!Number.isInteger(month) || month < 1 || month > 12) {
        invalid({ fiscalYearStartMonth: 'Pick a month' });
      }
      profile = {
        ...payload,
        fiscalYearStartMonth: month,
        updatedAt: new Date().toISOString(),
        updatedBy: user.fullName,
      };
      return { data: profile };
    },
  },
  {
    method: 'POST',
    path: ORGANIZATION_ENDPOINTS.departments,
    handler: (request) => {
      requirePermission(request, ORGANIZATION.MANAGE);
      const payload = request.body as DepartmentPayload;
      const { code, parentId, head } = validateDepartment(payload);
      const department: OrgDepartment = {
        id: `dep-${Date.now()}`,
        name: payload.name.trim(),
        code,
        icon: payload.icon,
        head,
        parentId,
        headcount: 0,
        costCentre: payload.costCentre,
        status: 'ACTIVE',
      };
      departments = [...departments, department];
      return { status: 201, data: department };
    },
  },
  {
    method: 'PATCH',
    path: ORGANIZATION_ENDPOINTS.department(':departmentId'),
    handler: (request) => {
      requirePermission(request, ORGANIZATION.MANAGE);
      const current =
        departments.find((item) => item.id === request.params.departmentId) ??
        notFound('Department');
      const payload = request.body as DepartmentPayload;
      const { code, parentId, head } = validateDepartment(payload, current);
      const updated: OrgDepartment = {
        ...current,
        name: payload.name.trim(),
        code,
        icon: payload.icon,
        head,
        parentId,
        costCentre: payload.costCentre,
      };
      departments = departments.map((item) => (item === current ? updated : item));
      const listed = MOCK_DEPARTMENTS.find((item) => item.id === updated.id);
      if (listed) listed.icon = updated.icon;
      return { data: updated };
    },
  },
  {
    method: 'PUT',
    path: ORGANIZATION_ENDPOINTS.departmentStatus(':departmentId'),
    handler: (request) => {
      requirePermission(request, ORGANIZATION.MANAGE);
      const current =
        departments.find((item) => item.id === request.params.departmentId) ??
        notFound('Department');
      const { status } = request.body as DepartmentStatusPayload;
      if (status === 'ARCHIVED') {
        const activeChildren = departments.filter(
          (item) => item.parentId === current.id && item.status === 'ACTIVE',
        );
        if (activeChildren.length > 0) {
          throw new MockHttpError(409, {
            code: 'CONFLICT',
            message: `Archive or move ${activeChildren.map((item) => item.name).join(', ')} first.`,
          });
        }
        if (current.headcount > 0) {
          throw new MockHttpError(409, {
            code: 'CONFLICT',
            message: `${current.headcount} people are still in ${current.name}. Move them to another department first.`,
          });
        }
      }
      const updated: OrgDepartment = { ...current, status };
      departments = departments.map((item) => (item === current ? updated : item));
      return { data: updated };
    },
  },
  {
    method: 'POST',
    path: ORGANIZATION_ENDPOINTS.grades,
    handler: (request) => {
      requirePermission(request, ORGANIZATION.MANAGE);
      const payload = request.body as GradePayload;
      const code = validateGrade(payload);
      const grade: GradeBand = {
        ...payload,
        id: `grade-${Date.now()}`,
        code,
        level: Math.max(0, ...grades.map((item) => item.level)) + 1,
        headcount: 0,
      };
      grades = [...grades, grade];
      recountGrades();
      return { status: 201, data: grades.find((item) => item.id === grade.id) ?? grade };
    },
  },
  {
    method: 'PATCH',
    path: ORGANIZATION_ENDPOINTS.grade(':gradeId'),
    handler: (request) => {
      requirePermission(request, ORGANIZATION.MANAGE);
      const current =
        grades.find((item) => item.id === request.params.gradeId) ?? notFound('Grade band');
      const payload = request.body as GradePayload;
      const code = validateGrade(payload, current);
      grades = grades.map((item) => (item === current ? { ...current, ...payload, code } : item));
      recountGrades();
      return { data: grades.find((item) => item.id === current.id) ?? current };
    },
  },
];
