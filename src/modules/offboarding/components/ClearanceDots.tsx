import { cn } from '@/utils/cn';

import { CLEARANCE_META } from '../constants/offboarding.constants';
import type { Clearance } from '../types/offboarding.types';

/** One dot per department: filled once that department has cleared the leaver. */
export function ClearanceDots({ clearances }: { clearances: Clearance[] }) {
  const cleared = clearances.filter((clearance) => clearance.status === 'CLEARED').length;
  return (
    <div className="flex items-center gap-2">
      <ul className="flex gap-1" aria-label={`${cleared} of ${clearances.length} clearances done`}>
        {clearances.map((clearance) => {
          const label = `${CLEARANCE_META[clearance.department].label}: ${
            clearance.status === 'CLEARED' ? 'cleared' : 'pending'
          }`;
          return (
            <li
              key={clearance.department}
              title={label}
              className={cn(
                'size-2.5 rounded-full',
                clearance.status === 'CLEARED' ? 'bg-success' : 'border border-muted-foreground/40',
              )}
            >
              <span className="sr-only">{label}</span>
            </li>
          );
        })}
      </ul>
      <span className="text-xs text-muted-foreground tabular-nums">
        {cleared}/{clearances.length}
      </span>
    </div>
  );
}
