import { createContext, useContext, useEffect, useId, useRef } from 'react';

export interface RegisteredFilter {
  active: boolean;
  clear: () => void;
  /** Sorts can be reset with the filters but are not counted as applied filters. */
  kind?: 'filter' | 'sort';
}

interface FilterRegistry {
  report: (id: string, filter: RegisteredFilter | null) => void;
  /** A panel that resets more than its filters (e.g. the search too) replaces the default reset. */
  setReset: (reset: (() => void) | null) => void;
}

export const FilterRegistryContext = createContext<FilterRegistry | null>(null);

/** True when rendered inside a table toolbar's collapsible filter row. */
export const useInFilterRegistry = () => useContext(FilterRegistryContext) !== null;

function useRegister(kind: RegisteredFilter['kind'], active: boolean, clear: () => void) {
  const registry = useContext(FilterRegistryContext);
  const id = useId();
  const clearRef = useRef(clear);

  useEffect(() => {
    clearRef.current = clear;
  });

  useEffect(() => {
    if (!registry) return;
    registry.report(id, { active, kind, clear: () => clearRef.current() });
    return () => registry.report(id, null);
  }, [registry, id, active, kind]);
}

/** Tells the surrounding table toolbar whether this filter is applied and how to clear it. */
export function useRegisterFilter(active: boolean, clear: () => void) {
  useRegister('filter', active, clear);
}

/** Tells the surrounding table toolbar whether a custom sort is applied and how to clear it. */
export function useRegisterSort(active: boolean, clear: () => void) {
  useRegister('sort', active, clear);
}

export function useRegisterFilterReset(reset: () => void) {
  const registry = useContext(FilterRegistryContext);
  const resetRef = useRef(reset);

  useEffect(() => {
    resetRef.current = reset;
  });

  useEffect(() => {
    if (!registry) return;
    registry.setReset(() => resetRef.current());
    return () => registry.setReset(null);
  }, [registry]);
}
