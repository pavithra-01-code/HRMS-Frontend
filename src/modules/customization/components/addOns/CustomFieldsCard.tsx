import { ListPlus } from 'lucide-react';

import { ProgressBar } from '@/components/common/ProgressBar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { CUSTOM_FIELD_ENTITY_LABELS } from '../../constants/addOns.constants';
import type { CustomFieldSummary } from '../../types/addOns.types';

export function CustomFieldsCard({ fields }: { fields: readonly CustomFieldSummary[] }) {
  const format = useFormatters();
  const total = fields.reduce((sum, entity) => sum + entity.fieldCount, 0);
  const largest = Math.max(1, ...fields.map((entity) => entity.fieldCount));
  const sorted = [...fields].sort((a, b) => b.fieldCount - a.fieldCount);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ListPlus className="size-4 text-muted-foreground" aria-hidden />
          Custom fields
        </CardTitle>
        <CardDescription>
          {total} fields added to standard records. Field rules and labels per client live in the
          client configuration.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {sorted.map((entity) => (
            <li key={entity.entity} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-[13px]">
                <span className="truncate font-medium">
                  {CUSTOM_FIELD_ENTITY_LABELS[entity.entity]}
                </span>
                <span className="shrink-0 tabular-nums">
                  <span className="font-semibold">{entity.fieldCount}</span>
                  <span className="text-xs text-muted-foreground">
                    {' '}
                    · {entity.requiredCount} required
                  </span>
                </span>
              </div>
              <ProgressBar
                value={Math.round((entity.fieldCount / largest) * 100)}
                label={`${CUSTOM_FIELD_ENTITY_LABELS[entity.entity]} custom fields`}
              />
              <p className="text-[11px] text-muted-foreground">
                Changed {format.date(entity.updatedAt)}
              </p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
