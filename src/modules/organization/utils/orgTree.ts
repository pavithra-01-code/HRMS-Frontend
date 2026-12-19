import type { ID } from '@/types/common/common.types';

import type { OrgPerson } from '../types/organization.types';

/** DOM id of a person's card, so a search match can be scrolled into view. */
export const orgNodeId = (id: ID) => `org-node-${id}`;

export interface OrgTreeNode {
  person: OrgPerson;
  children: OrgTreeNode[];
  /** Everyone below this person, at any depth. */
  teamSize: number;
}

/** Builds the reporting tree from its top (the person without a manager). */
export function buildOrgTree(people: readonly OrgPerson[]): OrgTreeNode | undefined {
  const reportsOf = new Map<ID, OrgPerson[]>();
  for (const person of people) {
    if (!person.managerId) continue;
    reportsOf.set(person.managerId, [...(reportsOf.get(person.managerId) ?? []), person]);
  }

  const build = (person: OrgPerson): OrgTreeNode => {
    const children = (reportsOf.get(person.id) ?? [])
      .map(build)
      .sort(
        (a, b) => b.teamSize - a.teamSize || a.person.fullName.localeCompare(b.person.fullName),
      );
    const teamSize = children.reduce((sum, child) => sum + 1 + child.teamSize, 0);
    return { person, children, teamSize };
  };

  const ids = new Set(people.map((person) => person.id));
  const tops = people.filter((person) => !person.managerId || !ids.has(person.managerId));
  const top = tops[0];
  if (tops.length === 1 && top) return build(top);
  if (tops.length === 0) return people[0] ? build(people[0]) : undefined;
  const children = tops.map(build);
  const teamSize = children.reduce((sum, child) => sum + 1 + child.teamSize, 0);
  return {
    person: {
      id: '__org_root__',
      code: '',
      fullName: 'Organisation',
      designation: '',
      departmentId: '',
      departmentName: '',
      workEmail: '',
      location: '',
      dateOfJoining: '',
    },
    children,
    teamSize,
  };
}

/** Managers of `id`, from the top down, so the path to someone can be expanded. */
export function managersOf(people: readonly OrgPerson[], id: ID): ID[] {
  const byId = new Map(people.map((person) => [person.id, person]));
  const chain: ID[] = [];
  let current = byId.get(id)?.managerId;
  while (current && !chain.includes(current)) {
    chain.unshift(current);
    current = byId.get(current)?.managerId;
  }
  return chain;
}

/** Average direct reports per manager. */
export function averageSpan(people: readonly OrgPerson[]): number {
  const counts = new Map<ID, number>();
  for (const person of people) {
    if (person.managerId) counts.set(person.managerId, (counts.get(person.managerId) ?? 0) + 1);
  }
  if (counts.size === 0) return 0;
  return [...counts.values()].reduce((sum, count) => sum + count, 0) / counts.size;
}

/** A person can move under another manager, never under themselves or someone who reports to them. */
export function canMoveUnder(
  people: readonly OrgPerson[],
  personId: ID,
  managerId: ID,
): boolean {
  if (personId === managerId) return false;
  const person = people.find((item) => item.id === personId);
  const manager = people.find((item) => item.id === managerId);
  if (!person?.managerId || !manager) return false;

  const blocked = new Set<ID>([personId]);
  const visit = (id: ID) => {
    for (const report of people) {
      if (report.managerId === id && !blocked.has(report.id)) {
        blocked.add(report.id);
        visit(report.id);
      }
    }
  };
  visit(personId);
  return !blocked.has(managerId);
}

/** Ids of everyone in the tree who has reports. */
export function managerIds(node: OrgTreeNode): ID[] {
  if (node.children.length === 0) return [];
  return [node.person.id, ...node.children.flatMap(managerIds)];
}
