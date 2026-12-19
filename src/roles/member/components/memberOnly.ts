import { createElement, type ComponentType } from 'react';

/**
 * ESS / My Space screens are available to every signed-in employee.
 * RoleScreenRoute already picks the widest role's screen when paths are shared;
 * this wrapper no longer blocks Super Admin / HR from self-service pages.
 */
export function memberOnly(Screen: ComponentType, _code?: string, _title?: string) {
  return function MemberOnlyScreen() {
    return createElement(Screen);
  };
}
