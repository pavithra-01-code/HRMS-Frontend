import { flattenNavigation, useNavigation } from './useNavigation';

/** The label the user's sidebar shows for `path` (e.g. "My Team" for a team lead), else `fallback`. */
export function useNavItemLabel(path: string, fallback: string): string {
  return flattenNavigation(useNavigation()).find((item) => item.path === path)?.label ?? fallback;
}
