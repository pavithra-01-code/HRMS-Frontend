import type { CustomFieldDefinition } from '@/types/client/client.types';

import { DateField } from './DateField';
import { SelectField } from './SelectField';
import { SwitchField } from './SwitchField';
import { TextField } from './TextField';

interface DynamicFieldProps {
  definition: CustomFieldDefinition;
  /** Form path prefix, e.g. "customFields". */
  namePrefix?: string;
}

/** Renders a client-defined custom field from its configuration. */
export function DynamicField({ definition, namePrefix }: DynamicFieldProps) {
  const name = namePrefix ? `${namePrefix}.${definition.key}` : definition.key;
  const common = { name, label: definition.label, required: definition.required };

  switch (definition.type) {
    case 'select':
      return <SelectField {...common} options={definition.options ?? []} />;
    case 'date':
      return <DateField {...common} />;
    case 'boolean':
      return <SwitchField {...common} />;
    case 'number':
      return <TextField {...common} type="number" />;
    case 'text':
      return <TextField {...common} />;
  }
}
