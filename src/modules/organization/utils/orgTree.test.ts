import { describe, expect, it } from 'vitest';

import type { OrgPerson } from '../types/organization.types';
import { averageSpan, buildOrgTree, managerIds, managersOf } from './orgTree';

const person = (id: string, managerId?: string): OrgPerson => ({
  id,
  code: id,
  fullName: id.toUpperCase(),
  designation: 'Role',
  departmentId: 'dep',
  departmentName: 'Dept',
  managerId,
  workEmail: `${id}@demo.com`,
  location: 'Bengaluru',
  dateOfJoining: '2024-01-01',
});

const PEOPLE = [
  person('ceo'),
  person('a', 'ceo'),
  person('b', 'ceo'),
  person('a1', 'a'),
  person('a2', 'a'),
  person('a3', 'a'),
  person('a1x', 'a1'),
];

describe('org tree', () => {
  it('nests reports under their manager, biggest teams first', () => {
    const tree = buildOrgTree(PEOPLE);
    expect(tree?.person.id).toBe('ceo');
    expect(tree?.teamSize).toBe(6);
    expect(tree?.children.map((child) => child.person.id)).toEqual(['a', 'b']);
    expect(tree?.children[0]?.children[0]?.person.id).toBe('a1');
  });

  it('lists the managers above someone from the top down', () => {
    expect(managersOf(PEOPLE, 'a1x')).toEqual(['ceo', 'a', 'a1']);
    expect(managersOf(PEOPLE, 'ceo')).toEqual([]);
  });

  it('averages direct reports over managers', () => {
    expect(averageSpan(PEOPLE)).toBe(2);
  });

  it('collects everyone who has reports', () => {
    const tree = buildOrgTree(PEOPLE);
    expect(tree && managerIds(tree).sort()).toEqual(['a', 'a1', 'ceo']);
  });
});
