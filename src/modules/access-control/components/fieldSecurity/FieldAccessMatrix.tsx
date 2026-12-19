import { History, Lock } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/utils/cn';

import {
  FIELD_ACCESS_LEVELS,
  FIELD_ACCESS_META,
  FIELD_SECURITY_LOCKED_ROLE,
  FIELD_SENSITIVITY_META,
  type FieldAccess,
} from '../../constants/fieldSecurity.constants';
import type {
  FieldAccessEdits,
  FieldSecurityRole,
  SensitiveField,
} from '../../types/fieldSecurity.types';
import { accessFor } from '../../utils/fieldMasking';

const BADGE = 'h-5 px-2 text-[11px]';

interface FieldAccessMatrixProps {
  title: string;
  fields: readonly SensitiveField[];
  roles: readonly FieldSecurityRole[];
  edits: FieldAccessEdits;
  editable: boolean;
  onChange: (fieldKey: string, roleId: string, access: FieldAccess) => void;
}

/** Sensitive fields as rows and roles as columns; each cell picks the role's access. */
export function FieldAccessMatrix({
  title,
  fields,
  roles,
  edits,
  editable,
  onChange,
}: FieldAccessMatrixProps) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="border-b py-4">
        <CardTitle>{title}</CardTitle>
        <CardDescription className="space-y-1">
          <span className="block">
            Applies when someone views another person’s record. Everyone always sees their own data
            in full.
          </span>
          <span className="flex items-center gap-1.5 text-xs">
            <History className="size-3.5 shrink-0" aria-hidden />
            Changes are recorded in the audit trail.
          </span>
        </CardDescription>
      </CardHeader>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[52rem] border-collapse text-[13px]">
          <thead>
            <tr className="bg-muted/60 text-left text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              <th scope="col" className="sticky left-0 z-10 bg-muted px-4 py-3 sm:pl-5">
                Field
              </th>
              {roles.map((role) => (
                <th key={role.id} scope="col" className="px-2 py-3 last:pr-4 sm:last:pr-5">
                  <span className="flex items-center gap-1 normal-case">
                    <span className="truncate text-xs font-semibold text-foreground">
                      {role.name}
                    </span>
                    {role.id === FIELD_SECURITY_LOCKED_ROLE && (
                      <Lock className="size-3 shrink-0" aria-label="Always full access" />
                    )}
                  </span>
                  {!role.builtIn && <span className="normal-case">Custom role</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {fields.map((field) => {
              const sensitivity = FIELD_SENSITIVITY_META[field.sensitivity];
              return (
                <tr key={field.key} className="align-top">
                  <th
                    scope="row"
                    className="sticky left-0 z-10 w-64 min-w-56 bg-card px-4 py-3 text-left font-normal sm:pl-5"
                  >
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold">{field.label}</span>
                      <StatusBadge
                        tone={sensitivity.tone}
                        label={sensitivity.label}
                        dot={false}
                        className={BADGE}
                      />
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {field.description}
                    </span>
                  </th>
                  {roles.map((role) => {
                    const locked = role.id === FIELD_SECURITY_LOCKED_ROLE;
                    const value = accessFor(field, role.id, edits);
                    const changed = value !== accessFor(field, role.id);
                    const meta = FIELD_ACCESS_META[value];
                    return (
                      <td key={role.id} className="px-2 py-3 last:pr-4 sm:last:pr-5">
                        <Select
                          value={value}
                          onValueChange={(next) => {
                            const level = FIELD_ACCESS_LEVELS.find((item) => item === next);
                            if (level) onChange(field.key, role.id, level);
                          }}
                          disabled={!editable || locked}
                        >
                          <SelectTrigger
                            size="sm"
                            aria-label={`${field.label} for ${role.name}`}
                            className={cn(
                              'w-full min-w-[6.5rem] border-transparent font-medium shadow-none disabled:opacity-80',
                              TONE_STYLES[meta.tone].soft,
                              changed && 'ring-2 ring-primary/50',
                            )}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {FIELD_ACCESS_LEVELS.map((level) => (
                              <SelectItem key={level} value={level}>
                                <span
                                  className={cn(
                                    'size-2 rounded-full',
                                    TONE_STYLES[FIELD_ACCESS_META[level].tone].solid,
                                  )}
                                  aria-hidden
                                />
                                {FIELD_ACCESS_META[level].label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
