import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import {
  FIELD_ACCESS_LEVELS,
  FIELD_ACCESS_META,
  FIELD_SENSITIVITIES,
  FIELD_SENSITIVITY_META,
} from '../../constants/fieldSecurity.constants';

const BADGE = 'h-5 w-20 shrink-0 justify-center px-2 text-[11px]';

export function AccessLegendCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Levels and classifications</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="space-y-2">
          {FIELD_ACCESS_LEVELS.map((level) => (
            <li key={level} className="flex items-start gap-2 text-xs">
              <StatusBadge
                tone={FIELD_ACCESS_META[level].tone}
                label={FIELD_ACCESS_META[level].label}
                className={BADGE}
              />
              <span className="pt-0.5 text-muted-foreground">
                {FIELD_ACCESS_META[level].description}
              </span>
            </li>
          ))}
        </ul>
        <ul className="space-y-2 border-t pt-4">
          {FIELD_SENSITIVITIES.map((sensitivity) => (
            <li key={sensitivity} className="flex items-start gap-2 text-xs">
              <StatusBadge
                tone={FIELD_SENSITIVITY_META[sensitivity].tone}
                label={FIELD_SENSITIVITY_META[sensitivity].label}
                dot={false}
                className={BADGE}
              />
              <span className="pt-0.5 text-muted-foreground">
                {FIELD_SENSITIVITY_META[sensitivity].description}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
