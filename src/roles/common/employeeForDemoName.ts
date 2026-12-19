import { employeeForDemoName as resolveFromWorkforce } from '@/mocks/data/employees';

/** Directory row for a demo display name (designations roster, addon tables). */
export function employeeForDemoName(name: string) {
  return resolveFromWorkforce(name);
}
