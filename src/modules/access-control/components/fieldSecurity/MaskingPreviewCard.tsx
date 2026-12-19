import { EyeOff } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/utils/cn';

import { FIELD_ACCESS_META } from '../../constants/fieldSecurity.constants';
import type {
  FieldAccessEdits,
  FieldSecurityRole,
  SensitiveField,
} from '../../types/fieldSecurity.types';
import { accessFor, renderForAccess } from '../../utils/fieldMasking';

interface MaskingPreviewCardProps {
  fields: readonly SensitiveField[];
  roles: readonly FieldSecurityRole[];
  edits: FieldAccessEdits;
  roleId: string;
  onRoleChange: (roleId: string) => void;
}

/** How a sample record looks to one role, including unsaved edits. */
export function MaskingPreviewCard({
  fields,
  roles,
  edits,
  roleId,
  onRoleChange,
}: MaskingPreviewCardProps) {
  const role = roles.find((item) => item.id === roleId);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Masking preview</CardTitle>
        <CardDescription className="text-[13px]">
          A sample record as seen by the selected role, with your unsaved changes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Select value={roleId} onValueChange={onRoleChange}>
          <SelectTrigger className="w-full" aria-label="Preview as role">
            <SelectValue placeholder="Pick a role" />
          </SelectTrigger>
          <SelectContent>
            {roles.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                View as {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {role && (
          <dl className="space-y-3">
            {fields.map((field) => {
              const access = accessFor(field, role.id, edits);
              const meta = FIELD_ACCESS_META[access];
              const shown = renderForAccess(field.sample, field.maskFormat, access);
              return (
                <div key={field.key} className="min-w-0 space-y-1">
                  <dt className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="truncate">{field.label}</span>
                    <StatusBadge
                      tone={meta.tone}
                      label={meta.label}
                      dot={false}
                      className="h-5 shrink-0 px-2 text-[11px]"
                    />
                  </dt>
                  <dd
                    className={cn(
                      'truncate rounded-md px-2.5 py-1.5 font-mono text-[13px]',
                      shown === null ? TONE_STYLES.danger.soft : 'bg-muted/60',
                    )}
                    title={shown ?? undefined}
                  >
                    {shown ?? (
                      <span className="inline-flex items-center gap-1.5 font-sans text-xs">
                        <EyeOff className="size-3.5" aria-hidden />
                        Not shown to {role.name}
                      </span>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
        <p className="text-[11px] text-muted-foreground">
          Sample values only, not a real employee.
        </p>
      </CardContent>
    </Card>
  );
}
