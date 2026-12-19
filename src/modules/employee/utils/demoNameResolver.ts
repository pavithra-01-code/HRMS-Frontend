import type { Employee } from '../types/employee.types';

let resolveByName: ((fullName: string) => Employee) | undefined;

/** Wired from app bootstrap when the demo workforce is available. */
export function setEmployeePreviewNameResolver(resolver: (fullName: string) => Employee) {
  resolveByName = resolver;
}

export function resolveEmployeePreviewByName(fullName: string): Employee | undefined {
  return resolveByName?.(fullName);
}
