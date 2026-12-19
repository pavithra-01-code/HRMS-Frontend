import { cn } from '@/utils/cn';

import type { ProfileField, ProfileFieldGroup as ProfileFieldGroupModel } from '../../utils/buildEmployeeProfileDisplay';

function ProfileFieldCell({ label, value, colSpan }: ProfileField) {
  return (
    <div
      className={cn(
        'rounded-lg border bg-muted/20 px-3 py-2.5',
        colSpan === 2 && 'sm:col-span-2',
        colSpan === 3 && 'sm:col-span-3',
      )}
    >
      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-foreground">{value || '—'}</p>
    </div>
  );
}

export function ProfileFieldGroups({ groups }: { groups: ProfileFieldGroupModel[] }) {
  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {group.title}
          </p>
          {group.fields.length === 0 ? (
            <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
              No entries yet
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {group.fields.map((field) => (
                <ProfileFieldCell key={`${group.title}-${field.label}`} {...field} />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
