import { useMemo } from 'react';

import { useClientConfig } from '@/stores/client/client.store';

/** Client field rules and custom fields for an entity (e.g. "employee"). */
export function useFieldRules(entity: string) {
  const { fields, customFields } = useClientConfig();
  const rules = fields[entity];
  const definitions = customFields[entity];

  return useMemo(
    () => ({
      rules: rules ?? {},
      customFields: definitions ?? [],
      isEnabled: (field: string) => rules?.[field]?.enabled !== false,
      isRequired: (field: string, requiredByDefault = false) =>
        rules?.[field]?.required ?? requiredByDefault,
      labelFor: (field: string, fallback: string) => rules?.[field]?.label ?? fallback,
    }),
    [rules, definitions],
  );
}
