import { useClientStore } from '@/stores/client/client.store';

/** The client's display label for a module (e.g. "Workforce" instead of "Employees"). */
export function useModuleLabel(moduleKey: string, fallback: string): string {
  return useClientStore((state) => state.config.modules[moduleKey]?.label ?? fallback);
}
