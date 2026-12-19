import type { Employee } from '@/modules/employee/types/employee.types';
import type { OrgPerson, Position } from '@/modules/organization/types/organization.types';

import { MOCK_DEPARTMENTS, mockEmployees, toEmployeeRef } from './employees';
import { createRandom, pick } from './random';

export const MOCK_LOCATIONS = ['Bengaluru', 'Mumbai', 'Hyderabad', 'Pune', 'Remote'];
export const MOCK_GRADES = ['L1', 'L2', 'L3', 'L4', 'M1', 'M2'];

const AVATAR_BASE = `${import.meta.env.BASE_URL}mock/avatars`;
const MANAGER_PATTERN = /manager|lead/i;

const CEO: OrgPerson = {
  id: 'emp-ceo',
  code: 'EMP-1000',
  fullName: 'Aarav Mehta',
  avatarUrl: `${AVATAR_BASE}/m10.webp`,
  designation: 'Chief Executive Officer',
  departmentId: 'dep-exec',
  departmentName: 'Leadership',
  workEmail: 'aarav.mehta@demo.com',
  phone: '+919800000001',
  location: 'Bengaluru',
  dateOfJoining: '2019-04-01',
};

export function locationOf(employee: Employee): string {
  if (employee.workMode === 'REMOTE') return 'Remote';
  const index = Number(employee.id.replace(/\D/g, '')) || 0;
  return MOCK_LOCATIONS[index % (MOCK_LOCATIONS.length - 1)] ?? 'Bengaluru';
}

function toPerson(employee: Employee, managerId: string): OrgPerson {
  return {
    ...toEmployeeRef(employee),
    designation: employee.designation,
    departmentId: employee.departmentId,
    departmentName: employee.departmentName,
    managerId,
    workEmail: employee.workEmail,
    phone: employee.phone,
    location: locationOf(employee),
    dateOfJoining: employee.dateOfJoining,
  };
}

/**
 * CEO → longest-serving manager of each department → the department's other managers →
 * everyone else, spread across those managers.
 */
export function createOrgPeople(): OrgPerson[] {
  const active = mockEmployees().filter((employee) => employee.status !== 'INACTIVE');
  const people: OrgPerson[] = [CEO];

  for (const department of MOCK_DEPARTMENTS) {
    const members = active
      .filter((employee) => employee.departmentId === department.id)
      .sort((a, b) => a.dateOfJoining.localeCompare(b.dateOfJoining));
    const head = members.find((e) => MANAGER_PATTERN.test(e.designation)) ?? members[0];
    if (!head) continue;

    const managers = members.filter((e) => e !== head && MANAGER_PATTERN.test(e.designation));
    const individuals = members.filter((e) => e !== head && !managers.includes(e));
    people.push(toPerson(head, CEO.id));
    people.push(...managers.map((manager) => toPerson(manager, head.id)));
    individuals.forEach((employee, index) => {
      const manager = managers.length > 0 ? managers[index % managers.length] : head;
      people.push(toPerson(employee, (manager ?? head).id));
    });
  }
  return people;
}

/** One position per department and designation, with a few open seats and a frozen one. */
export function createPositions(): Position[] {
  const random = createRandom(11);
  const groups = new Map<string, Employee[]>();
  for (const employee of mockEmployees().filter((e) => e.status !== 'INACTIVE')) {
    const key = `${employee.departmentId}|${employee.designation}`;
    groups.set(key, [...(groups.get(key) ?? []), employee]);
  }

  return [...groups.values()]
    .map((holders, index): Position => {
      const [first] = holders as [Employee];
      const open = random() < 0.45 ? 1 + Math.floor(random() * 2) : 0;
      const frozen = open === 0 && random() < 0.12;
      return {
        id: `pos-${index + 1}`,
        code: `POS-${String(index + 1).padStart(4, '0')}`,
        title: first.designation,
        departmentId: first.departmentId,
        departmentName: first.departmentName,
        grade: MANAGER_PATTERN.test(first.designation)
          ? 'M1'
          : /senior/i.test(first.designation)
            ? 'L3'
            : pick(random, ['L1', 'L2']),
        location: locationOf(first),
        budgeted: holders.length + open,
        holders: holders.map(toEmployeeRef),
        status: frozen ? 'FROZEN' : open > 0 ? 'OPEN' : 'FILLED',
      };
    })
    .sort(
      (a, b) => a.departmentName.localeCompare(b.departmentName) || a.title.localeCompare(b.title),
    );
}
